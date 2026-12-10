# Browser check of the 75-Day grace UI. The flag is forced ON or OFF per case (flags.js is intercepted); the shipped file is ON since go-live.
# Run from the repo root through run.sh, or: ACTM_BASE=http://127.0.0.1:8821/75-day/app/ python3 75-day/app/tests/t_grace.py
from t_lib import *
FLAG_ON = "export const flags = { graceDays: true };\nexport const GRACE_PER_ATTEMPT = 3;\n"
with sync_playwright() as p:
    b = p.chromium.launch()
    for flag_on in (False, True):
        ctx, pg = new_ctx(b, mock="2026-12-01T11:00:00")
        if flag_on:
            ctx.route("**/75-day/app/js/flags.js", lambda r: r.fulfill(status=200, content_type="application/javascript", body=FLAG_ON))
        start(pg); onboard_all_in(pg)
        s = state(pg); k0 = s["startDate"]
        # Day 1 is missed. Day 2 midday: Day 1 is locked.
        pg.evaluate("window.__75_MOCK_NOW = '2026-12-02T12:00:00'")
        pg.evaluate("location.hash='#/progress'"); pg.wait_for_timeout(150); pg.evaluate("location.hash='#/today'"); pg.wait_for_timeout(300)
        t = pg.inner_text("#app-main")
        st = state(pg)
        if not flag_on:
            check("flag OFF: a missed day shows the restart screen with the old text", pg.locator("#restart-screen").count() == 1 and "wasn't complete, so this attempt ends here" in t and "grace" not in t.lower())
        else:
            check("flag ON: the missed day used a grace day, no restart screen", pg.locator("#restart-screen").count() == 0 and st["days"][k0].get("graceDay") is True)
            check("flag ON: the grace notice says 'Grace days left: 2. Safety days are separate.'", "A grace day kept your streak going. Grace days left: 2. Safety days are separate." in t)
            check("flag ON: a late Safety day option is offered, and 'Got it' is there", pg.locator("#grace-safety").count() == 1 and pg.locator("#grace-ok").count() == 1)
            pg.click("#grace-safety"); pg.wait_for_timeout(300)
            st = state(pg)
            check("flag ON: marking it a Safety day gives the grace day back", st["days"][k0].get("safetyDay") is True and not st["days"][k0].get("graceDay") and pg.locator("#grace-notice").count() == 0)
        check("no page errors", not pg.errors, str(pg.errors[:2]))
        ctx.close()
    b.close()
print("\nFAILS:", FAILS)
sys.exit(1 if FAILS else 0)
