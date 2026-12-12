"""Onboarding and delayed Hanzi practice on a fresh local origin."""
from datetime import datetime
import os
from pathlib import Path
import subprocess
import sys
import time

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
port = int(os.environ.get("PIN_ONBOARDING_TEST_PORT", "8767"))
url = f"http://127.0.0.1:{port}/apps/web/"
server = subprocess.Popen(
    [sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"],
    cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
)

try:
    time.sleep(.6)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), headless=True)
        for focus, answer in [("reading","0"),("beginner","1")]:
            context = browser.new_context(viewport={"width": 320, "height": 760}, service_workers="block")
            page = context.new_page()
            page.goto(url)

            def click(action):
                page.locator(f'button[data-action="{action}"]').first.click()
                expect(page.locator("#app")).not_to_have_attribute("aria-busy", "true")

            def select(name, value):
                page.locator(f'input[name="{name}"][value="{value}"]').check()
                click(name)

            def snapshot():
                return page.evaluate("""async () => {
                    const db = await new Promise((resolve, reject) => {
                        const request = indexedDB.open('pin-local-draft-v3', 1);
                        request.onsuccess = () => resolve(request.result);
                        request.onerror = reject;
                    });
                    try {
                        return await new Promise((resolve, reject) => {
                            const request = db.transaction('guest').objectStore('guest').get('snapshot');
                            request.onsuccess = () => resolve(request.result);
                            request.onerror = reject;
                        });
                    } finally { db.close(); }
                }""")

            select("onboard-focus", focus)
            page.reload()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if focus == "beginner":
                expect(page.locator(".pinyin-line")).to_have_text("Xièxie!")
                click("onboard-try")
            else:
                expect(page.locator(".hanzi")).to_have_text("我还在路上，你们先点菜吧。")
                click("guided-easier")
                click("guided-reveal")
                expect(page.locator(".cue")).to_contain_text("多少钱")
                click("guided-harder")
                expect(page.locator(".cue")).to_have_count(0)
                click("guided-pinyin")
                expect(page.locator(".pinyin-line")).to_be_visible()
                click("guided-reveal")
                expect(page.locator(".cue")).to_contain_text("先")
            select("onboard-answer", answer)
            expect(page.locator(".pinyin-line")).to_be_visible()
            before = snapshot()
            assert before["run"] is None and not before["history"] and not before["exposures"]
            click("onboard-done")
            assert snapshot()["run"]["events"] == []
            assert snapshot()["preferences"]["pinyin"] is True
            if focus != "beginner":
                context.close()
                continue

            page.reload()
            click("go-settings")
            click("toggle-pinyin")
            assert snapshot()["preferences"]["pinyin"] is False
            context.close()

        # All four levels use an unseen example, persist across reload and stay out of scoring.
        for choice, correct, later in [
            ("beginner", "2", "谢谢大家！"), ("short", "1", "一共多少钱？"),
            ("reading", "2", "你先回家吧，我还得加班。"), ("complex", "1", "要是赶不上地铁，我们就打车吧。")
        ]:
            context = browser.new_context(viewport={"width":320, "height":700}, service_workers="block")
            page = context.new_page()
            page.set_default_timeout(3500)
            page.clock.set_fixed_time(datetime(2026,12,1,12))
            page.goto(url)
            page.locator('[name=reading-support]').select_option("on")
            select("onboard-focus", choice)
            if choice=="beginner":
                click("onboard-try")
            select("onboard-answer","3")
            click("guided-transfer")
            page.reload()
            expect(page.locator(".pinyin-line")).to_be_visible()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            click("guided-back")
            expect(page.locator("#feedback")).to_have_text("Not sure")
            click("guided-transfer")
            page.locator(f'input[name=onboard-answer][value="{correct}"]').check()
            click("guided-pinyin")
            expect(page.locator(".pinyin-line")).to_have_count(0)
            expect(page.locator(f'input[name=onboard-answer][value="{correct}"]')).to_be_checked()
            click("guided-pinyin")
            click("onboard-answer")
            expect(page.locator("#feedback")).to_have_text("Correct")
            assert snapshot()["preferences"]["onboarding"]["firstExampleAnswer"]==3
            page.locator('input[name=pace][value="5"]').check()
            click("onboard-done")
            assert snapshot()["preferences"]["studyMinutes"]==5
            assert not snapshot()["run"]["events"]
            if choice=="beginner":
                click("pause")
                page.once("dialog", lambda dialog: dialog.accept())
                click("abandon")
                if page.locator('[data-action=close]').count():
                    click("close")
            else:
                page.locator('input[name=answer][value=not_sure]').check()
                expect(page.locator('[data-action=confirm]')).to_be_enabled()
                click("confirm")
                click("finish")
                prior=snapshot()
                expect(page.locator(".recall")).to_be_visible()
                page.locator(".recall summary").last.click()
                expect(page.locator(".recall details[open] p")).to_be_visible()
                assert snapshot()==prior
                click("close")
            page.clock.set_fixed_time(datetime(2026,12,2,11,59))
            page.reload()
            expect(page.locator('[data-action=mix-start]')).to_be_visible()
            expect(page.locator('[data-action=message-open]')).to_have_count(0)
            page.clock.set_fixed_time(datetime(2026,12,2,12))
            page.evaluate("window.dispatchEvent(new Event('focus'))")
            click("message-open")
            expect(page.locator(".hanzi")).to_have_text(later)
            expect(page.locator(".pinyin-line")).to_have_count(0)
            click("hanzi-close")
            click("message-open")
            before=snapshot()
            page.locator('input[name=onboard-answer][value="3"]').check()
            click("hanzi-answer")
            expect(page.locator(".onboarding > .pinyin-line")).to_be_visible()
            page.locator(".comparison summary").click()
            expect(page.locator(".comparison [lang=zh-Hans]")).to_be_visible()
            click("hanzi-close")
            page.reload()
            expect(page.locator('[data-action=mix-start]')).to_be_visible()
            after=snapshot()
            assert after["preferences"]["onboarding"]["revisitAnswer"]==3
            assert all(before[k]==after[k] for k in ("history","run","exposures"))
            expect(page.locator('[data-action=message-open]')).to_have_count(0)
            context.close()

        context = browser.new_context(service_workers="block")
        page = context.new_page()
        page.clock.set_fixed_time(datetime(2026, 12, 1, 12))
        page.goto(url)
        click("onboard-skip")
        click("go-explore")
        click("reconstruct-start-arrive")
        click("reconstruct-next")
        for _ in range(8):
            click("reconstruct-demonstrate")
        expect(page.locator(".reconstruct-printed")).to_have_text("到")
        click("reconstruct-end")
        click("go-today")
        expect(page.locator('[data-action="hanzi-open"]')).to_have_count(0)
        page.clock.set_fixed_time(datetime(2026, 12, 2, 13))
        page.reload()
        click("hanzi-open")
        expect(page.locator(".hanzi")).to_have_text("你几点到公司？")
        expect(page.locator(".pinyin-line")).to_have_count(0)
        page.locator('input[name="onboard-answer"][value="0"]').check()
        click("hanzi-answer")
        expect(page.locator("h1")).to_have_text("You understood it.")
        click("hanzi-close")
        state = snapshot()
        assert state["preferences"]["hanziFollowUps"] == ["arrive"]
        assert state["run"] is None and state["history"] == [] and state["exposures"] == []
        expect(page.locator('[data-action="hanzi-open"]')).to_have_count(0)
        browser.close()
    print("Four starting levels, transfer, reload, pinyin and delayed follow-ups passed.")
finally:
    server.terminate()
