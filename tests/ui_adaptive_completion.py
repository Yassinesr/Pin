"""New default, real adaptive progression through starter activities in the memory fixture."""
from pathlib import Path
import os, subprocess
from playwright.sync_api import sync_playwright, expect
P=Path(__file__).resolve().parents[1]
script=subprocess.check_output(['node','scripts/build-ui-fixture.mjs'],cwd=P,encoding='utf-8')
html=(P/'apps/web/index.html').read_text(encoding='utf-8').replace('<link rel="manifest" href="manifest.webmanifest">','').replace('<link rel="stylesheet" href="style.css">','<style>'+(P/'apps/web/style.css').read_text(encoding='utf-8')+'</style>').replace('<script type="module" src="../../build/apps/web/main.js"></script>','')
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True)
    pg=b.new_page(viewport={'width':360,'height':844},service_workers='block')
    pg.set_default_timeout(12000)
    errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.route('http://pin.test/**',lambda route:route.fulfill(status=200,content_type='text/html',body=html))
    pg.goto('http://pin.test/apps/web/')
    pg.add_script_tag(content=script,type='module')
    def click(act):
        pg.locator(f'[data-action="{act}"]').first.click()
        expect(pg.locator('#app')).not_to_have_attribute('aria-busy','true')
    def snap():return pg.evaluate('window.__snapshot')
    def close_review():
        assert snap()['run']['stage']=='review'
        prior=snap()['run']
        # The first non-journey review invites an optional weekly practice plan.
        # Decline it explicitly, and ensure doing so does not change the answers.
        if pg.locator('[data-action="weekly-skip"]').count():
            pg.locator("details.plan summary").click()
            click('weekly-skip')
            assert snap()['preferences']['asked'] is True
            assert snap()['preferences']['weeklyPlan'] is None
            assert snap()['run']==prior
        expect(pg.locator('[data-action="close"]')).to_be_visible()
        click('close')
        assert snap()['run'] is None
    def solve():
        for step in range(75):
            run=snap()['run']
            if run['stage']=='review':return
            if run['stage']=='probe_review' or run['feedback']:
                click('next');continue
            if pg.locator('[data-action=intro-next]').count():
                before=len(run['events']);click('intro-next');assert len(snap()['run']['events'])==before;continue
            if pg.locator('[data-action=tile-unsure]').count():click('tile-unsure')
            else:pg.locator('input[name=answer][value=not_sure]').check()
            expect(pg.locator('[data-action=confirm]')).to_be_enabled()
            assert snap()['run']['draft']=='not_sure'
            before=len(snap()['run']['events']);click('confirm')
            assert len(snap()['run']['events'])==before+1
            assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
        raise AssertionError('Session did not end')
    click('onboard-skip')
    expect(pg.locator('[data-action=start]')).to_be_visible()
    assert snap()['catalogId']=='local-adaptive-starter-draft-2'
    click('start');assert snap()['run']['journeyId'];solve();close_review()
    click('start');run=snap()['run'];assert not run.get('journeyId')
    # The first new starter visit can open a short written first look.
    assert run['stage'] in ['practice','first_look']
    solve();assert any(e['mode']=='practice' for e in snap()['run']['events'])
    assert all(e['outcome']=='not_sure' for e in snap()['run']['events'])
    close_review()
    # After repeated uncertainty the next word visit is unscored rehearsal.
    click('go-explore')
    prior=snap()
    expect(pg.locator('[data-action=focus-recognition]')).to_have_count(0)
    click('word-review')
    expect(pg.locator('.word-round')).to_be_visible()
    pg.locator('[data-round=show]').click()
    pg.locator('[data-round=again]').click()
    pg.locator('[data-round=close]').click()
    assert snap()==prior
    for focus in ['sentence','grammar','construction']:
        click('go-explore');click('focus-'+focus)
        assert snap()['run']['focus']==focus
        solve();events=snap()['run']['events'];assert any(e['mode']=='practice' for e in events)
        assert len(events)<=24 and all(e['mode']!='check' for e in events)
        close_review()
    click('go-proof');pg.locator('#word-search').fill('水果')
    expect(pg.locator('.word-entry:visible')).to_have_count(1)
    assert not errors,errors
    b.close()
print('Adaptive default, first look, all written focuses, committed uncertainty and vocabulary access passed (memory adapter)')
