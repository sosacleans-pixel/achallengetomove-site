// Follow-Up Engine kit tests. Run: node --test fe-kit/tests/kit.test.mjs  (from the repo root)
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import { execFileSync } from "node:child_process";
import { syncDays, cleanRows, keysFor, ALLOWED_FIELDS } from "../sync.js";
import { engineUiMode } from "../boot.js";
import { appPackApproved, T } from "../strings.js";
import { restRows, ymd } from "../util.js";

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m }; };
const fakeApi = (status, calls = []) => ({ status: async () => ({ ok: true, data: status }), recordDays: async (rows) => { calls.push(rows); return { saved: rows.map((r) => r.date + "|" + r.kind) }; } });
const adapter = (rows = [{ date: "2026-12-09", kind: "done", completedAt: "2026-12-09T15:00:00Z", notes: "secret", weight: 180 }], extra = {}) => ({ app: "half-marathon", today: () => "2026-12-10", collect: () => rows, ...extra });
const ON = { enabled: true, prefs: { push_opt_in: true } };

test("sync: never uploads while the engine is off, the notice was not shown, or nobody opted in", async () => {
  const calls = [], s = mem();
  assert.equal((await syncDays(fakeApi({ enabled: false }, calls), s, adapter())).reason, "engine_off");
  assert.equal((await syncDays(fakeApi(ON, calls), s, adapter())).reason, "notice_not_shown");
  s.setItem(keysFor("half-marathon").notice, "1");
  assert.equal((await syncDays(fakeApi({ enabled: true, prefs: { push_opt_in: false, email_opt_in: false } }, calls), s, adapter())).reason, "no_opt_in");
  assert.equal(calls.length, 0);
});
test("sync: uploads only allow-listed fields, once", async () => {
  const calls = [], s = mem(); s.setItem(keysFor("half-marathon").notice, "1");
  const a = adapter(); const r = await syncDays(fakeApi(ON, calls), s, a);
  assert.equal(r.sent, 1); assert.deepEqual(Object.keys(calls[0][0]).sort(), ["completedAt", "date", "kind"]);
  assert.equal((await syncDays(fakeApi(ON, calls), s, a)).sent, 0);
});
test("cleanRows drops unknown kinds, unknown fields and far-future dates", () => {
  const out = cleanRows([{ date: "2026-12-09", kind: "done", x: 1 }, { date: "2026-12-09", kind: "bogus" }, { date: "2027-01-30", kind: "done" }, { date: "nope", kind: "done" }], "2026-12-10");
  assert.equal(out.length, 1); for (const k of Object.keys(out[0])) assert.ok(ALLOWED_FIELDS.includes(k));
});
test("engine UI mode: nothing without ?fe=1 unless the server flag is on; Foundations local-only stays off", () => {
  assert.equal(engineUiMode({ status: { ok: true, data: { enabled: false } } }), "off");
  assert.equal(engineUiMode({ status: null }), "off");
  assert.equal(engineUiMode({ previewParam: true }), "preview");
  assert.equal(engineUiMode({ adapter: { localOnly: true, liveFlag: false } }), "off");
  assert.equal(engineUiMode({ status: { ok: true, data: { enabled: true } } }), "live");
});
test("per-app strings are APPROVED (Attorney 6:12 AM MT, Coach Fit 6:13 AM MT, Salim 6:14 AM MT, Dec 10 2026)", () => { assert.equal(appPackApproved(), true); });

const apps = JSON.parse(fs.readFileSync(new URL("../apps-copy.json", import.meta.url)));
const BAD = /[\u2013\u2014\u00AE\u2122]|75 Hard|\{\{|undefined|hurry|last chance|only \d+ left|don't miss|ends soon/i;
test("per-app copy: both languages for every app, no dashes, no trademark marks, no raw tokens, no urgency, never food in the daily text", () => {
  const walk = (o, path, out) => { for (const [k, v] of Object.entries(o)) typeof v === "string" ? out.push([path + "." + k, v]) : v && typeof v === "object" && walk(v, path + "." + k, out); return out; };
  for (const app of ["doing-a-5k", "half-marathon", "whole-food", "75-day", "foundations"]) {
    for (const lang of ["en", "es"]) assert.ok(T(app, lang, "in_app", "streak_notice"), app + " " + lang + " notice");
  }
  for (const [p, v] of walk(apps, "apps-copy", [])) if (p !== "apps-copy._status") assert.ok(!BAD.test(v), p + ": " + v);
});
test("rest rows: only non-training weekdays with no workout, through tomorrow", () => {
  const r = restRows([1, 3, 5], ["2026-12-07", "2026-12-09"], "2026-12-10"); // Mon, Wed done; Tue, Thu(10th is today, a rest day), Fri 11th is a train day
  assert.deepEqual(r.map((x) => x.date), ["2026-12-08", "2026-12-10"]);
});
test("the copies in each app are identical to fe-kit", () => {
  execFileSync("node", [new URL("../../scripts/sync-fe-kit.mjs", import.meta.url).pathname, "--check"], { stdio: "pipe" });
});
void ymd;
