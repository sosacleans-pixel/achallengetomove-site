import json, os, re, sys
from playwright.sync_api import sync_playwright
BASE = os.environ.get("ACTM_BASE", "http://127.0.0.1:8821/75-day/app/")
ORIGIN = BASE.split("/75-day/")[0]
OUT = os.environ.get("ACTM_OUT", "/tmp/75day-test-out")
os.makedirs(OUT, exist_ok=True)
FAILS = []
def check(name, cond, extra=""):
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if (extra and not cond) else ""))
    if not cond: FAILS.append(name)

def new_ctx(b, mock=None, vp=(390, 844), locale="en-US"):
    ctx = b.new_context(viewport={"width": vp[0], "height": vp[1]}, locale=locale, accept_downloads=True, timezone_id="America/Denver")
    # These tests exercise the app itself, so the sales switch is forced OFF here whatever sales.js says
    # (t_gate.py covers the switch both ways, and t_pages.py reads the real file).
    ctx.route("**/75-day/app/js/sales.js", lambda r: r.fulfill(status=200, content_type="application/javascript", body="window.ACTM_75_SALES = { on: false };\ndocument.write('<script src=\"../../js/health-ack.js\" data-app=\"75-day\"><\\/script>');"))
    # The shipped flags.js has graceDays ON since go-live (December 9, 2026). These general tests cover the app without grace days;
    # t_grace.py covers both settings and routes its own flags.js after this one, which takes precedence.
    ctx.route("**/75-day/app/js/flags.js", lambda r: r.fulfill(status=200, content_type="application/javascript", body="export const flags = { graceDays: false };\nexport const GRACE_PER_ATTEMPT = 3;\n"))
    pg = ctx.new_page()
    pg.errors = []; pg.reqs = []
    pg.on("pageerror", lambda e: pg.errors.append(str(e)))
    pg.on("console", lambda m: pg.errors.append("console:" + m.text) if m.type == "error" else None)
    pg.on("request", lambda r: pg.reqs.append(r.url))
    if mock:
        pg.add_init_script(f"window.__75_MOCK_NOW = {json.dumps(mock)};")
    return ctx, pg

def ack(pg):
    pg.wait_for_selector("input[data-hs=tick]", timeout=5000)
    pg.locator("input[data-hs=tick]").first.check()
    pg.locator("button[data-hs=go]").first.click()
    pg.wait_for_timeout(200)

def answer(pg, yes=()):
    for i in range(1, 11):
        v = "yes" if f"q{i}" in yes else "no"
        pg.locator(f'input[name="q{i}"][value="{v}"]').check()
    pg.click("#ready-form button[type=submit]")

def start(pg, yes=(), do_ack=True):
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload()
    if do_ack: ack(pg)
    pg.wait_for_selector("#ready-form")
    answer(pg, yes)
    pg.wait_for_selector("#ready-continue")
    pg.click("#ready-continue")

def onboard_all_in(pg, today=True, why="my why"):
    pg.click("#mode-all-in")
    pg.wait_for_selector("#ob-next"); pg.click("#ob-next")
    pg.wait_for_selector("#ob-rules-next"); pg.click("#ob-rules-next")
    pg.wait_for_selector("#commit-btn")
    if why: pg.fill("#my-why", why)
    pg.click("#commit-btn")
    pg.wait_for_selector("#start-today")
    pg.click("#start-today" if today else "#start-tomorrow")
    pg.wait_for_selector("#day0-form")
    pg.fill('input[name="energy"]', "6"); pg.fill('input[name="mood"]', "7")
    pg.click('#day0-form button[type="submit"]')
    pg.wait_for_selector(".page-title")

def state(pg):
    return pg.evaluate("JSON.parse(localStorage.getItem('seventy-five-v1')||'null')")

def text(pg):
    return pg.inner_text("#app-main")
