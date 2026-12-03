# Parcours du chat sur l'app construite (faux moteur) : ouvre le panneau, envoie, joint une image, annule.
# Usage : python scripts/captures/chat_parcours.py http://localhost:4626 data/private/captures-chat
import sys, time, base64
from pathlib import Path
from playwright.sync_api import sync_playwright
BASE = sys.argv[1]; OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')

def debord(pg):
    return pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    for w, h in [(320, 640), (360, 740), (1440, 900)]:
        for theme in ['dark', 'light']:
            tag = f'{w}-{theme}'
            pg = b.new_page(viewport={'width': w, 'height': h})
            pg.goto(f'{BASE}/maquette/?theme={theme}#/', wait_until='networkidle'); time.sleep(1.5)
            pg.screenshot(path=str(OUT / f'tete-{tag}.png'), clip={'x': 0, 'y': 0, 'width': w, 'height': 130})
            print(tag, 'débordement page', debord(pg))
            pg.get_by_role('button', name='Demander').click(); time.sleep(0.6)
            pg.screenshot(path=str(OUT / f'ouvert-{tag}.png'))
            pg.click('#chat-signe'); pg.fill('#chat-nom', 'Paul E2E'); pg.press('#chat-nom', 'Enter')
            pg.fill('#chat-texte', 'Bonjour')
            pg.click('#chat-envoyer'); pg.wait_for_selector('.cg-msg--site >> text=Bonjour, je suis', timeout=15000); time.sleep(0.3)
            pg.fill('#chat-texte', 'ajoute Marie Test')
            pg.click('#chat-envoyer'); pg.wait_for_selector('.cg-modif', timeout=15000); time.sleep(0.6)
            pg.screenshot(path=str(OUT / f'modif-{tag}.png'))
            pg.click('.cg-modif [data-annuler]'); pg.wait_for_selector('.cg-modif[data-etat="inactif"], .cg-modif[data-etat="bloque"]', timeout=15000); time.sleep(0.4)
            pg.screenshot(path=str(OUT / f'annule-{tag}.png'))
            pg.click('#chat-joindre'); time.sleep(0.25)
            pg.screenshot(path=str(OUT / f'menu-{tag}.png'))
            pg.keyboard.press('Escape')
            pg.set_input_files('#chat-fichiers', files=[{'name': 'mariage-1952.png', 'mimeType': 'image/png', 'buffer': PNG}])
            pg.wait_for_selector('.cg-msg--note', timeout=15000); time.sleep(0.4)
            pg.screenshot(path=str(OUT / f'joint-{tag}.png'))
            pg.fill('#chat-texte', 'C’est le mariage de mes grands-parents')
            pg.click('#chat-envoyer'); time.sleep(1.5)
            pg.screenshot(path=str(OUT / f'joint-envoye-{tag}.png'))
            print(tag, 'débordement panneau', pg.evaluate("(() => { const c = document.getElementById('chat'); return [...c.querySelectorAll('*')].filter(n => n.getBoundingClientRect().right > innerWidth + 1).map(n => n.className).slice(0,5); })()"))
            pg.close()
    b.close()

# états d'erreur : flux coupé, chat pas encore branché (réponses simulées côté navigateur)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    for w, h in [(360, 740), (1440, 900)]:
        pg = b.new_page(viewport={'width': w, 'height': h})
        pg.goto(f'{BASE}/maquette/?theme=dark#/', wait_until='networkidle'); time.sleep(1)
        pg.get_by_role('button', name='Demander').click(); time.sleep(0.5)
        pg.route('**/api/chat', lambda r: r.fulfill(status=200, headers={'content-type': 'text/event-stream'},
            body='event: outil\ndata: {"type":"outil","nom":"lire_lieu"}\n\nevent: texte\ndata: {"type":"texte","delta":"Bongenoult est une ferme de l\u2019Oise, achet\u00e9e en 1772 par"}\n\n'))
        pg.fill('#chat-texte', 'Que sait-on de Bongenoult ?'); pg.click('#chat-envoyer'); time.sleep(1)
        pg.unroute('**/api/chat')
        pg.route('**/api/chat', lambda r: r.fulfill(status=503, json={'erreur': 'non_branche', 'message': "Le chat n'est pas encore branché."}))
        pg.fill('#chat-texte', 'Bonjour'); pg.click('#chat-envoyer'); time.sleep(1)
        pg.screenshot(path=str(OUT / f'erreurs-{w}-dark.png'))
        pg.close()
    b.close()

# carte avant / après (l'événement est simulé : le faux moteur n'en émet pas)
import json
MODIF = {'type': 'modification', 'groupe': 1, 'logIds': [1], 'jeton': 'x', 'resume': 'Modifié : Henri de Canongettes de Canecaude (prenom, notes)',
         'avant': {'prenom': 'Henri', 'notes': ''}, 'apres': {'prenom': 'Henri-Jean', 'notes': 'Appelé Jean dans la famille'}}
def sse(e): return 'event: ' + e['type'] + '\ndata: ' + json.dumps(e) + '\n\n'
CORPS = sse({'type': 'outil', 'nom': 'lire_personne'}) + sse(MODIF) + sse({'type': 'texte', 'delta': 'C’est corrigé sur la fiche d’Henri.'}) + sse({'type': 'fin', 'conversation': 'c1'})
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    for w, h in [(360, 740), (1440, 900)]:
        for theme in ['dark', 'light']:
            pg = b.new_page(viewport={'width': w, 'height': h})
            pg.goto(f'{BASE}/maquette/?theme={theme}#/', wait_until='networkidle'); time.sleep(1)
            pg.get_by_role('button', name='Demander').click(); time.sleep(0.5)
            pg.route('**/api/chat', lambda r: r.fulfill(status=200, headers={'content-type': 'text/event-stream'}, body=CORPS))
            pg.fill('#chat-texte', 'Henri s’appelait Henri-Jean, on l’appelait Jean'); pg.click('#chat-envoyer'); time.sleep(1)
            pg.screenshot(path=str(OUT / f'avant-apres-{w}-{theme}.png'))
            pg.close()
    b.close()
