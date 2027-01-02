"""Découverte de visuels sur des pages publiques légendées. Ajouts seulement."""
import hashlib
import io
import re
import time
import unicodedata
from concurrent.futures import ThreadPoolExecutor
from copy import deepcopy
from urllib.parse import urlparse, urljoin, unquote

import requests
from bs4 import BeautifulSoup
from PIL import Image, ImageStat

DIRECTORY = 'https://ekomoun.com/organisme-sitemap.xml'
ALBUM = 'https://tiracoon.fr/index.php?/category/carnaval-guadeloupe'
BOUTIQUE = 'https://www.laboutiqueducarnaval.com/'
EDITORS = {
    'www.kariculture.net': 'Kariculture', 'thelinkfwi.fr': 'The Link FWI',
    'www.lenordguadeloupe.com': 'Nord Grande-Terre',
    'www.villedugosier.fr': 'Ville du Gosier', 'www.karibinfo.com': 'Karib’Info',
    'www.laboutiqueducarnaval.com': 'La Boutique du Carnaval',
    'tiracoon.fr': 'Tiracoon', 'www.helloasso.com': 'HelloAsso',
    'ekomoun.com': 'Ékomoun', 'www.lesilesdeguadeloupe.com': 'Les Îles de Guadeloupe',
}
CDN = {'www.helloasso.com': 'cdn.helloasso.com',
       'www.lesilesdeguadeloupe.com': 'cdn.iris-etourism.io'}
# Variantes vérifiées, et non les surnoms de programmes ou d'autres branches.
SPELLINGS = {'bouyot-doree': ['Bouyot Doré'], 'guimbo-all-star': ['Guimbo All Stars'],
             'kalson-all-star': ['Kalson All Stars'], 'senat-all-star': ['Senat All Stars'],
             'golden-star-114': ['Golden Stars 114'], 'toumblack-tns': ['Toum Black'],
             'ka-mass-ka': ['Ka Mas Ka'], 'aqua-band-star': ['Aqua Band Stars']}
AMBIGUOUS = {'samba','explosion','waka','vibration','magistral','phoenix','imperial',
             'excellence','volcan','kiss','magma','vulcania','lyannaj','50-50','double-face'}
LIMIT = 6500000


def key(text):
    return re.sub('[^a-z0-9]', '', unicodedata.normalize('NFD', text.lower()))


def index(groups):
    names = {}
    for g in groups:
        for name in [g['name'], *SPELLINGS.get(g['id'], [])]:
            names.setdefault(key(name), set()).add(g['id'])
    return {name: next(iter(ids)) for name, ids in names.items() if name and len(ids) == 1}


def host(url):
    try:
        p = urlparse(url)
        if p.scheme == 'https' and p.netloc == p.hostname and not p.fragment and '\\' not in url:
            return p.hostname
    except ValueError:
        pass
    return ''


def read_public(url, image=False):
    if host(url) not in set(EDITORS) | set(CDN.values()):
        raise ValueError('hôte')
    with requests.get(url, timeout=(3, 6), stream=True, allow_redirects=False,
                      headers={'User-Agent':'Kannaval971/3.0 (+https://moipastoi971.github.io/kannaval-971/)'}) as r:
        expected = 'image/' if image else 'text/html'
        mime = r.headers.get('Content-Type','').lower()
        if r.status_code != 200 or not (mime.startswith(expected) or (url == DIRECTORY and 'xml' in mime)):
            raise ValueError('type ou redirection')
        buf = bytearray()
        for chunk in r.iter_content(65536):
            buf.extend(chunk)
            if len(buf) > (LIMIT if image else 2800000):
                raise ValueError('taille')
        return bytes(buf)


def identity(raw, kind):
    with Image.open(io.BytesIO(raw)) as im:
        w, h = im.size
        if im.format not in ('JPEG','WEBP','PNG') or w*h > 16000000 or getattr(im,'is_animated',False):
            raise ValueError('format')
        if kind == 'logo':
            if min(w,h) < 96 or not .55 <= w/h <= 1.85:
                raise ValueError('logo')
        elif min(w,h) < 270 or not .42 <= w/h <= 2.4:
            raise ValueError('photo')
        im.load()
        small = im.convert('RGB').resize((48,48))
        if max(ImageStat.Stat(small).stddev) < 12:
            raise ValueError('vide')
        return hashlib.sha256(small.tobytes()).hexdigest()


def match_label(text, names, groups):
    # La légende doit désigner ce seul groupe, sans rapprochement approximatif.
    line = re.split(r'\s+[–—-]\s+Photo\s*:', text.strip(), flags=re.I)[0].strip(' .')
    m = re.fullmatch(r'(?:le )?(?:groupe|gwoup)(?: à peau| à po)?\s*:?\s+(.+)',line,re.I)
    if not m:
        return
    name = m[1]
    gid = names.get(key(name))
    if gid and gid not in AMBIGUOUS:
        return gid
    for sep in (' de ', ' du ', ' des ', ' à '):
        left, _, town = name.rpartition(sep)
        gid = names.get(key(left))
        if gid and groups[gid]['city'] != 'Guadeloupe' and key(town) == key(re.sub('^(Le |La |Les )','',groups[gid]['city'])):
            return gid


def extract(url, soup, names, groups, trusted):
    domain = host(url)
    if domain not in EDITORS:
        return
    title = soup.title.get_text(' ',strip=True) if soup.title else ''
    def candidate(gid,kind,src,credit=None):
        target = urljoin(url,src.replace('http://','https://',1))
        # Une ancienne formation peut avoir porté le même nom.
        since = groups[gid].get('mediaSince')
        if since and kind == 'photo':
            years = [int(y) for y in re.findall(r'(?<!\d)(?:19|20)\d{2}(?!\d)', unquote(url+' '+target+' '+(credit or '')))]
            if not years or min(years) < since:
                return
        if host(target) not in {domain, CDN.get(domain)} or len(target)>800:
            return
        if re.search(r'default|placeholder|fallback|blank\.|tracking|pixel|no-image|avatar-default',target,re.I):
            return
        if kind=='photo' and re.search(r'logo|affiche|flyer|banner|banniere',target,re.I):
            return
        yield gid,kind,dict(url=target,source=url,credit=credit or EDITORS[domain])
    if domain == 'tiracoon.fr':
        img = soup.select_one('img#theMainImage[src][title]')
        year = re.search(r'/category/carnaval(20\d\d)-guadeloupe$',url)
        gid = names.get(key(title))
        if gid and year and img and '/Carnaval'+year[1]+'/' in img['src']:
            label = ' '.join(img['title'].split())
            m = re.fullmatch(r'(?:Le )?groupe (.+?) (?:de |du |des |d[’\'])(.+?)\.?',label,re.I)
            if m and names.get(key(m[1])) == gid:
                town = groups[gid]['city']
                if town=='Guadeloupe' and gid in AMBIGUOUS:
                    return
                if town!='Guadeloupe' and key(m[2]) != key(re.sub('^(Le |La |Les )','',town)):
                    return
                yield from candidate(gid,'photo',img['src'],'Tiracoon · Carnaval '+year[1])
        return
    if domain=='ekomoun.com' and soup.h1:
        gid=names.get(key(soup.h1.get_text(strip=True)))
        img=soup.select_one('img.eko-s16-hero-img[src][alt]')
        if gid and img and gid not in AMBIGUOUS and names.get(key(img['alt']))==gid and names.get(key(urlparse(url).path.strip('/').split('/')[-1]))==gid and 'logo' in img['src'].lower() and re.search(r'carnaval|gwoup a po',soup.get_text(' ',strip=True),re.I):
            yield from candidate(gid,'logo',img['src'])
        return
    if not re.search(r'carnaval|déboulé|parade|guadeloupe|gwoup a po|mardi gras|mi-carême|dimanche gras',title+' '+url+' '+soup.get_text(' ',strip=True)[:3500],re.I) and url not in trusted:
        return
    for img in soup.select('article img[src], main img[src], .feature_item_inner img[src], img[alt^="Logo"]'):
        alt = img.get('alt','').strip()
        logo = re.fullmatch(r"logo (?:de |du )(?:l[’']association |groupe )?(.+)",alt,re.I)
        if logo:
            gid = names.get(key(logo[1]))
            if gid and (trusted.get(url)==gid or (domain in ('www.villedugosier.fr','www.laboutiqueducarnaval.com','www.lesilesdeguadeloupe.com') and gid not in AMBIGUOUS and re.search('carnaval',title,re.I)) or (domain in ('www.helloasso.com','ekomoun.com') and soup.h1 and
                    names.get(key(soup.h1.get_text(strip=True)))==gid and gid not in AMBIGUOUS and
                    re.search(r'Guadeloupe|971\d\d|Gwadloup',soup.get_text(' ',strip=True),re.I))):
                yield from candidate(gid,'logo',img['src'])
            continue
        if domain=='www.laboutiqueducarnaval.com':
            card=img.find_parent(class_='feature_item_inner')
            gid=names.get(key(unquote(urlparse(img['src']).path.split('/')[-1].split('.')[0])))
            if card and gid and gid not in AMBIGUOUS and any(names.get(key(urlparse(a['href']).path))==gid for a in card.select('a[href]')):
                # Une vignette de répertoire sans mention « logo » n’est pas un logo.
                if re.search(r'\blogo\b',alt,re.I):
                    yield from candidate(gid,'logo',img['src'])
            continue
        fig = img.find_parent('figure') or img.find_parent(class_='wp-caption')
        caption = fig.select_one('figcaption,.wp-caption-text') if fig and len(fig.select('img'))==1 else None
        label = caption.get_text(' ',strip=True) if caption else alt
        gid = match_label(label,names,groups)
        if not gid or (alt and (match_label(alt,names,groups) or names.get(key(alt))) not in (None,gid)):
            continue
        if domain in ('www.kariculture.net','thelinkfwi.fr','www.karibinfo.com') and 'guadeloupe' not in (title+' '+url+' '+soup.get_text(' ',strip=True)[:1800]).lower():
            continue
        yield from candidate(gid,'photo',img['src'])


def collect(roster, base, previous, docs, urls, now, fetch=read_public, budget=100):
    groups={g['id']:g for g in roster}
    names=index(roster)
    trusted={url:g['id'] for g in roster for label,url in g['links'].items()
             if label in ('Site du groupe','HelloAsso') or url.startswith('https://www.helloasso.com/associations/')}
    auto=deepcopy(previous.get('items',{}))
    start=time.monotonic()
    report={'at':now,'groups':len(groups),'pages':0,'unavailable':0,'rejected':0,'added':0,'items':auto}
    seen=set()
    used=set()
    def photos(obj):
        return [v for v in [obj.get('cover'),*obj.get('photos',[])] if v and v.get('type')!='Bannière']
    for catalog in (base,auto):
        for obj in catalog.values():
            for it in [obj.get('logo'),obj.get('avatar'),obj.get('cover'),*obj.get('photos',[])]:
                if it:
                    used.add(it['url'])
                    if it.get('fingerprint'):seen.add(it['fingerprint'])
    def needs(gid,kind):
        known=base.get(gid,{})
        found=auto.get(gid,{})
        if kind=='logo':
            return not known.get('logo') and not found.get('logo')
        return gid!='voukoum' and len(photos(known))+len(photos(found))<3
    pages={}
    feeds=[]
    for k,doc in docs.items():
        if not doc or doc[2] is None:continue
        source=urls[k]
        if k.endswith('Rss'):
            for item in doc[2].findall('.//{*}item'):
                u=item.findtext('{*}link','').strip()
                if host(u) in EDITORS and re.search('carnaval|parade|défilé|déboulé|mas |vaval',item.findtext('{*}title',''),re.I):
                    feeds.append(u)
        elif host(source) in EDITORS and hasattr(doc[2],'select'):
            pages[source]=doc[2]
    def batch(links,images=False):
        def load(u):
            if time.monotonic()-start>=budget:return u,None
            try:
                raw=fetch(u,images)
                if u==DIRECTORY:
                    return u,re.findall(r'<loc>(https://ekomoun\.com/organisme/[a-z0-9-]+/)</loc>',raw.decode('utf8'))
                return u,raw if images else BeautifulSoup(raw,'html.parser')
            except Exception:
                return u,None
        with ThreadPoolExecutor(4) as pool:
            for u,val in pool.map(load,dict.fromkeys(links)):
                if val is None:report['unavailable']+=1
                else:yield u,val
    home=[ALBUM]+[BOUTIQUE+t+'/' for t in ('caisse-claire','mas','gwoup-a-po','synthe','traditionnel')]
    pages.update(batch([u for u in home+feeds[:16] if u not in pages]))
    albums=[]
    for a in pages.get(ALBUM,BeautifulSoup('','html.parser')).select('a[href]'):
        u=urljoin(ALBUM,a['href'])
        if re.fullmatch(r'https://tiracoon\.fr/index\.php\?/category/carnaval20\d\d-guadeloupe',u):albums.append(u)
    albums=sorted(set(albums),reverse=True)[:6]
    pages.update(batch(albums))
    choices={}
    for u,soup in list(pages.items()):
        if u not in albums:continue
        for img in soup.select('#thumbnails li a[href] img[alt]'):
            gid=names.get(key(img['alt']))
            ref=urljoin(u,img.parent['href'])
            if gid and needs(gid,'photo') and re.fullmatch(r'https://tiracoon\.fr/picture\.php\?/\d+/category/carnaval20\d\d-guadeloupe',ref):
                if not any(x.get('source','').split('/category/')[0]==ref.split('/category/')[0] for x in photos(base.get(gid,{}))+photos(auto.get(gid,{}))):
                    choices.setdefault(gid,[]).append(ref)
    # Une photo par groupe et par passage. Les échecs ne bloquent pas les suivantes.
    slot=int(time.time()//14400)
    more=[v[slot%len(v)] for v in choices.values()]
    for u,soup in list(pages.items()):
        if host(u) not in EDITORS:continue
        for a in soup.select('a[href^="https://www.helloasso.com/associations/"],a[href^="https://ekomoun.com/organisme/"]'):
            ref=a['href'].rstrip('/')
            gid=names.get(key(ref.split('/')[-1]))
            if gid and needs(gid,'logo') and ref not in pages and ref not in more:more.append(ref)
    for _,directory in batch([DIRECTORY]):
        for ref in directory:
            gid=names.get(key(ref.rstrip('/').split('/')[-1]))
            if gid and needs(gid,'logo') and ref not in pages:more.append(ref)
    pages.update(batch(more[:42]))
    if not pages:
        return {**previous,'stale':True}
    report['pages']=len(pages)
    candidates={}
    for url,soup in pages.items():
        for gid,kind,asset in extract(url,soup,names,groups,trusted):
            if needs(gid,kind) and asset['url'] not in used:
                candidates.setdefault(asset['url'],{})[(gid,kind)]=asset
    unique={u:next(iter(d.items())) for u,d in candidates.items() if len(d)==1}
    validated={}
    for u,raw in batch(list(unique)[:36],True):
        (gid,kind),asset=unique[u]
        try:fp=identity(raw,kind)
        except Exception:
            report['rejected']+=1
            continue
        validated.setdefault(fp,{})[(gid,kind)]=asset
    admitted=set()
    for fp,entries in validated.items():
        if fp in seen or len(entries)!=1:
            report['rejected']+=1
            continue
        (gid,kind),asset=next(iter(entries.items()))
        if (gid,kind) in admitted:continue
        admitted.add((gid,kind));seen.add(fp)
        obj=auto.setdefault(gid,{})
        asset.update(fingerprint=fp,at=now)
        if kind=='logo':obj['logo']=asset
        else:
            asset.update(type='Photo',alt=groups[gid]['name']+' · '+asset['credit'])
            obj.setdefault('photos',[]).append(asset)
        report['added']+=1
    return report
