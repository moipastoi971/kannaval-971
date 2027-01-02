import io
import unittest
from PIL import Image
from bs4 import BeautifulSoup
import medias as m


def photo():
    im=Image.new('RGB',(480,320),'navy')
    im.paste('orange',(0,0,240,320))
    buf=io.BytesIO()
    im.save(buf,'PNG')
    return buf.getvalue()


class MediaTests(unittest.TestCase):
    def setUp(self):
        self.groups=[dict(id='vibration',name='Vibration',city='Sainte-Rose',links={}),
                     dict(id='mas-2-0',name='Mas 2.0',city='Les Abymes',links={}),
                     dict(id='waka',name='Waka',city='Basse-Terre',links={})]
        self.page='https://www.kariculture.net/carnaval-de-guadeloupe/'
        self.asset='https://www.kariculture.net/archive.jpg'

    def run_scan(self,html='',sources=None,old=None,base=None):
        def fake(u,image=False):
            if u in (sources or {}):return sources[u]
            if u==self.asset:return photo()
            raise ValueError()
        docs={'page':(None,None,BeautifulSoup(html,'html.parser'))} if html else {}
        return m.collect(self.groups,base or {},old or {},docs,{'page':self.page},'today',fetch=fake)

    def test_exact_caption_and_idempotence(self):
        h='<article><figure><img src="/archive.jpg"><figcaption>Groupe « Mas 2.0 »</figcaption></figure></article>'
        out=self.run_scan(h)
        self.assertEqual(out['items']['mas-2-0']['photos'][0]['source'],self.page)
        self.assertEqual(self.run_scan(h,old=out)['added'],0)
        self.assertTrue(self.run_scan(old=out)['stale'])
        self.assertEqual(self.run_scan(old=out)['items'],out['items'])

    def test_reject_ambiguous_names_and_untrusted_urls(self):
        for label in ('Groupe Waka','Groupe Waka Chiré Band','Groupe Vibration de Baillif',
                      'Groupe Mas 2.0 et Vibration','Groupe Mas 2.0 invité','Mas 2.0'):
            self.assertEqual(self.run_scan(f'<article><img src="/archive.jpg" alt="{label}"></article>')['added'],0)
        for u in ('https://localhost/a','https://www.kariculture.net.evil.example/a','https://foo@www.kariculture.net/a'):
            self.assertNotIn(m.host(u),m.EDITORS)

    def test_ambiguous_requires_matching_city(self):
        self.assertEqual(self.run_scan('<article><img alt="Groupe Vibration de Sainte-Rose" src="/archive.jpg"></article>')['added'],1)

    def test_duplicate_pixels_or_disagreement(self):
        h='<article><img alt="Groupe Mas 2.0" src="/archive.jpg"><img alt="Groupe Vibration de Sainte-Rose" src="/b.jpg"></article>'
        self.assertEqual(self.run_scan(h,{'https://www.kariculture.net/b.jpg':photo()})['added'],0)
        self.assertEqual(self.run_scan(h.replace('b.jpg','archive.jpg'))['added'],0)

    def test_bad_image(self):
        h='<article><img alt="Groupe Mas 2.0" src="/archive.jpg"></article>'
        self.assertEqual(self.run_scan(h,{self.asset:b'<html>connexion</html>'})['rejected'],1)
        self.assertEqual(self.run_scan(h.replace('archive','placeholder'))['added'],0)

    def test_verified_logo_directory_and_manual_priority(self):
        url='https://ekomoun.com/organisme/mas-2-0/'
        image='https://ekomoun.com/site/mas-2-0-logo.jpg'
        responses={m.DIRECTORY:('<loc>'+url+'</loc>').encode(),
                   url:b'<h1>Mas 2.0</h1>Carnaval<img class="eko-s16-hero-img" alt="Mas 2.0" src="/site/mas-2-0-logo.jpg">',
                   image:photo()}
        a=self.run_scan(sources=responses)
        self.assertEqual(a['items']['mas-2-0']['logo']['url'],image)
        self.assertNotIn('mas-2-0',self.run_scan('<main/>',responses,base={'mas-2-0':{'logo':{'url':'manual'}}})['items'])
        responses[url]=responses[url].replace(b'Mas 2.0',b'Mas inconnu')
        self.assertEqual(self.run_scan(sources=responses)['added'],0)

    def test_archive_title_and_town(self):
        cat='https://tiracoon.fr/index.php?/category/carnaval2013-guadeloupe'
        url='https://tiracoon.fr/picture.php?/3615/category/carnaval2013-guadeloupe'
        src='https://tiracoon.fr/Carnaval2013/photo.jpg'
        docs={m.ALBUM:f'<a href="{cat}">2013</a>',cat:f'<ul id="thumbnails"><li><a href="{url}"><img alt="Vibration"></a></li></ul>',
              url:f'<title>Vibration</title><img id="theMainImage" title="Le groupe Vibration de Sainte-Rose." src="{src}">',src:photo()}
        self.assertEqual(self.run_scan(sources=docs)['added'],1)
        self.groups[0]['mediaSince']=2023
        self.assertEqual(self.run_scan(sources=docs)['added'],0)
        self.groups[0]['mediaSince']=2013
        self.assertEqual(self.run_scan(sources=docs)['added'],1)
        docs[url]=docs[url].replace('Sainte-Rose','Petit-Bourg')
        self.assertEqual(self.run_scan(sources=docs)['added'],0)
