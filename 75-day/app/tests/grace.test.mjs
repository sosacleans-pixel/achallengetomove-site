// Node tests for the 75-Day grace-day logic (flag on in the shipped app; the tests set it per case). Run: node --test 75-day/app/tests/grace.test.mjs
import test from "node:test"; import assert from "node:assert/strict";
globalThis.window = globalThis.window || {};
const { flags, GRACE_PER_ATTEMPT } = await import("../js/flags.js");
const S = await import("../js/storage.js");
const { taskListForMode, currentStreak, dayFullyComplete } = await import("../js/tasks.js");
const { computeProgramStats } = await import("../js/program.js");

const at = (key, hour = 12) => { window.__75_MOCK_NOW = `${key}T${String(hour).padStart(2, "0")}:00:00`; return new Date(window.__75_MOCK_NOW); };
const KEYS = Array.from({ length: 12 }, (_, i) => `2027-01-${String(4 + i).padStart(2, "0")}`);
function fresh() {
  at(KEYS[0]);
  const s = S.createState("all-in", { startDate: KEYS[0], currentAttemptStart: KEYS[0] });
  s.journey = { ...s.journey, onboardingComplete: true };
  return s;
}
const ids = () => taskListForMode("all-in").map((t) => t.id);
function doDay(s, key, { closed = true } = {}) {
  s.days[key] = { ...S.ensureDay(s, key), tasks: Object.fromEntries(ids().map((i) => [i, true])), dayClosed: closed, honestyConfirmed: closed };
  return s;
}
test.beforeEach(() => { flags.graceDays = false; });

test("grace days are ON in the shipped flags file (go-live December 9, 2026)", async () => {
  const fs = await import("node:fs");
  assert.match(fs.readFileSync(new URL("../js/flags.js", import.meta.url), "utf8"), /export const flags = \{ graceDays: true \}/);
  assert.equal(GRACE_PER_ATTEMPT, 3);
});

test("flag off: a missed day ends the attempt, exactly as before", () => {
  let s = fresh(); doDay(s, KEYS[0]);
  s = S.processDayLocks(s, at(KEYS[2]));            // day 2 (KEYS[1]) was missed
  assert.equal(s.pendingRestart?.reason, "missed"); assert.equal(S.graceDaysUsed(s), 0);
});

test("flag on: a missed day uses a grace day and the attempt goes on; the streak keeps going", () => {
  flags.graceDays = true;
  let s = fresh(); doDay(s, KEYS[0]); doDay(s, KEYS[2]);
  s = S.processDayLocks(s, at(KEYS[3]));            // KEYS[1] missed, KEYS[2] done
  assert.equal(s.pendingRestart, null); assert.equal(S.graceDaysUsed(s), 1); assert.equal(S.graceDaysLeft(s), 2);
  assert.equal(s.days[KEYS[1]].graceDay, true); assert.equal(dayFullyComplete(s, KEYS[1]), true);
  assert.equal(currentStreak(s, KEYS[2]), 3);
});

test("flag on: the 4th incomplete day in an attempt (no grace left) restarts; the restart screen shows only then", () => {
  flags.graceDays = true;
  let s = fresh();
  s = S.processDayLocks(s, at(KEYS[3]));            // days 1, 2, 3 all missed: 3 grace days
  assert.equal(s.pendingRestart, null); assert.equal(S.graceDaysLeft(s), 0);
  s = S.processDayLocks(s, at(KEYS[4]));            // day 4 missed, none left
  assert.equal(s.pendingRestart?.reason, "missed"); assert.equal(s.pendingRestart.failedDate, KEYS[3]);
});

test("flag on: a day with every task done but not closed also uses a grace day (an incomplete day); only the person's own 'Not today' is also a grace day while any are left", () => {
  flags.graceDays = true;
  let s = fresh(); doDay(s, KEYS[0], { closed: false });
  s = S.processDayLocks(s, at(KEYS[1]));
  assert.equal(s.pendingRestart, null); assert.equal(S.graceDaysUsed(s), 1);
  let h = fresh(); h = S.honestyRestart(h, KEYS[0]);
  assert.equal(h.pendingRestart, null); assert.equal(h.days[KEYS[0]].graceDay, true); assert.equal(h.days[KEYS[0]].honestyConfirmed, false);
  flags.graceDays = false;
  const off = S.honestyRestart(fresh(), KEYS[0]); assert.equal(off.pendingRestart?.reason, "honesty");
});

test("a Safety day never uses a grace day, and turning a grace day into a Safety day gives it back", () => {
  flags.graceDays = true;
  let s = fresh(); s = S.setSafetyDay(s, KEYS[0], ids()); s.days[KEYS[0]].dayClosed = true;
  s = S.processDayLocks(s, at(KEYS[1]));
  assert.equal(S.graceDaysUsed(s), 0); assert.equal(S.safetyDaysUsed(s), 1); assert.equal(s.pendingRestart, null);
  let g = fresh(); g = S.processDayLocks(g, at(KEYS[1]));   // KEYS[0] missed -> grace
  assert.equal(S.graceDaysLeft(g), 2);
  assert.equal(S.canSafetyOnGraceDay(g, KEYS[0], at(KEYS[2])), true);
  g = S.applySafetyToGraceDay(g, KEYS[0], at(KEYS[2]));
  assert.equal(S.graceDaysLeft(g), 3); assert.equal(g.days[KEYS[0]].safetyDay, true); assert.equal(g.days[KEYS[0]].graceDay, false); assert.equal(dayFullyComplete(g, KEYS[0]), true);
  let old = fresh(); old = S.processDayLocks(old, at(KEYS[1]));
  assert.equal(S.canSafetyOnGraceDay(old, KEYS[0], at(KEYS[5])), false);     // more than 3 days later
  assert.equal(S.applySafetyToGraceDay(old, KEYS[0], at(KEYS[5])), old);
});

test("grace days are counted per attempt: a new attempt starts again with 3", () => {
  flags.graceDays = true;
  let s = fresh(); s = S.processDayLocks(s, at(KEYS[4]));      // 3 grace, then restart on day 4
  assert.equal(S.graceDaysLeft(s), 0); assert.ok(s.pendingRestart);
  at(KEYS[5]); s = S.confirmRestart(s);
  assert.equal(S.graceDaysLeft(s), 3); assert.equal(s.attemptNumber, 2);
});

test("recap counts: real grace and Safety days, listed only when the flag is on", () => {
  flags.graceDays = true;
  let s = fresh();
  for (let i = 0; i < 75; i++) { const k = ((d) => { const x = new Date(`2027-01-04T12:00:00`); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); })(i); if (i % 30 === 5) s.days[k] = { ...S.ensureDay(s, k), graceDay: true, dayClosed: true }; else doDay(s, k); }
  s = S.setSafetyDay(s, "2027-01-06", ["water"]);
  const st = computeProgramStats(s);
  assert.equal(st.graceDays, 3); assert.equal(st.safetyDays, 1); assert.equal(st.daysComplete, 75); assert.equal(st.reportDayCounts, true);
  flags.graceDays = false; assert.equal(computeProgramStats(s).reportDayCounts, false);
});
