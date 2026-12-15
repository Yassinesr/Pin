"""Run after a hosted fixture build. Mock the signed-out session and play real MP3s."""
import os, threading
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'build/amplify-site'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
    for width in (320,390,1280):
        page=b.new_page(viewport={'width':width,'height':800},reduced_motion='reduce')
        page.set_default_timeout(6000)
        page.route('https://**',lambda r:r.fulfill(status=200,headers={'Access-Control-Allow-Origin':f'http://127.0.0.1:{server.server_port}','Access-Control-Allow-Credentials':'true'},content_type='application/json',body='null'))
        page.goto(f'http://127.0.0.1:{server.server_port}/apps/web/')
        def tap(key):page.locator(f'[data-m="{key}"]').click()
        for i in range(3):
            if width==390:
                with page.expect_response(lambda r:'.mp3' in r.url) as response:tap('play')
                assert response.value.ok
            else:tap('mode')
            tap((i+1)%3)
            expect(page.locator('.wrong')).to_be_visible()
            tap(i)
            expect(page.locator('.pick')).to_have_count(0)
            if width==1280:
                tap('compare')
            else:
                tap('options')
                tap(int(i==1))
            expect(page.locator('.reply')).to_be_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            tap('ink')
            page.locator('dialog [data-step=close]').click()
            tap('next')
        expect(page.locator('input[type=password]')).to_be_visible()
        page.reload()
        expect(page.locator('input[type=password]')).to_be_visible()
        page.close()
        print(width,'passed')
    b.close()
server.shutdown()
