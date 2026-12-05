"""Assessment behavior with synthetic due history, memory LocalStore; not actual persistence."""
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
    # Build a valid past history with actual reducer operations, not fabricated UI state.
    seed_script="""import {identityRelease as r} from './build/packages/learning-engine/content.js';import * as E from './build/packages/learning-engine/session.js';let s=E.initial(r),n=0;for(let i=0;i<3;i++){const at=`2026-01-0${i+1}T12:00:00Z`;s=E.start(s,r,'past'+i,'seed'+i,at);while(s.run.stage==='first_look')s=E.confirm(E.draft(s,'not_sure'),r,'past-event'+(++n),at);if(s.run.stage==='probe_review')s=E.next(s,r,at);while(E.introductionPending(s.run))s=E.acknowledgeIntroduction(s,r);s=E.confirm(E.draft(s,'not_sure'),r,'past-event'+(++n),at);s=E.closeReview(E.finish(s,at));}console.log(JSON.stringify({...s,sampleSeen:true,preferences:{theme:'light',asked:true,weeklyPlan:null,summaryWeek:null}}));"""
    subprocess.run(['tsc','-p',str(P/'tsconfig.json')],check=True,cwd=P)
    seed=json.loads(subprocess.check_output(['node','--input-type=module','-e',seed_script],cwd=P,text=True))
    results=[]
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or '/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
        for width,height in [(320,740),(390,844),(768,1024),(1440,900)]:
            for theme in ['light','dark']:
                pg=b.new_page(viewport={'width':width,'height':height});pg.set_default_timeout(4000);errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
                pg.set_content(html);pg.evaluate('(s)=>window.__snapshot=s',{**seed,'preferences':{**seed['preferences'],'theme':theme}});pg.add_script_tag(content=script)
                def click(act):pg.locator(f'[data-action="{act}"]').first.click()
                def snap():return pg.evaluate('window.__snapshot')
                def wait(predicate):pg.wait_for_function(predicate)
                def overflow():assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
                pg.locator('[data-action=check]').wait_for();before=snap();assert before['run'] is None;assert pg.locator('main .primary').count()==1
                click('check');pg.locator('[data-action=begin-check]').wait_for();assert snap()==before;assert '2 prompts' in pg.locator('.check-intro').inner_text();overflow()
                if width==390:pg.screenshot(path=str(P/f'{theme}_check_intro.png'))
                click('decline-check');pg.locator('[data-action=start]').wait_for();after=snap();assert after['run'] is None and after['exposures']==before['exposures'] and after['history']==before['history'];assert after['preferences']['checkDeferredOn'];assert pg.locator('[data-action=check]').count()==0
                click('go-explore');click('check');pg.locator('[data-action=begin-check]').wait_for();assert snap()==after;click('begin-check');pg.locator('input[name=answer]').first.wait_for();assert snap()['run']['stage']=='check';assert pg.locator('[data-action=reveal]').count()==0;assert 'Check 1 of 2' in pg.locator('#task-counter').inner_text();overflow()
                pg.locator('input[name=answer]').last.check();wait("!document.querySelector('[data-action=confirm]').disabled");assert len(snap()['run']['events'])==0;click('confirm');wait('window.__snapshot.run.events.length===1');assert pg.locator('#feedback,.good,.bad').count()==0
                click('finish');pg.locator('[data-action=resume]').wait_for();paused=snap();assert paused['run']['cursor']==1;click('resume');assert 'Check 2 of 2' in pg.locator('#task-counter').inner_text();assert snap()==paused
                if width==390:pg.screenshot(path=str(P/f'{theme}_check_prompt.png'))
                pg.locator('input[name=answer]').last.check();wait("!document.querySelector('[data-action=confirm]').disabled");click('confirm');pg.locator('.check-observation').wait_for();assert snap()['run']['checkComplete'];assert '2 not sure' in pg.locator('.check-observation').inner_text();assert pg.locator('.answer-review').get_attribute('open') is None;assert 'No' not in pg.locator('h1').inner_text();overflow()
                if width==390:pg.screenshot(path=str(P/f'{theme}_check_results.png'))
                pg.locator('.answer-review summary').click();assert pg.locator('.answer-review').get_attribute('open') is not None;assert pg.locator('.answer-review article.bad').count()==0;click('close');pg.locator('[data-action=start]').wait_for();assert snap()['run'] is None;assert len(snap()['completedPracticeDates'])==3;assert not errors,errors
                results.append({'width':width,'theme':theme,'passed':True,'storage':'test-memory adapter','audio':'not exercised','errors':errors});pg.close()
        b.close()
    (P/'tests/UI_ASSESSMENT_RESULTS.json').write_text(json.dumps(results,indent=2)+'\n');print(f'{len(results)}/{len(results)} assessment browser flows passed (memory adapter)')
