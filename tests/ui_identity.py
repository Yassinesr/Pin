"""Pointer/keyboard/layout checks using a memory LocalStore, not real-origin persistence."""
import json, os, pathlib, subprocess, tempfile
from playwright.sync_api import sync_playwright
P=pathlib.Path(__file__).resolve().parents[1]
shots=P/'test-results'/'identity'
shots.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as td:
    script=subprocess.check_output(['node','scripts/build-ui-fixture.mjs'],cwd=P,encoding='utf-8')
    html=(P/'apps/web/index.html').read_text(encoding='utf-8').replace('<link rel="manifest" href="manifest.webmanifest">','').replace('<link rel="stylesheet" href="style.css">','<style>'+(P/'apps/web/style.css').read_text(encoding='utf-8')+'</style>').replace('<script type="module" src="../../build/apps/web/main.js"></script>','')
    results=[]
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            for theme in ['light','dark']:
                pg=b.new_page(viewport={'width':width,'height':height});pg.set_default_timeout(4000);errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
                body=html.replace('</head>','<meta name="pin-dev" content="1"></head>')
                pg.route('http://pin.test/**',lambda route:route.fulfill(status=200,content_type='text/html',body=body))
                pg.route('**/mandarin/asr.js',lambda route:route.fulfill(content_type='application/javascript',body=(P/'apps/web/mandarin/asr.js').read_text(encoding='utf8')))
                pg.goto('http://pin.test/apps/web/?profile=identity');pg.add_script_tag(content=script,type='module')
                def click(act):pg.locator(f'[data-action="{act}"]').first.click()
                def snap():return pg.evaluate('window.__snapshot')
                def wait(predicate):pg.wait_for_function(predicate)
                def overflow():assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
                def introductions():
                    # Adaptive planning may introduce fewer than all four probed words.
                    run=snap()['run'];planned=run.get('introductions',[]);cursor=run.get('introductionCursor',0)
                    previous=set(snap().get('introducedTargets',[]));base=len(run['events'])
                    assert len(planned)==len(set(planned))
                    for i in range(cursor,len(planned)):
                        click('intro-next');wait(f'window.__snapshot.run.introductionCursor==={i+1}')
                        assert len(snap()['run']['events'])==base;overflow()
                    assert set(snap().get('introducedTargets',[]))==previous.union(planned[cursor:])
                    assert pg.locator('[data-action=intro-next]').count()==0
                    return len(planned)-cursor
                pg.locator('[data-action=start]').wait_for();overflow()
                if theme=='dark':click('go-settings');click('theme');wait("document.documentElement.dataset.theme==='dark'");click('go-today')
                assert 'Written first look' in pg.locator('main').inner_text()
                if width==390:pg.screenshot(path=str(shots/f'{theme}_today.png'))
                click('start');pg.locator('input[name=sample]').first.wait_for();assert not snap().get('run');assert not snap().get('history');overflow()
                # Attempt before help (learning audit C1): no hint until the learner chooses Not sure; glosses and the answer are never cues.
                assert pg.locator('[data-action=sample-reveal]').count()==0;assert 'Choose Not sure' in pg.locator('.hint-note').inner_text()
                pg.locator('input[name=sample]').last.check();click('sample-reveal');assert 'Structure' in pg.locator('.cue').last.inner_text();assert pg.locator('.cue').count()==1;assert pg.locator('[data-action=sample-reveal]').count()==0
                pg.locator('input[name=sample]').last.check();click('sample-confirm');pg.locator('#feedback').wait_for();assert pg.locator('label.bad').count()==0;assert pg.locator('#feedback').get_attribute('class')=='neutral';assert not snap().get('run')
                if width==390:pg.screenshot(path=str(shots/f'{theme}_sample.png'))
                click('sample-next');pg.locator('input[name=answer]').first.wait_for();overflow();assert snap()['sampleSeen']
                for i in range(4):
                    pg.locator('label').last.click();wait("!document.querySelector('[data-action=confirm]').disabled");assert len(snap()['run']['events'])==i;click('confirm');wait(f'window.__snapshot.run.events.length==={i+1}');assert snap()['run']['events'][-1]['outcome']=='not_sure';assert pg.locator('#feedback').count()==0
                pg.locator('[data-action=next]').wait_for();click('next');pg.locator('[data-action=intro-next]').wait_for();assert len(snap()['run']['events'])==4
                if width==390:pg.screenshot(path=str(shots/f'{theme}_intro.png'))
                initial_plan=snap()['run'];assert initial_plan['adaptiveBudget']['itemLimit']==4
                assert 1<=len(initial_plan['introductions'])<=4
                assert introductions()>=1
                pg.locator('input[name=answer]').first.wait_for()
                pg.locator('input[name=answer]').first.focus();pg.keyboard.press('ArrowDown');wait("!document.querySelector('[data-action=confirm]').disabled");assert pg.evaluate('document.activeElement.name')=='answer'
                pg.locator('label').last.click();wait("window.__snapshot.run.draft==='not_sure' && !document.querySelector('[data-action=confirm]').disabled");click('confirm');pg.locator('#feedback').wait_for();assert "Here's the answer" in pg.locator('#feedback').inner_text();assert pg.locator('#feedback').get_attribute('class')=='neutral';assert pg.locator('label.good').count()==1;assert pg.locator('label.bad').count()==0;assert pg.evaluate("document.activeElement.id==='feedback'");overflow()
                click('finish');pg.locator('[data-action=weekly-skip]').wait_for();click('weekly-skip');pg.locator('[data-action=close]').wait_for();click('close');pg.locator('[data-action=start]').wait_for();assert len(snap()['completedPracticeDates'])==1
                click('go-explore');click('focus-sentence');pg.wait_for_function("window.__snapshot.run?.focus==='sentence'");introductions()
                pg.locator('input[name=answer]').first.wait_for();assert pg.locator('[data-action=reveal]').count()==0;assert pg.locator('[data-action=show-answer]').count()==0
                shown=pg.locator('.cue').count();revealed=0
                while True:
                    pg.locator('label').last.click();wait("window.__snapshot.run.draft==='not_sure'");pg.locator('[data-action=show-answer]').wait_for()
                    if pg.locator('[data-action=reveal]').count()==0:break
                    assert 'hint' in pg.locator('[data-action=reveal]').inner_text().lower()
                    click('reveal');wait(f"document.querySelectorAll('.cue').length==={shown+revealed+1} && window.__snapshot.run.draft===null");revealed+=1;overflow()
                    assert pg.locator('.cue').last.inner_text().split('\n')[0] in ['Structure','Meaning'];assert ' = ' not in pg.locator('.cue').last.inner_text()
                assert revealed>=1
                if width==390:pg.screenshot(path=str(shots/f'{theme}_reveal.png'))
                level=snap()['run']['hint'];click('show-answer');pg.locator('#feedback').wait_for();e=snap()['run']['events'][-1];assert e['outcome']=='not_sure';assert e['hintLevel']==level;assert pg.locator('#feedback').get_attribute('class')=='neutral';click('finish');click('close');pg.locator('[data-action=start]').wait_for()
                click('go-explore');click('focus-construction');pg.wait_for_function("window.__snapshot.run?.focus==='construction'");introductions();pg.locator('.tile-builder').wait_for();base=len(snap()['run']['events']);q=pg.locator('.tile-row').last.locator('button').all_text_contents();words=['她','今天','没','看','书'] if '她' in q else ['他','昨天','没','听','音乐']
                for j,word in enumerate(words):
                    pg.locator('.tile-row').last.get_by_role('button',name=word,exact=True).click();wait(f'window.__snapshot.run.draft.length==={j+1}');assert len(snap()['run']['events'])==base
                overflow()
                if width==390:pg.screenshot(path=str(shots/f'{theme}_construction.png'))
                click('confirm');pg.locator('#feedback').wait_for();assert snap()['run']['events'][-1]['outcome']=='correct';click('finish');click('close');pg.locator('[data-action=start]').wait_for()
                click('go-proof');pg.locator('#word-search').fill('书');assert pg.locator('.word-entry:visible').count()==1;pg.locator('.word-entry:visible summary').click();assert 'In writing' in pg.locator('.word-entry:visible').inner_text();assert 'By ear' in pg.locator('.word-entry:visible').inner_text();pg.locator('#word-search').fill('');overflow()
                if width==390:pg.screenshot(path=str(shots/f'{theme}_evidence.png'))
                assert not errors,errors
                results.append({'width':width,'theme':theme,'passed':True,'storage':'test-memory adapter','errors':errors,'audio':'not exercised','offline':'not exercised'});pg.close()
        b.close()
    (P/'tests/UI_IDENTITY_RESULTS.json').write_text(json.dumps(results,indent=2)+'\n',encoding='utf-8');print(f'{len(results)}/{len(results)} browser flows passed (memory adapter)')
