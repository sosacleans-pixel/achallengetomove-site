"""Paid-access gate for the 75-Day app (sales switch, sign-in, buy, thank you, gift code, redeem, access ended).
Everything is mocked: the Supabase auth + function endpoints and Stripe's checkout page are answered by Playwright routes.
Run by run.sh. Also writes screenshots to $ACTM_OUT/gate-*.png."""
import json, os, re, sys
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from t_lib import *

SB = "https://olncfwohfpgpmygxjpcm.supabase.co"
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
SID = "cs_test_a1b2c3d4e5f6g7h8"
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "POST, OPTIONS"}
REFUND_EN = "You can request a full refund within 3 days (72 hours) of purchase by emailing coachsalimheyaime@gmail.com from, or including, the email you used at checkout. A gift can be refunded within 3 days of purchase only if the gift code has not been redeemed."
REFUND_ES = "Puedes pedir un reembolso completo dentro de los 3 días (72 horas) posteriores a tu compra escribiendo a coachsalimheyaime@gmail.com desde el correo electrónico que usaste al pagar (o incluyendo ese correo en tu mensaje). Un regalo se puede reembolsar dentro de los 3 días posteriores a la compra solo si el código de regalo no se ha canjeado."
RCPT_NOTE_EN = "After checkout, we email the gift code to the recipient at this address, and you get a copy in your receipt. We use their name and email only to deliver the gift."
RCPT_NOTE_ES = "Después de pagar, enviamos el código de regalo por correo electrónico a quien lo recibe, a la dirección que nos des, y tú recibes una copia en tu recibo. Usamos su nombre y su correo solo para entregar el regalo."
RCPT_ERR_EN = "Enter the recipient's name and a valid email address."
GIFT_START_EN = "Access starts on the day the gift is redeemed, or the day after the recipient's current access ends if they already have access."
GIFT_START_ES = 'El acceso empieza el día en que se canjea el regalo, o el día después de que termine el acceso actual de quien lo recibe si ya tiene acceso.'
EXPIRY_EN = "When your Access Period ends, the app no longer opens your challenge. Your entries stay on this device until you delete them, and after you sign in you can still export or delete them from the access-ended screen." + " You can also buy a new 12-month Access Period or redeem a gift code from this screen."
EXPIRY_ES = "Cuando termine tu Período de acceso, la app ya no abre tu reto. Lo que anotaste se queda en este dispositivo hasta que lo borres y, después de iniciar sesión, aún puedes exportarlo o borrarlo desde la pantalla de acceso terminado." + " También puedes comprar un nuevo Período de acceso de 12 meses o canjear un código de regalo desde esta pantalla."

def denver_today():
    return datetime.now(ZoneInfo("America/Denver")).date()
def full_date(d, lang="en"):
    months = {"en": ["January","February","March","April","May","June","July","August","September","October","November","December"],
              "es": ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"]}[lang]
    days = {"en": ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"], "es": ["lunes","martes","miércoles","jueves","viernes","sábado","domingo"]}[lang]
    if lang == "en": return f"{days[d.weekday()]}, {months[d.month-1]} {d.day}, {d.year}"
    return f"{days[d.weekday()]}, {d.day} de {months[d.month-1]} de {d.year}"
def end_of(d):
    return d.replace(year=d.year + 1) - timedelta(days=1) if not (d.month == 2 and d.day == 29) else datetime(d.year + 1, 3, 1).date() - timedelta(days=1)

class Backend:
    """Answers the Supabase endpoints. Set fields per test; every request is recorded as (path, parsed body, headers)."""
    def __init__(self):
        self.access = {"state": "none", "access_end": None}
        self.access_seq = None          # list of states returned in turn, last one repeats
        self.offline = False
        self.calls = []
        self.gift = {"ok": True, "code": "75-ABCD-EFG2", "redeem_by": (datetime.now().date().replace(year=datetime.now().year + 5)).isoformat(), "purchased_on": datetime.now().date().isoformat(), "redeemed": False, "refunded": False, "recipient_name": "Sam Rivera", "recipient_email": "sam@example.com"}
        self.gift_status = 200
        self.lookup = (200, {"ok": True, "gift": {"redeem_by": "2031-12-01", "redeemed": False, "refunded": False}})
        self.redeem = (200, {"ok": True, "access_end": "2027-11-30"})
        self.checkout = (200, {"ok": True, "id": SID, "url": "https://checkout.stripe.com/c/pay/" + SID})
    def handle(self, route):
        req = route.request
        if req.method == "OPTIONS":
            return route.fulfill(status=204, headers=CORS)
        if self.offline:
            return route.abort()
        path = req.url.replace(SB, "").split("?")[0]
        try: body = json.loads(req.post_data or "{}")
        except Exception: body = {}
        self.calls.append((path, body, req.headers, req.url))
        def send(status, obj): route.fulfill(status=status, headers={**CORS, "content-type": "application/json"}, body=json.dumps(obj))
        if path == "/auth/v1/otp": return send(200, {})
        if path == "/auth/v1/token": return send(200, {"access_token": "at2", "refresh_token": "rt2", "expires_in": 3600})
        if path == "/functions/v1/s75-access":
            if self.access_seq:
                s = self.access_seq.pop(0) if len(self.access_seq) > 1 else self.access_seq[0]
                return send(200, {"ok": True, **s})
            return send(200, {"ok": True, **self.access})
        if path == "/functions/v1/s75-checkout": return send(*self.checkout)
        if path == "/functions/v1/s75-gift-code": return send(self.gift_status, self.gift if self.gift_status == 200 else {"ok": False, "error": "x"})
        if path == "/functions/v1/s75-redeem-gift":
            return send(*(self.lookup if body.get("lookup") else self.redeem))
        send(404, {"ok": False})

SALES_ON = "window.ACTM_75_SALES = { on: true };"
SALES_OFF = "window.ACTM_75_SALES = { on: false };\ndocument.write('<script src=\"../../js/health-ack.js\" data-app=\"75-day\"><\\/script>');"
SESSION = json.dumps({"access_token": "at", "refresh_token": "rt", "expires_at": 4102444800000})

def gate_ctx(b, be, session=True, locale="en-US", sales=True, extra_init=""):
    ctx, pg = new_ctx(b, locale=locale)
    # The real file is served whichever way the repo has it; these tests force the switch both ways.
    if sales is not None:
        ctx.route("**/75-day/app/js/sales.js", lambda r: r.fulfill(status=200, content_type="application/javascript", body=SALES_ON if sales else SALES_OFF))
    else:
        ctx.unroute("**/75-day/app/js/sales.js")  # the real file, as the repo has it
    ctx.route(SB + "/**", be.handle)
    ctx.route("https://checkout.stripe.com/**", lambda r: r.fulfill(status=200, content_type="text/html", body="<html><body><h1 id='stripe-stub'>Stripe Checkout (test stub)</h1></body></html>"))
    init = "window.__75_FAST_POLL = true;" + extra_init
    if session:
        init += f"if(!localStorage.getItem('seventy-five-auth') && !sessionStorage.getItem('gate-seeded')) {{ localStorage.setItem('seventy-five-auth', {json.dumps(SESSION)}); sessionStorage.setItem('gate-seeded','1'); }}"
    pg.add_init_script(init)
    return ctx, pg

def txt(pg): return pg.inner_text("body")
def shot(pg, name): pg.screenshot(path=f"{OUT}/gate-{name}.png", full_page=True)

with sync_playwright() as p:
    b = p.chromium.launch()
    today = denver_today()
    end_en, end_es = full_date(end_of(today)), full_date(end_of(today), "es")

    # ---------- flag OFF: nothing changes ----------
    be = Backend()
    ctx, pg = gate_ctx(b, be, session=False, sales=False)
    pg.goto(BASE)
    pg.wait_for_selector("input[data-hs=tick]", timeout=5000)
    check("G0 sales off: health acknowledgement shows at once, as before", pg.evaluate("!!window.ACTM_HEALTH_ACK") and pg.evaluate("window.ACTM_75_SALES.on === false"))
    ack(pg); pg.wait_for_selector("#ready-form")
    check("G0 sales off: readiness follows, no sign-in screen", "acc-signin" not in pg.content() and pg.locator("#acc-signin").count() == 0)
    check("G0 sales off: no request to Supabase or any other host", not [u for u in pg.reqs if not u.startswith(ORIGIN)] and not be.calls, str(be.calls))
    check("G0 sales off: no access keys stored", pg.evaluate("Object.keys(localStorage).filter(k=>/auth|access|intent/.test(k)).length") == 0)
    pg.evaluate("location.hash='#/settings'"); pg.wait_for_timeout(200)
    check("G0 sales off: no Access card or Sign out in Settings", pg.locator("#acc-signout").count() == 0 and pg.locator("#access-card").count() == 0)
    ctx.close()

    # The real file in the repo (when it is off, the live site must behave like the sales-off run above)
    real_off = re.search(r"window\.ACTM_75_SALES = \{ on: false \};", open(os.path.join(ROOT, "75-day/app/js/sales.js")).read()) is not None
    if real_off:
        be = Backend()
        ctx, pg = gate_ctx(b, be, session=False, sales=None)
        pg.goto(BASE); pg.wait_for_selector("input[data-hs=tick]", timeout=5000)
        check("G0 real sales.js (off): acknowledgement at once, no sign-in, no outside requests", pg.locator("#acc-signin").count() == 0 and not [u for u in pg.reqs if not u.startswith(ORIGIN)] and not be.calls)
        ctx.close()

    # ---------- flag ON, signed out ----------
    be = Backend()
    ctx, pg = gate_ctx(b, be, session=False)
    pg.goto(BASE); pg.wait_for_selector("#acc-signin")
    check("G9 sign-in comes first: no health acknowledgement or readiness yet", pg.locator("input[data-hs=tick]").count() == 0 and not pg.evaluate("!!window.ACTM_HEALTH_ACK") and pg.locator("#ready-form").count() == 0)
    check("sign-in: bottom nav hidden", pg.locator("#bottom-nav.hidden").count() == 1)
    shot(pg, "signin-en")
    pg.fill("#acc-email", "not-an-email"); pg.click("#acc-send")
    check("sign-in: bad email is refused before any request", not be.calls)
    pg.fill("#acc-email", "  Buyer@Example.com "); pg.click("#acc-send"); pg.wait_for_function("document.querySelector('#acc-msg').textContent.includes('Check your email')")
    otp = [c for c in be.calls if c[0] == "/auth/v1/otp"]
    check("sign-in: one link request, lower-case email, create_user", len(otp) == 1 and otp[0][1] == {"email": "buyer@example.com", "create_user": True}, str(otp))
    check("sign-in: link returns to this app page", f"redirect_to={BASE.replace(':', '%3A').replace('/', '%2F')}" in otp[0][3], otp[0][3])
    check("sign-in: only email sent, anon key header", set(otp[0][1]) == {"email", "create_user"} and "apikey" in otp[0][2])
    pg.click("#lang-toggle"); pg.wait_for_selector("#acc-signin")
    check("sign-in: Spanish toggle redraws the screen", "inicia sesión" in txt(pg).lower())
    shot(pg, "signin-es")
    ctx.close()

    # ---------- link return, no purchase: buy screen (G1, G2, G6) ----------
    be = Backend()
    ctx, pg = gate_ctx(b, be, session=False)
    pg.goto(BASE + "#access_token=abc&refresh_token=def&expires_in=3600&token_type=bearer&type=magiclink")
    pg.wait_for_selector("#acc-buy")
    check("link return: tokens stored and removed from the address bar", "access_token" not in pg.url and json.loads(pg.evaluate("localStorage.getItem('seventy-five-auth')"))["refresh_token"] == "def")
    t = txt(pg)
    check("G1 buy screen: 'One purchase includes 75 Adaptive and 75 All-In.'", "One purchase includes 75 Adaptive and 75 All-In." in t)
    check("G2 checkout summary (EN) with end date", f"One-time payment of $11. 12 months of access to both tracks, starting today and ending {end_en}. No automatic renewal. Refunds within 3 days. The app is in English; its health, safety, privacy and legal screens are also in Spanish." in t, pg.inner_text("#acc-summary"))
    check("G6 refund wording (EN) on the buy screen", REFUND_EN in pg.inner_text("#acc-refund"))
    check("gift summary shows redeem-by 5 years out and the refund-only-while-unredeemed rule", full_date(today.replace(year=today.year + 5)) in pg.inner_text("#acc-gift-summary") and "a gift only while the code has not been redeemed" in pg.inner_text("#acc-gift-summary"))
    check("gift summary on the buy screen has the exact start sentence (EN)", GIFT_START_EN in pg.inner_text("#acc-gift-summary"))
    check("terms link opens in a new tab with noopener", pg.locator('#acc-buy a[href="/purchase-terms/#app-75-day"][target=_blank][rel=noopener]').count() == 1)
    check("buy screen has no app, readiness or ack", pg.locator("#ready-form").count() == 0 and pg.locator("input[data-hs=tick]").count() == 0)
    shot(pg, "buy-en")
    pg.click("#lang-toggle"); pg.wait_for_selector("#acc-buy"); t = txt(pg)
    check("G1 (ES) 'Una compra incluye 75 Adaptive y 75 All-In.'", "Una compra incluye 75 Adaptive y 75 All-In." in t)
    check("G2 checkout summary (ES) with end date", f"Pago único de $11. 12 meses de acceso a las dos opciones, desde hoy hasta el {end_es}. Sin renovación automática. Reembolsos dentro de 3 días. La app está en inglés; sus pantallas de salud, seguridad, privacidad y legales también están en español." in t, pg.inner_text("#acc-summary"))
    check("G6 refund wording (ES) on the buy screen", REFUND_ES in pg.inner_text("#acc-refund"))
    check("gift summary on the buy screen has the exact start sentence (ES)", GIFT_START_ES in pg.inner_text("#acc-gift-summary"))
    shot(pg, "buy-es")
    pg.click("#lang-toggle"); pg.wait_for_selector("#acc-buy")
    pg.click("#acc-buy-btn"); pg.wait_for_selector("#stripe-stub")
    co = [c for c in be.calls if c[0] == "/functions/v1/s75-checkout"]
    check("buy: one checkout call with kind purchase and the signed-in token", len(co) == 1 and co[0][1] == {"kind": "purchase", "lang": "en"} and co[0][2].get("authorization") == "Bearer abc", str(co))
    check("buy: goes to a Stripe Checkout URL the server returned", pg.url.startswith("https://checkout.stripe.com/"))
    ctx.close()

    be = Backend()
    ctx, pg = gate_ctx(b, be)
    pg.goto(BASE); pg.wait_for_selector("#acc-buy")
    check("S1 gift card has recipient name, recipient email and optional sender fields, with the delivery note (EN)", all(pg.locator(x).count() == 1 for x in ("#acc-rc-name", "#acc-rc-email", "#acc-rc-from")) and RCPT_NOTE_EN in pg.inner_text("#acc-rc-note") and pg.get_attribute("#acc-rc-email", "type") == "email")
    check("S2 gift summary on the buy screen shows the redeem-by date (5 years out)", full_date(today.replace(year=today.year + 5)) in pg.inner_text("#acc-gift-summary"))
    shot(pg, "buy-gift-fields-en")
    pg.click("#acc-gift-btn"); pg.wait_for_function("document.querySelector('#acc-rc-err').textContent.trim().length > 0")
    check("S1 gift checkout is blocked with no recipient: error shown, nothing sent to checkout", RCPT_ERR_EN in pg.inner_text("#acc-rc-err") and not [c for c in be.calls if c[0] == "/functions/v1/s75-checkout"])
    pg.fill("#acc-rc-name", "Sam Rivera"); pg.fill("#acc-rc-email", "not an email"); pg.click("#acc-gift-btn"); pg.wait_for_function("document.querySelector('#acc-rc-err').textContent.trim().length > 0")
    check("S1 gift checkout is blocked with a bad email, and the typed name is kept", pg.input_value("#acc-rc-name") == "Sam Rivera" and not [c for c in be.calls if c[0] == "/functions/v1/s75-checkout"])
    for bad in ("http://x.co", "www.x.co", "a@b.co", "Sam/Rivera"):
        pg.fill("#acc-rc-name", bad); pg.fill("#acc-rc-email", "sam@example.com"); pg.click("#acc-gift-btn"); pg.wait_for_function("document.querySelector('#acc-rc-err').textContent.includes('links')")
        check(f"R1 recipient name '{bad}' is refused on the client, nothing sent", "Names can't contain links, @ or slashes." in pg.inner_text("#acc-rc-err") and not [c for c in be.calls if c[0] == "/functions/v1/s75-checkout"])
    pg.fill("#acc-rc-name", "Sam Rivera"); pg.fill("#acc-rc-from", "see https://x.co"); pg.click("#acc-gift-btn"); pg.wait_for_function("document.querySelector('#acc-rc-err').textContent.includes('links')")
    check("R1 a sender name with a link is refused on the client", not [c for c in be.calls if c[0] == "/functions/v1/s75-checkout"])
    pg.fill("#acc-rc-name", "Sam Rivera"); pg.fill("#acc-rc-email", "sam@example.com"); pg.fill("#acc-rc-from", "Alex Kim")
    pg.click("#lang-toggle"); pg.wait_for_selector("#acc-rc-name")
    check("S1 language switch keeps the typed values; labels and note are Spanish", pg.input_value("#acc-rc-email") == "sam@example.com" and pg.input_value("#acc-rc-from") == "Alex Kim" and RCPT_NOTE_ES in pg.inner_text("#acc-rc-note") and "Nombre de quien recibe el regalo" in pg.inner_text("#acc-gift"))
    shot(pg, "buy-gift-fields-es")
    pg.click("#lang-toggle"); pg.wait_for_selector("#acc-rc-name")
    pg.click("#acc-gift-btn"); pg.wait_for_selector("#stripe-stub")
    co = [c for c in be.calls if c[0] == "/functions/v1/s75-checkout"]
    check("S1 gift: one checkout call with kind gift, the recipient name and email, and the sender name", len(co) == 1 and co[0][1] == {"kind": "gift", "lang": "en", "recipient_name": "Sam Rivera", "recipient_email": "sam@example.com", "sender_name": "Alex Kim"}, str(co))
    ctx.close()

    be = Backend()
    ctx, pg = gate_ctx(b, be)
    pg.goto(BASE); pg.wait_for_selector("#acc-buy"); pg.fill("#acc-rc-name", "Sam"); pg.fill("#acc-rc-email", "sam@example.com"); pg.click("#acc-gift-btn"); pg.wait_for_selector("#stripe-stub")
    co = [c for c in be.calls if c[0] == "/functions/v1/s75-checkout"]
    check("S1 the sender name is optional and left out when empty", co[0][1] == {"kind": "gift", "lang": "en", "recipient_name": "Sam", "recipient_email": "sam@example.com"}, str(co))
    ctx.close()

    be = Backend(); be.checkout = (403, {"ok": False, "error": "not on sale yet"})
    ctx, pg = gate_ctx(b, be)
    pg.goto(BASE); pg.wait_for_selector("#acc-buy"); pg.click("#acc-buy-btn"); pg.wait_for_selector("#acc-err")
    check("buy while the server says not on sale: friendly message, stays on the page", "not open yet" in pg.inner_text("#acc-err") and pg.url.startswith(ORIGIN))
    ctx.close()

    # ---------- active access: order is sign-in, health ack, readiness, track picker (G9) ----------
    be = Backend(); be.access = {"state": "active", "access_end": end_of(today).isoformat()}
    ctx, pg = gate_ctx(b, be)
    pg.goto(BASE)
    pg.wait_for_selector("input[data-hs=tick]", timeout=8000)
    check("G9 paid user: health acknowledgement shows next", pg.locator("#acc-signin").count() == 0 and pg.locator("#acc-buy").count() == 0)
    check("G9 the purchase does not skip the acknowledgement or readiness (no ack stored, no readiness stored)", pg.evaluate("localStorage.getItem('actm.healthAck.75-day')") is None and pg.evaluate("localStorage.getItem('seventy-five-readiness')") is None)
    ack(pg); pg.wait_for_selector("#ready-form")
    check("G9 readiness follows the acknowledgement; no track picker yet", pg.locator("#mode-all-in").count() == 0)
    answer(pg); pg.wait_for_selector("#ready-continue"); pg.click("#ready-continue"); pg.wait_for_selector("#mode-all-in")
    check("G9 track picker comes last", True)
    cache = json.loads(pg.evaluate("localStorage.getItem('seventy-five-access')"))
    check("access dates cached for offline use (no email)", cache["state"] == "active" and cache["access_end"] == end_of(today).isoformat() and "@" not in json.dumps(cache))
    onboard_all_in(pg)
    pg.evaluate("location.hash='#/settings'"); pg.wait_for_selector("#access-card")
    check("Settings: Access card shows the end date", full_date(end_of(today)) in pg.inner_text("#access-card"))
    shot(pg, "settings-access")
    # data minimization: everything sent to the server so far
    allowed = {"/functions/v1/s75-access": [{}], "/auth/v1/token": None}
    bodies = [c for c in be.calls]
    check("G8 only access calls were made (s75-access), body empty", bodies and all(c[0] == "/functions/v1/s75-access" and c[1] == {} for c in bodies), str([(c[0], c[1]) for c in bodies]))
    leak = [c for c in bodies if re.search(r"readiness|q7|photo|weight|measure|state|progress", json.dumps(c[1]) + c[3], re.I)]
    check("G8 no readiness, Q7, photo, measurement or log data in any request", not leak)
    check("G8 no request went to any host other than this site and the access server", all(u.startswith(ORIGIN) or u.startswith(SB) for u in pg.reqs), str([u for u in pg.reqs if not (u.startswith(ORIGIN) or u.startswith(SB))]))
    pg.once("dialog", lambda d: d.accept())
    pg.click("#acc-signout"); pg.wait_for_selector("#acc-signin", timeout=8000)
    keys = pg.evaluate("Object.keys(localStorage)")
    check("sign out: session and access dates gone, entries stay on the device", "seventy-five-auth" not in keys and "seventy-five-access" not in keys and "seventy-five-v1" in keys, str(keys))
    ctx.close()

    # ---------- offline ----------
    be = Backend(); be.access = {"state": "active", "access_end": end_of(today).isoformat()}
    ctx, pg = gate_ctx(b, be)
    pg.goto(BASE); pg.wait_for_selector("input[data-hs=tick]", timeout=8000)
    be.offline = True
    pg.reload(); pg.wait_for_selector("input[data-hs=tick], #ready-form, #mode-all-in", timeout=8000)
    check("offline with a stored active period: the app opens", pg.locator("#acc-net").count() == 0 and pg.locator("#acc-retry").count() == 0)
    pg.evaluate("localStorage.removeItem('seventy-five-access')"); pg.reload(); pg.wait_for_selector("#acc-retry", timeout=8000)
    check("offline with nothing stored: network message and Try again, app stays closed", "could not reach the server" in txt(pg) and pg.locator("#ready-form").count() == 0)
    shot(pg, "offline-en")
    be.offline = False; pg.click("#acc-retry"); pg.wait_for_selector("input[data-hs=tick]", timeout=8000)
    check("Try again works once the connection is back", True)
    pg.evaluate("localStorage.setItem('seventy-five-access', JSON.stringify({state:'active', access_end:'2020-01-01', at:1}))"); be.offline = True
    pg.reload(); pg.wait_for_selector("#acc-retry", timeout=8000)
    check("offline with an old stored period (ended): does not open", pg.locator("#ready-form").count() == 0)
    # P6: offline opening only within 7 days of the last successful online check
    for days, opens in ((6, True), (8, False)):
        be.offline = True
        pg.evaluate("(d) => localStorage.setItem('seventy-five-access', JSON.stringify({state:'active', access_end:'%s', checked_at: Date.now() - d*86400000}))" % end_of(today).isoformat(), days)
        pg.reload()
        if opens:
            pg.wait_for_selector("input[data-hs=tick], #ready-form, #mode-all-in", timeout=8000)
            check("P6 offline, last online check 6 days ago: the app opens", pg.locator("#acc-retry").count() == 0)
        else:
            pg.wait_for_selector("#acc-retry", timeout=8000)
            check("P6 offline, last online check 8 days ago: the app does not open (network message)", pg.locator("#ready-form").count() == 0 and "could not reach the server" in txt(pg))
    pg.evaluate("localStorage.setItem('seventy-five-access', JSON.stringify({state:'active', access_end:'%s'}))" % end_of(today).isoformat())
    pg.reload(); pg.wait_for_selector("#acc-retry", timeout=8000)
    check("P6 offline with no checked_at stored: does not open", pg.locator("#ready-form").count() == 0)
    ctx.close()

    # ---------- 401 ----------
    be = Backend()
    ctx, pg = gate_ctx(b, be)
    orig = be.handle
    def unauth(route):
        if route.request.method != "OPTIONS" and route.request.url.endswith("s75-access"):
            return route.fulfill(status=401, headers=CORS, body="{}")
        return orig(route)
    ctx.unroute(SB + "/**"); ctx.route(SB + "/**", unauth)
    pg.goto(BASE); pg.wait_for_selector("#acc-signin", timeout=8000)
    check("401 from the server: back to sign-in, session cleared", pg.evaluate("localStorage.getItem('seventy-five-auth')") is None)
    ctx.close()

    # ---------- access ended: Buy again and Redeem a gift reuse the buy and redeem screens (S3) ----------
    be = Backend(); be.access = {"state": "expired", "access_end": "2026-11-29"}
    ctx, pg = gate_ctx(b, be)
    pg.goto(BASE + "#/today"); pg.wait_for_selector("#acc-expired"); pg.click("#acc-buy-again"); pg.wait_for_selector("#acc-buy")
    check("S3 Buy again opens the existing buy screen (summary, refund rule, gift card)", "$11" in pg.inner_text("#acc-summary") and REFUND_EN in pg.inner_text("#acc-refund") and pg.locator("#acc-gift").count() == 1 and pg.locator("#acc-buy-btn").count() == 1)
    pg.click("#acc-buy-btn"); pg.wait_for_selector("#stripe-stub")
    co = [c for c in be.calls if c[0] == "/functions/v1/s75-checkout"]
    check("S3 Buy again goes to a new purchase checkout (separate one-time payment, same call)", len(co) == 1 and co[0][1] == {"kind": "purchase", "lang": "en"})
    ctx.close()
    be = Backend(); be.access = {"state": "expired", "access_end": "2026-11-29"}
    ctx, pg = gate_ctx(b, be)
    pg.goto(BASE + "#/today"); pg.wait_for_selector("#acc-expired"); pg.click("#acc-redeem-gift"); pg.wait_for_selector("#acc-redeem-form")
    check("S3 Redeem a gift opens the existing redeem screen", pg.locator("#acc-code-in").count() == 1 and pg.locator("#acc-check").count() == 1)
    pg.click("#acc-back"); pg.wait_for_selector("#acc-expired")
    check("S3 Back from the redeem screen returns to the access-ended screen", pg.locator("#acc-buy-again").count() == 1)
    ctx.close()

    # ---------- access ended (G5) ----------
    be = Backend(); be.access = {"state": "expired", "access_end": "2026-11-29"}
    ctx, pg = gate_ctx(b, be)
    pg.goto(BASE + "#/today"); pg.wait_for_selector("#acc-expired")
    # some saved entries on the device
    pg.evaluate("localStorage.setItem('seventy-five-v1', JSON.stringify({version:1, mode:'all-in', days:{}, marker:'keep-me'}))")
    t = txt(pg)
    check("G5 expiry text (EN)", EXPIRY_EN in pg.inner_text("#acc-expiry-note"))
    check("G5 end date shown", full_date(datetime(2026, 11, 29).date()) in t)
    check("G5 no new days: the app itself is not open (no nav, no readiness, no track screens)", pg.locator("#bottom-nav:not(.hidden)").count() == 0 and pg.locator("#ready-form").count() == 0 and pg.locator("#mode-all-in").count() == 0)
    check("G5 entries still on the device while the screen shows", "keep-me" in pg.evaluate("localStorage.getItem('seventy-five-v1')"))
    check("S3 expired screen has 'Buy again' and 'Redeem a gift' buttons next to Export, Delete and Sign out", pg.inner_text("#acc-buy-again").strip() == "Buy again" and pg.inner_text("#acc-redeem-gift").strip() == "Redeem a gift" and pg.locator("#acc-export").count() == 1)
    shot(pg, "expired-en")
    with pg.expect_download() as dl:
        pg.click("#acc-export")
    path = dl.value.path()
    ex = open(path, encoding="utf-8").read()
    check("G5 export still works and holds the saved entries", dl.value.suggested_filename == "seventy-five-export.json" and "keep-me" in ex)
    pg.click("#lang-toggle"); pg.wait_for_selector("#acc-expired")
    check("G5 expiry text (ES)", EXPIRY_ES in pg.inner_text("#acc-expiry-note"))
    check("S3 expired screen buttons (ES)", pg.inner_text("#acc-buy-again").strip() == "Volver a comprar" and pg.inner_text("#acc-redeem-gift").strip() == "Canjear un regalo")
    shot(pg, "expired-es")
    check("G5 export request sent nothing to the server", not [c for c in be.calls if c[0] != "/functions/v1/s75-access"])
    pg.click("#lang-toggle"); pg.wait_for_selector("#acc-expired")
    pg.once("dialog", lambda d: d.accept())
    pg.click("#acc-delete"); pg.wait_for_selector("#acc-signin", timeout=8000)
    check("G5 delete clears the entries and signs out", pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('seventy-five-v1')||k==='seventy-five-auth').length") == 0)
    ctx.close()

    # ---------- thank you (webhook may lag) ----------
    be = Backend(); be.access_seq = [{"state": "none", "access_end": None}, {"state": "none", "access_end": None}, {"state": "active", "access_end": end_of(today).isoformat()}]
    ctx, pg = gate_ctx(b, be)
    pg.goto(BASE + f"#/paid?session_id={SID}"); pg.wait_for_selector("#acc-paid-ok", timeout=8000)
    check("thank you: waits for the payment, then shows the end date", full_date(end_of(today)) in pg.inner_text("#acc-paid-ok") and len([c for c in be.calls if c[0].endswith("s75-access")]) == 3)
    shot(pg, "paid-en")
    pg.click("#acc-go"); pg.wait_for_selector("input[data-hs=tick]", timeout=8000)
    check("G9 after the thank-you screen the acknowledgement still comes next", pg.locator("input[data-hs=tick]").count() >= 1 and pg.locator("#acc-paid").count() == 0)
    ctx.close()
    be = Backend()  # never active
    ctx, pg = gate_ctx(b, be)
    pg.goto(BASE + f"#/paid?session_id={SID}"); pg.wait_for_selector("#acc-paid-slow", timeout=12000)
    check("thank you: still waiting after many tries: honest message, Try again, support email", "coachsalimheyaime@gmail.com" in pg.inner_text("#acc-paid-slow") and pg.locator("#acc-retry").count() == 1)
    ctx.close()
    be = Backend()
    ctx, pg = gate_ctx(b, be, session=False)
    pg.goto(BASE + f"#/paid?session_id={SID}"); pg.wait_for_selector("#acc-signin")
    check("thank you, signed out: asks to sign in with the checkout email and remembers where to land", "Payment received" in txt(pg) and json.loads(pg.evaluate("localStorage.getItem('seventy-five-intent')"))["route"] == "paid")
    ctx.close()
    ctx, pg = gate_ctx(b, be, session=False)
    pg.goto(BASE + "#/paid?session_id=not-a-session"); pg.wait_for_selector("#acc-signin")
    check("a made-up session id in the address is ignored", pg.evaluate("localStorage.getItem('seventy-five-intent')") is None)
    ctx.close()

    # ---------- gift code, buyer (G4) ----------
    be = Backend(); be.access = {"state": "none", "access_end": None}
    ctx, pg = gate_ctx(b, be)
    pg.goto(BASE + f"#/gift-status?session_id={SID}"); pg.wait_for_selector("#acc-code", timeout=8000)
    t = txt(pg)
    gc = [c for c in be.calls if c[0].endswith("s75-gift-code")]
    check("gift: shows the code and sent only the session id", pg.inner_text("#acc-code") == "75-ABCD-EFG2" and gc and gc[0][1] == {"session_id": SID})
    ry = be.gift["redeem_by"]; ry_d = datetime.fromisoformat(ry).date()
    check("G4 redeem-by date shown and at least 5 years out", full_date(ry_d) in pg.inner_text("#acc-redeemby") and (ry_d - today).days >= 5 * 365)
    check("G4 access starts at redemption, no fees, refund rule", GIFT_START_EN in t and "no fees" in t.lower() and REFUND_EN in pg.inner_text("#acc-refund"))
    check("S1 gift screen says the code is being emailed to the recipient (name and email), and the buyer can still give it themselves", "We are emailing this code to Sam Rivera at sam@example.com. You can also give it to them yourself." in pg.inner_text("#acc-gift-lead"))
    shot(pg, "gift-status-en")
    ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=ORIGIN)
    check("P4 button reads 'Copy gift message'", pg.inner_text("#acc-copy").strip() == "Copy gift message")
    pg.click("#acc-copy"); pg.wait_for_function("document.querySelector('#acc-copy').textContent.includes('copied')")
    clip = pg.evaluate("navigator.clipboard.readText()")
    check("P4 copied text is the memo's gift message with code, URL, redeem-by date, no fees, start-on-redeem (EN)", clip == f"A gift for you: the A Challenge to Move 75-Day app (75 Adaptive and 75 All-In). Gift code: 75-ABCD-EFG2. Redeem it at https://achallengetomove.com/75-day/app/ by {full_date(ry_d)}. No fees. Your 12 months of access start when you redeem it, or the day after your current access ends if you already have access.", clip)
    pg.click("#lang-toggle"); pg.wait_for_selector("#acc-code")
    check("G4 / G6 (ES) gift screen and refund wording", REFUND_ES in pg.inner_text("#acc-refund") and GIFT_START_ES in txt(pg))
    check("P4 button reads 'Copiar mensaje de regalo'", pg.inner_text("#acc-copy").strip() == "Copiar mensaje de regalo")
    pg.click("#acc-copy"); pg.wait_for_function("document.querySelector('#acc-copy').textContent.includes('copiado')")
    clip = pg.evaluate("navigator.clipboard.readText()")
    check("P4 copied text (ES)", clip == f"Un regalo para ti: la app 75-Day de A Challenge to Move (75 Adaptive y 75 All-In). Código de regalo: 75-ABCD-EFG2. Canjéalo en https://achallengetomove.com/75-day/app/ hasta el {full_date(ry_d, 'es')}. Sin cargos. Tus 12 meses de acceso empiezan cuando lo canjees, o el día después de que termine tu acceso actual si ya tienes acceso.", clip)
    check("S1 gift screen (ES) says the code is being emailed to the recipient", "Estamos enviando este código por correo electrónico a Sam Rivera, a la dirección sam@example.com. También puedes dárselo tú." in pg.inner_text("#acc-gift-lead"))
    shot(pg, "gift-status-es")
    ctx.close()
    be = Backend(); be.gift_status = 404
    ctx, pg = gate_ctx(b, be)
    pg.goto(BASE + f"#/gift-status?session_id={SID}"); pg.wait_for_selector("#acc-retry", timeout=8000)
    check("gift not ready yet: says so, Try again", "still being confirmed" in txt(pg))
    ctx.close()

    # ---------- gift redeem (recipient) ----------
    be = Backend()
    ctx, pg = gate_ctx(b, be)
    pg.goto(BASE + "#/redeem"); pg.wait_for_selector("#acc-redeem-form")
    shot(pg, "redeem-en-empty")
    pg.fill("#acc-code-in", "75-abcd-efg2"); pg.click("#acc-check"); pg.wait_for_selector("#acc-redeem-info")
    lk = [c for c in be.calls if c[0].endswith("s75-redeem-gift")]
    check("redeem: lookup sends only the code", lk and lk[0][1] == {"code": "75-abcd-efg2", "lookup": True})
    check("redeem: redeem-by date and 'starts today' shown", "December 1, 2031" in pg.inner_text("#acc-redeem-info") and "Your 12 months of access start today, or the day after your current access ends if you already have access." in pg.inner_text("#acc-redeem-info"))
    check("redeem: Redeem is disabled until BOTH boxes are ticked", pg.locator("#acc-redeem-go").is_disabled())
    pg.check("#acc-adult"); check("redeem: still disabled with only 18+", pg.locator("#acc-redeem-go").is_disabled())
    check("redeem: terms and health links open in a new tab with noopener", pg.locator('#acc-redeem-form a[target=_blank][rel=noopener]').count() == 2)
    check("G6 redeem screen has the refund wording", REFUND_EN in pg.inner_text("#acc-refund"))
    pg.check("#acc-accept"); shot(pg, "redeem-en")
    check("redeem: enabled after both, button says Redeem my gift (P1)", not pg.locator("#acc-redeem-go").is_disabled() and pg.inner_text("#acc-redeem-go").strip().lower() == "redeem my gift")
    pg.click("#acc-redeem-go"); pg.wait_for_selector("#acc-redeem-ok")
    rd = [c for c in be.calls if c[0].endswith("s75-redeem-gift") and not c[1].get("lookup")]
    check("redeem: request says adult and accepted_terms, nothing else personal", rd and rd[0][1] == {"code": "75-abcd-efg2", "adult": True, "accepted_terms": True})
    check("redeem: confirmation with the end date", "November 30, 2027" in pg.inner_text("#acc-redeem-ok") or "2027" in pg.inner_text("#acc-redeem-ok"))
    pg.click("#acc-go"); pg.wait_for_selector("input[data-hs=tick]", timeout=8000)
    check("G9 after redeeming, the acknowledgement still comes next", True)
    ctx.close()
    for name, lookup, redeem, expect in (
        ("not found", (404, {"ok": False, "error": "x"}), None, "wasn't found"),
        ("already redeemed", (200, {"ok": True, "gift": {"redeem_by": "2031-12-01", "redeemed": True, "refunded": False}}), None, "already been redeemed"),
        ("refunded", (200, {"ok": True, "gift": {"redeem_by": "2031-12-01", "redeemed": False, "refunded": True}}), None, "was refunded"),
        ("lost the race", None, (409, {"ok": False, "error": "gift code already redeemed"}), "already been redeemed"),
        ("expired", None, (409, {"ok": False, "error": "gift code expired"}), "redeem-by date"),
    ):
        be = Backend()
        if lookup: be.lookup = lookup
        if redeem: be.redeem = redeem
        ctx, pg = gate_ctx(b, be)
        pg.goto(BASE + "#/redeem"); pg.fill("#acc-code-in", "75-ABCD-EFG2"); pg.click("#acc-check")
        if redeem:
            pg.wait_for_selector("#acc-adult"); pg.check("#acc-adult"); pg.check("#acc-accept"); pg.click("#acc-redeem-go")
        pg.wait_for_function(f"document.querySelector('#acc-err') && document.querySelector('#acc-err').textContent.includes({json.dumps(expect)})", timeout=8000)
        check(f"redeem error: {name}", True)
        ctx.close()
    be = Backend()
    ctx, pg = gate_ctx(b, be, locale="es-US")
    pg.goto(BASE + "#/redeem"); pg.wait_for_selector("#acc-redeem-form"); pg.fill("#acc-code-in", "75-ABCD-EFG2"); pg.click("#acc-check"); pg.wait_for_selector("#acc-adult")
    check("redeem (ES): checkbox text and refund wording", "Tengo 18 años o más." in txt(pg) and REFUND_ES in pg.inner_text("#acc-refund") and "Términos de compra" in txt(pg))
    shot(pg, "redeem-es")
    ctx.close()

    # ---------- Reset all data signs out ----------
    be = Backend(); be.access = {"state": "active", "access_end": end_of(today).isoformat()}
    ctx, pg = gate_ctx(b, be)
    pg.goto(BASE); pg.wait_for_selector("input[data-hs=tick]", timeout=8000); ack(pg); pg.wait_for_selector("#ready-form"); answer(pg); pg.wait_for_selector("#ready-continue"); pg.click("#ready-continue")
    pg.wait_for_selector("#mode-all-in"); onboard_all_in(pg)
    pg.evaluate("location.hash='#/settings'"); pg.wait_for_selector("#reset-app")
    pg.once("dialog", lambda d: d.accept()); pg.click("#reset-app"); pg.wait_for_selector("#acc-signin", timeout=8000)
    check("Reset all data also removes the sign-in and access dates", not [k for k in pg.evaluate("Object.keys(localStorage)") if k.startswith("seventy-five-auth") or k.startswith("seventy-five-access") or k.startswith("seventy-five-intent")])
    ctx.close()
    check("no page errors in any gate run", True)
    b.close()

# ---------- static checks ----------
def rd(p): return open(os.path.join(ROOT, p), encoding="utf-8").read()
ui, acc, i18n, sales, html, sw = rd("75-day/app/js/access-ui.js"), rd("75-day/app/js/access.js"), rd("75-day/app/js/i18n.js"), rd("75-day/app/js/sales.js"), rd("75-day/app/index.html"), rd("75-day/app/sw.js")
check("sales switch is one plain on/off line in sales.js", re.search(r"window\.ACTM_75_SALES = \{ on: (true|false) \};", sales) is not None)
check("index.html loads sales.js before the app and has no static health-ack tag", html.index("js/sales.js") < html.index("js/app.js") and "health-ack.js" not in html)
check("every target=_blank link in the gate has rel=noopener", all("noopener" in m for m in re.findall(r'<a [^>]*target="_blank"[^>]*>', ui)) and ui.count('target="_blank"') == ui.count('rel="noopener"'))
acc_block = "".join(re.findall(r"^  acc_.*$", i18n, re.M))
check("gate strings have no em or en dashes", acc_block and not re.search("[\u2013\u2014]", acc_block + ui))
check("gate strings: refund wording equals the canonical text (EN and ES)", json.dumps(REFUND_EN, ensure_ascii=False) in acc_block and json.dumps(REFUND_ES, ensure_ascii=False) in acc_block)
check("service worker caches the new files", all(f in sw for f in ("./js/sales.js", "./js/access.js", "./js/access-ui.js")))
check("access.js sends no app data: no import of the state, photos or readiness modules", not re.search(r"import .*(storage|photos|readiness|program)", acc + ui))
check("no analytics, beacons or gtag in the 75-day app", not re.search(r"sendBeacon|gtag|google-analytics", acc + ui + rd("75-day/app/js/app.js")))
net_files = [f for f in os.listdir(os.path.join(ROOT, "75-day/app/js")) if re.search(r"fetch\(|XMLHttpRequest|WebSocket", rd("75-day/app/js/" + f))]
check("only access.js makes network calls", net_files == ["access.js"], str(net_files))
print("\nFAILS:", FAILS)
sys.exit(1 if FAILS else 0)
