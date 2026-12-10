/* Follow-Up Engine kit: push permission ask. PREVIEW. The browser prompt is only ever opened from askPush(), and askPush() is only
 * wired to a button tap (ui.js). shouldAskPush() says whether to SHOW the ask card: after the first completed day, never before. */
export function shouldAskPush({ doneDays, permission, prefs, dismissedAt, nowMs = Date.now() }) {
  if (!(doneDays >= 1)) return false;                       // after Day 1 only
  if (permission !== "default") return false;                // already granted or blocked: never nag
  if (prefs?.push_opt_in) return false;
  if (dismissedAt && nowMs - dismissedAt < 30 * 86400000) return false; // "Not now" holds for 30 days (Salim, Dec 9 2026)
  return true;
}
const b64u = (s) => { const p = "=".repeat((4 - (s.length % 4)) % 4), r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")), a = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; };
export const VAPID = "BH5O9YZfRa4pKPjnkO-FevCFXgyTcRXP3GYE6SaLP3YLLPGxmQfzdEeeX0rh77RwhcfQ4UGkBTHLy1JMGc2a-Es"; // public key, same as the 22-Day app

/** Call from a tap handler only. Returns { ok, reason }. */
export async function askPush(api, env = globalThis, extra = {}) {
  if (!("serviceWorker" in env.navigator) || !("PushManager" in env) || !env.Notification) return { ok: false, reason: "unsupported" };
  const perm = await env.Notification.requestPermission();
  if (perm !== "granted") return { ok: false, reason: perm };
  const reg = await env.navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID) }));
  const saved = await api.savePushSubscription(sub.toJSON(), env.navigator.userAgent);
  if (!saved.ok) return { ok: false, reason: "save_failed" };
  const p = await api.savePrefs({ push: true, ...extra }); // extra: the person's own time zone and language, so reminders arrive at their time and in their language
  return { ok: p.ok, reason: p.ok ? "on" : "save_failed" };
}
