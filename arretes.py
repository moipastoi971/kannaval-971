"""Arrêtés de Basse-Terre. Ne jamais confondre voies possibles et ordre du cortège."""
from collections import defaultdict, deque
from datetime import date
from functools import lru_cache
import gzip, hashlib, json, os, re, subprocess, sys, unicodedata
from pathlib import Path
from urllib.parse import urlparse, unquote

ROOT=Path(__file__).parent
MONTHS="janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre".split()
HOST='www.ville-basseterre.fr'

def fold(t):
    return ''.join(c for c in unicodedata.normalize('NFD',t.lower()) if not unicodedata.combining(c)).replace('’',"'").replace('_',' ')

def read_pdf(raw):
    import pypdfium2 as pdf
    if not raw.startswith(b'%PDF') or len(raw)>7_000_000: raise ValueError('format PDF')
    parts=[]
    with pdf.PdfDocument(raw) as doc:
        if not 1<=len(doc)<=8: raise ValueError('pagination')
        for page in doc:
            w,h=page.get_size()
            if min(w,h)<50 or max(w,h)>6000:raise ValueError('format page')
            txt=page.get_textpage().get_text_bounded()
            if len(re.findall('[A-Za-z]',txt))<150:
                image=page.render(scale=min(3.2,2900/max(w,h)),grayscale=True).to_pil()
                out=subprocess.run(['tesseract','stdin','stdout','-l','fra','--psm','6'],
                    input=('P5\n%d %d\n255\n'%image.size).encode()+image.convert('L').tobytes(),
                    capture_output=True,check=True,timeout=22,env={**os.environ,'OMP_THREAD_LIMIT':'1'})
                txt=out.stdout.decode('utf8')
            if len(txt)>60000:raise ValueError('volume')
            parts.append(re.sub(r"(?im)^\s*(domaine d.{0,30}police .{0,45}|[1-8](?:/[1-8])?)\s*$",'',txt))
    text=' '.join(' '.join(parts).split())
    if len(text)<150:raise ValueError('illisible')
    return text

def street_key(s):
    s=re.sub(r'\b(bd|bld)\b','boulevard',fold(s))
    s=re.sub(r'\bav\b','avenue',s)
    s=re.sub(r'\bst\b','saint',s)
    return ' '.join(x for x in re.findall('[a-z0-9]+',s) if x not in ('le','la','du','de','l','des','d'))

@lru_cache(maxsize=32)
def streets(code='97105'):
    table=defaultdict(list)
    if code=='97105':
        ways=json.loads((ROOT/'voirie-bt.json').read_text('utf8'))['ways']
    else:
        if not re.fullmatch(r'971\d\d',code):raise ValueError('code communal')
        with gzip.open(ROOT/'voirie'/(code+'.json.gz'),'rt',encoding='utf8') as f:ways=json.load(f)
    for names,line in ways:
        for name in names:
            table[street_key(name)].append((names[0],line))
    return table

def lookup(label,code="97105",ordered=False):
    key=street_key(label)
    if code=='97128' and key=='boulevard h ibene':key='boulevard hegesippe ibene'
    if code=='97105':key={'rue dumanoir':'rue philippe dumanoir','rue campenon':'rue vincent campenon',
         'rue perrinon':'rue auguste perrinon','rue galisbee':'rue galisbee',
         'rue mallian':'rue julien mallian','rue barbes':'rue armand barbes',
         'cours nolivos':'rue cours nolivos','rue baudot':'rue paul baudot',
         'rue schoelcher':'rue victor schoelcher','boulevard gouverneur general felix eboue':'boulevard felix eboue'}.get(key,key)
    found=streets(code).get(key,[])
    if not found or len({street_key(x[0]) for x in found})!=1:return None
    graph=defaultdict(set)
    for _,line in found:
        for a,b in zip(line,line[1:]):
            a,b=tuple(a),tuple(b)
            if a!=b:graph[a].add(b);graph[b].add(a)
    if not graph:return None
    visited=set()
    stack=[next(iter(graph))]
    while stack:
        node=stack.pop()
        if node not in visited:
            visited.add(node)
            stack.extend(graph[node]-visited)
    if not ordered and len(visited)!=len(graph):return None
    return found[0][0],graph,[p for _,p in found]

def junction(a,b):
    if not a or not b:return
    nodes=a[1].keys() & b[1].keys()
    if len(nodes)==1:return next(iter(nodes))

def segment(road,start,end):
    # Suivre seulement les arêtes de cette voie entre deux intersections uniques.
    if not start or not end or start==end:return
    graph=road[1]
    # Isoler la composante qui relie les deux carrefours, y compris si une rue
    # comporte plusieurs tronçons disjoints dans le référentiel.
    nodes={start};remaining=[start]
    while remaining:
        for v in graph[remaining.pop()]-nodes:
            nodes.add(v);remaining.append(v)
    if end not in nodes or sum(len(graph[v]) for v in nodes)!=2*(len(nodes)-1):return
    q=deque([(start,[start])])
    seen={start}
    while q:
        u,path=q.popleft()
        if u==end:return path
        for v in graph[u]-seen:
            seen.add(v);q.append((v,path+[v]))

def geometry(items,ordered,code="97105"):
    roads=[lookup(label,code,ordered) for label in items]
    lines=[];names=set();joins=[]
    if ordered:
        joins=[junction(a,b) for a,b in zip(roads,roads[1:])]
    for i,road in enumerate(roads):
        if not road:continue
        name,_,parts=road
        if not ordered:
            if name not in names:lines.append(dict(name=name,parts=parts))
            names.add(name)
        elif 0<i<len(roads)-1:
            line=segment(road,joins[i-1],joins[i])
            if line:lines.append(dict(name=name,parts=[line],index=i))
    result=dict(kind='ordered' if ordered else 'possible',lines=lines,total=len(items))
    if ordered:
        result['crossings']=[dict(name=roads[i][0]+' / '+roads[i+1][0],pt=p) for i,p in enumerate(joins) if p]
        # Never extrapolate along the first/last street past a known junction.
        if len(items)>=3 and len(lines)==len(items)-2:
            result['path']=lines[0]['parts'][0]+[p for x in lines[1:] for p in x['parts'][0][1:]]
            result['steps']=[x[0] for x in roads]
    return result

def itinerary(text,code="97105"):
    t=fold(text)
    if re.search(r"\b(?:suspendu|annule|reporte|abroge|interdit)(?:e|s|es)?\b.{0,50}\b(?:parcours|circuit|itineraire)\b",t):
        return {'kind':'hold'}
    if re.search(r"\b(?:propositions?|projets?|hypotheses?|previsionnel(?:le)?s?|provisoires?|envisage(?:e|s|es)?|sous reserve|a valider|non valide|possibles?|facultati(?:f|ve)s?|susceptibles?|potentiels?|eventuels?)\b",t) and not re.search(r'rues\s+susceptibles',t):
        return {'kind':'unclear'}
    possible=re.search(r'rues\s+susceptibles.{0,165}?:',t)
    ordered=re.search(r"\b(?:itineraire|parcours|circuit)\s*(?:(?:du |de la |de l')?(?:defile|marche|deboule|cortege|manifestation)\s*)?(?:est le suivant|suivant|(?:est |etant )?defini comme suit|comme suit)?\s*:",t)
    if possible and ordered:return {'kind':'unclear'}
    if ordered and re.search(r"\b(interdit|interdiction|impossible|modifie|susceptible|ferme|stationnement)\b",t[max(0,ordered.start()-55):ordered.start()]):
        return {'kind':'unclear'}
    mark=possible or ordered
    if not mark:return {'kind':'no_order'}
    t=t[:mark.end()]+t[mark.end():].replace('(en sens contraire de la circulation)','')
    body=re.split(r"\b(?:dispositions|interdiction|interdit|sauf|article|toutes les voies|la circulation|stationnement|les signaleurs|l'association|ne pourra|ne devra|il est interdit)\b|[>]",t[mark.end():],maxsplit=1)[0]
    if re.search(r"\b(?:eventuellement|envisage|susceptibles?|possibles?|facultatif|variante|ou bien|a confirmer|au choix)\b",body):return {'kind':'unclear'}
    body=re.sub(r"\b(?:depart|arrivee)\b\s*:?\s*(?:\d{1,2}\s*h(?:eures?)?\s*\d{0,2})?\s*:?"," ; ",body)
    body=re.sub(r"\s+[—–-]+\s+|[→•]|[—–]|(?:\s+puis\s+)"," ; ",body)
    body=re.sub(r'\s*\(en (?:contre sens|sens contraire) de la circulation\)','',body)
    body=re.split(r'\b(?:deviation|deviations|derivation|acces secours|axes rouges)\b',body,maxsplit=1)[0]
    body=re.sub(r'\(demi[- ]tour (?:au )?carrefour de dupre\)', '; Route de Dupré ;',body) if code=='97133' else body
    items=[s.strip(' .:-') for s in re.split('[,;]',body) if s.strip(' .:-')]
    if len(items)>180 or not items:return {'kind':'unclear'}
    geo=geometry(items,bool(ordered),code)
    if not geo['lines'] and not geo.get('crossings'):return {'kind':'unmapped'}
    return geo

def parse(text,events):
    t=fold(text)
    if 'voukoum' not in t or not re.search(r'basse\s*[- ]\s*terre',t):return {}
    block=re.split(r'\barticle\s*(?:[1li]\s*(?:er)?|er|premier)\s*[:.]?',t,maxsplit=1)
    if len(block)!=2:return {}
    first=re.split(r'\barticle\s*2\b',block[1],maxsplit=1)[0]
    head=first[:650]
    if 'voukoum' not in head:return {}
    if re.search(r"\b(non autorise|n'autorise pas|ne sont pas autorisees|n'est pas autorise)\b",head):return {}
    dates=set()
    for day,month,year in re.findall(r'\b(\d{1,2})(?:er)?\s+('+'|'.join(MONTHS)+r')\s+(20\d\d)\b',head):
        dates.add(date(int(year),MONTHS.index(month)+1,int(day)).isoformat())
    for day,month,year in re.findall(r'\b(\d{1,2})/(\d{1,2})/(20\d\d)\b',head):
        dates.add(date(int(year),int(month),int(day)).isoformat())
    if len(dates)!=1:return {}
    matches=[e['id'] for e in events if e['date'] in dates and e['org']=='Voukoum' and e['type']=='Déboulé']
    if len(matches)!=1:return {}
    if re.search(r"\b(?:annule(?:e|s|es)?|annulation|suspendu(?:e|s|es)?|suspension|abrogee?|reporte(?:e|s|es)?|rectificatif|modificatif|annulant|abrogeant)\b",t):
        return {'id':matches[0],'kind':'hold'}
    if not re.search(r'\bautorise\b',head) or not re.search(r'\b(?:deboule|defile|vide|vid|konvwa|carnaval|cortege|parade)\b',head):return {}
    return {'id':matches[0],**itinerary(first)}


def index_links(soup,base,year):
    from urllib.parse import urljoin
    links=set()
    for tag in soup.select('a[href]'):
        url=urljoin(base,tag['href'])
        p=urlparse(url)
        if p.scheme!='https' or p.netloc!=HOST or not p.path.lower().endswith('.pdf'):continue
        label=fold(tag.parent.get_text(' ',strip=True)[:300]+' '+unquote(p.path))
        if not re.search(r'\bvoukoum\b',label) or not re.search(r'\b'+str(year)+r'\b',label):continue
        if re.search(r'boissons|buvette|redevance',label) and not re.search(r'circulation|parcours|itineraire',label):continue
        links.add(url)
    return sorted(links)

def fetch_pdf(url):
    import requests
    with requests.get(url,timeout=(6,15),stream=True,allow_redirects=False) as response:
        if response.status_code!=200:raise ValueError('réponse PDF')
        body=bytearray()
        for block in response.iter_content(65536):
            body.extend(block)
            if len(body)>7000000:raise ValueError('volume PDF')
    return bytes(body)

def scan(soup,base,events,old,year,fetch=fetch_pdf,*,links=None,parser=parse,signature=None,deadline=None):
    if soup is None:return {'status':'offline','byEvent':{}}
    if links is None:links=index_links(soup,base,year)
    signature=signature or hashlib.sha256(Path(__file__).read_bytes()+(ROOT/'voirie-bt.json').read_bytes()+
        json.dumps(events,sort_keys=True).encode()).hexdigest()
    cached=old.get('docs',{}) if old.get('signature')==signature else {}
    docs={}; grouped=defaultdict(list);errors=[]
    import time
    until=deadline or time.monotonic()+360
    for url in links:
        try:
            if time.monotonic()>until:raise TimeoutError()
            raw=fetch(url)
            key=hashlib.sha256(raw).hexdigest()
            if cached.get(url,{}).get('hash')==key:
                items=[old['byEvent'][ref] for ref in cached[url]['ids']]
            else:
                cmd=[sys.executable,'-I',str(Path(__file__).resolve())]
                text=subprocess.run(cmd,input=raw,capture_output=True,timeout=100,check=True).stdout.decode('utf8')
                record=parser(text,events)
                items=record if isinstance(record,list) else [record] if record else []
            docs[url]={'hash':key,'ids':[item['id'] for item in items]}
            for item in items:grouped[item['id']].append((url,item))
        except Exception as exc:
            print('Arrêté non exploitable',type(exc).__name__)
            errors.append(url)
    by_event={}
    for event,rows in grouped.items():
        unique={docs[u]['hash'] for u,r in rows if u in docs}
        url,record=rows[-1]
        if len(unique)!=1 or errors or any(u not in docs for u,_ in rows):
            record={'kind':'unclear','id':event}
            for u,_ in rows:docs.pop(u,None)
        by_event[event]={**record,'url':url}
    return dict(status='incomplete' if errors else 'ok',signature=signature,docs=docs,errors=errors,byEvent=by_event)


if __name__=='__main__':
    # Isolate native PDF rendering and OCR from the feed writer.
    sys.stdout.buffer.write(read_pdf(sys.stdin.buffer.read(7000001)).encode('utf8'))
