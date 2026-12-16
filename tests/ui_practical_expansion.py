"""Exercise the expanded development profile with the actual application and memory storage."""
from pathlib import Path
import os, subprocess
from playwright.sync_api import sync_playwright
P=Path(__file__).resolve().parents[1]
script=subprocess.check_output(['node','scripts/build-ui-fixture.mjs'],cwd=P,encoding='utf-8')
html=(P/'apps/web/index.html').read_text(encoding='utf-8').replace('<link rel="manifest" href="manifest.webmanifest">','').replace('<link rel="stylesheet" href="style.css">','<style>'+(P/'apps/web/style.css').read_text(encoding='utf-8')+'</style>').replace('<script type="module" src="../../build/apps/web/main.js"></script>','')
url='http://pin.test/apps/web/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True)
    for dev,profile,expected in [(False,None,'local-adaptive-starter-draft-2'),(True,'expanded','local-adaptive-starter-draft-2'),(True,'legacy-expanded','local-practical-expansion-draft-1')]:
        pg=browser.new_page(viewport={'width':320,'height':844},service_workers='block');pg.set_default_timeout(8000)
        errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
        body=html.replace('</head>','<meta name="pin-dev" content="1"></head>') if dev else html
        pg.route('http://pin.test/**',lambda route:route.fulfill(status=200,content_type='text/html',body=body))
        pg.route('**/mandarin/asr.js',lambda route:route.fulfill(content_type='application/javascript',body=(P/'apps/web/mandarin/asr.js').read_text(encoding='utf8')))
        pg.goto(url+('?profile='+profile if profile else ''))
        assert pg.evaluate("new URLSearchParams(location.search).get('profile')")==profile
        assert pg.locator('meta[name=pin-dev]').count()==int(dev)
        pg.add_script_tag(content=script,type='module')
        if expected=='local-adaptive-starter-draft-2':pg.locator('[data-action=onboard-skip]').click()
        pg.locator('[data-action=start]').wait_for()
        def click(act):pg.locator(f'[data-action="{act}"]').first.click()
        def snap():return pg.evaluate('window.__snapshot')
        def wait(expr):pg.wait_for_function(expr)
        def overflow():assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
        # The redesigned Today page has a large title; the legacy-expanded view still uses an eyebrow.
        assert pg.locator('main.today').locator('.large-title, .eyebrow').first.text_content().strip()=='Today'
        assert snap()['catalogId']==expected
        if expected=='local-adaptive-starter-draft-2':
            click('go-proof');pg.locator('#word-search').fill('因为')
            # The library also lists the dictionary entry for 因为; open the course word.
            word=pg.locator('.word-entry').filter(has=pg.get_by_text('because',exact=True));word.locator('summary').click()
            assert 'can answer a why question' in word.locator('.usage-note').inner_text()
            click('go-today');pg.locator('[data-action=start]').wait_for()
        expanded=set()
        for visit in range(14 if expected=='local-practical-expansion-draft-1' else 1):
            if pg.locator('[data-action=start]').count()==0:break
            click('start');wait("window.__snapshot.run?.stage==='practice'")
            run=snap()['run'];is_new=run['journeyId'].startswith('practical:')
            if is_new:
                assert run['hint']==0
                assert pg.locator('.cue').count()==0
                before=run['plan'][0]['itemId'];click('pause');pg.locator('[data-action=resume]').wait_for()
                click('resume');pg.locator('[data-action=confirm]').wait_for();assert snap()['run']['plan'][0]['itemId']==before
            for step in range(3):
                if snap()['run']['stage']=='review':break
                if pg.locator('[data-action=tile-unsure]').count():click('tile-unsure')
                else:pg.locator('input[name=answer]').last.check()
                wait("window.__snapshot.run.draft==='not_sure' && !document.querySelector('[data-action=confirm]').disabled")
                click('confirm');wait(f'window.__snapshot.run.events.length==={step+1}');pg.locator('#feedback').wait_for();overflow()
                if is_new:
                    event=snap()['run']['events'][-1]
                    assert event['mode']=='practice' and event['modality']=='written' and event['outcome']=='not_sure'
                click('next');wait(f"window.__snapshot.run.stage==='review'||window.__snapshot.run.cursor==={step+1}")
            assert snap()['run']['stage']=='review'
            if is_new:
                assert len(snap()['run']['events'])==3
                assert snap()['run']['events'][1]['hintLevel']>=1
                assert snap()['run']['events'][2]['hintLevel']==0
                pg.get_by_role('heading',name='Something to revisit',exact=True).wait_for()
                expanded.add(run['journeyId'])
            click('close');wait('window.__snapshot.run===null')
        if expected=='local-practical-expansion-draft-1':
            assert len(expanded)==5,'Not all five expanded journeys reached'
            pg.get_by_role('heading',name='You’re caught up for now.').wait_for()
            assert pg.get_by_role('button',name='Review your Chinese').count()==1
            pg.get_by_role('button',name='Explore practice').click();pg.get_by_role('button',name='Vocabulary library').click()
        else:
            pg.locator('[data-action=start]').wait_for()
            click('go-proof')
        overflow()
        pg.locator('#word-search').fill('今天')
        assert pg.locator('.word-entry:visible').count()==1
        pg.locator('.word-entry:visible summary').click()
        assert 'In writing' in pg.locator('.word-entry:visible').inner_text()
        overflow()
        assert not errors,errors;pg.close()
    browser.close()
print('Default corpus-informed and legacy expanded drafts, contextual notes, adaptive support, pause/resume and mobile layout passed (memory adapter)')
