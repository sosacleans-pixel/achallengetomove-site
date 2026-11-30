/* Sign-in gate for the 30-Day Whole Food Plan. The app's content (daily guide, food database, meal data) is not in the
 * public site. After a magic-link sign-in with the purchase email, the function wf-content returns each file only to a
 * user with an active purchase. Files are kept in this browser's own storage so the app works offline, are removed on
 * sign-out or when the server says there is no access, and are never put in the service worker cache.
 * Only the user's own session tokens are kept, in this browser. fetch and storage are injectable for tests. */
import { fetchRetry } from "./net.js";

export const SERVER = {
  supabaseUrl: "https://olncfwohfpgpmygxjpcm.supabase.co",
  // The project's PUBLIC anon key (same one the running plans app ships). It grants nothing without a signed-in user.
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9sbmNmd29oZnBncG15Z3hqcGNtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE3MzQ0ODgsImV4cCI6MjEwNzMxMDQ4OH0.rcjQ4E2oPVyth1bboHvwRFqUtwAAAkmUw1TGwF20_Uc",
};
export const CONTENT_FILES = ["days", "foods", "meals", "master-list"];
const AUTH_KEY = "actm-wf-auth";
const CONTENT_PREFIX = "actm-wf-content:";
const REFRESH_MS = 24 * 60 * 60 * 1000;

let io = {
  fetch: (...a) => globalThis.fetch(...a),
  store: () => globalThis.localStorage,
  now: () => Date.now(),
  sleep: undefined, // tests pass a no-wait sleep
};
export function _setIO(x) { io = { ...io, ...x }; }
const fnUrl = (name) => `${SERVER.supabaseUrl}/functions/v1/${name}`;
const fail = (code, message, status) => Object.assign(new Error(message), { code, status });

/* ---------- session ---------- */
export function getSession() {
  try { return JSON.parse(io.store().getItem(AUTH_KEY) || "null"); } catch { return null; }
}
function setSession(s) {
  if (s) io.store().setItem(AUTH_KEY, JSON.stringify(s));
  else io.store().removeItem(AUTH_KEY);
}
export const hasSession = () => !!getSession()?.refresh_token;

/* ---------- stored content ---------- */
export function readContent(file) {
  try { return JSON.parse(io.store().getItem(CONTENT_PREFIX + file) || "null"); } catch { return null; }
}
function writeContent(file, content, sha256) {
  try { io.store().setItem(CONTENT_PREFIX + file, JSON.stringify({ t: io.now(), sha256, content })); } catch { /* storage full: works online only */ }
}
export function clearContent() {
  try {
    const st = io.store();
    for (const f of CONTENT_FILES) st.removeItem(CONTENT_PREFIX + f);
  } catch { /* ignore */ }
}
export function signOut() { setSession(null); clearContent(); }

/* ---------- magic link ---------- */
/* Supabase emails the link; the user comes back to redirectTo with #access_token=...&refresh_token=... */
export async function sendMagicLink(email, redirectTo) {
  const r = await io.fetch(`${SERVER.supabaseUrl}/auth/v1/otp?redirect_to=${encodeURIComponent(redirectTo)}`, {
    method: "POST",
    headers: { apikey: SERVER.supabaseAnonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email: String(email).trim().toLowerCase(), create_user: true }),
  });
  if (!r.ok) throw new Error("Could not send the sign-in link. Check the email and try again.");
  return true;
}

/* Call once at start-up: takes the tokens out of the URL hash. Returns { signedIn: true } or { error } or null. */
export function consumeAuthRedirect(hash) {
  const h = String(hash || "").replace(/^#/, "");
  if (/(^|&)error=/.test(h) && /(^|&)error_code=/.test(h)) {
    const code = new URLSearchParams(h).get("error_code");
    return { error: code === "otp_expired" ? "That sign-in link has expired or was already used. Request a new one below." : "That sign-in link did not work. Request a new one below." };
  }
  if (!/(^|&)access_token=/.test(h)) return null;
  const p = new URLSearchParams(h);
  setSession({
    access_token: p.get("access_token"),
    refresh_token: p.get("refresh_token"),
    expires_at: io.now() + Number(p.get("expires_in") || 3600) * 1000,
  });
  return { signedIn: true };
}

async function token() {
  const s = getSession();
  if (!s?.access_token) return null;
  if (s.expires_at - io.now() > 60_000) return s.access_token;
  let r;
  try {
    r = await io.fetch(`${SERVER.supabaseUrl}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { apikey: SERVER.supabaseAnonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: s.refresh_token }),
    });
  } catch {
    throw fail("network", "Could not reach the server.");
  }
  if (r.status >= 500) throw fail("network", "Could not reach the server.");
  if (!r.ok) { signOut(); return null; }
  const j = await r.json();
  setSession({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: io.now() + j.expires_in * 1000 });
  return j.access_token;
}

/* ---------- content ---------- */
/* Resolves with { content, sha256 }, or rejects with code "signin" (no session or 401), "noaccess" (403: stored copy
 * removed), "network" (network error or 5xx, after 3 tries) or "server". */
export async function fetchFile(file) {
  const t = await token();
  if (!t) throw fail("signin", "Sign in first.");
  let r;
  try {
    r = await fetchRetry(
      () => io.fetch(fnUrl("wf-content"), {
        method: "POST",
        headers: { apikey: SERVER.supabaseAnonKey, Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
        body: JSON.stringify({ file }),
        cache: "no-store",
      }),
      { sleep: io.sleep }
    );
  } catch {
    throw fail("network", "Could not reach the server.");
  }
  if (r.status === 401) throw fail("signin", "Sign in first.", 401);
  if (r.status === 403) { clearContent(); throw fail("noaccess", "No active access.", 403); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok || j.content === undefined) throw fail(r.status >= 500 ? "network" : "server", j.error || `Request failed (${r.status})`, r.status);
  writeContent(file, j.content, j.sha256);
  return { content: j.content, sha256: j.sha256 };
}

/* Loads all content files. Uses the stored copy when it is complete (and checks again in the background once a day);
 * otherwise fetches. Returns { days, foods, meals, "master-list" } or rejects like fetchFile. onRevoked() is called if
 * a background check finds the purchase no longer has access. */
export async function loadContent({ onRevoked } = {}) {
  const stored = CONTENT_FILES.map((f) => readContent(f));
  if (stored.every((s) => s && s.content !== undefined)) {
    const oldest = Math.min(...stored.map((s) => s.t || 0));
    if (io.now() - oldest > REFRESH_MS) {
      Promise.all(CONTENT_FILES.map(fetchFile)).catch((e) => { if (e.code === "noaccess" && onRevoked) onRevoked(); });
    }
    return Object.fromEntries(CONTENT_FILES.map((f, i) => [f, stored[i].content]));
  }
  const got = await Promise.all(CONTENT_FILES.map((f) => fetchFile(f)));
  return Object.fromEntries(CONTENT_FILES.map((f, i) => [f, got[i].content]));
}
