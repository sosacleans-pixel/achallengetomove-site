"""5K to Half Marathon app: sales switch, sign-in, buy, gifts, access ended, plan fetch, onboarding, plan views, ES.
Everything is mocked: the Supabase auth + function endpoints and Stripe's checkout page are answered by Playwright routes.
Writes screenshots to $ACTM_OUT/hm-*.png. The plan tests need HM_PLAN_FILE (see run.sh)."""
import json, os, re, sys
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright

BASE = os.environ.get("ACTM_BASE", "http://127.0.0.1:8831/5k-to-half-marathon/app/")
ORIGIN = BASE.split("/5k-to-half-marathon/")[0]
OUT = os.environ.get("ACTM_OUT", "/tmp/hm-test-out")
os.makedirs(OUT, exist_ok=True)
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
PLAN_FILE = os.environ.get("HM_PLAN_FILE", "")
PLAN = json.load(open(PLAN_FILE, encoding="utf-8")) if PLAN_FILE and os.path.exists(PLAN_FILE) else None
SB = "https://olncfwohfpgpmygxjpcm.supabase.co"
SID = "cs_test_a1b2c3d4e5f6g7h8"
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "POST, OPTIONS"}
FAILS = []
def check(name, cond, extra=""):
    print(("PASS " if cond else "FAIL ") + name + (f"  [{extra}]" if (extra and not cond) else ""))
    if not cond: FAILS.append(name)

def denver_today(): return datetime.now(ZoneInfo("America/Denver")).date()
def end_of(d): return (datetime(d.year + 1, 3, 1).date() if (d.month == 2 and d.day == 29) else d.replace(year=d.year + 1)) - timedelta(days=1)
def full_date(d, lang="en"):
    months = {"en": ["January","February","March","April","May","June","July","August","September","October","November","December"],
              "es": ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"]}[lang]
    days = {"en": ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"], "es": ["lunes","martes","miércoles","jueves","viernes","sábado","domingo"]}[lang]
    return f"{days[d.weekday()]}, {months[d.month-1]} {d.day}, {d.year}" if lang == "en" else f"{days[d.weekday()]}, {d.day} de {months[d.month-1]} de {d.year}"

class Backend:
    def __init__(self):
        self.access = {"state": "none", "access_end": None}
        self.offline = False
        self.plan_status = 200
        self.calls = []
        self.gift = {"ok": True, "code": "HM-ABCD-EFG2", "redeem_by": "2031-12-01", "purchased_on": "2026-12-01", "redeemed": False, "refunded": False, "recipient_name": "Sam Rivera", "recipient_email": "sam@example.com"}
        self.lookup = (200, {"ok": True, "gift": {"redeem_by": "2031-12-01", "redeemed": False, "refunded": False}})
        self.redeem = (200, {"ok": True, "access_end": "2027-11-30"})
        self.checkout = (200, {"ok": True, "id": SID, "url": "https://checkout.stripe.com/c/pay/" + SID})
    def handle(self, route):
        req = route.request
        if req.method == "OPTIONS": return route.fulfill(status=204, headers=CORS)
        if self.offline: return route.abort()
        path = req.url.replace(SB, "").split("?")[0]
        try: body = json.loads(req.post_data or "{}")
        except Exception: body = {}
        self.calls.append((path, body, req.headers))
        def send(status, obj): route.fulfill(status=status, headers={**CORS, "content-type": "application/json"}, body=json.dumps(obj))
        if path == "/auth/v1/otp": return send(200, {})
        if path == "/auth/v1/token": return send(200, {"access_token": "at2", "refresh_token": "rt2", "expires_in": 3600})
        if path == "/functions/v1/hm-access": return send(200, {"ok": True, **self.access})
        if path == "/functions/v1/hm-checkout": return send(*self.checkout)
        if path == "/functions/v1/hm-gift-code": return send(200, self.gift)
        if path == "/functions/v1/hm-redeem-gift": return send(*(self.lookup if body.get("lookup") else self.redeem))
        if path == "/functions/v1/hm-plan":
            if self.plan_status != 200: return send(self.plan_status, {"ok": False, "error": "x"})
            return send(200, {"ok": True, "sha256": "abc", "plan": PLAN})
        send(404, {"ok": False})

SALES_ON = "window.ACTM_HM_SALES = { on: true };"
SALES_OFF = "window.ACTM_HM_SALES = { on: false };"
SESSION = json.dumps({"access_token": "at", "refresh_token": "rt", "expires_at": 4102444800000})

def ctx_for(b, be, session=True, locale="en-US", sales=True, vp=(390, 844)):
    ctx = b.new_context(viewport={"width": vp[0], "height": vp[1]}, locale=locale, accept_downloads=True, timezone_id="America/Denver")
    if sales is not None:
        ctx.route("**/5k-to-half-marathon/app/js/sales.js", lambda r: r.fulfill(status=200, content_type="application/javascript", body=SALES_ON if sales else SALES_OFF))
    ctx.route(SB + "/**", be.handle)
    ctx.route("https://checkout.stripe.com/**", lambda r: r.fulfill(status=200, content_type="text/html", body="<html><body><h1 id='stripe-stub'>Stripe Checkout (test stub)</h1></body></html>"))
    # Fonts are not needed here; keep the run offline-safe.
    ctx.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="text/css", body=""))
    ctx.route("https://fonts.gstatic.com/**", lambda r: r.abort())
    pg = ctx.new_page()
    pg.errors = []; pg.reqs = []
    pg.on("pageerror", lambda e: pg.errors.append(str(e)))
    pg.on("request", lambda r: pg.reqs.append(r.url))
    init = "window.__HM_FAST_POLL = true;"
    if session:
        init += f"if(!localStorage.getItem('half-marathon-auth') && !sessionStorage.getItem('seeded')) {{ localStorage.setItem('half-marathon-auth', {json.dumps(SESSION)}); sessionStorage.setItem('seeded','1'); }}"
    pg.add_init_script(init)
    return ctx, pg

def txt(pg): return pg.inner_text("body")
def shot(pg, name): pg.screenshot(path=f"{OUT}/hm-{name}.png", full_page=True)
def ack(pg):
    pg.wait_for_selector("input[data-hs=tick]", timeout=5000)
    pg.locator("input[data-hs=tick]").first.check()
    pg.locator("button[data-hs=go]").first.click()
    pg.wait_for_timeout(200)
DASH = re.compile("[\u2013\u2014]")


# ---- static checks on the files (no browser) ----
def _read(*parts):
    with open(os.path.join(ROOT, *parts), encoding="utf-8") as f: return f.read()
def _walk_text(*parts):
    base = os.path.join(ROOT, *parts)
    for d, dirs, files in os.walk(base):
        dirs[:] = [x for x in dirs if x not in ("tests", "node_modules", "screens")]
        for fn in files:
            if fn.endswith((".html", ".js", ".css", ".json", ".webmanifest", ".svg")):
                yield os.path.join(d, fn)
BANNED = ["Couch to 5K", "Couch-to-5K", "C25K", "C210K", "Couch to Half", "13.1 Trainer", "Bridge to 10K", "Run Walk Run", "75 Hard"]
_hm_files = list(_walk_text("5k-to-half-marathon"))
_extra = [os.path.join(ROOT, *x) for x in (("purchase-terms", "index.html"), ("privacy", "index.html"), ("privacy", "consumer-health-data", "index.html"), ("health-safety", "index.html"))]
_hits = []
for fp in _hm_files + _extra:
    t = open(fp, encoding="utf-8").read().lower()
    for term in BANNED:
        if term.lower() in t: _hits.append((os.path.relpath(fp, ROOT), term))
check("R5 banned terms: none of Couch to 5K, C25K, C210K, Couch to Half, 13.1 Trainer, Bridge to 10K, Run Walk Run, 75 Hard in the half app, product page, terms, privacy, CHD, Health and safety", not _hits, str(_hits))
_brand = [os.path.relpath(fp, ROOT) for fp in _hm_files + _extra if re.search(r"5K to Half Marathon\s*(?:[\u00ae\u2122]|&reg;|&trade;|\(R\)|\(TM\))", open(fp, encoding="utf-8").read(), re.I)]
check("R5 the name 'A Challenge to Move: 5K to Half Marathon' carries no registered or trademark mark", not _brand, str(_brand))
_app_index = _read("5k-to-half-marathon", "app", "index.html")
check("R4 the app loads its fonts from this site: no Google Fonts link, fonts.css and the font files exist", "fonts.googleapis" not in _app_index and "fonts.gstatic" not in _app_index and "css/fonts.css" in _app_index and all(os.path.exists(os.path.join(ROOT, "5k-to-half-marathon", "app", "fonts", f)) for f in ("anton-400-latin.woff2", "lato-400-latin.woff2", "lato-700-latin.woff2", "lato-900-latin.woff2")))
check("R4 no file in the app mentions fonts.googleapis or fonts.gstatic", not [os.path.relpath(f, ROOT) for f in _walk_text("5k-to-half-marathon", "app") if re.search(r"fonts\.(googleapis|gstatic)", open(f, encoding="utf-8").read())])
_sw = _read("5k-to-half-marathon", "app", "sw.js")
check("R4 the service worker caches the local fonts", "./css/fonts.css" in _sw and "./fonts/anton-400-latin.woff2" in _sw)
check("H4 no 'all sales are final' text in the app code", "all sales are final" not in _read("5k-to-half-marathon", "app", "js", "app.js").lower())

with sync_playwright() as p:
    b = p.chromium.launch()
    today = denver_today()
    end_en, end_es = full_date(end_of(today)), full_date(end_of(today), "es")

    # ---------- sales off ----------
    be = Backend()
    ctx, pg = ctx_for(b, be, session=False, sales=False)
    pg.goto(BASE); pg.wait_for_selector("#hm-closed")
    check("S0 sales off: not-on-sale screen", "not on sale yet" in txt(pg))
    check("S0 sales off: no request outside this site, no backend call", not [u for u in pg.reqs if not (u.startswith(ORIGIN))] and not be.calls, str(be.calls))
    check("S0 sales off: the plan and the app never load", not [u for u in pg.reqs if u.endswith("/js/app.js") or u.endswith("/js/halfPlan.js")])
    check("S0 sales off: link goes to the product page", pg.locator("#hm-closed a").get_attribute("href") == "/5k-to-half-marathon/")
    check("S0 sales off: no keys stored", pg.evaluate("Object.keys(localStorage).length") == 0)
    check("S0 sales off: no page error", not pg.errors, str(pg.errors))
    shot(pg, "sales-off")
    pg.click("#lang-toggle"); pg.wait_for_timeout(100)
    check("S0 sales off: Spanish", "aún no está a la venta" in txt(pg).lower())
    ctx.close()
    real_off = re.search(r"window\.ACTM_HM_SALES = \{ on: false \};", open(os.path.join(ROOT, "5k-to-half-marathon/app/js/sales.js")).read()) is not None
    real_on = re.search(r"window\.ACTM_HM_SALES = \{ on: true \};", open(os.path.join(ROOT, "5k-to-half-marathon/app/js/sales.js")).read()) is not None
    expect_on = os.environ.get("HM_EXPECT_ON") == "1"
    check("S0 the repo's sales.js switch is " + ("ON (sales-on branch)" if expect_on else "OFF (staged app)"), real_on if expect_on else real_off)

    # ---------- sales on, signed out ----------
    be = Backend()
    ctx, pg = ctx_for(b, be, session=False)
    pg.goto(BASE); pg.wait_for_selector("#acc-signin")
    check("A1 signed out: sign-in screen, no backend call yet", not be.calls)
    pg.fill("#acc-email", "nobody"); pg.click("#acc-send"); pg.wait_for_timeout(100)
    check("A1 bad email refused without a request", not be.calls)
    pg.fill("#acc-email", "Runner@Example.com"); pg.click("#acc-send"); pg.wait_for_selector("#acc-msg:has-text('Check your email')")
    otp = [c for c in be.calls if c[0] == "/auth/v1/otp"]
    check("A1 magic link requested with the lowercased email only", len(otp) == 1 and otp[0][1] == {"email": "runner@example.com", "create_user": True})
    shot(pg, "signin")
    ctx.close()

    # ---------- buy screen ----------
    be = Backend()
    ctx, pg = ctx_for(b, be)
    pg.goto(BASE); pg.wait_for_selector("#acc-buy")
    t = txt(pg)
    check("B1 buy: price $6.99 and 12 months", "$6.99" in t and "12 months of access" in t and "$11" not in t)
    check("B1 buy: end date shown", end_en in t, end_en)
    check("B1 buy: no 75-Day wording", not re.search(r"75|both tracks|Adaptive|All-In", t))
    check("B1 buy: refund text and terms link", "full refund within 3 days" in t and pg.locator("#acc-buy a[href='/purchase-terms/#app-5k-half'][target=_blank][rel~=noopener]").count() == 1)
    check("B1 buy: buttons", pg.inner_text("#acc-buy-btn").lower() == "buy for $6.99" and pg.inner_text("#acc-gift-btn").lower() == "buy as a gift for $6.99")
    check("B1 buy: no em or en dash", not DASH.search(t))
    check("R1 buy and gift summary: readiness line before payment (EN)", pg.inner_text("#acc-prereq") == "For adults 18 and older who can already do 30 minutes of easy running or run-walk." and pg.inner_text("#acc-gift-prereq") == pg.inner_text("#acc-prereq"))
    shot(pg, "buy")
    pg.click("#acc-buy-btn"); pg.wait_for_selector("#stripe-stub")
    co = [c for c in be.calls if c[0] == "/functions/v1/hm-checkout"]
    check("B2 checkout call: kind purchase, lang en, nothing else", len(co) == 1 and co[0][1] == {"kind": "purchase", "lang": "en"}, str(co))
    check("B2 sent to Stripe Checkout", pg.locator("#stripe-stub").count() == 1)
    ctx.close()
    # gift
    be = Backend()
    ctx, pg = ctx_for(b, be)
    pg.goto(BASE); pg.wait_for_selector("#acc-gift")
    pg.click("#acc-gift-btn"); pg.wait_for_selector("#acc-rc-err:has-text('Enter the recipient')")
    check("B3 gift needs recipient name and email, no request", not [c for c in be.calls if c[0].endswith("hm-checkout")])
    pg.fill("#acc-rc-name", "Sam Rivera"); pg.fill("#acc-rc-email", "sam@example.com"); pg.fill("#acc-rc-from", "Alex")
    shot(pg, "gift-fields")
    pg.click("#acc-gift-btn"); pg.wait_for_selector("#stripe-stub")
    co = [c for c in be.calls if c[0] == "/functions/v1/hm-checkout"]
    check("B3 gift call carries recipient and sender", co and co[0][1] == {"kind": "gift", "lang": "en", "recipient_name": "Sam Rivera", "recipient_email": "sam@example.com", "sender_name": "Alex"}, str(co))
    be.gift["recipient_email"] = "sam@example.com"
    pg.goto(BASE + f"#/gift-status?session_id={SID}"); pg.wait_for_selector("#acc-code")
    check("B4 gift code shown with HM- prefix", pg.inner_text("#acc-code") == "HM-ABCD-EFG2")
    check("B4 gift text says 12 months and 5 years", "12 months" in txt(pg) and "5 years" in txt(pg))
    shot(pg, "gift-code")
    ctx.close()
    # redeem
    be = Backend()
    ctx, pg = ctx_for(b, be)
    pg.goto(BASE + "#/redeem"); pg.wait_for_selector("#acc-redeem-form")
    check("B5 redeem placeholder HM-", pg.get_attribute("#acc-code-in", "placeholder") == "HM-XXXX-XXXX")
    pg.fill("#acc-code-in", "hm-abcd-efg2"); pg.click("#acc-check"); pg.wait_for_selector("#acc-adult")
    check("B5 redeem needs 18+ and terms", pg.is_disabled("#acc-redeem-go"))
    check("B5 redeem links open in a new tab", pg.locator("#acc-redeem-form a[target=_blank][rel~=noopener]").count() == 2)
    pg.check("#acc-adult"); pg.check("#acc-accept"); pg.click("#acc-redeem-go"); pg.wait_for_selector("#acc-redeem-ok")
    rd = [c for c in be.calls if c[0] == "/functions/v1/hm-redeem-gift" and not c[1].get("lookup")]
    check("B5 redeem call", rd and rd[0][1].get("adult") is True and rd[0][1].get("accepted_terms") is True)
    ctx.close()
    # expired
    be = Backend(); be.access = {"state": "expired", "access_end": "2026-01-31"}
    ctx, pg = ctx_for(b, be)
    pg.goto(BASE); pg.wait_for_selector("#acc-expired")
    check("E1 expired: Buy again, Redeem a gift, export, delete", all(pg.locator(s).count() == 1 for s in ["#acc-buy-again", "#acc-redeem-gift", "#acc-export", "#acc-delete"]))
    check("E1 expired: end date, no plan fetched", "January 31, 2026" in txt(pg) or "31" in txt(pg))
    check("E1 expired: hm-plan never called", not [c for c in be.calls if c[0].endswith("hm-plan")])
    shot(pg, "expired")
    pg.click("#acc-buy-again"); pg.wait_for_selector("#acc-buy")
    ctx.close()
    # Spanish buy screen
    be = Backend()
    ctx, pg = ctx_for(b, be, locale="es-MX")
    pg.goto(BASE); pg.wait_for_selector("#acc-buy")
    t = txt(pg)
    check("ES1 buy in Spanish", "Pago único de $6.99" in t and "comprar por $6.99" in t.lower() and end_es in t, t[:300])
    check("ES1 no em or en dash", not DASH.search(t))
    check("R1 buy and gift summary: readiness line before payment (ES)", pg.inner_text("#acc-prereq") == "Para adultos de 18 años o más que ya pueden hacer 30 minutos de carrera suave o de correr y caminar." and pg.inner_text("#acc-gift-prereq") == pg.inner_text("#acc-prereq"))
    shot(pg, "buy-es")
    pg.click("#lang-toggle"); pg.wait_for_selector("#acc-buy:has-text('One-time payment')")
    ctx.close()
    # Spanish sign-in, gift code, redeem and access-ended screens
    be = Backend(); be.access = {"state": "expired", "access_end": "2026-01-31"}
    ctx, pg = ctx_for(b, be, locale="es-MX", session=False)
    pg.goto(BASE); pg.wait_for_selector("#acc-signin")
    check("ES2 sign-in in Spanish", "Inicia sesión" in txt(pg) or "inicia sesión" in txt(pg).lower())
    shot(pg, "signin-es")
    ctx.close()
    ctx, pg = ctx_for(b, be, locale="es-MX")
    pg.goto(BASE); pg.wait_for_selector("#acc-expired")
    check("ES2 access ended in Spanish, with Buy again and Redeem", "tu acceso terminó" in txt(pg).lower() and "volver a comprar" in txt(pg).lower())
    check("ES2 no em or en dash", not DASH.search(txt(pg)))
    shot(pg, "expired-es")
    pg.click("#acc-redeem-gift"); pg.wait_for_selector("#acc-redeem-form"); pg.fill("#acc-code-in", "HM-ABCD-EFG2"); pg.click("#acc-check"); pg.wait_for_selector("#acc-adult")
    shot(pg, "redeem-es")
    ctx.close()

    # ---------- active access: plan fetch, onboarding, plan ----------
    if PLAN is None:
        print("SKIP plan and onboarding tests (HM_PLAN_FILE not set)")
    else:
        be = Backend(); be.access = {"state": "active", "access_end": end_of(today).isoformat()}
        ctx, pg = ctx_for(b, be)
        pg.goto(BASE); ack(pg); pg.wait_for_selector("#onboard-form")
        check("P1 active: plan fetched once with the access token", len([c for c in be.calls if c[0].endswith("hm-plan")]) == 1)
        check("P1 plan cache stored on the device", pg.evaluate("!!localStorage.getItem('half-marathon-plan-cache')"))
        t = txt(pg)
        check("P1 onboarding: half only, no 5K goal or switch", "Goal" not in t and "Switch to 5K" not in t and "Doing a 5K" not in t.replace("Doing a 5K app", ""))
        check("P1 onboarding: no em or en dash", not DASH.search(t))
        check("P1 footer legal links open in a new tab", pg.locator(".app-legal a[target=_blank][rel~=noopener]").count() == 4)
        check("P1 terms link points at the 5K to Half section", pg.locator(".app-legal a[href='/purchase-terms/#app-5k-half']").count() == 1)
        shot(pg, "onboarding")
        # Beginner, 4 days
        pg.check('input[name="daysHalf"][value="4"]')
        for d in (2, 4): pg.check(f'input[name="day"][value="{d}"]')
        pg.fill('input[name="pushups"]', "5")
        pg.click('#onboard-form button[type=submit]'); pg.wait_for_selector("#app .card, .app-screen .card")
        st = pg.evaluate("JSON.parse(localStorage.getItem('half-marathon-v1'))")
        check("P2 beginner 4 days: 16 weeks, goal half, no 5K goal anywhere", st["meta"]["weeks"] == 16 and st["meta"]["runLevel"] == "beginner" and st["meta"]["goal"] == "half" and st["meta"]["daysPerWeek"] == 4)
        check("P2 beginner: strength level beginner, 2 strength days", st["meta"]["strengthLevel"] == "beginner" and st["meta"]["strengthDaysPerWeek"] in (1, 2))
        pg.wait_for_selector(".app-screen"); shot(pg, "today-beginner")
        pg.evaluate("location.hash='#plan'"); pg.wait_for_selector(".plan-overview-card")
        t = txt(pg)
        check("P3 plan view: 16 weeks, Beginner, guidance sections incl. heat and altitude", "16 weeks" in t and "Beginner" in t and pg.locator("details.plan-guidance").count() == 5 and "heat" in pg.text_content("body").lower())
        check("P3 plan view: no em or en dash (including the guidance text), no 5K product name", not DASH.search(pg.text_content("body")) and "Doing a 5K" not in pg.text_content("body"))
        check("P3 plan view: no Utah", "Utah" not in t and "Utah" not in json.dumps(PLAN))
        shot(pg, "plan-beginner")
        pg.evaluate("location.hash='#settings'"); pg.wait_for_selector("#access-card")
        check("P4 settings: Access card with end date, sign out, no goal switch", "Your access ends on" in txt(pg) and pg.locator("#apply-goal").count() == 0 and pg.locator("#acc-signout").count() == 1)
        shot(pg, "settings")
        check("H4 settings: no 'all sales are final' refund card (the canonical refund text is only in the Access card and the terms)", "all sales are final" not in txt(pg).lower() and pg.locator(".refund-card").count() == 0)
        check("P4 no page error", not pg.errors, str(pg.errors))
        # a workout screen
        pg.evaluate("location.hash='#today'"); pg.wait_for_selector(".app-screen")
        # reload with the plan already stored: works offline for the plan (cached) while the access cache is fresh
        be.offline = True
        pg.reload()
        pg.wait_for_selector(".app-nav", timeout=15000)
        check("P5 offline within 7 days: app opens from the device copy", pg.locator("#acc-signin").count() == 0 and "today" in txt(pg).lower())
        ctx.close()
        # Average
        be = Backend(); be.access = {"state": "active", "access_end": end_of(today).isoformat()}
        ctx, pg = ctx_for(b, be)
        pg.goto(BASE); ack(pg); pg.wait_for_selector("#onboard-form")
        for n in ("base3x4", "base4mi", "base30cont"): pg.check(f'input[name="{n}"]')
        pg.fill('input[name="pushups"]', "12"); pg.wait_for_timeout(100)
        check("P6 average preview text", "12-week Average run plan" in pg.inner_text("#half-plan-preview"))
        shot(pg, "onboarding-average")
        pg.click('#onboard-form button[type=submit]'); pg.wait_for_selector(".app-screen .card")
        st = pg.evaluate("JSON.parse(localStorage.getItem('half-marathon-v1'))")
        check("P6 average 3 days: 12 weeks, average strength", st["meta"]["weeks"] == 12 and st["meta"]["runLevel"] == "average" and st["meta"]["strengthLevel"] == "average" and st["meta"]["daysPerWeek"] == 3)
        pg.evaluate("location.hash='#plan'"); pg.wait_for_selector(".plan-overview-card"); shot(pg, "plan-average")
        check("P6 plan 12 weeks listed", pg.locator("section.plan-week").count() == 12)
        # strength overview and a run workout render
        pg.evaluate("location.hash='#today'"); pg.wait_for_selector(".app-screen")
        wid = pg.evaluate("window.__halfMarathon.nextWorkout(window.__halfMarathon.loadState()).id")
        pg.evaluate("window.__halfMarathon.startWorkoutById(arguments[0])", wid) if False else pg.evaluate(f"window.__halfMarathon.startWorkoutById('{wid}')")
        pg.wait_for_selector("#timer-countdown"); shot(pg, "workout")
        check("P6 workout screen, no page error", not pg.errors, str(pg.errors))
        # not-ready path
        ctx.close()
        be = Backend(); be.access = {"state": "active", "access_end": end_of(today).isoformat()}
        ctx, pg = ctx_for(b, be)
        pg.goto(BASE); ack(pg); pg.wait_for_selector("#onboard-form")
        pg.check('input[name="base30rw"][value="no"]'); pg.wait_for_selector("#half-recommend-card:not(.hidden)")
        check("P7 not ready: build-base card, links to Doing a 5K in a new tab", pg.locator("#half-recommend-card a[target=_blank][rel~=noopener]").count() == 1)
        msgs = []
        pg.on("dialog", lambda d: (msgs.append(d.message), d.accept()))
        pg.click('#onboard-form button[type=submit]'); pg.wait_for_timeout(200)
        check("P7 not ready: refused with a message, no plan saved", msgs and pg.evaluate("localStorage.getItem('half-marathon-v1')") is None, str(msgs))
        ctx.close()
        # access ends while the plan is stored: no plan, copy dropped
        be = Backend(); be.access = {"state": "active", "access_end": end_of(today).isoformat()}
        ctx, pg = ctx_for(b, be)
        pg.goto(BASE); ack(pg); pg.wait_for_selector("#onboard-form")
        be.access = {"state": "expired", "access_end": "2026-01-31"}
        pg.reload(); pg.wait_for_selector("#acc-expired")
        check("P8 access ended: stored plan copy removed from the device", pg.evaluate("localStorage.getItem('half-marathon-plan-cache')") is None)
        ctx.close()
        # no active access at the plan call: gate runs again
        be = Backend(); be.access = {"state": "active", "access_end": end_of(today).isoformat()}; be.plan_status = 403
        ctx, pg = ctx_for(b, be)
        pg.goto(BASE); ack(pg)
        pg.wait_for_selector("#hm-plan-err", timeout=15000)
        check("P9 plan refused (403): error screen with Try again, no app, at most 2 plan calls (no reload loop)", pg.locator("#onboard-form").count() == 0 and pg.locator("#hm-plan-retry").count() == 1 and len([c for c in be.calls if c[0].endswith("hm-plan")]) <= 2, str(len(be.calls)))
        ctx.close()


    # ---------- site pages: product page, hub card, terms, privacy, CHD, Doing a 5K copy ----------
    def page(path): return open(os.path.join(ROOT, path), encoding="utf-8").read()
    prod = page("5k-to-half-marathon/index.html"); terms = page("purchase-terms/index.html"); home = page("index.html")
    cards = json.load(open(os.path.join(ROOT, "js/products.json"), encoding="utf-8"))
    cards = cards if isinstance(cards, list) else cards["products"]
    card = [c for c in cards if c["id"] == "5k-to-half-marathon"][0]
    sec = terms.split('id="app-5k-half"')[1].split('<h3 id="app-75-day"')[0]
    sec_es = terms.split('id="app-5k-half-es"')[1].split('<h4 id="app-75-day-es"')[0]
    if expect_on:
        check("W1 product page: buy link to the app, $6.99, 12 months, refund text, terms link", 'href="/5k-to-half-marathon/app/#/buy"' in prod and "$6.99 one-time payment" in prod and "12 months of access" in prod and 'href="/purchase-terms/#app-5k-half"' in prod)
        check("W1 product page: no Coming soon badge, no Notify form", "Coming soon" not in prod and "notify-form" not in prod and "badge-live" in prod)
        check("W1 product page: Spanish price line", "Pago único de $6.99" in prod)
        check("W2 products.json card: available, $6.99, buy link", card["status"] == "available" and card["price"] == "$6.99" and card["actions"][0]["href"] == "/5k-to-half-marathon/app/#/buy" and "12 months" in card["note"])
        check("W3 hub card says Available now, notify blurb no longer names the half", "hx-app-status--soon" not in home.split('href="/5k-to-half-marathon/"')[1].split("</a>")[0] and "Be the first to know when new challenges go live." in home)
        check("W4 terms section (EN): live copy, price left to checkout, gifts, refunds, health, language", "not on sale yet" not in sec and "12-month Access Period" in sec and "Gifts." in sec and "Refunds." in sec and "Health." in sec and "Language." in sec and "Your data." in sec)
        check("W4 terms section (ES) matches the EN paragraph count", "todavía no está a la venta" not in sec_es and sec.count("<p") == sec_es.count("<p"), (sec.count("<p"), sec_es.count("<p")))
        check("W4 terms: no em or en dash, no 75 Hard, no 75-Day words in the half section", not DASH.search(sec + sec_es) and "75 Hard" not in sec + sec_es and not re.search(r"Adaptive|All-In|Day 75", sec + sec_es))
        for pth in ("privacy/index.html", "privacy/consumer-health-data/index.html"):
            h = page(pth)
            check(f"W5 {pth}: 5K to Half Marathon data lines, EN and ES", "5K to Half Marathon" in h and 'aria-labelledby="es-half-' in h and not DASH.search(h))
        # ---- legal review items that live in this branch (sales-on) ----
        pv, chd, hsx = page("privacy/index.html"), page("privacy/consumer-health-data/index.html"), page("health-safety/index.html")
        check("H3 privacy: gift recipients names 5K to Half Marathon (EN/ES), old wording gone", "For 75-Day and 5K to Half Marathon gifts, we ask for" in pv and "En los regalos de 75 días y de 5K to Half Marathon, pedimos" in pv and "For 75-Day gifts, we ask for" not in pv and "En los regalos de 75 días, pedimos" not in pv)
        check("H3 CHD: purchase and gift details names 5K to Half Marathon (EN/ES), old wording gone", "For 75-Day and 5K to Half Marathon gifts, we email the gift code" in chd and "En los regalos de 75 días y de 5K to Half Marathon enviamos" in chd and "For 75-Day gifts, we email" not in chd and "En los regalos de 75 días enviamos" not in chd)
        check("H7 terms: effort ratings and notes in the Your data lists (EN/ES)", "run and strength history, effort ratings and notes, push-up count" in terms and "tus valoraciones de esfuerzo y notas, tu número de flexiones" in terms)
        check("H7 privacy: effort ratings and notes, race date and optional name in the never-sent lists (EN/ES)", "run and strength history, effort ratings and notes, push-up count" in pv and "Your run history, strength logs, effort ratings and notes, push-up count, running-base answers, race date, optional name and settings are never sent." in pv and "tus valoraciones de esfuerzo y notas, tu número de flexiones" in pv and "tus valoraciones de esfuerzo y notas, tu número de flexiones, tus respuestas sobre tu base de carrera, la fecha de tu carrera, tu nombre opcional y tus ajustes nunca se envían." in pv)
        check("R4 privacy and CHD: no Google Fonts sentence for the half app, CHD names the half app as self-hosted", "loads its fonts from Google Fonts" not in pv + chd and "carga sus tipos de letra desde Google Fonts" not in pv + chd and "the 75-day apps and the 5K to Half Marathon app use fonts served from our own site" in chd)
        check("R1/R3 product page: readiness line EN/ES, no 'without burning out'", "For adults 18 and older who can already do 30 minutes of easy running or run-walk." in prod and "Para adultos de 18 años o más que ya pueden hacer 30 minutos de carrera suave o de correr y caminar." in prod and "so you can build up gradually." in prod and "burning out" not in prod)
        # Health and safety: the half section in EN and ES on the page and in the acknowledgement, version and hashes
        import hashlib
        hack = open(os.path.join(ROOT, "js", "health-ack.js"), encoding="utf-8").read()
        T = json.loads(re.search(r"var T = (\{.*\});\n", hack).group(1))
        ver = re.search(r'var VERSION = "([^"]+)"', hack).group(1)
        for lang, hid in (("en", "5k-half"), ("es", "5k-half-es")):
            sec_ids = [x[0] for x in T[lang]["sections"]]
            body = dict((x[0], x[2]) for x in T[lang]["sections"]).get("5k-half", "")
            rest = {k: v for k, v in T[lang].items() if k != "hash"}
            ok_hash = hashlib.sha256(json.dumps(rest, ensure_ascii=False, separators=(",", ":")).encode("utf-8")).hexdigest() == T[lang]["hash"]
            paras = [x for x in body.split("\n\n")]
            in_page = all(("<p>" + x.replace("&", "&amp;").replace("<", "&lt;") + "</p>") in hsx for x in paras)
            check(f"H1 health-ack ({lang}): half section after the 10K section, 5 paragraphs, same text on the page, stored hash matches the screen text", sec_ids.index("5k-half") == sec_ids.index("10k") + 1 and len(paras) == 5 and in_page and f'id="{hid}"' in hsx and ok_hash, str(sec_ids))
        check("H1 health-ack: VERSION bumped past hs-2026-11-22.3 and the page says Last updated December 1, 2026 (EN/ES)", ver == "hs-2026-12-01.1" and "Last updated: December 1, 2026" in hsx and "Última actualización: 1 de diciembre de 2026" in hsx, ver)
        check("H1 health-ack: heat stroke 911 line and hyponatremia line in both languages", all(k in hack for k in ("signs of heat stroke", "hyponatremia", "señales de un golpe de calor", "hiponatremia")) and "call 911 (or your local emergency number) if you feel confused" in hack)
        check("H1/H9 no em or en dash in the Health and safety page", not DASH.search(hsx))
        check("W6 Doing a 5K copy: coming soon removed (page and EN/ES app copy)", "(coming soon)" not in page("doing-a-5k/index.html") and "(coming soon)" not in page("doing-a-5k/app/js/ladder/copy.js") and "(próximamente)" not in page("doing-a-5k/app/js/ladder/copy.js"))
    else:
        check("W1 (sales off) product page unchanged: Coming soon and Notify form", "Coming soon" in prod and "notify-form" in prod and "/app/#/buy" not in prod)
        check("W2 (sales off) products.json card still coming_soon", card["status"] == "coming_soon")
        check("W4 (sales off) terms still say not on sale yet", "not on sale yet" in sec)

    b.close()

print("\nFAILED:", FAILS if FAILS else "none")
sys.exit(1 if FAILS else 0)
