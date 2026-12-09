/* Server client for the running plans: magic-link sign-in, real Stripe checkout, cross-device entitlements and gift
 * codes (Supabase edge functions ladder-checkout, ladder-redeem-gift, ladder-gift-code; tables ladder_entitlements,
 * ladder_gift_codes; RPC ladder_claim). Everything here is OFF unless config SERVER.realCheckout is true and the
 * public anon key is set, which stays off in the preview. No secrets: only the user's own session tokens are kept,
 * in this browser's storage. fetch and storage are injectable for tests. */
import { SERVER } from "./config.js";
import { grantPurchase } from "./engine.js";
import { fetchRetry } from "./net.js";

const AUTH_KEY = "actm-ladder-auth";
let io = {
  fetch: (...a) => globalThis.fetch(...a),
  store: () => globalThis.localStorage,
  now: () => Date.now(),
  sleep: undefined, // tests pass a no-wait sleep
};
export function _setIO(x) { io = { ...io, ...x }; }

export function serverEnabled(cfg = SERVER) {
  return !!(cfg.realCheckout && cfg.supabaseUrl && cfg.supabaseAnonKey);
}
const fnUrl = (name) => `${SERVER.supabaseUrl}/functions/v1/${name}`;

/* ---------- session ---------- */
export function getSession() {
  try { return JSON.parse(io.store().getItem(AUTH_KEY) || "null"); } catch { return null; }
}
function setSession(s) {
  if (s) io.store().setItem(AUTH_KEY, JSON.stringify(s));
  else io.store().removeItem(AUTH_KEY);
}
export function signOut() { setSession(null); clearPlanCache(); }

/* ---------- paid plan files ----------
 * The session files of a level are not public. After sign-in the function ladder-plan returns the file for a level and
 * days a week only to a user with an active paid entitlement. The file is kept in this browser's own storage so a
 * session works offline (outdoors); it is never put in the service worker cache and is removed on sign-out. */
const PLAN_PREFIX = "actm-ladder-plan:";
export function readPlanCache(key) {
  try { return JSON.parse(io.store().getItem(PLAN_PREFIX + key) || "null"); } catch { return null; }
}
const PLAN_INDEX = "actm-ladder-plan-index";
const planKeys = () => { try { return JSON.parse(io.store().getItem(PLAN_INDEX) || "[]"); } catch { return []; } };
function writePlanCache(key, plan, sha256) {
  try {
    io.store().setItem(PLAN_PREFIX + key, JSON.stringify({ t: io.now(), sha256, plan }));
    io.store().setItem(PLAN_INDEX, JSON.stringify([...new Set([...planKeys(), key])]));
  } catch { /* storage full: still works online */ }
}
export function dropPlanCache(key) {
  try {
    io.store().removeItem(PLAN_PREFIX + key);
    io.store().setItem(PLAN_INDEX, JSON.stringify(planKeys().filter((k) => k !== key)));
  } catch { /* ignore */ }
}
export function clearPlanCache() {
  try {
    const st = io.store();
    const scanned = typeof st.key === "function" && typeof st.length === "number" ? Array.from({ length: st.length }, (_, i) => st.key(i)).filter((k) => k && k.startsWith(PLAN_PREFIX)).map((k) => k.slice(PLAN_PREFIX.length)) : [];
    for (const k of new Set([...planKeys(), ...scanned])) st.removeItem(PLAN_PREFIX + k);
    st.removeItem(PLAN_INDEX);
  } catch { /* ignore */ }
}
/* Resolves with the plan file, or rejects with code "signin" (not signed in), "noaccess" (403), "network" or "server". */
export async function fetchPlan(levelId, days) {
  const t = await token();
  if (!t) throw Object.assign(new Error("Sign in first."), { code: "signin" });
  let r;
  try {
    r = await fetchRetry(
      () => io.fetch(fnUrl("ladder-plan"), {
        method: "POST",
        headers: { apikey: SERVER.supabaseAnonKey, Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
        body: JSON.stringify({ level_id: levelId, days_per_week: days }),
        cache: "no-store",
      }),
      { sleep: io.sleep }
    );
  } catch {
    throw Object.assign(new Error("Could not reach the server."), { code: "network" });
  }
  if (r.status === 401) { throw Object.assign(new Error("Sign in first."), { code: "signin", status: 401 }); }
  if (r.status === 403) { dropPlanCache(`${levelId}-${days}x`); throw Object.assign(new Error("No active access to this level."), { code: "noaccess", status: 403 }); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok || !j.plan) throw Object.assign(new Error(j.error || `Request failed (${r.status})`), { code: r.status >= 500 ? "network" : "server", status: r.status });
  writePlanCache(`${levelId}-${days}x`, j.plan, j.sha256);
  return j.plan;
}

/* Supabase sends the magic link; the user comes back to redirectTo with #access_token=...&refresh_token=... */
export async function sendMagicLink(email, redirectTo) {
  const r = await io.fetch(`${SERVER.supabaseUrl}/auth/v1/otp?redirect_to=${encodeURIComponent(redirectTo)}`, {
    method: "POST",
    headers: { apikey: SERVER.supabaseAnonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email: String(email).trim().toLowerCase(), create_user: true }),
  });
  if (!r.ok) throw new Error("Could not send the sign-in link. Check the email and try again.");
  return true;
}

/* Call once at start-up, before routing: takes the tokens out of the URL hash and returns the route to open. */
export function consumeAuthRedirect(hash) {
  const h = String(hash || "").replace(/^#/, "");
  if (!/(^|&)access_token=/.test(h)) return null;
  const p = new URLSearchParams(h);
  setSession({
    access_token: p.get("access_token"),
    refresh_token: p.get("refresh_token"),
    expires_at: io.now() + Number(p.get("expires_in") || 3600) * 1000,
  });
  return "l-paid";
}

async function token() {
  const s = getSession();
  if (!s?.access_token) return null;
  if (s.expires_at - io.now() > 60_000) return s.access_token;
  const r = await io.fetch(`${SERVER.supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { apikey: SERVER.supabaseAnonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: s.refresh_token }),
  });
  if (!r.ok) { setSession(null); return null; }
  const j = await r.json();
  setSession({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: io.now() + j.expires_in * 1000 });
  return j.access_token;
}
export async function signedIn() { return !!(await token()); }

async function call(url, { method = "POST", body, auth = "optional" } = {}) {
  const t = await token();
  if (auth === "required" && !t) throw Object.assign(new Error("Sign in first."), { code: "signin" });
  const r = await io.fetch(url, {
    method,
    headers: { apikey: SERVER.supabaseAnonKey, Authorization: `Bearer ${t || SERVER.supabaseAnonKey}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.ok === false) throw Object.assign(new Error(j.error || j.message || `Request failed (${r.status})`), { status: r.status });
  return j;
}

/* ---------- checkout ---------- */
/* kind: new | restart | repeat | gift. Returns the Stripe Checkout URL; the caller redirects. */
export async function startCheckout({ levelId, kind, days, trainDays, startFrom, startCoreIndex, gift }) {
  const body = { level_id: levelId, kind, days_per_week: days, train_days: trainDays, start_from: startFrom, start_core_index: startCoreIndex };
  if (kind === "gift") body.gift = gift;
  const j = await call(fnUrl("ladder-checkout"), { body, auth: kind === "restart" || kind === "repeat" ? "required" : "optional" });
  if (!/^https:\/\/checkout\.stripe\.com\//.test(j.url)) throw new Error("Unexpected checkout address.");
  return j.url;
}

/* ---------- entitlements ---------- */
export async function claimAndFetch() {
  await call(`${SERVER.supabaseUrl}/rest/v1/rpc/ladder_claim`, { body: {}, auth: "required" });
  const t = await token();
  const r = await io.fetch(`${SERVER.supabaseUrl}/rest/v1/ladder_entitlements?select=*&order=created_at.asc`, {
    headers: { apikey: SERVER.supabaseAnonKey, Authorization: `Bearer ${t}` },
  });
  if (!r.ok) throw new Error("Could not load your plans.");
  return r.json();
}

/* Adds server entitlements this device has not seen yet as local runs (start date and access end from the server). */
export function applyEntitlements(L, rows) {
  let s = L;
  const seen = new Set(Object.values(s.levels || {}).flatMap((ls) => ls.runs.map((r) => r.entitlementId).filter(Boolean)));
  for (const e of rows) {
    if (seen.has(e.id) || e.refunded_at) continue;
    s = grantPurchase(s, {
      levelId: e.level_id, kind: e.kind, price: e.amount_cents != null ? (e.amount_cents / 100).toFixed(2) : null,
      daysPerWeek: e.days_per_week, trainDays: e.train_days, startFrom: e.start_from, startCoreIndex: e.start_core_index,
      mode: "stripe", today: e.start_date,
    });
    const ls = s.levels[e.level_id];
    const run = { ...ls.runs[ls.runs.length - 1], entitlementId: e.id, windowEnd: e.access_end };
    s = { ...s, levels: { ...s.levels, [e.level_id]: { ...ls, runs: [...ls.runs.slice(0, -1), run] } } };
  }
  return s;
}

/* ---------- gifts ---------- */
export async function fetchGiftCode(sessionId) {
  return call(fnUrl("ladder-gift-code"), { body: { session_id: sessionId }, auth: "required" });
}
/* Signed-in lookup of a code before redeeming: level, buyer's first name, message, dates and status only. */
export async function lookupGift(code) {
  const j = await call(fnUrl("ladder-redeem-gift"), { body: { code, lookup: true }, auth: "required" });
  return j.gift;
}
export async function redeemGiftOnServer({ code, levelId, days, trainDays, startCoreIndex }) {
  const j = await call(fnUrl("ladder-redeem-gift"), {
    body: { code, level_id: levelId, days_per_week: days, train_days: trainDays, start_core_index: startCoreIndex, adult: true, accepted_terms: true },
    auth: "required",
  });
  return j.entitlement;
}
/* The buyer fixes the recipient's email before redemption (function ladder-gift-recipient). The delivery email goes
 * again to the new address only when gift email sending is on (server flag, off until Salim's yes). */
export async function updateGiftRecipient(sessionId, email, lang) {
  return call(fnUrl("ladder-gift-recipient"), { body: { session_id: sessionId, recipient_email: String(email).trim().toLowerCase(), lang }, auth: "required" });
}
/* STOP link from a gift reminder email (#l-stop?g=<gift id>&t=<token>): no sign-in, the signed token is the authorization. */
export async function stopGiftReminders(g, t) {
  // Works even while realCheckout is off (no anon key needed: the function does not require a JWT).
  const r = await io.fetch(fnUrl("ladder-gift-stop"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ g, t }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw Object.assign(new Error(j.error || `Request failed (${r.status})`), { status: r.status });
  return j;
}
