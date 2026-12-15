"""Exercise goal switching against a local development build."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import threading,os
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    for width in [320,390,1280]:
        p=browser.new_page(viewport={'width':width,'height':844},service_workers='block',reduced_motion='reduce')
        p.set_default_timeout(6000)
        p.goto(f'http://127.0.0.1:{server.server_port}/apps/web/')
        def click(action):p.locator(f'[data-action="{action}"]').first.click()
        click('onboard-skip')
        p.locator('.scene-deck').wait_for()
        click('sound-quiet')
        click('choose-scene-1')
        expect(p.locator('.cover h1')).to_have_text('Choose a side')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        click('scene-preview')
        expect(p.locator('.phrase')).to_contain_text('米饭')
        p.locator('[data-m=exit]').click()
        click('mix-start')
        expect(p.locator('.scene-deck')).to_have_count(0)
        p.close()
        print(width,'OK')
server.shutdown()
