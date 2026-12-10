/* Node unit checks for the ladder engine, scheduler, config and copy (spec v6, Attorney memo §11).
 * Run: node doing-a-5k/app/tests/ladder-engine.test.mjs */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { addDays } from "../js/ladder/dates.js";
import * as E from "../js/ladder/engine.js";
import { projectSchedule, todayStatus, validTrainDays, levelData, isRunning, keyDayConflict } from "../js/ladder/scheduler.js";
import { NAME_SCHEMES, NAMES, ACCESS_WEEKS_BY_DAYS, PLAN_WEEKS_BY_DAYS, TIMER_CAPS, PRICES } from "../js/ladder/config.js";
import { COPY, t as tc } from "../js/ladder/copy.js";

const here = fileURLToPath(new URL(".", import.meta.url));
const dataDir = process.env.LADDER_PLAN_DIR || join(here, "../data/outline"); // full plan files live in the private backend repo (plan-data/ladder); set LADDER_PLAN_DIR to run these with them
const index = JSON.parse(readFileSync(join(dataDir, "index.json")));
E.applyIndex(index);
const LEVELS = Object.fromEntries(index.files.map((f) => { const j = JSON.parse(readFileSync(join(dataDir, f.file))); return [`${j.id}-${j.daysPerWeek}x`, j]; }));
E.applyLevels(LEVELS);

// ---- config: names in one place, never "Doing a 5K: 10K"; access 20 or 14 weeks (v7) ----
assert.deepEqual(E.LEVEL_IDS, ["walk-to-5k", "5k-faster", "10k"]);
assert.deepEqual(E.DISPLAY_NAMES, NAMES.levels);
assert.deepEqual(E.DISPLAY_NAMES, { "walk-to-5k": "A Challenge to Move: Walk to 5K", "5k-faster": "A Challenge to Move: 5K Faster", "10k": "A Challenge to Move: 10K" });
for (const sch of Object.values(NAME_SCHEMES)) for (const n of Object.values(sch.levels)) assert.ok(!/Doing a 5K: 10K/.test(n));
// v7 (Attorney §15.5): 20 weeks at 2 days a week, 14 weeks at 3, 4 or 5 days a week. No plan + 2 formula (it gave 12 and 11 weeks at 4 and 5 days).
assert.deepEqual(ACCESS_WEEKS_BY_DAYS, { 2: 20, 3: 14, 4: 14, 5: 14 });
assert.deepEqual(PLAN_WEEKS_BY_DAYS, { 2: 18, 3: 12, 4: 10, 5: 9 });
assert.equal(TIMER_CAPS["10k-open"]["10k"], 5400);
assert.equal(PRICES.restart, "2.99"); assert.equal(PRICES.repeat, "2.99");

// ---- copy: Attorney §11 word for word, no banned names, no dashes ----
assert.equal(COPY.en.tagline, "Walk to your first 5K, then run it faster or go the distance to 10K. Train 2 to 5 days a week.");
assert.equal(COPY.es.tagline, "Camina hasta tu primer 5K, luego córrelo más rápido o llega hasta los 10K. Entrena de 2 a 5 días a la semana.");
assert.ok(!/\[Pending legal review\]/.test(JSON.stringify(COPY)), "no pending-legal-review markers in shipped copy");
const allCopy = JSON.stringify(COPY);
for (const bad of [/Couch to 5K/i, /C25K/i, /Bridge to 10K/i, /B210K/i, /Ease into 10K/i, /Run Walk Run/i, /Couch-to-5K/i, /Doing a 5K: 10K/, /[\u2013\u2014]/]) assert.ok(!bad.test(allCopy), String(bad));
assert.equal(tc("accessLine", { endDate: "Sat, Mar 13, 2027", accessWeeks: 14, planWeeks: 12 }), "Your access runs through Sat, Mar 13, 2027 (14 weeks from today; your plan is 12 weeks).");
// v7, Attorney §15.5 as written
assert.deepEqual(COPY.en.daysOptions, ["2 days: 18 weeks (20 weeks of access)", "3 days: 12 weeks (14 weeks of access). Our standard plan.", "4 days: 10 weeks (14 weeks of access)", "5 days: 9 weeks (14 weeks of access)"]);
assert.equal(COPY.en.storeNote, "$6.99 per level. One-time payment. Access lasts 20 weeks on the 2-day plan, or 14 weeks on the 3-, 4- or 5-day plan. No subscription.");
assert.match(COPY.en.levelsFooter, /Access lasts 20 weeks if you train 2 days a week, or 14 weeks if you train 3, 4 or 5 days a week\./);
assert.match(COPY.en.tenKSafety[1], /^Sessions can last up to about 85 minutes\. The 10K check-in timer stops at 90 minutes; with warm-up and cool-down, that day can last up to about 103 minutes\./);
for (const k of ["termsLead", "checkout", "gift", "termsAccess", "twoDay", "twoDayGift", "levelsFooter", "storeNote", "giftAccess"]) for (const lang of ["en", "es"]) assert.ok(!/plus 2 (extra )?weeks|más 2 semanas/.test(COPY[lang][k]), `${lang}.${k}`);
assert.match(COPY.en.twoDay, /Your access lasts 20 weeks, starting on the date of purchase/);
assert.match(COPY.en.twoDayGift, /starting on the day you redeem/);
assert.match(COPY.en.checkout, /14 weeks if you train 3, 4 or 5 days a week/);
assert.match(tc("headStart"), /^Suggested starting point: A Challenge to Move: Walk to 5K, beginning at the week-6 point of the standard 3-day plan, which starts with longer jogs\. This is only a suggestion, not a medical clearance\. You can start at week 1\. After you pick how many days a week to train, you will see the exact starting week\.$/);
assert.match(tc("check12Routing"), /12:00 or more suggests A Challenge to Move: Walk to 5K from the week-6 point of the standard 3-day plan\./);
assert.ok(!/starting at week 6|from week 6/.test(JSON.stringify(COPY.en)));
assert.equal(tc("cap90"), "Great work, that's 90 minutes on your feet. Log it as done, or edit your time if you finished.");
assert.equal(tc("repeat", { levelName: "X", accessWeeks: 20 }), "One-time payment of $2.99 to repeat X: a new 20-week access window that starts at session 1.");
assert.equal(COPY.en.tenKSafety.length, 4);
assert.ok(!/chest pain/.test(COPY.en.tagline));

// ---- data: 12 files; 36 core sessions; completion at core 36; extras on 4 and 5 days ----
assert.equal(Object.keys(LEVELS).length, 12);
for (const [key, l] of Object.entries(LEVELS)) {
  assert.equal(l.slots.length, { 2: 36, 3: 36, 4: 40, 5: 45 }[l.daysPerWeek], key);
  assert.equal(l.weeks, PLAN_WEEKS_BY_DAYS[l.daysPerWeek], key);
  const core = l.slots.filter((x) => x.core);
  assert.equal(core.length, 36, key);
  assert.deepEqual(core.map((x) => x.coreIndex).sort((a, b) => a - b), Array.from({ length: 36 }, (_, i) => i + 1), key);
  assert.equal(l.slots[0].checkin, "day1"); assert.equal(l.slots.at(-1).checkin, "final");
}
// 10K check-in only in the 10K level
for (const l of Object.values(LEVELS)) {
  const ten = l.slots.filter((x) => x.steps.some((st) => st.type === "10k-open"));
  assert.equal(ten.length > 0, l.id === "10k", l.id);
}

// ---- access (v7): 20 weeks at 2 days, 14 weeks at 3, 4 or 5 days, from purchase ----
const D0 = "2026-12-07"; // a Monday
let s = E.emptyState();
s = E.grantPurchase(s, { levelId: "walk-to-5k", kind: "new", price: "6.99", daysPerWeek: 3, trainDays: [1, 3, 5], today: D0 });
let ws = E.windowStatus(s, "walk-to-5k", D0);
assert.equal(ws.status, "active"); assert.equal(ws.day, 1); assert.equal(ws.daysLeft, 98);
assert.equal(ws.run.windowEnd, addDays(D0, 97)); assert.equal(ws.run.accessWeeks, 14);
assert.equal(E.totalSessions(s), 36);
for (const [d, wk] of [[2, 20], [4, 14], [5, 14]]) {
  const x = E.grantPurchase(E.emptyState(), { levelId: "10k", kind: "new", price: "6.99", daysPerWeek: d, today: D0 });
  assert.equal(E.currentRun(x, "10k").windowEnd, addDays(D0, wk * 7 - 1), String(d));
  assert.equal(E.dpw(x), d); assert.deepEqual(x.settings.trainDays, E.DEFAULT_TRAIN_DAYS[d]);
}
// head start (v7): always core session 16; the real calendar week after days are picked (Attorney §15.4)
for (const [d, wk, ws2, slot] of [[2, 8, 2, 16], [3, 6, 1, 16], [4, 5, 1, 17], [5, 4, 5, 20]]) {
  const hp = E.headStartPoint(d); assert.deepEqual(hp, { week: wk, weekSession: ws2, coreIndex: 16 }, String(d));
  const sl = LEVELS[`walk-to-5k-${d}x`].slots[slot - 1]; assert.equal(sl.coreIndex, 16, String(d)); assert.equal(sl.week, wk); assert.equal(sl.weekSession, ws2);
  assert.equal(E.headStartText(d), `week ${wk}, session ${ws2}`);
  const g = E.grantPurchase(E.emptyState(), { levelId: "walk-to-5k", kind: "new", price: "6.99", daysPerWeek: d, startCoreIndex: 16, today: D0 });
  assert.equal(E.currentRun(g, "walk-to-5k").coreDone, 15); assert.equal(LEVELS[`walk-to-5k-${d}x`].slots[E.currentRun(g, "walk-to-5k").pointer].coreIndex, 16);
}
assert.equal(E.CONFIG.head_start_core_index, 16);
  // 12-minute routing: before days, week-6 point; after days, actual calendar week (EN and ES, Attorney §15.5)
  const en12 = COPY.en.check12Routing, es12 = COPY.es.check12Routing;
  assert.match(en12, /from the week-6 point of the standard 3-day plan/);
  assert.equal(COPY.es.tagline.startsWith("Camina hasta tu primer 5K, luego córrelo más rápido o llega hasta los 10K."), true);
  assert.match(es12, /desde el punto de la semana 6 del plan estándar de 3 días/);
  assert.match(es12, /ningún período de acceso\.$/);
  assert.equal(E.check12RoutingLine(en12), en12);
  assert.match(E.check12RoutingLine(en12, 2), /from week 8/);
  assert.match(E.check12RoutingLine(en12, 3), /from week 6/);
  assert.match(E.check12RoutingLine(en12, 4), /from week 5/);
  assert.match(E.check12RoutingLine(en12, 5), /from week 4/);
  assert.match(E.check12RoutingLine(es12, 2), /desde la semana 8/);
  assert.match(E.check12RoutingLine(es12, 5), /desde la semana 4/);
  assert.ok(!/week-6 point/.test(E.check12RoutingLine(en12, 2)));
  assert.equal(index.restart.newAccess, "20 weeks for 2 days, or 14 weeks for 3, 4 or 5 days");
  assert.equal(index.repeat.newAccess, index.restart.newAccess);
// head start: Walk to 5K from core session 16 (week 6 anchor on the standard 3-day plan)
const hs = E.grantPurchase(E.emptyState(), { levelId: "walk-to-5k", kind: "new", price: "6.99", daysPerWeek: 3, startCoreIndex: 16, today: D0 });
assert.equal(E.currentRun(hs, "walk-to-5k").coreDone, 15);
assert.equal(LEVELS["walk-to-5k-3x"].slots[E.currentRun(hs, "walk-to-5k").pointer].coreIndex, 16);

// one new slot per day; pointer moves only on new slots
let r = E.completeSlot(s, "walk-to-5k", { seconds: 1 }, D0); assert.ok(r.ok); s = r.state;
r = E.completeSlot(s, "walk-to-5k", { seconds: 1 }, D0); assert.equal(r.reason, "one-per-day");
s = E.logRepeat(s, "walk-to-5k", 1, {}, D0);
assert.equal(E.currentRun(s, "walk-to-5k").pointer, 1);
s = E.logRepeat(s, "walk-to-5k", 1, {}, addDays(D0, 1));
assert.equal(E.currentRun(s, "walk-to-5k").pointer, 1);
assert.equal(E.computeStreak(s, addDays(D0, 1)).current, 2);
let st = E.computeStreak(s, addDays(D0, 3)); // Thu; Wed (training day) missed
assert.equal(st.current, 0); assert.equal(st.brokenOn, addDays(D0, 2));
assert.ok(E.repairOffer(s, addDays(D0, 3)));
s = E.addLog(s, { date: addDays(D0, 3), kind: "repair", repairFor: addDays(D0, 2) });
st = E.computeStreak(s, addDays(D0, 3));
assert.equal(st.current, 2); assert.equal(st.repairsUsed, 1);

// saves: 7 straight days earns a save that covers the next miss
let t = { ...E.emptyState(), settings: { daysPerWeek: 5, trainDays: [0, 1, 2, 3, 4, 5, 6] } };
for (let i = 0; i < 7; i++) t = E.addLog(t, { date: addDays(D0, i), kind: "repeat" });
st = E.computeStreak(t, addDays(D0, 8));
assert.equal(st.savesUsed, 1); assert.equal(st.current, 7);

// ---- warnings at 28, 14 and 5 days left (Attorney text, no price), can't-finish, expiry, restart ----
assert.equal(E.windowWarning(s, "walk-to-5k", addDays(D0, 69)), null); // 29 left
assert.equal(E.windowWarning(s, "walk-to-5k", addDays(D0, 70)), 28);
assert.equal(E.windowWarning(s, "walk-to-5k", addDays(D0, 84)), 14);
assert.equal(E.windowWarning(s, "walk-to-5k", addDays(D0, 93)), 5);
assert.equal(E.pickReminder(s, "walk-to-5k", { today: addDays(D0, 84) }).id, "warn_14");
assert.match(E.pickReminder(s, "walk-to-5k", { today: addDays(D0, 70) }).text, /A Challenge to Move: Walk to 5K program/);
for (const k of ["warn_28", "warn_14", "warn_5", "cant_finish"]) assert.ok(!/\$|2\.99/.test(E.REMINDERS[k]), k);
assert.ok(E.cantFinish(s, "walk-to-5k", addDays(D0, 70))); // 35 left, 28 days at 3+1 a week = 16
assert.ok(!E.cantFinish(s, "walk-to-5k", addDays(D0, 10)));
assert.equal(E.possibleSessions(14, 3), 8); assert.equal(E.possibleSessions(3, 5), 3);
ws = E.windowStatus(s, "walk-to-5k", addDays(D0, 98));
assert.equal(ws.status, "expired"); assert.equal(ws.offerDay, 1); assert.ok(ws.restartOpen);
const r0 = E.pickReminder(s, "walk-to-5k", { today: addDays(D0, 98) });
assert.equal(r0.id, "restart_day0"); assert.match(r0.text, /fresh 14-week window/);
assert.equal(E.pickReminder(s, "walk-to-5k", { today: addDays(D0, 122) }).id, "restart_day25");
assert.ok(!E.windowStatus(s, "walk-to-5k", addDays(D0, 128)).restartOpen);
const rs = E.grantPurchase(s, { levelId: "walk-to-5k", kind: "restart", price: "2.99", daysPerWeek: 3, startFrom: "resume", today: addDays(D0, 100) });
assert.equal(E.currentRun(rs, "walk-to-5k").pointer, 1); assert.equal(E.currentRun(rs, "walk-to-5k").coreDone, 1);
const rs1 = E.grantPurchase(s, { levelId: "walk-to-5k", kind: "restart", price: "2.99", daysPerWeek: 3, startFrom: "start", today: addDays(D0, 100) });
assert.equal(E.currentRun(rs1, "walk-to-5k").pointer, 0);
assert.equal(E.windowStatus(rs, "walk-to-5k", addDays(D0, 100)).daysLeft, 98);
const rs2 = E.grantPurchase(s, { levelId: "walk-to-5k", kind: "repeat", price: "2.99", daysPerWeek: 2, today: addDays(D0, 100) });
assert.equal(E.windowStatus(rs2, "walk-to-5k", addDays(D0, 100)).daysLeft, 140);
{ const last = E.computeStreak(s, addDays(D0, 5)).lastActive; assert.equal(E.pickReminder(s, "walk-to-5k", { today: addDays(last, 7) }).id, "paused"); assert.equal(E.pickReminder(s, "walk-to-5k", { today: addDays(last, 8) }), null); }

// gift run: window starts at redemption, length from the days chosen at redemption
const g = E.grantPurchase(E.emptyState(), { levelId: "5k-faster", kind: "gift", price: "6.99", daysPerWeek: 2, today: "2027-03-01", giftCode: "5K-TEST-CODE" });
assert.equal(E.currentRun(g, "5k-faster").windowEnd, addDays("2027-03-01", 139));
assert.equal(E.currentRun(g, "5k-faster").kind, "gift");

// ---- days a week change: any time, continue by coreIndex; end date never moves ----
let d = E.grantPurchase(E.emptyState(), { levelId: "10k", kind: "new", price: "6.99", daysPerWeek: 5, today: D0 });
const f5 = LEVELS["10k-5x"];
let i = 0;
while (E.currentRun(d, "10k").coreDone < 5) { d = E.completeSlot(d, "10k", { seconds: 1 }, addDays(D0, i)).state; i++; }
const endBefore = E.currentRun(d, "10k").windowEnd;
d = E.requestDaysPerWeek(d, 3, [1, 3, 6]);
assert.equal(E.dpw(d), 3); { const p = E.currentRun(d, "10k").pointer; const done = new Set(E.currentRun(d, "10k").doneCore);
  assert.ok(!done.has(LEVELS["10k-3x"].slots[p].coreIndex)); assert.ok(LEVELS["10k-3x"].slots.slice(0, p).every((y) => !y.core || done.has(y.coreIndex))); }
assert.equal(E.currentRun(d, "10k").windowEnd, endBefore);
assert.ok(f5.slots.some((x) => !x.core));
// extras count toward progress, not completion
let x = E.grantPurchase(E.emptyState(), { levelId: "walk-to-5k", kind: "new", price: "6.99", daysPerWeek: 5, today: D0 });
const f = LEVELS["walk-to-5k-5x"];
const firstExtra = f.slots.findIndex((y) => !y.core);
for (let k = 0; k <= firstExtra; k++) x = E.completeSlot(x, "walk-to-5k", { seconds: 1 }, addDays(D0, k)).state;
assert.equal(E.currentRun(x, "walk-to-5k").pointer, firstExtra + 1);
assert.equal(E.currentRun(x, "walk-to-5k").coreDone, firstExtra);
assert.ok(E.fitsAfterChange(x, 3, addDays(D0, firstExtra)));

// ---- CHD: turning consent off removes energy ratings ----
let c = E.setChdConsent(E.grantPurchase(E.emptyState(), { levelId: "10k", kind: "new", price: "6.99", daysPerWeek: 3, today: D0 }), true);
c = E.saveCheckin(c, "10k", "first", { effort: "6", energyBefore: "2", energyAfter: "4" });
assert.equal(E.getCheckin(c, "10k", "first").energyAfter, "4");
c = E.setChdConsent(c, false);
assert.equal(E.getCheckin(c, "10k", "first").energyAfter, undefined);
assert.equal(E.getCheckin(c, "10k", "first").effort, "6");

// ---- scheduler: no consecutive key days; Walk to 5K never 3 run days in a row ----
assert.ok(validTrainDays([1, 2, 4, 5, 6], 5)); assert.ok(!validTrainDays([1, 2], 3));
for (const id of E.LEVEL_IDS) for (const n of [2, 3, 4, 5]) {
  const u = E.grantPurchase(E.emptyState(), { levelId: id, kind: "new", price: "6.99", daysPerWeek: n, trainDays: [0, 1, 2, 3, 4, 5, 6].slice(0, 7), today: D0 });
  const uu = { ...u, settings: { ...u.settings, trainDays: [0, 1, 2, 3, 4, 5, 6] } };
  const lv = levelData(uu, id, LEVELS);
  const sched = projectSchedule(uu, id, LEVELS, D0);
  assert.equal(sched.length, lv.slots.length, `${id}-${n}`);
  const keys = new Set(sched.filter((y) => lv.slots[y.slot - 1].key).map((y) => y.date));
  for (const day of keys) assert.ok(!keys.has(addDays(day, 1)), `${id}-${n} key ${day}`);
  if (id === "walk-to-5k") {
    const run = new Set(sched.filter((y) => isRunning(lv.slots[y.slot - 1])).map((y) => y.date));
    for (const day of run) assert.ok(!(run.has(addDays(day, -1)) && run.has(addDays(day, -2))), `${id}-${n} run ${day}`);
  }
  // default days produce no key-day conflict
  assert.ok(!keyDayConflict(lv, E.DEFAULT_TRAIN_DAYS[n]) || n >= 4, `${id}-${n} default days`);
}
let w = E.grantPurchase(E.emptyState(), { levelId: "5k-faster", kind: "new", price: "6.99", daysPerWeek: 3, today: D0 });
w = { ...w, settings: { ...w.settings, trainDays: [0, 1, 2, 3, 4, 5, 6] } };
const L3 = levelData(w, "5k-faster", LEVELS);
w = E.completeSlot(w, "5k-faster", { seconds: 1, key: !!L3.slots[0].key }, D0).state;
if (L3.slots[0].key && L3.slots[1].key) assert.equal(todayStatus(w, "5k-faster", LEVELS, addDays(D0, 1)).reason, "key-spacing");

// finish at core 36 -> recap uses first and final check-ins
let fz = E.grantPurchase(E.emptyState(), { levelId: "5k-faster", kind: "new", price: "6.99", daysPerWeek: 4, today: D0 });
fz = E.saveCheckin(fz, "5k-faster", "first", { fiveK: { seconds: 1900 } });
let res;
for (let k = 0; k < 40; k++) { res = E.completeSlot(fz, "5k-faster", { seconds: 60 }, addDays(D0, k)); fz = res.state; if (k < 39) assert.ok(!res.finished, String(k)); }
assert.ok(res.finished);
fz = E.saveCheckin(fz, "5k-faster", "final", { fiveK: { seconds: 1800 } });
const rc = E.recap(fz, "5k-faster", levelData(fz, "5k-faster", LEVELS));
assert.equal(rc.sessions, 40); assert.equal(rc.coreDone, 36); assert.equal(rc.first.fiveK.seconds, 1900); assert.equal(rc.final.fiveK.seconds, 1800);
assert.ok(E.badges(fz, "5k-faster").includes("A Challenge to Move: 5K Faster Finisher"));
assert.equal(E.windowStatus(fz, "5k-faster", addDays(D0, 45)).status, "finished");


// ---- Attorney memo §12 fixes ----
{
  const memo = readFileSync("/workspace/coach-salim/doing-a-5k-ladder-legal-review.md", "utf8");
  const s12 = memo.slice(memo.indexOf("## 12. Update"));
  for (const k of ["warn28", "warn14", "warn5", "restartDay0", "restartDay25"]) {
    assert.ok(s12.replace(/periodo/g, "período").includes(COPY.es[k]), `ES ${k} is §12 text`); // memo says "periodo"; the site uses "período" (e3608dd)
    assert.ok(!/energía/.test(COPY.es[k]), `ES ${k} is not the CHD text`);
  }
  for (const k of ["warn28", "warn14", "warn5", "cantFinish"]) assert.ok(!/\$|2\.99/.test(COPY.es[k]), k);
  assert.ok(!/the the/.test(COPY.en.twoDayGift));
  assert.ok(!JSON.stringify(COPY).includes("You're starting"));
  assert.equal(tc("finish_fasterAsk"), "Want to go longer? A Challenge to Move: 10K builds your long run, step by step, toward 10K, with long easy runs and steady sessions.");
  assert.equal(tc("finish_walkHead"), "From walking to this. Let that sink in.");
  assert.equal(COPY.es.timeOnFeet, "Tiempo en movimiento");
  // ES warnings wired into the engine
  const es = E.pickReminder(s, "walk-to-5k", { today: addDays(D0, 70), lang: "es" });
  assert.equal(es.id, "warn_28"); assert.match(es.text, /^Vas en la sesión \d+ de tu programa A Challenge to Move: Walk to 5K/);
  const es0 = E.pickReminder(s, "walk-to-5k", { today: addDays(D0, 98), lang: "es" });
  assert.match(es0.text, /nuevo período de 14 semanas/);
  assert.equal(E.reminderText("cant_finish", "es"), COPY.es.cantFinish);
}
// name scheme: site strings for both options, never the 5K house name on the 10K level
{
  const { SITE_STRINGS } = await import("../js/ladder/config.js");
  assert.deepEqual(Object.keys(SITE_STRINGS).sort(), ["doing", "umbrella"]);
  for (const v of Object.values(SITE_STRINGS)) for (const x of Object.values(v)) assert.ok(!/Doing a 5K: 10K|[\u2013\u2014]/.test(x));
  const ack = readFileSync(join(here, "../../../js/health-ack.js"), "utf8");
  const T = JSON.parse(ack.match(/var T = (\{.*?\});\n/s)[1]);
  const { createHash } = await import("node:crypto");
  for (const lang of ["en", "es"]) {
    const { hash, ...rest } = T[lang];
    assert.equal(createHash("sha256").update(JSON.stringify(rest)).digest("hex"), hash, `ack hash ${lang}`);
    assert.ok(T[lang].sections.some((x) => x[0] === "10k"), `ack 10K ${lang}`);
    assert.ok(!/Doing a 5K, 5K to Half/.test(T[lang].lead));
  }
}

// ---- Attorney memo §13 ----
{
  const memo = readFileSync("/workspace/coach-salim/doing-a-5k-ladder-legal-review.md", "utf8");
  const s13 = memo.slice(memo.indexOf("## 13. Update"));
  const C = await import("../js/ladder/config.js");
  // CHD 65: running plans only (Salim, 10:53 PM MT: Whole Food left out of the sign-in line), go-live date filled.
  assert.equal(C.chd65("umbrella", "en"), "The A Challenge to Move running plans (Walk to 5K, 5K Faster and 10K) use email sign-in (the running plans starting November 22, 2026):");
  assert.equal(C.chd65("umbrella", "es"), "Los planes para correr de A Challenge to Move (Walk to 5K, 5K Faster y 10K) usan inicio de sesión por correo (los planes para correr a partir del 22 de noviembre de 2026):");
  assert.equal(C.chd65("doing", "en"), "Doing a 5K (Walk to 5K and 5K Faster) and Doing a 10K use email sign-in (Doing a 5K and Doing a 10K both starting November 22, 2026):");
  for (const k of ["umbrella", "doing"]) for (const l of ["en", "es"]) {
    assert.ok(!/Whole Food/.test(C.chd65(k, l)), "no Whole Food sign-in claim");
    assert.equal(C.SITE_STRINGS[k][l === "es" ? "chd65Es" : "chd65"], C.chd65(k, l));
  }
  const sep = C.chd65("doing", "en", { ...C.LAUNCH_DATES, "10k": "[10K DATE]" });
  assert.ok(sep.includes("(Doing a 5K starting November 22, 2026, and Doing a 10K starting [10K DATE]):"), "one date per plan");
  const chdPage = readFileSync(join(here, "../../../privacy/consumer-health-data/index.html"), "utf8");
  assert.ok(chdPage.includes(C.chd65("umbrella", "en")) && !/Whole Food Plan starting|WHOLE FOOD|\[PUBLISH DATE\]|LAUNCH DATE\]/.test(chdPage));
  for (const [f, en, es] of [["purchase-terms", "December 6, 2026", "6 de diciembre de 2026"], ["health-safety", "December 6, 2026", "6 de diciembre de 2026"]]) {
    const h = readFileSync(join(here, `../../../${f}/index.html`), "utf8");
    assert.ok(h.includes(`Last updated: ${en}. · <span lang="es">Última actualización: ${es}.</span>`) && !h.includes("[PUBLISH DATE]"), f);
  }
  assert.ok(chdPage.includes("<strong>Effective date: November 22, 2026.</strong>"));
  {
    const t = readFileSync(join(here, "../../../purchase-terms/index.html"), "utf8");
    assert.ok(t.includes("For apps that use sign-in, you sign in with a link sent to that email.") && !t.includes("used to redeem the code). You sign in with"), "terms EN sign-in line (Attorney, 10:57 PM MT)");
    assert.ok(t.includes("En las apps que usan inicio de sesión, entras con un enlace que enviamos a ese correo.") && !t.includes("Inicias sesión con un enlace que te enviamos"), "terms ES sign-in line");
  }
  for (const [k, en, es] of [["umbrella", "Back to the 5K and 10K plans", "Volver a los planes de 5K y 10K"], ["doing", "Back to Doing a 5K and Doing a 10K", "Volver a Doing a 5K y Doing a 10K"]]) {
    assert.equal(C.SITE_STRINGS[k].gearBackEn, en); assert.equal(C.SITE_STRINGS[k].gearBackEs, es);
  }
  assert.ok(readFileSync(join(here, "../../../gear/index.html"), "utf8").includes('<a class="back-link" href="/doing-a-5k/">&larr; Back to the 5K and 10K plans</a>'));
  for (const id of ["streak", "save_used", "easy_day", "on_pace", "paused"]) {
    assert.ok(s13.includes("`" + E.REMINDERS_ES[id] + "`"), `ES ${id} is §13.3 text`);
    assert.equal(E.reminderText(id, "es"), E.REMINDERS_ES[id]);
    assert.equal(E.reminderText(id, "en"), E.REMINDERS[id]);
  }
  for (const k of ["finish_fasterHeadTimed", "finish_fasterHead", "finish_tenAsk"]) assert.ok(s13.includes(COPY.es[k]), `ES ${k}`);
  assert.equal(tc("finish_fasterHeadTimed", { fin: "28:10", base: "33:40" }, "es"), "Tu 5K: 28:10. Primera sesión: 33:40.");
  // ES pickReminder covers the non-warning reminders too
  let hit = 0;
  for (let d = 0; d < 60; d++) {
    const en = E.pickReminder(s, "walk-to-5k", { today: addDays(D0, d) });
    const es = E.pickReminder(s, "walk-to-5k", { today: addDays(D0, d), lang: "es" });
    if (!en) continue;
    assert.equal(en.id, es.id);
    if (["streak", "save_used", "easy_day", "on_pace", "paused"].includes(en.id)) { assert.notEqual(en.text, es.text); hit++; }
  }
  assert.ok(hit > 0, "exercised a non-warning reminder in ES");
}

// ---- Salim's picks (Nov 22, 2026, 8:38 PM MT) ----
{
  const C = await import("../js/ladder/config.js");
  assert.equal(C.NAME_SCHEME, "umbrella");
  assert.deepEqual(C.PRICES, { "walk-to-5k": "6.99", "5k-faster": "6.99", "10k": "6.99", restart: "2.99", repeat: "2.99" });
  assert.deepEqual(C.ACCESS_WEEKS_BY_DAYS, { 2: 20, 3: 14, 4: 14, 5: 14 });
  assert.equal(C.TIMER_CAPS["5k-open"]["walk-to-5k"], 3600);
  assert.equal(C.TIMER_CAPS["5k-open"]["5k-faster"], 2700);
  assert.equal(C.TIMER_CAPS["10k-open"]["10k"], 5400);
  assert.equal(C.PREVIEW_PLACEHOLDER_NOTE, undefined);
  const cfgSrc = readFileSync(join(here, "../js/ladder/config.js"), "utf8");
  assert.ok(!/PREVIEW PLACEHOLDER|placeholders?:|proposal|proposed/i.test(cfgSrc.replace(/LAUNCH_DATES[\s\S]*?\};/, "")), "no placeholder labels left on decided values");
  assert.equal(tc("cap60"), "Great work, that's 60 minutes on your feet. Log it as done, or edit your time if you finished.");
  assert.equal(COPY.es.cap60, "Buen trabajo, son 60 minutos en movimiento. Regístralo como hecho, o edita tu tiempo si ya terminaste.");
  for (const d of [2, 3, 4, 5]) {
    const w = JSON.parse(readFileSync(join(dataDir, `walk-to-5k-${d}x.json`), "utf8"));
    const opens = w.slots.flatMap((x) => x.steps.filter((st) => st.type === "5k-open").map((st) => [x, st]));
    assert.equal(opens.length, 2);
    for (const [x, st] of opens) { assert.equal(st.durationSeconds, 3600); assert.match(x.summary, /auto-stops 60:00/); }
    assert.equal(w.accessDays, C.ACCESS_WEEKS_BY_DAYS[d] * 7);
  }
}

// ---- Stripe IDs (IDs only, never keys) ----
{
  const C = await import("../js/ladder/config.js");
  assert.deepEqual(Object.keys(C.STRIPE_IDS), ["walk-to-5k", "5k-faster", "10k"]);
  for (const v of Object.values(C.STRIPE_IDS)) {
    assert.match(v.product, /^prod_\w+$/); assert.match(v.purchase, /^price_\w+$/); assert.match(v.restart, /^price_\w+$/);
  }
  assert.ok(!/(rk|sk)_(live|test)_/.test(readFileSync(join(here, "../js/ladder/config.js"), "utf8")));
}


// ---- Attorney memo §14 (gift emails, STOP page, privacy/CHD, CHD line 65 separate dates) ----
{
  const memo = readFileSync("/workspace/coach-salim/doing-a-5k-ladder-legal-review.md", "utf8");
  const s14 = memo.slice(memo.indexOf("## 14. Update"));
  const C = await import("../js/ladder/config.js");
  const D = { "walk-to-5k": "2027-06-01", "5k-faster": "2027-06-01", "10k": "2027-07-15" };
  assert.ok(C.chd65("umbrella", "en", D).endsWith("use email sign-in (Walk to 5K and 5K Faster starting June 1, 2027, and 10K starting July 15, 2027):"), "§14.7 grouping, EN dates");
  assert.ok(C.chd65("umbrella", "es", D).endsWith("usan inicio de sesión por correo (Walk to 5K y 5K Faster a partir del 1 de junio de 2027, y 10K a partir del 15 de julio de 2027):"), "§14.7 ES dates in Spanish");
  assert.ok(C.chd65("doing", "en", D).includes("(Doing a 5K starting June 1, 2027, and Doing a 10K starting July 15, 2027):"), "fallback keeps Doing a 5K grouped");
  const D2 = { ...D, "5k-faster": "2027-06-08", "10k": "2027-06-01" };
  assert.ok(C.chd65("umbrella", "en", D2).includes("(Walk to 5K and 10K starting June 1, 2027, and 5K Faster starting June 8, 2027):"));
  for (const k of ["umbrella", "doing"]) for (const l of ["en", "es"]) {
    const same = C.chd65(k, l, { ...D, "10k": "2027-06-01" });
    assert.ok(same.includes(l === "es" ? "1 de junio de 2027" : "June 1, 2027"));
    assert.ok(!same.includes("Walk to 5K a partir") && !same.includes("Walk to 5K starting"), "shared-date sentence when the dates match");
    assert.ok(!/Doing a 5K: 10K/.test(C.chd65(k, l, D2)));
  }
  const ui = readFileSync(join(here, "../js/ladder/ui.js"), "utf8");
  for (const t of ["This does not cancel the gift. Your gift code still works until its redeem-by date.", "Done. We won't send more reminders about this gift. Your gift code is unchanged.",
    "Esto no cancela el regalo. Tu código de regalo sigue funcionando hasta su fecha límite para canjearlo.", "Listo. No enviaremos más recordatorios sobre este regalo. Tu código de regalo no cambia.",
    "This link didn't work. Email coachsalimheyaime@gmail.com and we'll stop the reminders.", "Este enlace no funcionó. Escribe a coachsalimheyaime@gmail.com y detendremos los recordatorios.",
    "Lo usaremos solo para entregar el regalo y enviar recordatorios de canje."]) {
    assert.ok(s14.includes(t), `in §14: ${t}`); assert.ok(ui.includes(t), `in ui.js: ${t}`);
  }
  const strip = (h) => h.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&");
  const priv = strip(readFileSync(join(here, "../../../privacy/index.html"), "utf8"));
  const chd = strip(readFileSync(join(here, "../../../privacy/consumer-health-data/index.html"), "utf8"));
  // Live H10 wording (Attorney 5K-to-half review H10) is current and controls. The §14.5 memo quotes no longer match the pages.
  const H10 = {
    privacyEn: "Gift recipients: When you buy a running-plan gift, we ask for the recipient's name and email address so we can deliver the gift code and send a few reminders about redeeming it. We use the recipient's email only for that purpose. We do not use it for marketing unless the recipient signs up on their own, and we never sell it. Reminders stop once the code is redeemed or refunded, after its redeem-by date, or if the recipient uses the STOP link in the email, replies STOP, or emails us to stop. Before the gift is redeemed, you can correct the recipient's email up to 3 times. We then send the delivery email to the new address, and if a delivery was already sent to the old address, we notify that address that the previous code no longer works. Please give us only the email of someone who would expect a gift from you. For 75-Day and 5K to Half Marathon gifts, we ask for the recipient's name and email address only to email them the gift code, and we don't send redemption reminders. We delete the recipient's name and email address once the code is redeemed or refunded, or its redeem-by date passes. If you give your name, we show it to the recipient as the sender. The recipient can ask us to delete their name and email address at any time. To ask us that, the recipient can write to coachsalimheyaime@gmail.com. A running-plan gift recipient can also stop reminders by writing to us, replying STOP, or using the STOP link in the email.",
    privacyEs: "Destinatarios de regalos: Cuando compras un regalo de un plan para correr, te pedimos el nombre y el correo electrónico de la persona que lo recibe para entregarle el código de regalo y enviarle algunos recordatorios para canjearlo. Usamos ese correo solo para eso. No lo usamos para marketing a menos que la persona se registre por su cuenta, y nunca lo vendemos. Los recordatorios terminan cuando el código se canjea o se reembolsa, después de su fecha límite de canje, o si la persona usa el enlace STOP del correo, responde STOP o nos escribe para detenerlos. Antes de que el regalo se canjee, puedes corregir el correo de la persona que lo recibe hasta 3 veces. Entonces enviamos el correo de entrega a la nueva dirección y, si ya se había enviado una entrega a la dirección anterior, avisamos a esa dirección de que el código anterior ya no funciona. Danos solo el correo de alguien que espere un regalo tuyo. En los regalos de 75 días y de 5K to Half Marathon, pedimos el nombre y el correo electrónico de la persona que lo recibe solo para enviarle el código de regalo por correo, y no enviamos recordatorios de canje. Borramos el nombre y el correo electrónico de quien recibe el regalo cuando el código se canjea o se reembolsa, o cuando pasa su fecha límite de canje. Si das tu nombre, se lo mostramos a quien recibe el regalo como remitente. Esa persona puede pedirnos en cualquier momento que borremos su nombre y su correo electrónico. Para pedirlo, esa persona puede escribir a coachsalimheyaime@gmail.com. Quien recibe un regalo de un plan para correr también puede detener los recordatorios escribiéndonos, respondiendo STOP o usando el enlace STOP del correo.",
    chdEn: "Gift checkout collects the recipient's name and email to deliver the gift, and, if you choose to give it, your name, which we show to the recipient as the sender. For the running plans, we also use the recipient's email to send redemption reminders, and to send a notice to a prior address if you correct the email before redemption. The recipient can stop those reminders with the STOP link, by replying STOP, or by emailing us. For 75-Day and 5K to Half Marathon gifts, we email the gift code to the recipient and we don't send redemption reminders. We collect no health data about a gift recipient unless they use the app and opt in themselves.",
    chdEs: "En la compra de un regalo recopilamos el nombre y el correo electrónico de la persona que lo recibe, para entregar el regalo, y, si decides darlo, tu nombre, que mostramos a quien recibe el regalo como remitente. En los planes para correr también usamos el correo de esa persona para enviar recordatorios de canje y, si corriges el correo antes del canje, avisar a la dirección anterior. Esa persona puede detener esos recordatorios con el enlace STOP, respondiendo STOP o escribiéndonos. En los regalos de 75 días y de 5K to Half Marathon enviamos el código de regalo por correo electrónico a quien lo recibe y no enviamos recordatorios de canje. No recopilamos datos de salud de quien recibe un regalo a menos que use la app y dé su consentimiento por su cuenta.",
  };
  assert.ok(priv.includes(H10.privacyEn), "privacy EN H10");
  assert.ok(priv.includes(H10.privacyEs), "privacy ES H10");
  assert.ok(chd.includes(H10.chdEn), "CHD EN H10");
  assert.ok(chd.includes(H10.chdEs), "CHD ES H10");
  assert.ok(!priv.includes("Reminders stop once the code is redeemed or refunded, or after its redeem-by date."), "7:16 PM privacy text replaced");
  // Gift ES section under "Versión en español", with the same-meaning line in EN and ES.
  // The pages also have later approved ES sections (Day 1 trial, 75-Day, 5K to Half Marathon), so do not require a single lang="es" block.
  for (const f of ["../../../privacy/index.html", "../../../privacy/consumer-health-data/index.html"]) {
    const h = readFileSync(join(here, f), "utf8");
    const sections = [...h.matchAll(/<section lang="es"[^>]*>\s*<h[34][^>]*>Versión en español<\/h[34]>([\s\S]*?)<\/section>/g)];
    assert.ok(sections.length >= 1, `${f}: ES section with heading`);
    const gift = sections.find((sec) => /Destinatarios de regalos:|En la compra de un regalo/.test(sec[1]));
    assert.ok(gift, `${f}: ES gift text inside an ES section`);
    assert.ok(gift[1].includes("Las versiones en inglés y en español de este texto tienen el mismo significado."));
    assert.ok(gift[1].includes('<span lang="en">The English and Spanish versions of this text have the same meaning.</span>'));
  }
  assert.ok(!chd.includes("Gift checkout collects only the recipient's name and email to deliver the gift and send redemption reminders"), "7:16 PM / §14.5-only CHD text replaced");
}

console.log("ladder engine: all checks passed");
