# Captures « avant » du panneau du chat : la page entière, bureau et téléphone.
import sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4626'
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else 'captures')
OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    for w, h, nom in [(1440, 900, 'bureau'), (375, 812, 'tel')]:
        pg = b.new_page(viewport={'width': w, 'height': h})
        pg.goto(BASE + '/maquette/', wait_until='networkidle')
        time.sleep(1)
        pg.screenshot(path=str(OUT / f'avant-{nom}.png'), full_page=False)
        pg.close()
    b.close()
