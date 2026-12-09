import struct, zlib, os
from t_lib import *
from PIL import Image
import io

ALL = []
def snap(pg, label=""):
    t = pg.inner_text("body")
    ALL.append((label, t)); return t

def goto_hash(pg, h):
    pg.evaluate(f"location.hash = '{h}'"); pg.wait_for_timeout(150)

def set_now(pg, iso):
    pg.evaluate(f"window.__75_MOCK_NOW = {json.dumps(iso)}")
    pg.evaluate("location.hash='#/progress'"); pg.wait_for_timeout(100)
    pg.evaluate("location.hash='#/today'"); pg.wait_for_timeout(250)

def idb_ids(pg):
    return pg.evaluate("""() => new Promise((res) => {
      const r = indexedDB.open('seventy-five-photos', 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('thumbs')) r.result.createObjectStore('thumbs', {keyPath:'id'}); };
      r.onsuccess = () => { const db = r.result; const q = db.transaction('thumbs').objectStore('thumbs').getAllKeys();
        q.onsuccess = () => { db.close(); res(q.result); }; };
      r.onerror = () => res(null); })""")

def idb_put(pg, pid):
    pg.evaluate("""(id) => new Promise((res) => {
      const r = indexedDB.open('seventy-five-photos', 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('thumbs')) r.result.createObjectStore('thumbs', {keyPath:'id'}); };
      r.onsuccess = () => { const db = r.result; const tx = db.transaction('thumbs','readwrite');
        tx.objectStore('thumbs').put({id, blob: new Blob(['x'], {type:'image/jpeg'}), savedAt: 1});
        tx.oncomplete = () => { db.close(); res(); }; }; })""", pid)

with sync_playwright() as p:
    b = p.chromium.launch()

    # ---------- A. ack, readiness, picker ----------
    ctx, pg = new_ctx(b, mock="2026-12-01T11:00:00")
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload()
    pg.wait_for_selector("input[data-hs=tick]")
    check("M2 health acknowledgement shows first", pg.locator(".hs-ack").count() == 1)
    ack(pg)
    pg.wait_for_selector("#ready-form")
    check("M2 readiness screen has all 10 questions", pg.locator(".ready-q").count() == 10)
    snap(pg, "readiness")
    # incomplete submit
    pg.click("#ready-form button[type=submit]")
    check("readiness needs every answer", pg.locator("#ready-err").is_visible())
    # Spanish
    pg.click("#lang-toggle"); pg.wait_for_timeout(150)
    tx = snap(pg, "readiness-es")
    check("R8 readiness in Spanish", "antes de elegir una opción" in tx.lower() and "¿Algún médico" in tx)
    pg.click("#lang-toggle")
    answer(pg)
    pg.wait_for_selector("#ready-continue")
    snap(pg, "result-allno")
    check("all-No result text", "We suggest starting with 75 Adaptive" in text(pg))
    pg.click("#ready-continue"); pg.wait_for_selector("#mode-picker")
    tx = snap(pg, "picker")
    order = pg.eval_on_selector_all("#mode-picker .mode-card", "els => els.map(e => e.id)")
    check("R3 Adaptive first, labelled Suggested", order == ["mode-adaptive", "mode-all-in"] and "SUGGESTED" in tx.upper())
    check("C1.1 picker subline", "Created by Coach Salim Heyaime. Your entries stay on your device." in tx)
    check("M6 tagline replaced", "No days off" not in tx and "All in for 75 days, with one easy session every day." in tx)
    pg.screenshot(path=OUT + "/s-picker.png", full_page=True)
    check("A no errors", not pg.errors, str(pg.errors))
    ext = [u for u in pg.reqs if not u.startswith(ORIGIN) and not u.startswith("data:") and not u.startswith("blob:")]
    check("R7 no request leaves our host (fonts self-hosted)", not ext, str(ext))
    check("fonts served from this site", any("anton-400-latin.woff2" in u for u in pg.reqs))
    ctx.close()

    # ---------- B/C. all-in onboarding + today ----------
    ctx, pg = new_ctx(b, mock="2026-12-01T11:00:00")
    start(pg)
    pg.click("#mode-all-in"); pg.wait_for_selector("#ob-next")
    tx = snap(pg, "intro-allin"); check("intro uses new description", "Safety days don't count against you for the tasks you mark" in tx)
    pg.click("#ob-next"); pg.wait_for_selector("#ob-rules-next")
    tx = snap(pg, "rules-allin")
    check("M6 overtraining/rest block on rules screen", "Make one of the two workouts easy every day" in tx and "Signs you need more rest" in tx and "Release of Liability" in tx)
    check("M5 outdoor rule copy", "One is outdoors when it's safe. One should be easy." in tx)
    check("M4 water rule copy", "default 2.5 L / 84 oz" in tx and "Water and other non-alcoholic drinks count." in tx)
    check("M7 nutrition rule, no calorie limits", "This app sets no calorie limits. Never skip meals" in tx and "off-plan" not in tx)
    check("M7 resources: ANAD tel link", pg.locator('#nutrition-caution a[href="tel:+18883757767"]').count() == 1)
    check("M7 resources: NEDA screening link", pg.locator('#nutrition-caution a[href="https://www.nationaleatingdisorders.org/screening-tool/"]').count() == 1)
    check("M7 resources: 988 link", pg.locator('#nutrition-caution a[href="tel:988"]').count() == 1)
    check("M8 alcohol caution shown", "Stopping alcohol suddenly can be dangerous" in tx)
    check("M4 water overhydration warning shown", "Too much water can be dangerous" in tx)
    check("D4 sleep is a target only", "never restarts you" in tx)
    check("D11 reading 15 minutes", "15 minutes of reading or learning" in tx and "10 pages" not in tx)
    check("R9 no non-negotiables", "non-negotiable" not in tx.lower())
    pg.screenshot(path=OUT + "/s-allin-rules.png", full_page=True)
    pg.click("#ob-rules-next"); pg.wait_for_selector("#commit-btn")
    tx = snap(pg, "commit")
    check("commitment screen repeats the safety text", "Signs you need more rest" in tx and "your daily tasks" in tx.lower())
    pg.fill("#my-why", "to feel stronger"); pg.click("#commit-btn")
    pg.wait_for_selector("#start-today"); pg.click("#start-today")
    pg.wait_for_selector("#day0-form")
    tx = snap(pg, "day0")
    check("M14 starting point wording, optional", "Skip anything you'd rather not record." in tx and "baseline" not in tx.lower())
    check("D10 measurements collapsed", pg.locator('input[name="weight"]').is_visible() is False)
    pg.fill('input[name="energy"]', "6"); pg.fill('input[name="mood"]', "7")
    pg.screenshot(path=OUT + "/s-day0.png", full_page=True)
    pg.click('#day0-form button[type="submit"]'); pg.wait_for_selector("#task-tiles")
    tx = snap(pg, "today")
    labels = pg.eval_on_selector_all(".task-tile-label", "els => els.map(e => e.textContent)")
    check("D3/D4 All-In task list (6 tasks, no photo, no sleep)", len(labels) == 6 and not any("photo" in l.lower() or "sleep" in l.lower() for l in labels), str(labels))
    check("C3.1 eating tile label", "Followed my eating plan" in labels)
    check("whole food link goes to the info page", pg.locator('a[href="/whole-food-plan/"]').count() == 1)
    check("Safety day button on Today", pg.locator("#sd-open").is_visible())
    st = state(pg)
    check("M4 default water 2484 ml (84 oz) imperial", st["settings"]["waterTargetMl"] == 2484, str(st["settings"]))
    check("body weight setting removed", "bodyWeightLb" not in st["settings"])
    pg.screenshot(path=OUT + "/s-today.png", full_page=True)

    # ---------- D. safety day ----------
    pg.click("#sd-open"); pg.wait_for_selector("#safety-sheet")
    tx = snap(pg, "safety-sheet")
    check("R35-1 safety sheet copy", "The tasks you pick count as done and your streak is kept. Finish your other tasks, or add them here too, and you won't restart." in tx and "Your day still counts" not in tx)
    pg.click("#sd-save")
    check("safety day needs a task", pg.locator("#sd-err").is_visible())
    pg.locator("[data-sd-task]").first.check(); pg.click("#sd-save"); pg.wait_for_selector("#sd-active")
    check("R35-1 active Safety day copy", "Safety day is on. The tasks you picked count as done. Finish your other tasks, or add them to this Safety day, and you won't restart." in text(pg))
    check("R35-1 one picked task does not finish the day", pg.locator("#day-complete-screen").count() == 0)
    pg.click("#sd-open"); pg.wait_for_selector("#safety-sheet")
    for cb in pg.locator("[data-sd-task]").all(): cb.check()
    pg.screenshot(path=OUT + "/s-safety-sheet.png", full_page=True)
    pg.click("#sd-save"); pg.wait_for_selector("#day-complete-screen")
    st = state(pg); day = st["days"]["2026-12-01"]
    check("M3 safety tasks stored", sorted(day["safetyTasks"]) == sorted(["workouts", "nutrition", "alcohol", "water", "reading", "checkin"]) and day["safetyDay"])
    check("M3 Safety day completes the day", "Safety day logged" in text(pg))
    pg.click("#day-complete-continue")
    pg.wait_for_selector("#honesty-yes")
    tx = snap(pg, "honesty")
    check("C3.4 daily check wording", "Did you complete every task today? It's fine if not." in tx and "Yes, every task" in tx and "Not today" in tx and "No, I need to restart" not in tx)
    pg.click("#honesty-yes"); pg.wait_for_timeout(300)
    # next day, nothing done on day 2
    set_now(pg, "2026-12-02T11:00:00")
    check("M3 Safety day did not restart (Day 1 stays complete)", state(pg).get("pendingRestart") is None and state(pg)["attemptNumber"] == 1)
    # day 2 missed -> restart on Dec 3 11:00
    set_now(pg, "2026-12-03T11:00:00")
    pg.wait_for_selector("#restart-screen")
    tx = snap(pg, "restart")
    check("C3.3 restart title and body", "New attempt" in tx.title() or "NEW ATTEMPT" in tx.upper())
    check("C3.3 body", "Day 2 wasn't complete, so this attempt ends here. That's information, not failure." in tx)
    check("C3.3 three buttons", all(pg.locator(x).count() == 1 for x in ("#confirm-restart", "#restart-adaptive", "#restart-rest")))
    check("D9 pattern check not shown after the first restart", pg.locator("#restart-pattern").count() == 0)
    check("old message removed", "Honesty matters in All-In" not in tx and "Fresh start" not in tx)
    pg.screenshot(path=OUT + "/s-restart.png", full_page=True)
    # F6: a late Safety day for a missed day up to 3 days old
    tx = text(pg)
    check("F6 late Safety day option shown first", pg.locator("#late-safety").count() == 1 and "Was this day missed because you were sick or injured, had warning signs, it wasn't safe, or a healthcare provider told you to rest? Mark it as a Safety day and your attempt continues." in tx and "Mark it as a Safety day" in tx)
    check("F6 option sits above the other buttons", pg.evaluate("document.querySelector('#late-safety').compareDocumentPosition(document.querySelector('#confirm-restart')) & Node.DOCUMENT_POSITION_FOLLOWING") > 0)
    pg.screenshot(path=OUT + "/s-restart-late-safety.png", full_page=True)
    snapshot = state(pg)
    set_now(pg, "2026-12-06T11:00:00")
    check("F6 option hidden when the missed day is older than 3 days", pg.locator("#late-safety").count() == 0 and pg.locator("#confirm-restart").count() == 1)
    set_now(pg, "2026-12-05T11:00:00")
    check("F6 option still shown at exactly 3 days", pg.locator("#late-safety").count() == 1)
    set_now(pg, "2026-12-03T11:00:00")
    pg.click("#late-safety"); pg.wait_for_selector("#task-tiles, #day-complete-continue, .page-title", timeout=5000); pg.wait_for_timeout(300)
    st = state(pg)
    d2 = st["days"]["2026-12-02"]
    check("F6 restart cancelled, same attempt continues", st.get("pendingRestart") is None and st["attemptNumber"] == 1 and len(st.get("attempts", [])) == 0, json.dumps(st.get("attempts")))
    check("F6 missed day logged as a Safety day", d2["safetyDay"] is True and len(d2["safetyTasks"]) >= 1 and d2.get("complete") is True)
    check("F6 counts toward the Safety days in 7 nudge", pg.evaluate("(s) => { let n = 0; for (const k of Object.keys(s.days)) if (s.days[k].safetyDay) n++; return n; }", st) >= 2)
    check("F6 no restart screen after", pg.locator("#restart-screen").count() == 0)
    unclosed = pg.evaluate("""async (s) => {
      const m = await import('./js/storage.js');
      const st = JSON.parse(JSON.stringify(s)); st.pendingRestart = null; st.attempts = [];
      st.days['2026-12-02'] = { tasks: {}, workouts: [], safetyDay: true, safetyTasks: ['workouts','nutrition','alcohol','water','reading','checkin'] };
      const out = m.processDayLocks(st, new Date('2026-12-03T11:00:00'));
      return { pending: out.pendingRestart, complete: out.days['2026-12-02'].complete };
    }""", snapshot)
    check("F6 a Safety day that was not closed never restarts the attempt", unclosed["pending"] is None and unclosed["complete"] is True, json.dumps(unclosed))
    # restore the pending restart to continue the original flow
    pg.evaluate("(s) => localStorage.setItem('seventy-five-v1', JSON.stringify(s))", snapshot)
    pg.reload(); pg.wait_for_selector("#restart-screen")
    pg.click("#restart-rest"); pg.wait_for_selector("#restart-rest")
    check("Rest first note", "Nothing is counting down" in text(pg))
    check("still pending after rest first", state(pg)["pendingRestart"] is not None)
    # restart pattern after 2 restarts within 14 days
    st = state(pg)
    st["attempts"].append({"mode": "all-in", "attemptNumber": 2, "startDate": "2026-12-03", "endDate": "2026-12-04", "daysReached": 1, "endedAt": "2026-12-04T12:00:00.000Z"})
    pg.evaluate("(s) => localStorage.setItem('seventy-five-v1', JSON.stringify(s))", st)
    pg.reload(); pg.wait_for_selector("#restart-screen")
    check("D9 pattern check after 2 restarts within 14 days", pg.locator("#restart-pattern").count() == 1 and "ANAD Helpline" in text(pg))
    snap(pg, "restart-pattern")
    # photos keep / delete at restart
    idb_put(pg, "2026-12-01-1"); idb_put(pg, "day0-front-1")
    st = state(pg); st["days"]["2026-12-01"]["photoThumbId"] = "2026-12-01-1"; st["journey"]["day0"]["photos"] = {"front": "day0-front-1"}
    pg.evaluate("(s) => localStorage.setItem('seventy-five-v1', JSON.stringify(s))", st)
    pg.reload(); pg.wait_for_selector("#confirm-restart")
    pg.click("#confirm-restart"); pg.wait_for_selector(".modal")
    check("M10 restart photo prompt wording", "Keep the photos from this attempt on this device?" in pg.inner_text(".modal"))
    pg.screenshot(path=OUT + "/s-restart-photo-prompt.png")
    pg.click('.modal [data-choice="0"]'); pg.wait_for_selector("#task-tiles")
    st = state(pg)
    check("M10 Keep: photos remain and are tracked on the attempt", "2026-12-01-1" in idb_ids(pg) and st["attempts"][-1].get("photoIds") == ["2026-12-01-1"])
    # second round: Delete
    set_now(pg, "2026-12-06T11:00:00")  # attempt 3 started 12-03... days missed -> restart
    pg.wait_for_selector("#restart-screen")
    st = state(pg); st["days"] = st.get("days", {}); k = list(st["days"].keys())[:1] or ["2026-12-03"]
    st["days"][k[0]] = st["days"].get(k[0], {"tasks": {}, "workouts": []}); st["days"][k[0]]["photoThumbId"] = "2026-12-01-1"
    pg.evaluate("(s) => localStorage.setItem('seventy-five-v1', JSON.stringify(s))", st)
    pg.reload(); pg.wait_for_selector("#confirm-restart"); pg.click("#confirm-restart"); pg.wait_for_selector(".modal")
    pg.click('.modal [data-choice="1"]'); pg.wait_for_timeout(500)
    check("M10 Delete: photos removed from IndexedDB", "2026-12-01-1" not in (idb_ids(pg) or []) and "day0-front-1" not in (idb_ids(pg) or []), str(idb_ids(pg)))
    check("D D no errors", not pg.errors, str(pg.errors))
    ctx.close()

    # ---------- F. eating disorder block ----------
    ctx, pg = new_ctx(b, mock="2026-12-01T11:00:00")
    start(pg, yes=("q7",), do_ack=True) if False else None
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); ack(pg); pg.wait_for_selector("#ready-form")
    answer(pg, yes=("q7",)); pg.wait_for_selector("#ready-result")
    tx = snap(pg, "result-ed")
    check("M7 ED result copy + ANAD, NEDA, 988, 911", all(x in tx for x in ("75 All-In isn't a good fit", "1-888-375-7767", "nationaleatingdisorders.org/screening-tool", "988", "911")))
    check("ANAD hours stated", "Mon to Fri, 9 a.m. to 9 p.m. Central Time" in tx)
    pg.screenshot(path=OUT + "/s-ed-result.png", full_page=True)
    pg.click("#ready-continue"); pg.wait_for_selector("#mode-picker")
    check("D6 All-In card blocked on picker", pg.locator("#mode-all-in.is-blocked").count() == 1)
    pg.click("#mode-all-in"); pg.wait_for_selector("#allin-blocked")
    check("D6 clicking All-In shows why, never starts it", state(pg) is None and "75 ALL-IN IS NOT AVAILABLE HERE" in pg.inner_text("#app-main").upper())
    # change answers to all No: block stays
    pg.evaluate("location.hash='#/readiness'"); pg.wait_for_selector("#ready-form")
    answer(pg); pg.wait_for_selector("#ready-continue"); pg.click("#ready-continue"); pg.wait_for_selector("#mode-picker")
    check("D6 block stays after answering No later", pg.locator("#mode-all-in.is-blocked").count() == 1)
    pg.click("#mode-adaptive"); pg.wait_for_selector("#adaptive-form")
    check("Adaptive stays available", True)
    pg.click('#adaptive-form button[type="submit"]'); pg.wait_for_selector("#ob-next")
    pg.click("#ob-next"); pg.wait_for_selector("#ob-rules-next")
    tx = snap(pg, "rules-adaptive")
    check("adaptive rules carry the nutrition caution", "Eat enough to fuel your workouts" in tx and "ANAD Helpline" in tx)
    pg.click("#ob-rules-next"); pg.click("#commit-btn"); pg.click("#start-today"); pg.fill('input[name="energy"]', "5"); pg.fill('input[name="mood"]', "5")
    pg.click('#day0-form button[type="submit"]'); pg.wait_for_selector("#task-tiles")
    pg.evaluate("location.hash='#/settings'"); pg.wait_for_selector("#settings-form")
    check("no Switch to All-In offered when blocked", pg.locator("#switch-all-in").count() == 0)
    check("D F no errors", not pg.errors, str(pg.errors))
    ctx.close()

    # ---------- G. water, q4 ----------
    ctx, pg = new_ctx(b, mock="2026-12-01T11:00:00")
    start(pg); onboard_all_in(pg)
    pg.evaluate("location.hash='#/settings'"); pg.wait_for_selector("#water-target")
    tx = snap(pg, "settings")
    check("C2.4 settings note", "Choose a target between 1.5 and 4 L (51 to 135 oz)" in tx)
    check("settings value 84 oz", pg.input_value("#water-target") == "84")
    pg.fill("#water-target", "200"); pg.click("#settings-form button[type=submit]"); pg.wait_for_timeout(200)
    check("water target above 135 oz (4 L) is refused", state(pg)["settings"]["waterTargetMl"] == 2484 and pg.eval_on_selector("#water-target", "e => !e.validity.valid"))
    pg.fill("#water-target", "135"); pg.click("#settings-form button[type=submit]"); pg.wait_for_timeout(200)
    check("135 oz (4 L) allowed and marked as the person's own choice", state(pg)["settings"]["waterTargetMl"] == round(135 * 29.5735) and state(pg)["settings"]["waterTargetUserSet"])
    pg.fill("#water-target", "10"); pg.click("#settings-form button[type=submit]"); pg.wait_for_timeout(200)
    check("water target below 51 oz is refused", state(pg)["settings"]["waterTargetMl"] == round(135 * 29.5735))
    pg.fill("#water-target", "51"); pg.click("#settings-form button[type=submit]"); pg.wait_for_timeout(200)
    check("51 oz (1.5 L) allowed", state(pg)["settings"]["waterTargetMl"] == round(51 * 29.5735))
    check("body weight field gone", pg.locator('input[name="weight"]').count() == 0)
    check("refund card removed from the app (M12)", "Refunds for the 75-Day Challenge" not in text(pg) and pg.locator(".refund-card").count() == 0)
    pg.select_option('select[name="units"]', "metric"); pg.wait_for_timeout(300)
    check("metric shows liters", pg.input_value("#water-target") == "1.5", pg.input_value("#water-target"))
    pg.fill("#water-target", "2.5"); pg.click("#settings-form button[type=submit]"); pg.wait_for_timeout(200)
    check("metric 2.5 L stored as 2500 ml", state(pg)["settings"]["waterTargetMl"] == 2500)
    pg.evaluate("location.hash='#/water'"); pg.wait_for_selector("#water-stop")
    check("C2.4 stop signs always visible on the water screen", "Too much water can be dangerous" in text(pg))
    pg.screenshot(path=OUT + "/s-water.png", full_page=True)
    ctx.close()
    ctx, pg = new_ctx(b, mock="2026-12-01T11:00:00")
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); ack(pg); pg.wait_for_selector("#ready-form")
    answer(pg, yes=("q4", "q6", "q8", "q10")); pg.wait_for_selector("#ready-result")
    tx = snap(pg, "result-q4")
    check("Q1-9 yes result", all(x in tx for x in ("Please check with your doctor", "Don't use our default water target", "During pregnancy", "Stopping alcohol suddenly", "20 or 30 minute")))
    pg.click("#ready-continue"); pg.wait_for_selector("#mode-picker")
    check("All-In not suggested note after a medical yes", "Not suggested until you have checked with your doctor." in text(pg))
    onboard_all_in(pg)
    check("q4 yes: no default water target", state(pg)["settings"]["waterTargetMl"] is None)
    pg.evaluate("location.hash='#/water'"); pg.wait_for_selector("#water-manual")
    check("q4 yes: asks to set it", "Use the number your healthcare provider gave you." in text(pg))
    pg.click("#water-manual"); pg.wait_for_timeout(200)
    check("q4 yes: water can be marked done by hand", state(pg)["days"]["2026-12-01"]["tasks"]["water"] is True)
    ctx.close()

    # ---------- H. workouts, outdoor, easy ----------
    ctx, pg = new_ctx(b, mock="2026-12-01T11:00:00")
    start(pg); onboard_all_in(pg)
    pg.evaluate("location.hash='#/workout'"); pg.wait_for_selector("#weather-exception")
    tx = snap(pg, "workout")
    check("M5 not-safe-outside toggle copy", "Not safe outside today." in tx and "smoke or an air quality index (AQI) over 100" in tx and "never counts against you" in tx)
    check("M5 heat/cold line", "If you hear thunder, go indoors." in tx)
    check("M6 easy presets exist", "Easy walk (easy session)" in pg.inner_html("#workout-preset") and "Mobility and stretching (easy session)" in pg.inner_html("#workout-preset"))
    pg.screenshot(path=OUT + "/s-workout.png", full_page=True)
    pg.check("#weather-exception"); pg.wait_for_timeout(150)
    st = state(pg); st["days"]["2026-12-01"]["workouts"] = [
        {"type": "Mobility", "minutes": 45, "outdoor": False, "easy": True, "loggedAt": 0},
        {"type": "Circuit", "minutes": 45, "outdoor": False, "easy": False, "loggedAt": 4 * 3600000}]
    pg.evaluate("(s) => localStorage.setItem('seventy-five-v1', JSON.stringify(s))", st)
    pg.reload(); pg.wait_for_selector("#weather-exception")
    pg.evaluate("location.hash='#/today'"); pg.wait_for_selector("#task-tiles")
    done = pg.eval_on_selector_all(".task-tile.done .task-tile-label", "els => els.map(e => e.textContent)")
    check("indoor swap + easy second workout completes the workout task", any(l.startswith("Two 45+ min") for l in done), str(done))
    st = state(pg); st["days"]["2026-12-01"]["weatherException"] = False
    pg.evaluate("(s) => localStorage.setItem('seventy-five-v1', JSON.stringify(s))", st); pg.reload(); pg.wait_for_selector("#task-tiles")
    done = pg.eval_on_selector_all(".task-tile.done .task-tile-label", "els => els.map(e => e.textContent)")
    check("without the swap, no outdoor workout means the task is not done", not any(l.startswith("Two 45+ min") for l in done))
    pg.evaluate("location.hash='#/reading'"); pg.wait_for_selector("#reading-form")
    pg.fill('input[name="minutes"]', "15"); pg.fill('input[name="energy"]', "3"); pg.fill('input[name="mood"]', "4"); pg.fill('input[name="sleep"]', "6")
    pg.click("#reading-form button[type=submit]"); pg.wait_for_timeout(200)
    d = state(pg)["days"]["2026-12-01"]
    check("reading 15 min, check-in and sleep logged", d["reading"]["minutes"] == 15 and d["checkin"]["energy"] == 3 and d["sleepHours"] == 6)
    pg.evaluate("location.hash='#/today'"); pg.wait_for_selector("#task-tiles")
    done = pg.eval_on_selector_all(".task-tile.done .task-tile-label", "els => els.map(e => e.textContent)")
    check("sleep under 7 hours does not block anything", "15 min reading or learning" in done and "Daily check-in" in done)
    check("H no errors", not pg.errors, str(pg.errors))
    ctx.close()

    # ---------- I. finish + share card ----------
    ctx, pg = new_ctx(b, mock="2027-02-20T11:00:00")
    pg.add_init_script("""window.__drawn = []; const ft = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function(t,...a){ window.__drawn.push(String(t)); return ft.call(this,t,...a); };""")
    start(pg); onboard_all_in(pg, why="to lose 40 lb after my diagnosis")
    st = state(pg); st["startDate"] = "2026-12-08"; st["currentAttemptStart"] = "2026-12-08"
    st["journey"]["finishSeen"] = False
    import datetime
    d0 = datetime.date(2026, 12, 8)
    ids = ["workouts", "nutrition", "alcohol", "water", "reading", "checkin"]
    st["days"] = {(d0 + datetime.timedelta(days=i)).isoformat(): {"tasks": {}, "workouts": [{"minutes": 45}], "reading": {"pages": 3}, "safetyTasks": ids, "dayClosed": True, "evaluated": True, "complete": True} for i in range(75)}
    pg.evaluate("(s) => localStorage.setItem('seventy-five-v1', JSON.stringify(s))", st)
    pg.evaluate("location.hash='#/finish'"); pg.reload(); pg.wait_for_selector("#finish-summary")
    tx = snap(pg, "finish")
    check("M14 Day 1 and Day 75 heading", "day 1 and day 75 photos (on this device)" in tx.lower() and "Before" not in tx.replace("Before you share", ""))
    check("C3.6 results vary line", "Results vary. The 75-Day apps help you track habits" in tx)
    check("M9 name field blank by default", pg.input_value("#card-name") == "")
    check("M9 photo tick off by default", not pg.is_checked("#include-photo-card"))
    check("M9 warning above Generate", "Before you share: anyone who sees this card" in tx)
    pg.fill("#card-name", "Sam"); pg.uncheck("#show-attempt-card")
    pg.screenshot(path=OUT + "/s-finish.png", full_page=True)
    pg.click("#finish-rating button[type=submit]"); pg.wait_for_selector("#card-download-wrap:not(.hidden)")
    drawn = pg.evaluate("window.__drawn")
    check("M9 card prints the typed name, not My why", "Sam" in drawn and not any("diagnosis" in d or "lose 40" in d for d in drawn), str(drawn))
    check("R10 attempt line hidden when unticked", not any(d.startswith("Attempt:") for d in drawn))
    check("M9 warning repeated next to Download", pg.locator("#share-warning-download").count() == 1 and pg.is_visible("#share-warning-download"))
    check("M9 photo tick resets after a card", not pg.is_checked("#include-photo-card"))
    href = pg.get_attribute("#card-download", "href")
    data = pg.evaluate("""async (h) => { const r = await fetch(h); const b = new Uint8Array(await r.arrayBuffer()); return Array.from(b); }""", href)
    png = bytes(data); open(OUT + "/card.png", "wb").write(png)
    chunks = []; i = 8
    while i < len(png):
        ln = struct.unpack(">I", png[i:i+4])[0]; chunks.append(png[i+4:i+8].decode("latin1")); i += 12 + ln
    check("card PNG has no metadata chunks (no eXIf, tEXt, iTXt, zTXt)", not set(chunks) & {"eXIf", "tEXt", "iTXt", "zTXt"}, str(chunks))
    snap(pg, "finish-after")
    ctx.close()

    # ---------- J. reset, delete photos ----------
    ctx, pg = new_ctx(b, mock="2026-12-01T11:00:00")
    msgs = []
    pg.on("dialog", lambda d: (msgs.append(d.message), d.accept()))
    start(pg); onboard_all_in(pg)
    idb_put(pg, "p1"); idb_put(pg, "p2")
    st = state(pg); st["days"].setdefault("2026-12-01", {"tasks": {}, "workouts": []})["photoThumbId"] = "p1"; pg.evaluate("(s) => localStorage.setItem('seventy-five-v1', JSON.stringify(s))", st)
    pg.evaluate("location.hash='#/settings'"); pg.wait_for_selector("#delete-photos")
    pg.click("#export-json"); pg.wait_for_timeout(200)
    check("C4.4 export confirm wording", any("This file includes your measurements, check-ins and notes. Anyone with the file can read them. Save it somewhere private." == m for m in msgs), str(msgs))
    pg.click("#delete-photos"); pg.wait_for_timeout(500)
    check("M10 Delete photos empties the photo database", not (idb_ids(pg) or []), str(idb_ids(pg)))
    check("M10 Delete photos clears references", "photoThumbId" not in json.dumps(state(pg)["days"]))
    idb_put(pg, "p3")
    pg.click("#reset-app"); pg.wait_for_selector("#ready-form, input[data-hs=tick]")
    check("C4.4 reset confirm wording", any("Erase everything in this app on this device, including photos? This can't be undone." == m for m in msgs))
    keys = pg.evaluate("Object.keys(localStorage)")
    dbs = pg.evaluate("indexedDB.databases ? indexedDB.databases().then(l => l.map(d => d.name)) : []")
    check("M10 Reset clears localStorage (state, readiness, safety, lang, health ack)", not [k for k in keys if k.startswith("seventy-five") or k.startswith("actm.healthAck.75")], str(keys))
    check("M10 Reset deletes the photo database", "seventy-five-photos" not in dbs, str(dbs))
    check("health acknowledgement shows again after reset", pg.locator(".hs-ack").count() == 1)
    ctx.close()

    # ---------- M. geotag test ----------
    ctx, pg = new_ctx(b, mock="2026-12-01T11:00:00")
    start(pg); pg.click("#mode-all-in"); pg.click("#ob-next"); pg.click("#ob-rules-next"); pg.click("#commit-btn"); pg.click("#start-today")
    pg.wait_for_selector("#day0-form")
    pg.set_input_files('input[data-angle="front"]', OUT + "/geotagged.jpg")
    pg.wait_for_function("document.querySelector('#d0-front').textContent.includes('Saved')")
    pg.wait_for_timeout(300)
    blob = pg.evaluate("""() => new Promise((res) => { const r = indexedDB.open('seventy-five-photos', 1);
      r.onsuccess = () => { const db = r.result; const q = db.transaction('thumbs').objectStore('thumbs').getAll();
        q.onsuccess = async () => { const rec = q.result[0]; const buf = new Uint8Array(await rec.blob.arrayBuffer()); db.close(); res({type: rec.blob.type, bytes: Array.from(buf)}); }; }; })""")
    jpg = bytes(blob["bytes"]); open(OUT + "/stored-thumb.jpg", "wb").write(jpg)
    src = open(OUT + "/geotagged.jpg", "rb").read()
    im = Image.open(io.BytesIO(jpg)); ex = im.getexif()
    src_ex = Image.open(io.BytesIO(src)).getexif()
    markers = []; i = 2
    while i < len(jpg) and jpg[i] == 0xFF:
        m = jpg[i+1]; markers.append(hex(m))
        if m == 0xDA: break
        i += 2 + struct.unpack(">H", jpg[i+2:i+4])[0]
    print("source EXIF tags:", sorted(src_ex.keys()), "| source has GPS IFD:", bool(src_ex.get_ifd(0x8825)), "| source contains 'Exif' marker:", b"Exif\x00\x00" in src, "| 'TestCam' in source:", b"TestCam" in src)
    print("stored thumb: type", blob["type"], "size", im.size, "| EXIF tags:", sorted(ex.keys()), "| JPEG markers:", markers)
    check("GEOTAG source really carries GPS", bool(src_ex.get_ifd(0x8825)) and b"Exif\x00\x00" in src)
    check("GEOTAG stored thumbnail has no EXIF or GPS", not ex.keys() and b"Exif" not in jpg and b"TestCam" not in jpg and b"GeoTest" not in jpg and "0xe1" not in markers, str(markers))
    check("GEOTAG thumbnail is a re-encoded JPEG at most 480 px", blob["type"] == "image/jpeg" and max(im.size) <= 480, str(im.size))
    ctx.close()

    # ---------- L. spanish legal screens ----------
    ctx, pg = new_ctx(b, mock="2026-12-01T11:00:00", locale="es-US")
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); ack(pg); pg.wait_for_selector("#ready-form")
    check("R8 Spanish by browser language", "antes de elegir una opción" in text(pg).lower())
    answer(pg, yes=("q7",)); pg.wait_for_selector("#ready-result")
    tx = snap(pg, "result-ed-es")
    check("R8 Spanish ED text with resources", "75 All-In no es una buena opción" in tx and "Línea de ayuda de ANAD 1-888-375-7767" in tx and "al 988" in tx)
    pg.screenshot(path=OUT + "/s-ed-result-es.png", full_page=True)
    ctx.close()

    # ---------- external requests + banned words + dashes ----------
    b.close()

allt = "\n".join(t for _, t in ALL)
check("no em or en dashes on any screen", not re.search("[\u2013\u2014]", allt))
for w in ("75 " + "hard", "75" + "hard", "fris" + "ella", "1st " + "phorm", "cheat meal", "clean eating", "no days off", "non-negotiable", "no excuses", "transformation", "lose weight", "burn off", "shred"):
    check(f"M13/ban list: '{w}' absent from screens", w not in allt.lower())
print("\nFAILS:", FAILS)
sys.exit(1 if FAILS else 0)
