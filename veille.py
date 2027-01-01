"""Relevé public des programmes. Aucun secret ni donnée de visiteur."""
import concurrent.futures,datetime,hashlib,json,re,math,unicodedata
from pathlib import Path
from urllib.parse import urljoin,urlparse,unquote
from xml.etree import ElementTree as ET
from email.utils import parsedate_to_datetime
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
urls.update(linkRss='https://thelinkfwi.fr/feed/',cultureRss='https://www.kariculture.net/feed/',
            presseRss='https://news.google.com/rss/search?q=carnaval+Guadeloupe+when:30d&hl=fr&gl=FR&ceid=FR:fr')
for g in groups:
 for i,u in enumerate(g['links'].values()):
  if u.startswith('https://') and u not in urls.values():urls['g/'+g['id']+'/'+str(i)]=u
for gid,profile in read('visuels.json',{}).items():
 for kind in ('logo','cover'):
  u=profile.get(kind,{}).get('url','')
  if u.startswith('https://'):urls['image/'+gid+'/'+kind]=u

# Un document commun ne prouve pas la participation de chaque groupe qui le cite.
urls['vouProgramme']='https://www.voukoum.com/dekatman-2016'
by_url={u:k for k,u in urls.items()}
direct_labels={'Site du groupe','Programme du groupe','Programme 2027','Calendrier du collectif','Instagram','Facebook'}
official={g['links']['Site du groupe']:g['id'] for g in groups if g['links'].get('Site du groupe')}
official[urls['vouProgramme']]='voukoum'
def words(s):
 s=''.join(c for c in unicodedata.normalize('NFD',s.lower()) if not unicodedata.combining(c))
 return ' '.join(re.findall('[a-z0-9]+',s))
aliases={}
for group in groups:
 for name in [group['name'],*group.get('aliases',[])]:
  if words(name):aliases.setdefault(words(name),set()).add(group['id'])
  if re.search("['’]",name):aliases.setdefault(words(re.sub("['’]",'',name)),set()).add(group['id'])
names=re.compile(r'\b(?:'+'|'.join(map(re.escape,sorted(aliases,key=len,reverse=True)))+r')\b')
ambiguous={'imperial','explosion','samba','excellence','vibration','kiss','volcan','magistral','magma','phoenix',
           'double face','mas maten','mas an nou','ti bwa','50 50','lyannaj','waka','pikan'}
def mentioned(text,trusted=False):
 # Les noms les plus longs priment (Explosion V, Waka Chiré Band, Lyannaj...).
 text=words(text)
 for match in names.finditer(text):
  name=match[0]
  if not name or len(aliases[name])!=1:continue
  if not trusted and (name in ambiguous or len(name)<4):
   if not re.search(r'\b(?:groupe|gwoup|association|collectif|mas) (?:carnavalesque )?$',text[:match.start()]):continue
  yield next(iter(aliases[name]))
def participants(e):
 result=set(mentioned(e.get('org',''),True))
 # Ces notes sont les listes de groupes du programme saisi, pas du texte de presse.
 lineup=e.get('org')=='Carnaval de Marie-Galante' and e['title']=='Bik à Carnaval'
 for label,trusted in [(e['title'],False),(e.get('note',''),lineup)]:
  if not re.search(r'\b(sans|absent|absence|annule|annulation|ni|forfait|retrait|desistement)\b',words(label)):
   result.update(mentioned(label,trusted))
 return result
def group_report(events,good,changed):
 index={}
 for g in groups:
  links={by_url[u]:title for title,u in g['links'].items() if u in by_url}
  direct=sum(t in direct_labels for t in links.values())
  ids=[]
  for e in events:
   if g['id'] not in e['participants']:continue
   ids.append(e['id'])
   for k in e.get('refs',[]):
    if k in urls:links.setdefault(k,e['title'])
  index[g['id']]=dict(events=ids,total=len(links),ok=sum(k in good for k in links),direct=direct,
                       changed=[dict(title=t,url=urls[k]) for k,t in links.items() if k in changed])
 return index
def same_site(url,source):
 try:
  parsed=urlparse(url)
  return parsed.scheme=='https' and not parsed.username and parsed.netloc==urlparse(source).netloc
 except ValueError:return False
def announce(result,source,title,url,rss=False):
 # Ne jamais reprendre sous un nom de groupe une rubrique de site ou un lien partagé.
 title=' '.join(title.split())
 if not 8<len(title)<120 or not same_site(url,source):return
 if re.search(r'\b20(?!27)\d\d\b',title):return
 if not re.search(r'2027|parade|déboulé|carnaval|kannaval|konvwa|défilé|répétition|concert|masanblaj|vaval|mi-carême',title,re.I):return
 if not rss and '2027' not in title and '2027' not in url and source not in official:return
 gids=set(mentioned(title))
 if source in official and not gids:gids.add(official[source])
 for gid in gids:
  links=result['news'].setdefault(gid,{})
  if len(links)<5 and url not in links.values():links[title]=url
def press(result,node,source):
 title=' '.join((node.findtext('{*}title') or '').split())
 url=(node.findtext('{*}link') or '').strip()
 if not same_site(url,source) or not re.search(r'carnaval|déboulé|masanblaj|parade|vaval|mi-carême|konvwa|kannaval|gwoup a po',title,re.I):return
 if re.search(r'\b20(?!27)\d\d\b',title):return
 if 'news.google.com' in source:
  publisher=node.find('{*}source')
  if publisher is None:return
  try:host=urlparse(publisher.get('url','')).hostname or ''
  except ValueError:return
  if not any(host==d or host.endswith('.'+d) for d in ['rci.fm','franceinfo.fr','franceantilles.fr','karibinfo.com','guadeloupe.fr','thelinkfwi.fr','francetvpro.fr','kariculture.net','la1ere.fr']):return
 try:
  published=parsedate_to_datetime(node.findtext('{*}pubDate',''))
  if not 0<=(datetime.datetime.fromisoformat(now)-published).days<31:return
 except (TypeError,ValueError,OverflowError):return
 for gid in set(mentioned(title)):
  rows=result['press'].setdefault(gid,[])
  if len(rows)<4 and not any(r['url']==url for r in rows):
   rows.append(dict(title=title[:170],date=published.strftime('%d/%m/%Y'),url=url))
def vou_arrete(u,title):
 if not same_site(u,urls['btArretes']) or not urlparse(u).path.lower().endswith('.pdf'):return None
 label=words(title+' '+unquote(urlparse(u).path))
 if 'voukoum' not in label.split() or not re.search(r'\b2027\b',label) or re.search(r'\b20(?!27)\d\d\b',label):return None
 if not re.search(r'\b(deboule|dboul|defile|carnaval|konvwa|circulation|deambulation|vaval|parcours|vid|mas)\b',label):return None
 return 'Ville de Basse-Terre · '+(' '.join(title.split()).removesuffix('Ouvrir').strip()[:145] or 'Arrêté Voukoum')
def route_event(k,u,title,events):
 if not same_site(u,urls[k]) or not re.search(r'\.(geojson|gpx)$',u,re.I):return None
 label=words(title+' '+unquote(urlparse(u).path))
 if re.search(r'\b20(?!27)\d\d\b|\b(annule|reporte|suspendu|annulation|report|suspension)\b',label):return None
 gid=official.get(urls[k])
 if k=='btArretes' and 'voukoum' in label.split():gid='voukoum'
 matches=[e for e in events if (k in e['refs'] or gid in e['participants'])
          and e['type'] in ('Parade','Déboulé') and len(norm(e['title']))>=6
          and (' '+words(e['title'])+' ') in (' '+label+' ') and e['date'][:4] in label]
 # Une même sortie peut être rejouée à la mi-carême. Seule une date complète
 # permet alors de distinguer les fichiers de parcours de la même édition.
 dates=set(re.findall(r'\b(2027) (\d{2}) (\d{2})\b',label))
 dates.update((year,month,day) for day,month,year in re.findall(r'\b(\d{2}) (\d{2}) (2027)\b',label))
 if dates:matches=[e for e in matches if tuple(e['date'].split('-')) in dates]
 return matches[0] if len(matches)==1 else None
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
  if not s.get_text(strip=True) or re.search('captcha|just a moment|login • instagram|access denied|log in to facebook|se connecter à facebook|connexion • instagram',str(s.title),re.I):raise ValueError()
  text=' '.join((s.main or s).stripped_strings)
  if len(text)<50:raise ValueError()
  if 'lesilesdeguadeloupe.com' in u:
   img=s.select_one('meta[property="og:image"]')
   if img:text+=img.get('content','')
  return k,(digest(text.encode()),raw,s)
 except Exception:return k,None
def run_pdf(result):
 from municipal import collect
 events=[dict(id=e['id'],date=e['date'],city=e['city'],type=e['type'],org=e['org'],title=e['title'],participants=sorted(participants(e))) for e in a['events']]
 state=collect(events,previous.get('municipal',{}),groups,mentioned)
 result['municipal']=state
 print('Communes',len(state['towns']),'PDF lus',len(state['docs']),'dates associées',len(state['byEvent']))
 if state!=previous.get('municipal'):result['pdfUpdated']=now
 elif previous.get('pdfUpdated'):result['pdfUpdated']=previous['pdfUpdated']

if __name__=='__main__':
 import sys
 if '--pdf-only' in sys.argv:
  result=dict(previous)
  run_pdf(result)
  if result!=previous:Path('suivi.json').write_text(json.dumps(result,ensure_ascii=False,indent=1)+'\n',encoding='utf8')
  sys.exit(0)
 with concurrent.futures.ThreadPoolExecutor(5) as pool: docs=dict(pool.map(inspect,urls.items()))
 good={k:v[0] for k,v in docs.items() if v}
 if not good:raise RuntimeError('Aucune source lisible')
 result=dict(at=now,total=len(urls),ok=len(good),failed=[k for k,v in docs.items() if not v],hashes={**previous.get('hashes',{}),**good},changed=[k for k,h in good.items() if previous.get('hashes',{}).get(k,h)!=h],routes={},alerts=[],news={},press={},extra=[],base=digest(Path('agenda.json').read_bytes()))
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
 paths=[]
 for k,doc in docs.items():
  if not doc or doc[2] is None:continue
  s=doc[2]
  if k.endswith('Rss'):
   for node in s.findall('.//{*}item'):
    if k in ('linkRss','cultureRss','presseRss'):
     press(result,node,urls[k])
     continue
    title=node.findtext('{*}title','').strip()
    url=node.findtext('{*}link','').strip()
    if re.search(r'carnaval|déboulé|masanblaj|parade|vaval|mi-carême',title,re.I):
     announce(result,urls[k],title,url,True)
     result['alerts'].append({'title':title[:110],'url':url if url.startswith('https://') and urlparse(url).hostname==urlparse(urls[k]).hostname else urls[k]})
   continue
  if any(urlparse(urls[k]).hostname.endswith(x) for x in ('apple.com','instagram.com','facebook.com','wikipedia.org','youtube.com')):continue
  for tag in s.select('a[href]'):
   try:u=urljoin(urls[k],tag['href'])
   except ValueError:continue
   title=tag.get_text(' ',strip=True)
   if k=='btArretes':
    title=tag.parent.get_text(' ',strip=True)[:240]
    notice=vou_arrete(u,title)
    if notice:result.setdefault('vouArretes',{})[notice]=u
   if '?' not in u and '#' not in u:announce(result,urls[k],title,u)
   if re.search(r'\.(geojson|gpx)$',u,re.I):paths.append((k,u,title))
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
 events.update({e['id']:e for e in result['extra']})
 for e in events.values():e['participants']=participants(e)
 candidates={}
 for k,u,title in paths:
  e=route_event(k,u,title,events.values())
  if e and e['id'] not in registry:candidates.setdefault(e['id'],set()).add(u)
 for key,links in candidates.items():
  if len(links)>1:
   result['routes'][key]={'hold':True}
   continue
  u=next(iter(links))
  try:result['routes'][key]=dict(path=route(get(u),events[key]['city']),steps=[],url=u,at=now)
  except Exception:pass
 run_pdf(result)
 result['groups']=group_report(events.values(),good,result['changed'])
 # Les relevés municipaux rapides conservent le dernier lot sans relancer les images.
 try:
  from medias import collect as collect_media
  result['media']=collect_media(groups,read('visuels.json',{}),previous.get('media',{}),docs,urls,now)
  print('Visuels :', {k:v for k,v in result['media'].items() if k!='items'})
 except Exception as exc:
  result['media']={**previous.get('media',{}),'stale':True}
  print('::warning::Veille visuelle indisponible, dernier lot conservé :',type(exc).__name__)
 Path('suivi.json').write_text(json.dumps(result,ensure_ascii=False,indent=1)+'\n',encoding='utf8')
 print('Sources lisibles',len(good),'sur',len(urls),'changements',result['changed'],'nouvelles annonces',len(result['extra']))
