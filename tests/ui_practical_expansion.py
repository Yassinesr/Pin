"""Exercise the expanded development profile with the actual application and memory storage."""
from pathlib import Path
import os, subprocess
from playwright.sync_api import sync_playwright
P=Path(__file__).resolve().parents[1]
script=subprocess.check_output(['node','scripts/build-ui-fixture.mjs'],cwd=P,encoding='utf-8')
html=(P/'apps/web/index.html').read_text(encoding='utf-8').replace('<link rel="manifest" href="manifest.webmanifest">','').replace('<link rel="stylesheet" href="style.css">','<style>'+(P/'apps/web/style.css').read_text(encoding='utf-8')+'</style>').replace('<script type="module" src="../../build/apps/web/main.js"></script>','')
url='http://pin.test/apps/web/?profile=expanded'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True)
    for dev in [False,True]:
        pg=browser.new_page(viewport={'width':390,'height':844});pg.set_default_timeout(8000)
        errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
        body=html.replace('</head>','<meta name="pin-dev" content="1"></head>') if dev else html
        pg.route('http://pin.test/**',lambda route:route.fulfill(status=200,content_type='text/html',body=body))
        pg.goto(url);pg.add_script_tag(content=script,type='module')
        pg.locator('[data-action=start]').wait_for()
        def click(act):pg.locator(f'[data-action="{act}"]').first.click()
        def snap():return pg.evaluate('window.__snapshot')
        def wait(expr):pg.wait_for_function(expr)
        def overflow():assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if not dev:
            assert 'Expanded draft preview' not in pg.locator('main').inner_text()
            assert snap()['catalogId']=='local-draft-3'
        else:
            assert 'Expanded draft preview' in pg.locator('main').inner_text()
            assert snap()['catalogId']=='local-practical-expansion-draft-1'
            expanded=False
            for visit in range(8):
                click('start');wait("window.__snapshot.run?.stage==='practice'")
                run=snap()['run'];is_new=run['journeyId'].startswith('practical:')
                if is_new:
                    before=run['plan'][0]['itemId'];click('pause');pg.locator('[data-action=resume]').wait_for()
                    click('resume');assert snap()['run']['plan'][0]['itemId']==before
                for step in range(3):
                    if snap()['run']['stage']=='review':break
                    if pg.locator('[data-action=tile-unsure]').count():click('tile-unsure')
                    else:pg.locator('input[name=answer]').last.check()
                    click('confirm');wait(f'window.__snapshot.run.events.length==={step+1}');overflow()
                    if is_new:
                        event=snap()['run']['events'][-1]
                        assert event['mode']=='practice' and event['modality']=='written' and event['outcome']=='not_sure'
                    click('next');wait(f"window.__snapshot.run.stage==='review'||window.__snapshot.run.cursor==={step+1}")
                assert snap()['run']['stage']=='review'
                if is_new:
                    assert len(snap()['run']['events'])==3
                    assert snap()['run']['events'][1]['hintLevel']>=1
                    assert 'Something to revisit' in pg.locator('main').inner_text()
                    expanded=True
                click('close');wait('window.__snapshot.run===null')
                if expanded:break
            assert expanded,'No expanded journey reached in bounded practice'
        assert not errors,errors;pg.close()
    browser.close()
print('Expanded draft profile gate, adaptive support, pause/resume and mobile layout passed (memory adapter)')
