"""Relevé public des programmes. Aucun secret ni donnée de visiteur."""
import concurrent.futures,datetime,hashlib,json,re,math,unicodedata
from pathlib import Path
from urllib.parse import urljoin,urlparse
from xml.etree import ElementTree as ET
import requests
from bs4 import BeautifulSoup
def read(p,default=None):
 return json.loads(Path(p).read_text(encoding="utf8")) if Path(p).exists() else default
a=read('agenda.json')
groups=read('groupes.json',[])
registry=read('parcours.json',{})
previous=read('suivi.json',{})
now=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-4))).isoformat(timespec='seconds')
def norm(s):
 return re.sub('[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()))
def digest(b):return hashlib.sha256(b).hexdigest()
def get(url):
 if not url.startswith('https://'):raise ValueError()
 with requests.get(url,timeout=(6,15),stream=True,headers={'User-Agent':'Mozilla/5.0 (compatible; Kannaval971/2.0; +https://moipastoi971.github.io/kannaval-971/)'}) as r:
  r.raise_for_status()
  if not r.url.startswith('https://'):raise ValueError()
  buf=bytearray()
  for chunk in r.iter_content(65536):
   buf.extend(chunk)
   if len(buf)>7000000:raise ValueError()
  return bytes(buf)
def route(raw,city):
 if raw.lstrip().startswith(b'<'):
  root=ET.fromstring(raw)
  nodes=root.findall('.//{*}trkseg') or root.findall('.//{*}rte')
  if len(nodes)!=1:raise ValueError()
  points=[[float(p.attrib['lat']),float(p.attrib['lon'])] for p in nodes[0] if p.tag.split('}')[-1] in ('trkpt','rtept')]
 else:
  j=json.loads(raw)
  if j.get('type')=='FeatureCollection':
   if len(j['features'])!=1:raise ValueError()
   j=j['features'][0]
  j=j.get('geometry',j)
  if j['type']!='LineString':raise ValueError()
  points=[[float(p[1]),float(p[0])] for p in j['coordinates']]
 if not 3<=len(points)<=12000:raise ValueError()
 _,lat,lon=a['towns'][city]
 if any(not (15.75<x<16.56 and -61.9<y<-60.90 and math.hypot(x-lat,y-lon)<.17) for x,y in points):raise ValueError()
 if any(math.dist(u,v)>.006 for u,v in zip(points,points[1:])):raise ValueError()
 return points
urls=dict(a['sources'])
urls.update(btRss='https://www.ville-basseterre.fr/index.php/actualites?format=feed&type=rss',goRss='https://villedegoyave.fr/fr/actualites?format=feed&type=rss',saRss='https://www.ville-sainteanne.fr/spip.php?page=backend',btArretes='https://www.ville-basseterre.fr/index.php/ma-mairie/arretes-municipaux')
for g in groups:
 for i,u in enumerate(g['links'].values()):
  if u.startswith('https://') and u not in urls.values():urls['g/'+g['id']+'/'+str(i)]=u
for gid,profile in read('visuels.json',{}).items():
 for kind in ('logo','cover'):
  u=profile.get(kind,{}).get('url','')
  if u.startswith('https://'):urls['image/'+gid+'/'+kind]=u
def inspect(pair):
 k,u=pair
 try:
  if k=='VOU':
   r=requests.head(u,timeout=12,allow_redirects=True)
   r.raise_for_status()
   tag=r.headers.get('etag') or r.headers.get('last-modified')
   if not tag:raise ValueError()
   return k,(digest(tag.encode()),b'',None)
  raw=get(u)
  if k.startswith('image/'):
   if raw[:3] not in (b'\xff\xd8\xff',b'\x89PN',b'RIF',b'GIF'):raise ValueError()
   return k,(digest(raw),raw,None)
  if raw.startswith(b'%PDF'):return k,(digest(raw),raw,None)
  if k.endswith('Rss'):
   root=ET.fromstring(raw)
   return k,(digest(raw),raw,root)
  s=BeautifulSoup(raw,'html.parser')
  if not s.get_text(strip=True) or re.search('captcha|just a moment|login • instagram|access denied',str(s.title),re.I):raise ValueError()
  text=' '.join((s.main or s).stripped_strings)
  if len(text)<50:raise ValueError()
  if 'lesilesdeguadeloupe.com' in u:
   img=s.select_one('meta[property="og:image"]')
   if img:text+=img.get('content','')
  return k,(digest(text.encode()),raw,s)
 except Exception:return k,None
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(5) as pool: docs=dict(pool.map(inspect,urls.items()))
 good={k:v[0] for k,v in docs.items() if v}
 if not good:raise RuntimeError('Aucune source lisible')
 result=dict(at=now,total=len(urls),ok=len(good),failed=[k for k,v in docs.items() if not v],hashes={**previous.get('hashes',{}),**good},changed=[k for k,h in good.items() if previous.get('hashes',{}).get(k,h)!=h],routes={},alerts=[],news={},extra=[],base=digest(Path('agenda.json').read_bytes()))
 events={e['id']:e for e in a['events']}
 for key,cfg in registry.items():
  e=events[key]
  try:
   if 'url' in cfg:
    pts=route(get(cfg['url']),e['city'])
    result['routes'][key]=dict(path=pts,url=cfg['url'],steps=cfg.get('steps',[]),at=now)
   elif cfg['source'] in good and good[cfg['source']]!=cfg['sha256']:
    result['routes'][key]={'hold':True}
   elif cfg['source'] not in good:raise ValueError()
  except Exception:result['routes'][key]={**previous.get('routes',{}).get(key,{}),'stale':True}
 for key,old in previous.get('routes',{}).items():
  if key in events and key not in registry and old.get('url'):
   result['routes'][key]={**old,'stale':True}
 for k,doc in docs.items():
  if not doc or doc[2] is None:continue
  s=doc[2]
  if k.endswith('Rss'):
   for node in s.findall('.//{*}item'):
    title=node.findtext('{*}title','').strip()
    url=node.findtext('{*}link','').strip()
    if re.search(r'carnaval|déboulé|masanblaj|parade|vaval|mi-carême',title,re.I):
     result['alerts'].append({'title':title[:110],'url':url if url.startswith('https://') and urlparse(url).hostname==urlparse(urls[k]).hostname else urls[k]})
   continue
  if k.startswith('g/') and not any(x in urls[k] for x in ('apple.com','instagram.com','facebook.com','wikipedia.org','youtube.com','rci.fm','lesilesdeguadeloupe.com','annuaire')):
   gid=k.split('/')[1]
   for tag in s.select('a[href]'):
    title=tag.get_text(' ',strip=True)
    if 8<len(title)<100 and re.search(r'2027|parade|déboulé|carnaval|agenda|répétition|concert',title,re.I):
     u=urljoin(urls[k],tag['href'])
     if u.startswith('https://') and urlparse(u).hostname==urlparse(urls[k]).hostname and '?' not in u:
      result['news'].setdefault(gid,{})[title]=u
      if len(result['news'][gid])>=4:break
  for tag in s.select('a[href]'):
   u=urljoin(urls[k],tag['href'])
   if not re.search(r'\.(geojson|gpx)$',u,re.I) or urlparse(u).hostname!=urlparse(urls[k]).hostname:continue
   label=norm(tag.get_text(' ',strip=True)+' '+u)
   matches=[e for e in events.values() if k in e['refs'] and len(norm(e['title']))>=6 and norm(e['title']) in label and '2027' in label and e['type'] in ['Parade','Déboulé']]
   if len(matches)==1 and matches[0]['id'] not in registry:
    e=matches[0]
    try:result['routes'][e['id']]=dict(path=route(get(u),e['city']),steps=[],url=u,at=now)
    except Exception:pass
 if docs.get('M'):
  result['times']={}
  # Dates et communes explicites uniquement. Ne pas écraser une annonce recoupée.
  for block in docs['M'][2].select('.tac-carnaval-date details'):
   if not block.summary:continue
   m=re.search(r'(\d+)(?:er)? (janvier|février|mars|avril) 2027',block.summary.get_text(' ',strip=True))
   if not m:continue
   date='2027-%02d-%02d'%(['','janvier','février','mars','avril'].index(m[2]),int(m[1]))
   for p in block.select('p'):
    text=p.get_text(' ',strip=True)
    parts=text.split(' — ')
    if len(parts)<3:continue
    city=next((c for c,row in a['towns'].items() if norm(row[0])==norm(parts[0]) and len(row)>1),None)
    hour=re.search(r'\b([01]?\d|2[0-3])h([0-5]\d)?\b',parts[-1])
    if city and hour and not re.search(r'annul|report|confirmer|selon les groupes',text,re.I):
     hits=[x for x in events.values() if x['city']==city and x['date']==date and 'M' in x['refs'] and norm(x['title'])==norm(parts[1]) and not any(k in x['refs'] for k in ('A','T','B','R','W','K','L','E')) and re.fullmatch(r'\d{1,2}h(?:\d\d)?',x['time'])]
     if len(hits)==1 and hits[0]['time'].lstrip('0')!=hour[0].lstrip('0'):
      result['times'][hits[0]['id']]=hour[0]
    if not city or not hour or not re.search('parade|défilé|déboulé',parts[1],re.I) or re.search('annul|report|confirmer',text,re.I):continue
    if any(e['date']==date and e['city']==city or norm(e['title'])==norm(parts[1]) for e in list(events.values())+result['extra']):continue
    result['extra'].append(dict(id='m'+digest((date+parts[0]+parts[1]).encode())[:12],date=date,time=hour[0],title=parts[1][:95],city=city,org='',theme='',note='Annonce Mediatac à recouper avant le départ.',type='Déboulé' if 'déboulé' in parts[1].lower() else 'Parade',place='',refs=['M']))
 else:
  result['extra']=previous.get('extra',[])
  result['times']=previous.get('times',{})
 Path('suivi.json').write_text(json.dumps(result,ensure_ascii=False,indent=1)+'\n',encoding='utf8')
 print('Sources lisibles',len(good),'sur',len(urls),'changements',result['changed'],'nouvelles annonces',len(result['extra']))
