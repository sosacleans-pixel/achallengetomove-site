/* Follow-Up Engine kit: server calls for the Challenge to Move apps. Shared source: fe-kit/ (copied into each app's js/fe/ by scripts/sync-fe-kit.mjs).
 * PREVIEW. Every call goes through RLS-protected tables and the security-definer functions in reader-app-backend (fe_status, fe_save_prefs, fe_activity).
 * Every call fails closed: it returns { ok:false } and never throws, so the app keeps working if the engine is off, signed out or offline.
 * Sessions are the apps' own { access_token, refresh_token, expires_at(ms) } record in localStorage (each app has its own key). */
export const SB_URL = "https://olncfwohfpgpmygxjpcm.supabase.co"; // public project URL, same value the apps already ship
export const ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9sbmNmd29oZnBncG15Z3hqcGNtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE3MzQ0ODgsImV4cCI6MjEwNzMxMDQ4OH0.rcjQ4E2oPVyth1bboHvwRFqUtwAAAkmUw1TGwF20_Uc"; // public anon key, same as the apps' own access.js

/** The user id (JWT "sub") from an access token, or null. */
export function userIdFromToken(token) {
  try {
    const p = String(token).split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const j = JSON.parse(atob(p + "=".repeat((4 - (p.length % 4)) % 4)));
    return typeof j.sub === "string" ? j.sub : null;
  } catch { return null; }
}

/** Reads the app's own session record. Refreshes it only when it is within 60 seconds of expiring (same rule as the app's access.js). */
export function createAuth({ storageKey, storage = globalThis.localStorage, fetchImpl, now = () => Date.now(), base = SB_URL, anon = ANON } = {}) {
  const read = () => { try { return JSON.parse(storage.getItem(storageKey) || "null"); } catch { return null; } };
  return {
    signedIn: () => !!read()?.access_token,
    async get() {
      const s = read();
      if (!s?.access_token) return null;
      let token = s.access_token;
      if (!(Number(s.expires_at) - now() > 60000)) {
        try {
          const r = await (fetchImpl || fetch)(base + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: anon, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
          if (!r.ok) return null; // the app's own code signs the person out; this module never does
          const j = await r.json();
          storage.setItem(storageKey, JSON.stringify({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: now() + j.expires_in * 1000 }));
          token = j.access_token;
        } catch { return null; }
      }
      const userId = userIdFromToken(token);
      return userId ? { token, userId } : null;
    },
  };
}

export function createApi({ base = SB_URL, anon = ANON, getAuth, fetchImpl, app } = {}) {
  const f = (...a) => (fetchImpl || fetch)(...a);
  async function call(path, init) {
    const a = await getAuth(); if (!a) return { ok: false, reason: "signed_out" };
    try {
      const r = await f(base + "/rest/v1/" + path, { ...init, headers: { apikey: anon, Authorization: "Bearer " + a.token, "Content-Type": "application/json", ...(init.headers || {}) } });
      const t = await r.text();
      return { ok: r.ok, status: r.status, data: t ? JSON.parse(t) : null };
    } catch { return { ok: false, reason: "offline" }; }
  }
  const rpc = (name, args) => call("rpc/" + name, { method: "POST", body: JSON.stringify(args) });
  return {
    app,
    /** { enabled:false } while the engine flag is off. */
    status: () => rpc("fe_status", { p_app: app }),
    /** patch keys: timing, tz, quietStart, quietEnd (minutes), push, email (booleans), lang. Only given keys change. */
    savePrefs: (p = {}) => rpc("fe_save_prefs", { p_app: app, p_timing: p.timing ?? null, p_fixed: p.fixed ?? null, p_tz: p.tz ?? null, p_quiet_start: p.quietStart ?? null, p_quiet_end: p.quietEnd ?? null, p_push: p.push ?? null, p_email: p.email ?? null, p_lang: p.lang ?? null }),
    switchToAdaptive: () => rpc("fe_switch_to_adaptive", { p_app: app }),
    /** days: [{ date, kind?, completedAt?, repairFor?, itemsMissed? }]. Only these fields leave the device: app, date, kind of day, time finished, repair target, items missed.
     * A row is stored once (duplicates ignored). Returns { ok, saved: ["date|kind", ...] }. */
    async recordDays(days) {
      const a = await getAuth(); if (!a) return { ok: false, reason: "signed_out" };
      const rows = days.map((d) => ({ user_id: a.userId, app_id: app, activity_date: d.date, kind: d.kind || "done", completed_at: d.completedAt || null, ...(d.repairFor ? { repair_for: d.repairFor } : {}), ...(d.itemsMissed != null ? { items_missed: d.itemsMissed } : {}) }));
      if (!rows.length) return { ok: true, saved: [] };
      const post = (r) => call("fe_activity?on_conflict=user_id,app_id,activity_date,kind", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify(r) });
      const key = (r) => r.activity_date + "|" + r.kind;
      const all = await post(rows); if (all.ok) return { ok: true, saved: rows.map(key) };
      if (all.reason) return all;
      const saved = []; for (const r of rows) { if ((await post([r])).ok) saved.push(key(r)); } // one bad row must not block the rest
      return { ok: saved.length > 0, saved };
    },
    async savePushSubscription(sub, ua = "") {
      const a = await getAuth(); if (!a) return { ok: false, reason: "signed_out" };
      return call("push_subscriptions?on_conflict=endpoint", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ user_id: a.userId, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth, user_agent: ua.slice(0, 200) }) });
    },
  };
}
