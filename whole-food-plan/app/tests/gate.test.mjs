/* Sign-in gate client: retry, stored content, sign-out and 403 removal. Run: node tests/gate.test.mjs */
import assert from "node:assert/strict";
import * as G from "../js/gate.js";

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k), _m: m }; };
const store = mem();
let now = 1_000_000;
const calls = [];
let mode = "ok";
const resp = (status, j) => ({ ok: status < 400, status, json: async () => j });
G._setIO({
  store: () => store, now: () => now, sleep: async () => {},
  fetch: async (url, init = {}) => {
    calls.push({ url, init });
    if (url.includes("/auth/v1/token")) return resp(200, { access_token: "tok2", refresh_token: "r2", expires_in: 3600 });
    if (mode === "403") return resp(403, { ok: false });
    if (mode === "401") return resp(401, { ok: false });
    if (mode === "503") return resp(503, {});
    if (mode === "throw") throw new Error("offline");
    const file = JSON.parse(init.body).file;
    return resp(200, { ok: true, file, sha256: "a".repeat(64), content: file === "foods" ? { foods: [{ id: 1, name: "x" }] } : { file } });
  },
});

// magic link redirect: tokens taken from the hash, errors reported, anything else ignored
assert.equal(G.consumeAuthRedirect("#/today"), null);
assert.match(G.consumeAuthRedirect("#error=access_denied&error_code=otp_expired&error_description=x").error, /expired/);
assert.equal(G.hasSession(), false);
await assert.rejects(G.loadContent(), (e) => e.code === "signin");
assert.deepEqual(G.consumeAuthRedirect(`#access_token=tok1&refresh_token=r1&expires_in=3600&token_type=bearer`), { signedIn: true });
assert.equal(G.hasSession(), true);

// first load fetches all four files with the user's token, then stores them
let c = await G.loadContent();
assert.deepEqual(Object.keys(c).sort(), ["days", "foods", "master-list", "meals"]);
assert.equal(calls.length, 4);
for (const call of calls) {
  assert.ok(call.url.endsWith("/functions/v1/wf-content"));
  assert.equal(call.init.headers.Authorization, "Bearer tok1");
  assert.equal(call.init.cache, "no-store");
}
// second load uses the stored copy, no calls
calls.length = 0;
c = await G.loadContent();
assert.equal(calls.length, 0);
// a stored copy older than a day is checked again in the background and still returned at once
now += 25 * 3600 * 1000;
c = await G.loadContent();
assert.ok(c.days);
await new Promise((r) => setTimeout(r, 10));
assert.ok(calls.some((x) => x.url.includes("/auth/v1/token")), "expired token is refreshed");
assert.equal(calls.filter((x) => x.url.endsWith("wf-content")).length, 4);

// 403 removes the stored copy; background 403 reports revoked
G.clearContent(); calls.length = 0;
await G.loadContent();
mode = "403";
let revoked = false;
now += 25 * 3600 * 1000;
await G.loadContent({ onRevoked: () => { revoked = true; } });
await new Promise((r) => setTimeout(r, 10));
assert.ok(revoked);
assert.equal(G.readContent("days"), null);
await assert.rejects(G.loadContent(), (e) => e.code === "noaccess");

// 401 means sign in, 503 is retried then reported as network, offline is network
mode = "401"; await assert.rejects(G.fetchFile("days"), (e) => e.code === "signin");
mode = "503"; calls.length = 0; await assert.rejects(G.fetchFile("days"), (e) => e.code === "network"); assert.equal(calls.filter((x) => x.url.endsWith("wf-content")).length, 3);
mode = "throw"; await assert.rejects(G.fetchFile("days"), (e) => e.code === "network");

// sign-out removes the session and every stored file
mode = "ok"; await G.loadContent();
assert.ok(G.readContent("days"));
G.signOut();
assert.equal(G.hasSession(), false);
for (const f of G.CONTENT_FILES) assert.equal(G.readContent(f), null);
assert.ok([...store._m.keys()].every((k) => !k.startsWith("actm-wf-")), "nothing left in storage");

// magic link request
let sent;
G._setIO({ fetch: async (u, i) => { sent = { u, i }; return resp(200, {}); } });
await G.sendMagicLink(" Buyer@Example.com ", "https://achallengetomove.com/whole-food-plan/app/");
assert.ok(sent.u.includes(encodeURIComponent("https://achallengetomove.com/whole-food-plan/app/")));
assert.equal(JSON.parse(sent.i.body).email, "buyer@example.com");
console.log("gate client: all checks passed");
