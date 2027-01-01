"""Collecte des publications communales et rattachement des cortèges."""
import concurrent.futures, datetime, hashlib, json, re, time
from pathlib import Path
from urllib.parse import urlparse,urljoin,unquote,urldefrag
import requests
from bs4 import BeautifulSoup
import arretes as ar

ROOT=Path(__file__).parent
CARN=re.compile(r'carnav|kannaval|deboul|dboul|defil|dfil|parade|masan?blaj|masamblaj|vaval|mi[- ]?careme|konvwa|gwoup a po|vide (?:wouj|nwe)|mas a |mas an |mas a$')
ACT=re.compile(r'arrete|arret municipal|actes? (?:administratif|reglementaire)|recueil|affichage legal|publications? legales?')
def norm(text):
    return ' '.join(re.findall('[a-z0-9]+',ar.fold(unquote(text))))
def read(name):
    return json.loads((ROOT/name).read_text('utf8'))

def dates(text,year):
    found=set()
    for d,m,y in re.findall(r'\b(\d{1,2})(?:er)?\s+('+'|'.join(ar.MONTHS)+r')\s+(20\d\d)\b',text):
        try:found.add(datetime.date(int(y),ar.MONTHS.index(m)+1,int(d)).isoformat())
        except ValueError:pass
    for d,m,y in re.findall(r'\b(\d{1,2})[/.-](\d{1,2})[/.-](20\d\d)\b',text):
        try:found.add(datetime.date(int(y),int(m),int(d)).isoformat())
        except ValueError:pass
    return {d for d in found if d.startswith(str(year)+'-')}

def shared_route(first,heading,events,code,town,year,mentioned,groups):
    # Plusieurs dates seulement si le corps répète chacune avec sa propre plage
    # horaire et annonce explicitement un itinéraire commun à ces défilés.
    parts=re.split(r'\b(?:itineraire|parcours) (?:commun )?des defiles\s*:',first)
    if len(parts)!=2:return {}
    agenda,body=parts
    if not re.search(r'autorise[es]* a organiser les defiles',agenda):return {}
    if re.search(r"n'est pas autorise|non autorise|en lieu et place|a la place de|au lieu de|\bou\b|\bau choix\b",agenda):return {}
    if re.search(r'\b(?:annul\w*|report\w*|suspend\w*|sauf|sans|excepte|hors|interdit\w*|remplace\w*|modificatif)\b',heading+' '+first):return {}
    ids=set(mentioned(norm(agenda)))
    if len(ids)!=1:return {}
    gid=next(iter(ids))
    days=dates(agenda,year)
    if len(days)<2 or days!=dates(heading,year):return {}
    blocks=agenda.split(';')
    windows={}
    for block in blocks:
        when=dates(block,year)
        if not when:continue
        match=re.search(r'\bde (\d{1,2})\s*h\s*(\d\d) a (\d{1,2})\s*h\s*(\d\d)',block)
        if not match or len(when)!=1:return {}
        day=next(iter(when))
        if day in windows:return {}
        h,m,end,em=map(int,match.groups())
        if h>23 or end>23 or max(m,em)>59:return {}
        windows[day]=(f'{h}h{m:02}',f'{end}h{em:02}')
    if set(windows)!=days:return {}
    geometry=ar.itinerary('parcours : '+body,code)
    if geometry.get('kind')!='ordered':return {}
    start=re.search(r'depart prevu\s*:\s*(\d{1,2})\s*h\s*(\d\d)',body)
    out=[]
    for day,(hour,end) in windows.items():
        local=[e for e in events if e['date']==day and e['city']==town['city'] and e['type'] in ('Parade','Déboulé')]
        hit=[e for e in local if set(e['participants'])=={gid}]
        if len(hit)>1 or (local and not hit):continue
        key=hit[0]['id'] if hit else 'arr-'+code+'-'+day+'-'+gid
        record=dict(id=key,**geometry)
        if not hit:
            note='Créneau autorisé de '+hour+' à '+end+'.'
            if start and hour!=str(int(start[1]))+'h'+start[2]:
                note+=' Le descriptif commun annonce un départ à '+str(int(start[1]))+'h'+start[2]+'. Heure de départ à confirmer.'
            record['event']=dict(id=key,date=day,city=town['city'],org=groups[gid],groups=[gid],type='Déboulé',
                title='Défilé de '+groups[gid],place='',time=hour,theme='',note=note,window=True,refs=['trace'+key])
        out.append(record)
    return out

def identify(text,events,code,town,year,mentioned,groups):
    t=ar.fold(text)
    label=norm(t)
    if not CARN.search(label) or not re.search(r'\barrete\b|\bpolice municipale\b',label):return {}
    city=norm(town['name'])
    if not re.search(r'\b'+re.escape(city)+r'\b',label):return {}
    article=re.split(r'\barticle\s*(?:[1li]\s*(?:er)?|er|premier)\b',t,maxsplit=1)
    if len(article)!=2:return {}
    first=re.split(r'\barticle\s*2\b',article[1],maxsplit=1)[0]
    heading=article[0][:680]
    subject=heading+' '+first[:900]
    if re.search(r'\b(?:sans|sauf|absen[tc]\w*|hors|excepte|ne participera pas|annule et remplace|en lieu et place|a la place de|au lieu de|remplace(?:ment)?|substitu\w+)\b',subject):return {}
    months='(?:'+'|'.join(ar.MONTHS)+')'
    if re.search(r'\b\d{1,2}(?:er)?(?:\s+'+months+r')?\s*(?:,|et|au|ou|a|/|-)\s*(?:le\s+)?(?:(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s+)?\d{1,2}(?:er)?\s+'+months+r'\b',subject):return {}
    if not CARN.search(norm(heading+' '+first[:800])):return {}
    if re.search(r'boissons|bouteilles|vente ambulante|verre|debit temporaire',heading) and not re.search('circulation|itineraire|parcours',heading):return {}
    if re.search(r"\bn'est pas autorise|\bnon autorise|n'autorise pas",first):return {}
    days=dates(first[:850],year) or dates(heading,year)
    if len(days)>1:return shared_route(first,heading,events,code,town,year,mentioned,groups)
    if len(days)!=1:return {}
    day=next(iter(days))
    # Les arrêtés d'une édition antérieure peuvent rappeler des décisions d'une autre année.
    if re.search(r'\b20(?!'+str(year)[2:]+r')\d\d\b',first[:500]) and not dates(first[:500],year):return {}
    context=norm(heading+' '+first[:900])
    explicit=set(mentioned(context))
    if len(dates(subject,year))>1:return {}
    local=[e for e in events if e['date']==day and e['city']==town['city'] and e['type'] in ('Déboulé','Parade')]
    named=[e for e in local if set(e['participants']) & explicit]
    title=[e for e in local if len(norm(e['title']))>=7 and (' '+norm(e['title'])+' ') in (' '+context+' ')]
    hit=title or named
    if len(hit)>1:return {}
    if hit and explicit and set(hit[0]['participants']) and not set(hit[0]['participants']) & explicit:return {}
    if len(hit)==1 and explicit and len(set(hit[0]['participants'])-explicit)>0:
        return {}
    if not hit and (local or len(explicit)!=1 or not re.search(r'\b(?:autorise|organise)\b',norm(first))):return {}
    if not hit and not re.search(r'\b(?:deboule|defile|parade|konvwa|vide)\b',norm(first)):return {}
    if hit:
        key=hit[0]['id']
    else:
        gid=next(iter(explicit))
        key='arr-'+code+'-'+day+'-'+gid
    common=dict(id=key)
    if re.search(r'\b(?:annule(?:e|s|es)?|annulation|suspendu(?:e|s|es)?|suspension|abrogee?|reporte(?:e|s|es)?|rectificatif|modificatif|annulant|abrogeant)\b',heading+' '+first):
        return {**common,'kind':'hold'} if hit else {}
    if not hit:
        common['event']=dict(id=key,date=day,city=town['city'],org=groups[gid],groups=[gid],type='Déboulé',
            title='Cortège de '+groups[gid],place='',time='',theme='',note='Sortie mentionnée dans un arrêté municipal. Horaire à confirmer.',refs=['trace'+key])
    elif explicit and title:
        common['confirmed']=sorted(explicit & set(hit[0]['participants']))
    # Les trames municipales indiquent parfois l'itinéraire à l'article 3, après les restrictions.
    if code=='97105' and 'voukoum' in explicit:
        original=ar.parse(text,events)
        if original.get('id')==key and original.get('kind')!='no_order':return original
    clauses=re.split(r'\barticle\s*\d+\s*[:.\-]?',article[1])
    parts=[]
    for clause in clauses:
        if not re.search(r'\b(?:parcours|circuit|itineraire|rues susceptibles)\b',clause):continue
        if re.search(r'\b(?:itineraire|circuit|parcours) (?:de |des |de la )?(?:deviation|delestage|secours|bus|navette|automobiliste)',clause):
            continue
        piece=ar.itinerary(clause,code)
        if piece['kind']!='no_order':parts.append(piece)
    if len(parts)>1:return {**common,'kind':'unclear'}
    if not parts and (not hit or not re.search(r'circulation|itineraire|parcours|circuit|deboule|parade',context)):return {}
    return {**common,**(parts[0] if parts else {'kind':'no_order'})}

def allowed(u,hosts):
    p=urlparse(u)
    return p.scheme=='https' and p.netloc in hosts and not p.username and not p.fragment

def retrieve(url,hosts,limit=7_000_000):
    for _ in range(4):
        if not allowed(url,hosts):raise ValueError('hôte')
        with requests.get(url,timeout=(5,12),allow_redirects=False,stream=True,
                          headers={'User-Agent':'Mozilla/5.0 (compatible; Kannaval971/3.0; +https://moipastoi971.github.io/kannaval-971/)'}) as r:
            if r.is_redirect:
                url=urljoin(url,r.headers['Location']);continue
            if r.status_code!=200:raise ValueError('HTTP')
            buf=bytearray()
            for chunk in r.iter_content(65536):
                buf.extend(chunk)
                if len(buf)>limit:raise ValueError('taille')
            return url,bytes(buf)
    raise ValueError('redirection')

def discover(cfg,year,mentioned,deadline):
    seeds=cfg['urls']
    hosts={urlparse(u).netloc for u in seeds}
    allowed_hosts=hosts|set(cfg.get('files',[]))
    queue=[(u,False,0) for u in seeds]
    visited=set();docs=set();ok=[];failed=[];acts=False
    while queue and len(visited)<len(seeds)+5 and time.monotonic()<deadline:
        url,context,depth=queue.pop(0)
        if url in visited:continue
        visited.add(url)
        try:
            actual,raw=retrieve(url,allowed_hosts)
            if raw[:4]==b'%PDF':
                docs.add(url);ok.append(url);continue
            soup=BeautifulSoup(raw,'html.parser')
            if len(soup.get_text(strip=True))<60 or re.search('captcha|just a moment|login|access denied|attention required|404|domain for sale|verification|vérification|checking your browser',str(soup.title),re.I):raise ValueError('index')
            if depth==0:ok.append(url)
            acts=acts or bool(ACT.search(norm(str(soup.title)+' '+urlparse(actual).path)))
            root=urljoin(actual,soup.base['href']) if soup.base and soup.base.has_attr('href') else actual
            for tag in soup.select('a[href],iframe[src]'):
                try:
                    href=tag.get('href') or tag.get('src')
                    if not href or href.startswith('#'):continue
                    if href.startswith(('IMG/','actualites/','la-mairie/','explorer/')):href='/'+href
                    dest=urldefrag(urljoin(root,href))[0]
                    if not allowed(dest,allowed_hosts):continue
                except ValueError:continue
                path=urlparse(dest).path
                title=tag.get_text(' ',strip=True)+' '+tag.get('title','')
                brief=norm(title+' '+path.split('/')[-1])
                desc=norm(tag.parent.get_text(' ',strip=True)[:360]) if len(tag.parent.find_all('a',limit=2))==1 else ''
                label=brief+' '+desc
                if re.search(r'\b20(?:1\d|2[0-5])\b',brief) and str(year) not in label:continue
                if re.search(r'\b2026\b',brief) and str(year) not in label and re.search(r'\b(?:janvier|fevrier|mars|avril)\b|(?:^|/)2026/0[1-4]/',ar.fold(dest+' '+brief)):continue
                if str(year) not in label and re.search(r'/2026/(?:0[1-9]|10)/|[?&]annee=2026',dest):continue
                if re.search(r'boissons?|foire culinaire|karaok|buvette|redevance',label) and not CARN.search(brief):continue
                relevant=bool(CARN.search(label) or (ACT.search(label) and list(mentioned(label))))
                if re.search(r'\.pdf$|/download/|/telecharger/|[?&](?:format|type)=pdf',dest,re.I):
                    if relevant or context or (ACT.search(label) and str(year) in label and re.search(r'circulation|stationnement',label)):
                        docs.add(dest)
                    continue
                if depth<2 and dest not in visited and (relevant or (depth==0 and ACT.search(brief))) and not re.search(r'\.(?:png|jpe?g|gif|mp4|zip|webp)$',path,re.I):
                    if relevant and str(year) in label:queue.insert(0,(dest,relevant,depth+1))
                    else:queue.append((dest,relevant,depth+1))
        except Exception:
            failed.append(url)
    return dict(ok=ok,failed=len(failed),register=acts,links=sorted(docs,key=lambda d:(str(year) not in d,d))),allowed_hosts

def collect(events,previous,groups,mentioned,year=2027):
    config=read('communes.json')
    index={g['id']:g['name'] for g in groups}
    deadline=time.monotonic()+360
    signature=hashlib.sha256((ROOT/'arretes.py').read_bytes()+Path(__file__).read_bytes()+
        json.dumps([config,events,groups],sort_keys=True).encode()).hexdigest()
    def one(pair):
        code,cfg=pair
        found,hosts=discover(cfg,year,mentioned,deadline)
        if not cfg['urls']:status='missing'
        elif not found['ok']:status='offline'
        elif found['failed']:status='partial'
        else:status='ok'
        summary=dict(name=cfg['name'],city=cfg['city'],status=status,urls=found['ok'] or cfg['urls'],register=found['register'],pdf=len(found['links']))
        state=ar.scan(True,'',events,previous,year,links=found['links'],signature=signature,deadline=deadline,
                      fetch=lambda u:retrieve(u,hosts)[1],
                      parser=lambda text,ev:identify(text,ev,code,cfg,year,mentioned,index))
        if state['errors'] and found['ok']:summary['status']='partial'
        summary['read']=len(state['docs'])
        summary['matched']=len(state['byEvent'])
        print('Mairie',code,status,'PDF',summary['read'],'associés',summary['matched'],flush=True)
        return code,summary,state
    output=dict(signature=signature,status='ok',docs={},errors=[],byEvent={},towns={})
    with concurrent.futures.ThreadPoolExecutor(8) as pool:
        for code,summary,scan in pool.map(one,config.items()):
            output['towns'][code]=summary
            output['byEvent'].update(scan['byEvent'])
            output['docs'].update(scan['docs'])
            output['errors'].extend(scan['errors'])
    return output
