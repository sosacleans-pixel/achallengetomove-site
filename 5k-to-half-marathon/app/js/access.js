/* Paid-access check for the 5K to Half Marathon app (used only when ACTM_HM_SALES.on is true; see sales.js).
   Sign-in is by emailed link (Supabase Auth, no password). Only the email address and the access dates ever go to
   the server. Readiness answers, Q7 status, photos, measurements, logs and progress never leave the device.
   Written like the Whole Food Plan gate: direct REST calls, no library. */

export const SERVER = {
  supabaseUrl: "https://olncfwohfpgpmygxjpcm.supabase.co",
  // The project's PUBLIC anon key (the running plans app ships the same one). It grants nothing without a signed-in user.
  supabaseAnonKey:
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9sbmNmd29oZnBncG15Z3hqcGNtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE3MzQ0ODgsImV4cCI6MjEwNzMxMDQ4OH0.rcjQ4E2oPVyth1bboHvwRFqUtwAAAkmUw1TGwF20_Uc",
};
export const AUTH_KEY = "half-marathon-auth";
export const ACCESS_KEY = "half-marathon-access"; // { state, access_end, checked_at }: dates only, no email
export const OFFLINE_DAYS = 7; // the app may open offline only within this many days of the last successful online check
export const INTENT_KEY = "half-marathon-intent"; // where to land after the sign-in link (buy, paid, gift)
export const PLAN_KEY = "half-marathon-plan-cache"; // the plan file (paid content) kept on this device while access is active
export const ACCESS_KEYS = [AUTH_KEY, ACCESS_KEY, INTENT_KEY, PLAN_KEY];
export const TIME_ZONE = "America/Denver";
const GIFT_YEARS = 5;
const fnUrl = (name) => `${SERVER.supabaseUrl}/functions/v1/${name}`;
const fail = (code, message, status) => Object.assign(new Error(message), { code, status });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export const salesOn = () => !!(typeof window !== "undefined" && window.ACTM_HM_SALES && window.ACTM_HM_SALES.on);

/* ---------- dates (America/Denver, like the server) ---------- */
export function denverToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
const addDaysISO = (iso, n) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
/** 12 months from the start date, last day inclusive. */
export function accessEnd(startISO) {
  const [y, m, d] = startISO.split("-").map(Number);
  return addDaysISO(new Date(Date.UTC(y + 1, m - 1, d)).toISOString().slice(0, 10), -1);
}
/** A gift code can be redeemed for at least 5 years from the purchase date. */
export function redeemBy(purchasedISO) {
  const [y, m, d] = purchasedISO.split("-").map(Number);
  return new Date(Date.UTC(y + GIFT_YEARS, m - 1, d)).toISOString().slice(0, 10);
}
export function fullDate(iso, lang) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat(lang === "es" ? "es-MX" : "en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}

/* ---------- session ---------- */
const store = () => globalThis.localStorage;
export function getSession() {
  try { return JSON.parse(store().getItem(AUTH_KEY) || "null"); } catch { return null; }
}
function setSession(s) {
  try { if (s) store().setItem(AUTH_KEY, JSON.stringify(s)); else store().removeItem(AUTH_KEY); } catch { /* storage blocked */ }
}
export const hasSession = () => !!getSession()?.refresh_token;
export function signOut() {
  for (const k of ACCESS_KEYS) { try { store().removeItem(k); } catch { /* ignore */ } }
}

/* ---------- intent (survives the trip through the email link) ---------- */
export function saveIntent(i) {
  try { store().setItem(INTENT_KEY, JSON.stringify({ ...i, at: Date.now() })); } catch { /* ignore */ }
}
export function takeIntent() {
  try {
    const i = JSON.parse(store().getItem(INTENT_KEY) || "null");
    store().removeItem(INTENT_KEY);
    return i && Date.now() - i.at < 6 * 3600 * 1000 ? i : null;
  } catch { return null; }
}
/** #/buy, #/redeem, #/paid?session_id=cs_..., #/gift-status?session_id=cs_... */
export function parseIntentHash(hash) {
  const m = /^#\/(buy|redeem|paid|gift-status)(?:\?(.*))?$/.exec(String(hash || ""));
  if (!m) return null;
  const sid = new URLSearchParams(m[2] || "").get("session_id") || "";
  const needsSession = m[1] === "paid" || m[1] === "gift-status";
  if (needsSession && !/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(sid)) return null;
  return { route: m[1], session_id: needsSession ? sid : "" };
}

/* ---------- magic link ---------- */
export async function sendMagicLink(email, redirectTo) {
  let r;
  try {
    r = await fetch(`${SERVER.supabaseUrl}/auth/v1/otp?redirect_to=${encodeURIComponent(redirectTo)}`, {
      method: "POST",
      headers: { apikey: SERVER.supabaseAnonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ email: String(email).trim().toLowerCase(), create_user: true }),
    });
  } catch { throw fail("network", "network"); }
  if (!r.ok) throw fail("send", "send");
  return true;
}
/** Takes the tokens out of the URL hash. Returns { signedIn: true }, { error: "expired" | "bad" } or null. */
export function consumeAuthRedirect(hash) {
  const h = String(hash || "").replace(/^#/, "");
  if (/(^|&)error=/.test(h) && /(^|&)error_code=/.test(h)) {
    return { error: new URLSearchParams(h).get("error_code") === "otp_expired" ? "expired" : "bad" };
  }
  if (!/(^|&)access_token=/.test(h)) return null;
  const p = new URLSearchParams(h);
  setSession({ access_token: p.get("access_token"), refresh_token: p.get("refresh_token"), expires_at: Date.now() + Number(p.get("expires_in") || 3600) * 1000 });
  return { signedIn: true };
}
async function token() {
  const s = getSession();
  if (!s?.access_token) return null;
  if (s.expires_at - Date.now() > 60_000) return s.access_token;
  let r;
  try {
    r = await fetch(`${SERVER.supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { apikey: SERVER.supabaseAnonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: s.refresh_token }),
    });
  } catch { throw fail("network", "network"); }
  if (r.status >= 500) throw fail("network", "network");
  if (!r.ok) { setSession(null); return null; }
  const j = await r.json();
  setSession({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + j.expires_in * 1000 });
  return j.access_token;
}

/* ---------- calls ---------- */
/* Resolves { status, body }. Rejects with code "signin" (no session or 401) or "network" (offline or 5xx after 3 tries). */
async function call(name, payload) {
  const tk = await token();
  if (!tk) throw fail("signin", "signin");
  let r;
  for (let i = 0; i < 3; i++) {
    try {
      r = await fetch(fnUrl(name), {
        method: "POST",
        headers: { apikey: SERVER.supabaseAnonKey, Authorization: `Bearer ${tk}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload || {}),
        cache: "no-store",
      });
      if (r.status < 500 && r.status !== 429) break;
    } catch (e) { r = null; }
    if (i < 2) await wait(400 * 3 ** i);
  }
  if (!r || r.status >= 500) throw fail("network", "network");
  if (r.status === 401) { setSession(null); throw fail("signin", "signin", 401); }
  const body = await r.json().catch(() => ({}));
  return { status: r.status, body };
}

/** { state: "active" | "expired" | "none", access_end }. Active results are kept for offline use (dates only). */
export async function fetchStatus() {
  const { status, body } = await call("hm-access", {});
  if (status !== 200 || !body.ok || !["active", "expired", "none"].includes(body.state)) throw fail("server", "server", status);
  if (body.state === "active") writeCache({ state: "active", access_end: body.access_end });
  else clearCache();
  return { state: body.state, access_end: body.access_end || null };
}
/** Returns the Stripe Checkout URL. Rejects with code "closed" (sales off), "signin", "network" or "server". */
export async function startCheckout(kind, lang, recipient) {
  const payload = { kind, lang: lang === "es" ? "es" : "en" };
  // A gift is emailed to the recipient: their name and email (and, optionally, the buyer's name) go to the checkout call, nowhere else.
  if (kind === "gift" && recipient) Object.assign(payload, { recipient_name: recipient.name, recipient_email: recipient.email }, recipient.from ? { sender_name: recipient.from } : {});
  const { status, body } = await call("hm-checkout", payload);
  if (status === 403) throw fail("closed", "closed", 403);
  if (status !== 200 || !body.ok || !/^https:\/\/checkout\.stripe\.com\//.test(String(body.url || ""))) throw fail("server", "server", status);
  return body.url;
}
export async function fetchGiftCode(sessionId) {
  const { status, body } = await call("hm-gift-code", { session_id: sessionId });
  if (status === 404) throw fail("pending", "pending", 404);
  if (status === 403) throw fail("notyours", "notyours", 403);
  if (status !== 200 || !body.ok) throw fail("server", "server", status);
  return body; // { code, redeem_by, purchased_on, redeemed, refunded, recipient_name, recipient_email }
}
/** The plan file (paid content). Resolves { plan, sha256 }. Rejects "signin", "network", "noaccess" (no active access) or "server". */
export async function fetchPlan() {
  const { status, body } = await call("hm-plan", {});
  if (status === 403) throw fail("noaccess", "noaccess", 403);
  if (status !== 200 || !body.ok || !body.plan || !Array.isArray(body.plan.plans)) throw fail("server", "server", status);
  return { plan: body.plan, sha256: String(body.sha256 || "") };
}
export async function lookupGift(code) {
  const { status, body } = await call("hm-redeem-gift", { code, lookup: true });
  if (status === 404) throw fail("notfound", "notfound", 404);
  if (status !== 200 || !body.ok) throw fail(status === 400 ? "badcode" : "server", "server", status);
  return body.gift; // { redeem_by, redeemed, refunded }
}
export async function redeemGift(code) {
  const { status, body } = await call("hm-redeem-gift", { code, adult: true, accepted_terms: true });
  if (status === 409) {
    const e = String(body.error || "");
    throw fail(/already/.test(e) ? "used" : /expired/.test(e) ? "expired" : /refunded/.test(e) ? "refunded" : /not found/.test(e) ? "notfound" : "server", e, 409);
  }
  if (status !== 200 || !body.ok) throw fail(status === 400 ? "badcode" : "server", "server", status);
  writeCache({ state: "active", access_end: body.access_end });
  return body; // { access_end }
}

/* ---------- offline copy of the access dates ---------- */
export function readCache() {
  try { return JSON.parse(store().getItem(ACCESS_KEY) || "null"); } catch { return null; }
}
function writeCache(c) {
  try { store().setItem(ACCESS_KEY, JSON.stringify({ ...c, checked_at: Date.now() })); } catch { /* ignore */ }
}
export function clearCache() {
  // No active access: the access dates and the stored plan file both go.
  try { store().removeItem(ACCESS_KEY); store().removeItem(PLAN_KEY); } catch { /* ignore */ }
}
export function readPlanCache() {
  try { const c = JSON.parse(store().getItem(PLAN_KEY) || "null"); return c && c.plan && Array.isArray(c.plan.plans) ? c : null; } catch { return null; }
}
export function writePlanCache(plan, sha256) {
  try { store().setItem(PLAN_KEY, JSON.stringify({ plan, sha256, cached_at: Date.now() })); } catch { /* storage full or blocked: the plan is fetched again next time */ }
}
/** Offline opening: the stored active period still covers today AND the last successful online check was within 7 days.
    A refund or hold is seen at the next online check, so offline use is capped. */
export function cachedActive(todayISO, now = Date.now()) {
  const c = readCache();
  return !!(c && c.state === "active" && /^\d{4}-\d{2}-\d{2}$/.test(c.access_end || "") && c.access_end >= todayISO
    && Number.isFinite(c.checked_at) && c.checked_at <= now + 3600_000 && now - c.checked_at <= OFFLINE_DAYS * 86400_000);
}
