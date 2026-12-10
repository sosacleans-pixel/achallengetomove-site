// Adapter tests: what each app sends the engine. Run: node --test fe-kit/tests/adapters.test.mjs  (from the repo root)
import test from "node:test"; import assert from "node:assert/strict";
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear() };
globalThis.window = globalThis.window || {};
const root = new URL("../../", import.meta.url).pathname;
const load = async (rel) => (await import(root + rel)).default;
const NOW = Date.parse("2026-12-10T18:00:00");
const iso = (d) => d.toISOString();

test("whole food: a day counts only when meals were logged and none were off plan; nothing else leaves the device", async () => {
  store.clear();
  store.set("wf_plan_v1", JSON.stringify({ profile: { startDate: "2026-12-07" }, logs: {
    "2026-12-07": { meals: { breakfast: [{ name: "x", compliance: "on" }], lunch: [], dinner: [], snack: [] } },
    "2026-12-08": { meals: { breakfast: [{ name: "x", compliance: "on" }], lunch: [{ name: "y", compliance: "off" }], dinner: [], snack: [] } },
    "2026-12-09": { meals: { breakfast: [], lunch: [], dinner: [], snack: [] } },
    "2026-12-10": { meals: { breakfast: [{ name: "z", compliance: "check" }], lunch: [], dinner: [], snack: [] } } } }));
  const a = await load("whole-food-plan/app/js/fe/adapter.js");
  const rows = a.collect(localStorage, NOW, "2026-12-10");
  assert.deepEqual(rows, [{ date: "2026-12-07", kind: "done" }, { date: "2026-12-10", kind: "done" }]);
  assert.equal(a.emailAllowed, false); assert.ok(a.footerKeys.includes("whole_food_care_line"));
});

test("half marathon: completed runs and strength are days; the other weekdays are planned rest rows", async () => {
  store.clear();
  const at = (d, h = 7) => new Date(d + "T0" + h + ":00:00").toISOString();
  store.set("half-marathon-v1", JSON.stringify({ version: 1, workouts: [{ id: "a", weekday: 2 }, { id: "b", weekday: 4 }, { id: "c", weekday: 6 }], completed: [{ id: "a", completedAt: at("2026-12-08") }], strengthCompleted: [{ id: "s", completedAt: at("2026-12-08", 9) }] }));
  const a = await load("5k-to-half-marathon/app/js/fe/adapter.js");
  const rows = a.collect(localStorage, NOW, "2026-12-10");
  const done = rows.filter((r) => r.kind === "done"); assert.equal(done.length, 1); assert.equal(done[0].date, "2026-12-08");
  assert.ok(rows.filter((r) => r.kind === "rest").every((r) => ![2, 4, 6].includes(new Date(r.date + "T12:00:00Z").getUTCDay())));
  assert.ok(!rows.some((r) => r.date === "2026-12-10" && r.kind === "rest")); // Thursday is a run day
});

test("foundations: only workouts A to D count, one day per calendar date, local only", async () => {
  store.clear();
  store.set("cs_foundations_progress_v3", JSON.stringify({ done: { "1a": Date.parse("2026-12-07T08:00:00"), "1b": Date.parse("2026-12-07T09:00:00"), "1e": Date.parse("2026-12-08T08:00:00"), "2c": Date.parse("2026-12-09T08:00:00") } }));
  const a = await load("../coach-site/foundations/js/fe/adapter.js").catch(() => null);
  if (!a) return; // the Foundations site is a separate repo; its adapter is tested when both checkouts exist
  const rows = a.collect(localStorage, NOW, "2026-12-10");
  assert.deepEqual(rows.map((r) => r.date), ["2026-12-07", "2026-12-09"]);
  assert.equal(a.localOnly, true); assert.equal(a.liveFlag, false);
});
