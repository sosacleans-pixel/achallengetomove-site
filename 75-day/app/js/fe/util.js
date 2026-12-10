/* Follow-Up Engine kit: small helpers shared by the apps' adapters. */
export const pad = (n) => String(n).padStart(2, "0");
/** The person's own calendar date (device time zone) for an instant, as YYYY-MM-DD. */
export const ymd = (ms) => { const d = new Date(ms); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
export const addDaysISO = (iso, n) => { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
export const weekdayISO = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); }; // 0 = Sunday
export const isoOrNull = (v) => { const t = typeof v === "number" ? v : Date.parse(v); return Number.isFinite(t) ? new Date(t).toISOString() : null; };

/** Planned rest days for a weekly plan: every date from the first active day through tomorrow whose weekday is not a training day and that has no
 * workout. Uploading these as 'rest' rows keeps the streak honest on the server (rest days are neutral) and stops a daily nudge on a rest day. */
export function restRows(trainDays, activeDates, todayISO) {
  const days = [...new Set(activeDates)].sort(); if (!days.length || !trainDays?.length) return [];
  const active = new Set(days), out = [], last = addDaysISO(todayISO, 1);
  for (let d = days[0]; d <= last; d = addDaysISO(d, 1)) if (!active.has(d) && !trainDays.includes(weekdayISO(d))) out.push({ date: d, kind: "rest" });
  return out;
}

/** Language: ?lang=en|es, else the app's own saved choice, else the language chosen on the Health and safety screen for this app, else English. */
export function pickLang(search, storage, { own = null, ackKey = null } = {}) {
  const q = new URLSearchParams(search || "").get("lang"); if (q === "en" || q === "es") return q;
  if (own === "en" || own === "es") return own;
  try { const l = ackKey ? JSON.parse(storage.getItem(ackKey) || "null")?.lang : null; if (l === "es") return "es"; } catch { /* ignore */ }
  return "en";
}
