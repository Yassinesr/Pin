"""Pointer/keyboard/layout checks using a memory LocalStore, not real-origin persistence."""
import json, os, pathlib, subprocess, tempfile
from playwright.sync_api import sync_playwright
P=pathlib.Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as td:
    subprocess.run(['tsc','-p',str(P/'tsconfig.json'),'--module','commonjs','--moduleResolution','node','--outDir',td],check=True,cwd=P)
    modules={str(p.relative_to(td)).replace('\\','/'):p.read_text() for p in pathlib.Path(td).rglob('*.js')}
    # Test substitute only; production code imports the actual IndexedDB adapter.
    modules['packages/local-storage/index.js']='exports.LocalStore=class{static async open(){return new this()}async load(){return window.__snapshot}async commit(expected,next){if((window.__snapshot?.revision??0)!==expected||next.revision!==expected)throw Error("Revision conflict");return window.__snapshot=structuredClone({...next,revision:expected+1})}}'
    factories=','.join(json.dumps(k)+':function(require,exports,module){'+v+'\n}' for k,v in modules.items())
    script='''(()=>{let id=0;if(!crypto.randomUUID)Object.defineProperty(crypto,'randomUUID',{value:()=>`fixture-${++id}`});const modules={'''+factories+'''},cache={};function get(path){if(cache[path])return cache[path].exports;if(!modules[path])throw Error(path);const m=cache[path]={exports:{}};modules[path](x=>{let p=path.split('/');p.pop();for(const part of x.split('/')){if(part==='..')p.pop();else if(part!=='.')p.push(part)}return get(p.join('/'))},m.exports,m);return m.exports}get('apps/web/main.js')})();'''
    html=(P/'apps/web/index.html').read_text().replace('<link rel="manifest" href="manifest.webmanifest">','').replace('<link rel="stylesheet" href="style.css">','<style>'+(P/'apps/web/style.css').read_text()+'</style>').replace('<script type="module" src="../../build/apps/web/main.js"></script>','')
    results=[]
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            for theme in ['light','dark']:
                pg=b.new_page(viewport={'width':width,'height':height});pg.set_default_timeout(4000);errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
                pg.set_content(html);pg.add_script_tag(content=script)
                def click(act):pg.locator(f'[data-action="{act}"]').first.click()
                def snap():return pg.evaluate('window.__snapshot')
                def wait(predicate):pg.wait_for_function(predicate)
                def overflow():assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
                pg.locator('[data-action=start]').wait_for();overflow()
                if theme=='dark':click('go-settings');click('theme');wait("document.documentElement.dataset.theme==='dark'");click('go-today')
                assert 'Written first look' in pg.locator('main').inner_text()
                if width==390:pg.screenshot(path=str(P/f'{theme}_today.png'))
                click('start');pg.locator('input[name=sample]').first.wait_for();assert not snap().get('run');assert not snap().get('history');overflow()
                for step,name in enumerate(['Words','Structure','Meaning'],1):
                    click('sample-reveal');assert name in pg.locator('.cue').last.inner_text()
                pg.locator('input[name=sample]').last.check();click('sample-confirm');pg.locator('#feedback').wait_for();assert pg.locator('label.bad').count()==0;assert pg.locator('#feedback').get_attribute('class')=='neutral';assert not snap().get('run')
                if width==390:pg.screenshot(path=str(P/f'{theme}_sample.png'))
                click('sample-next');pg.locator('input[name=answer]').first.wait_for();overflow();assert snap()['sampleSeen']
                for i in range(4):
                    pg.locator('label').last.click();wait("!document.querySelector('[data-action=confirm]').disabled");assert len(snap()['run']['events'])==i;click('confirm');wait(f'window.__snapshot.run.events.length==={i+1}');assert snap()['run']['events'][-1]['outcome']=='not_sure';assert pg.locator('#feedback').count()==0
                pg.locator('[data-action=next]').wait_for();click('next');pg.locator('[data-action=intro-next]').wait_for();assert len(snap()['run']['events'])==4
                if width==390:pg.screenshot(path=str(P/f'{theme}_intro.png'))
                for i in range(4):
                    click('intro-next');wait(f"window.__snapshot.run.introductionCursor==={i+1}");assert len(snap()['run']['events'])==4;overflow()
                pg.locator('input[name=answer]').first.wait_for();assert len(snap()['introducedTargets'])==4
                pg.locator('input[name=answer]').first.focus();pg.keyboard.press('ArrowDown');wait("!document.querySelector('[data-action=confirm]').disabled");assert pg.evaluate('document.activeElement.name')=='answer'
                pg.locator('label').last.click();wait("window.__snapshot.run.draft==='not_sure' && !document.querySelector('[data-action=confirm]').disabled");click('confirm');pg.locator('#feedback').wait_for();assert "Here's the answer" in pg.locator('#feedback').inner_text();assert pg.locator('#feedback').get_attribute('class')=='neutral';assert pg.locator('label.good').count()==1;assert pg.locator('label.bad').count()==0;assert pg.evaluate("document.activeElement.id==='feedback'");overflow()
                click('finish');pg.locator('[data-action=weekly-skip]').wait_for();click('weekly-skip');pg.locator('[data-action=close]').wait_for();click('close');pg.locator('[data-action=start]').wait_for();assert len(snap()['completedPracticeDates'])==1
                click('go-explore');click('focus-sentence');pg.locator('[data-action=reveal]').wait_for();assert 'Reveal words' in pg.locator('[data-action=reveal]').inner_text()
                for step,name in enumerate(['Words','Structure','Meaning'],1):
                    click('reveal');wait(f"document.querySelectorAll('.cue').length==={step}");assert name in pg.locator('.cue').last.inner_text();overflow()
                if width==390:pg.screenshot(path=str(P/f'{theme}_reveal.png'))
                pg.locator('label').last.click();wait("!document.querySelector('[data-action=confirm]').disabled");click('confirm');pg.locator('#feedback').wait_for();assert snap()['run']['events'][-1]['hintLevel']==3;click('finish');click('close');pg.locator('[data-action=start]').wait_for()
                click('go-explore');click('focus-construction');pg.locator('.tile-builder').wait_for();base=len(snap()['run']['events']);q=pg.locator('.tile-row').last.locator('button').all_text_contents();words=['她','今天','没','看','书'] if '她' in q else ['他','昨天','没','听','音乐']
                for j,word in enumerate(words):
                    pg.locator('.tile-row').last.get_by_role('button',name=word,exact=True).click();wait(f'window.__snapshot.run.draft.length==={j+1}');assert len(snap()['run']['events'])==base
                overflow()
                if width==390:pg.screenshot(path=str(P/f'{theme}_construction.png'))
                click('confirm');pg.locator('#feedback').wait_for();assert snap()['run']['events'][-1]['outcome']=='correct';click('finish');click('close');pg.locator('[data-action=start]').wait_for()
                click('go-proof');pg.locator('#word-search').fill('书');assert pg.locator('.word-entry:visible').count()==1;pg.locator('.word-entry:visible summary').click();assert 'In writing' in pg.locator('.word-entry:visible').inner_text();assert 'By ear' in pg.locator('.word-entry:visible').inner_text();pg.locator('#word-search').fill('');overflow()
                if width==390:pg.screenshot(path=str(P/f'{theme}_evidence.png'))
                assert not errors,errors
                results.append({'width':width,'theme':theme,'passed':True,'storage':'test-memory adapter','errors':errors,'audio':'not exercised','offline':'not exercised'});pg.close()
        b.close()
    (P/'tests/UI_IDENTITY_RESULTS.json').write_text(json.dumps(results,indent=2)+'\n');print(f'{len(results)}/{len(results)} browser flows passed (memory adapter)')
