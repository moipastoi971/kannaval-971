import unittest
from unittest.mock import patch
import municipal as m, arretes as ar, veille as v

class Municipal(unittest.TestCase):
    def setUp(self):
        self.cfg=m.read('communes.json')
        self.groups={g['id']:g['name'] for g in v.groups}
        self.events=[dict(e,participants=sorted(v.participants(e))) for e in v.a['events']]
        self.begin="Ville de Sainte-Anne. Arrêté municipal. Parade carnavalesque Masanblaj. Article 1er : la ville organise la parade le 10 janvier 2027."
        self.route=" Article 3. Le parcours étant défini comme suit : Rue Babylas Jacobin - Rue Abbé Grégoire - Avenue du Général de Gaulle - Rue Lethière. Article 4. Déviation des voitures : rue de la République."
    def identify(self,s,code='97128'):
        return m.identify(s,self.events,code,self.cfg[code],2027,v.mentioned,self.groups)
    def test_communes(self):
        self.assertEqual(len(self.cfg),32)
        self.assertEqual(len(set(x['city'] for x in self.cfg.values())),32)
        for code,cfg in self.cfg.items():
            self.assertTrue(ar.streets(code),code)
            self.assertEqual(v.a['towns'][cfg['city']][0],cfg['name'])
        for group in v.groups:
            self.assertIn(group['id'],set(v.mentioned('groupe '+group['name'])))
    def test_sa(self):
        result=self.identify(self.begin+self.route)
        self.assertEqual(result['id'],'0110sa0')
        self.assertEqual(len(result['crossings']),3)
        self.assertEqual(len(result['lines']),2)
        self.assertNotIn('République',str(result))
        self.assertFalse(self.identify(self.begin+self.route,'97105'))
        self.assertFalse(self.identify(self.begin.replace('2027','2026')+self.route))
    def test_town_and_group(self):
        text="Ville de Basse-Terre. Arrêté municipal Article 1er : le groupe Voukoum est autorisé à organiser un déboulé le 3 janvier 2027. Parcours : Rue Arnaud Sylvie, Rue Léon Mathis, Rue du Père Labat, Rue des Corsaires"
        d=self.identify(text,'97105')
        self.assertEqual(d['id'],'vou0103')
        self.assertEqual(d['kind'],'ordered')
        self.assertFalse(self.identify(text.replace('Voukoum','Akiyo'),'97105'))
        self.assertFalse(self.identify(text.replace('le 3','le 3 janvier 2027 et le 5'),'97105'))
        self.assertEqual(self.identify(text.replace('Parcours','Sortie annulée. Parcours'),'97105')['kind'],'hold')
        fresh=self.identify(text.replace('Voukoum','Akiyo').replace('3 janvier','6 janvier'),'97105')
        self.assertEqual(fresh['event']['groups'],['akiyo'])
    def test_ambiguity(self):
        for phrase in ('sans Masanblaj','hors Masanblaj','Akiyo à la place de Voukoum','le 3 et le 6 janvier 2027','du 4 au 10 janvier 2027'):
            self.assertFalse(self.identify(self.begin+' '+phrase+self.route),phrase)
    def test_deviations(self):
        d=self.identify(self.begin+' Article 2. Circuit de déviation : Rue Babylas Jacobin - Rue Abbé Grégoire - Avenue du Général de Gaulle')
        self.assertEqual(d['kind'],'no_order')
    def test_shared_itinerary(self):
        dates='le 8 janvier 2027 de 20h00 à 23h00 ; le 7 février 2027 de 15h00 à 23h00'
        text='Arrêté de Vieux-Fort. Défilés de Sun Fly '+dates+'. Article 1 - Le groupe Sun Fly est autorisé à organiser les défilés carnavalesques '+dates+' ; Itinéraire des défilés : Départ prévu : 15h00 ; Rue Pierre Fidelin ; Rue Sylvain Janoë ; Rue Bruno Mercier ; Rue de la Rigolette'
        rows=self.identify(text,'97133')
        self.assertEqual(len(rows),2)
        self.assertIn('confirmer',rows[0]['event']['note'])
        self.assertEqual(rows[1]['event']['groups'],['sun-fly'])
        self.assertEqual(len(rows[0]['lines']),2)
        self.assertFalse(self.identify(text.replace('Itinéraire des défilés','Parcours'),'97133'))
        self.assertFalse(self.identify(text.replace('est autorisé',"n'est pas autorisé"),'97133'))
    def test_links(self):
        pages={'https://town.test/':'<h1>Arrêtés municipaux et actualités de la commune de Sainte-Anne</h1><a href="/news">Carnaval 2027</a>',
               'https://town.test/news':'<p>Informations relatives au parcours du carnaval du début de saison à Sainte-Anne</p><a href="IMG/pdf/3.pdf">Lire</a><a href="https://else.test/spam.pdf">Autre</a>'}
        with patch.object(m,'retrieve',lambda u,h:(u,pages[u].encode())):
            data,_=m.discover(dict(urls=['https://town.test/']),2027,v.mentioned,float('inf'))
        self.assertEqual(data['links'],['https://town.test/IMG/pdf/3.pdf'])
