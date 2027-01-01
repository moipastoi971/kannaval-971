import unittest
from bs4 import BeautifulSoup
import arretes as ar

class TestArretes(unittest.TestCase):
    def setUp(self):
        self.events=[dict(id='demo',org='Voukoum',date='2027-01-03',type='Déboulé')]
        self.head="Ville de Basse-Terre ARTICLE 1er : Autorise l'association Voukoum à organiser un déboulé le 3 janvier 2027. "
        self.streets="Rue Arnaud Sylvie, Rue Léon Mathis, Rue du Père Labat, Rue des Corsaires, Rue du Cours Nolivos"
    def test_route(self):
        d=ar.parse(self.head+'Itinéraire du défilé : '+self.streets,self.events)
        self.assertEqual(len(d['crossings']),4)
        self.assertEqual(len(d['lines']),3)
        self.assertEqual(d['path'][0],d['crossings'][0]['pt'])
        self.assertEqual(d['path'][-1],d['crossings'][-1]['pt'])
        self.assertTrue(all(u!=v for u,v in zip(d['path'],d['path'][1:])))
    def test_restrictions(self):
        d=ar.parse(self.head+'Interdiction de circuler rue de Sonis. Rues susceptibles d’être empruntées : '+self.streets+' DISPOSITIONS PARTICULIÈRES : Rue Ali Tur',self.events)
        self.assertEqual(d['kind'],'possible')
        self.assertNotIn('path',d)
        self.assertEqual(len(d['lines']),5)
        self.assertEqual(ar.parse(self.head+'Interdiction : '+self.streets,self.events)['kind'],'no_order')
    def test_other(self):
        for source,target in [('2027','2026'),('Voukoum','Autre'),('3 janvier','4 janvier')]:
            self.assertFalse(ar.parse(self.head.replace(source,target),self.events))
        self.assertEqual(ar.parse(self.head+'Arrêté annulé',self.events)['kind'],'hold')
        self.assertFalse(ar.parse(self.head,self.events*2))
    def test_uncertain(self):
        for phrase in ('Parcours : rues possibles : ', 'Proposition de parcours : ', 'Sortie suspendue. Parcours : ', 'Parcours à valider : ', 'Itinéraire provisoire : '):
            d=ar.parse(self.head+phrase+self.streets,self.events)
            self.assertIn(d['kind'],('hold','unclear'),phrase)
            self.assertNotIn('path',d)
    def test_missing(self):
        d=ar.itinerary('Circuit : Rue Ali Tur, Rue inconnue, Rue du Père Labat, Rue des Corsaires')
        self.assertNotIn('path',d)
        self.assertFalse(d['lines'])
    def test_sources(self):
        base='https://www.ville-basseterre.fr/'
        doc=BeautifulSoup('<a href="/voukoum2027.pdf">Voukoum 2027</a><a href="https://example.net/voukoum-2027.pdf">Autre</a>','html.parser')
        self.assertEqual(ar.index_links(doc,base,2027),[base+'voukoum2027.pdf'])
        self.assertFalse(ar.scan(None,base,self.events,{},2027)['byEvent'])
    def test_ocr(self):
        import io,os
        from PIL import Image,ImageDraw,ImageFont
        font=ImageFont.truetype('DejaVuSans.ttf' if os.name!='nt' else 'arial.ttf',34)
        image=Image.new('RGB',(1400,950),'white')
        ImageDraw.Draw(image).multiline_text((70,110),self.head.replace('Autorise','\nAutorise')+'\nParcours : '+self.streets.replace('Rue du Père','\nRue du Père')+'\nDispositions particulières',fill='black',font=font,spacing=18)
        stream=io.BytesIO()
        image.save(stream,'PDF',resolution=160)
        base='https://www.ville-basseterre.fr/'
        doc=BeautifulSoup('<a href="/voukoum-2027.pdf">Voukoum 2027</a>','html.parser')
        def check(old,raw):
            return ar.scan(doc,base,self.events,old,2027,fetch=lambda url:raw)
        first=check({},stream.getvalue())
        self.assertEqual(first['status'],'ok')
        self.assertEqual(check(first,stream.getvalue()),first)
        self.assertFalse(check(first,b'bad')['byEvent'])
        data=first['byEvent']['demo']
        self.assertEqual(data.get('kind'),'ordered')
        self.assertIn('path',data)
