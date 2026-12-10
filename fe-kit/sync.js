/* Follow-Up Engine kit: record completed days in the engine's activity table. PREVIEW (called from boot.js).
 * Attorney rules built in (Dec 9 2026, attorney-answers.md Q4 and the pre-launch review):
 *  - nothing is uploaded until the one-time streak notice has been on screen (syncDays itself refuses, whoever calls it);
 *  - for every app except 22-Day, nothing is uploaded until the person has turned on push or email reminders (the server's row policy says the same);
 *  - only these fields leave the device: app, date, kind of day, time finished, repair target, items missed. Never notes, photos, measurements, meals,
 *    readiness answers or effort ratings. Whole Food uploads only "this day counted".
 * Sends nothing while the server engine flag is off. The adapter's collect() decides what a "day" is for that app. */
export const keysFor = (app) => ({ synced: "actm.fe." + app + ".synced", notice: "actm.fe." + app + ".noticeSeen", ask: "actm.fe." + app + ".askDismissed" });
export const ALLOWED_FIELDS = ["date", "kind", "completedAt", "repairFor", "itemsMissed"];
export const KINDS = ["done", "floor", "repeat", "repair", "partial", "protected", "rest"];

export const noticeSeen = (storage, app) => !!storage.getItem(keysFor(app).notice);
const rowKey = (r) => r.date + "|" + (r.kind || "done");

/** Drops anything that is not an allowed field or a known kind, and any date more than 1 day ahead. */
export function cleanRows(rows, todayISO) {
  const ahead = (() => { const [y, m, d] = todayISO.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10); })();
  const out = [];
  for (const r of rows || []) {
    if (!r || !/^\d{4}-\d{2}-\d{2}$/.test(r.date || "") || r.date > ahead || !KINDS.includes(r.kind || "done")) continue;
    const c = {}; for (const k of ALLOWED_FIELDS) if (r[k] !== undefined && r[k] !== null) c[k] = r[k];
    c.kind = c.kind || "done"; out.push(c);
  }
  return out;
}

export async function syncDays(api, storage, adapter, nowMs = Date.now(), todayISO) {
  const K = keysFor(adapter.app);
  const status = await api.status();
  if (!status.ok || !status.data?.enabled) return { skipped: true, reason: status.ok ? "engine_off" : status.reason || "error", status: status.data ?? null };
  if (!noticeSeen(storage, adapter.app)) return { skipped: true, reason: "notice_not_shown", status: status.data };
  const p = status.data.prefs;
  if (adapter.uploadNeedsOptIn !== false && !(p?.push_opt_in || p?.email_opt_in)) return { skipped: true, reason: "no_opt_in", status: status.data };
  let done = []; try { done = JSON.parse(storage.getItem(K.synced)) || []; } catch { /* ignore */ }
  const today = todayISO || adapter.today(nowMs);
  const todo = cleanRows(adapter.collect(storage, nowMs, today), today).filter((r) => !done.includes(rowKey(r)));
  const r = await api.recordDays(todo);
  if (r.saved?.length) storage.setItem(K.synced, JSON.stringify([...new Set([...done, ...r.saved])]));
  return { skipped: false, sent: r.saved?.length ?? 0, pending: todo.length - (r.saved?.length ?? 0), status: status.data };
}
