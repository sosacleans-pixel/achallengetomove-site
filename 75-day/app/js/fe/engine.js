/* Follow-Up Engine (shared streak engine) for Coach Salim Heyaime LLC apps. PREVIEW, flagged off.
 * Plain ES module with no dependencies, so the same file runs in Deno edge functions and in the browser.
 * Rules are kept compatible with the Doing a 5K ladder engine (achallengetomove-site doing-a-5k/app/js/ladder/engine.js):
 * same streak walk, earned saves (1 per 7 active days, bank 3), 48-hour repair (max 1 per rolling 7 days),
 * rest days neutral, milestones fired each time the streak equals a configured value, 7-day reminder pause.
 * Extensions (off unless an app's config turns them on): protected/Safety days, grace (75-Day), finisher count,
 * access windows, and the cross-app "most recently trained app" pick.
 * All dates are YYYY-MM-DD strings in the user's own time zone. */

export const ENGINE_VERSION = "fe-2026-12-10.1";

/* ---------- dates (calendar arithmetic on YYYY-MM-DD, no time zone drift) ---------- */
const toUTC = (iso) => { const [y, m, d] = iso.split("-").map(Number); return Date.UTC(y, m - 1, d); };
const fromUTC = (ms) => new Date(ms).toISOString().slice(0, 10);
export const addDays = (iso, n) => fromUTC(toUTC(iso) + n * 86400000);
export const daysBetween = (a, b) => Math.round((toUTC(b) - toUTC(a)) / 86400000);
export const weekday = (iso) => new Date(toUTC(iso)).getUTCDay(); // 0 = Sunday
/* Same day N months later, minus one day (Feb 29 rolls to Mar 1 first), like wfAccessEnd / s75AccessEnd. */
export function addMonthsMinusDay(iso, months) {
  const [y, m, d] = iso.split("-").map(Number);
  return addDays(fromUTC(Date.UTC(y, m - 1 + months, d)), -1);
}

/* ---------- config ---------- */
export const DEFAULTS = {
  streak_saves: { earn_every: 7, bank_max: 3 },
  repair: { window_hours: 48, max_per_7_days: 1 },
  reminder_stop_after_inactive_days: 7,
  milestones: [3, 7, 14, 21, 30],
  finisher: null, // { required: 22 } counts distinct calendar days with a completed workout
  schedule: { type: "daily" }, // "daily" | "weekdays" (uses trainDays; with none given every day is scheduled, and 'rest' rows are neutral) | "flex" ({ rest_gap_days }: no fixed days, a gap longer than rest_gap_days in a row is a missed day) ; rest days are neutral
  protected_counts: false, // Safety / protected day: true = counts like a done day, false = neutral
  grace: null, // { mode: "days_per_run", per_run: 3, counts_toward_streak: true } | { mode: "items_per_day", items: 3, counts_toward_streak: true }
  window: { type: "none" }, // "none" | { type: "months", months: 12 } | { type: "weeks_by_dpw", weeks: { "3": 14 } }
  warnings_days_left: [],
  timing: "adaptive_23_5h",
  adaptive_offset_minutes: 1410, // 23.5 hours
  channels: ["in_app"],
  email_allowed: false,
  leagues: false,
};
export function mergeConfig(cfg = {}) {
  return { ...DEFAULTS, ...cfg, streak_saves: { ...DEFAULTS.streak_saves, ...(cfg.streak_saves || {}) }, repair: { ...DEFAULTS.repair, ...(cfg.repair || {}) } };
}

/* ---------- activity kinds ----------
 * Activities are { date, kind, repairFor?, itemsMissed? }.
 * Any kind not listed below counts as a completed day (the ladder uses "slot", "manual", "repeat"; others use "done" or "floor"). */
const NOT_DONE = new Set(["repair", "partial", "protected", "rest"]);
export const isDone = (a) => !NOT_DONE.has(a.kind);

function scheduled(cfg, dateISO, trainDays) {
  if (cfg.schedule?.type === "weekdays") {
    const td = trainDays || cfg.schedule.trainDays;
    return td ? td.includes(weekday(dateISO)) : true; // no days known: every day is scheduled, and uploaded 'rest' rows (below) make the planned rest days neutral
  }
  return true;
}

/* ---------- streak walk ---------- */
export function computeStreak(cfgIn, activities, today, opts = {}) {
  const cfg = mergeConfig(cfgIn);
  const log = activities || [];
  const active = new Set(log.filter(isDone).map((e) => e.date));
  const repairFor = new Map(log.filter((e) => e.kind === "repair").map((r) => [r.repairFor, r.date]));
  const protectedDays = new Set(log.filter((e) => e.kind === "protected").map((e) => e.date));
  const restDays = new Set(log.filter((e) => e.kind === "rest").map((e) => e.date)); // planned rest days: neutral, never a miss
  const flex = cfg.schedule?.type === "flex"; const flexGap = Number(cfg.schedule?.rest_gap_days ?? 3); let gap = 0;
  const partial = new Map();
  for (const e of log) if (e.kind === "partial") partial.set(e.date, Math.min(partial.get(e.date) ?? Infinity, Number(e.itemsMissed ?? 1)));
  const dates = log.map((e) => e.date).sort();
  const out = { current: 0, longest: 0, savesBanked: 0, savesUsed: 0, repairsUsed: 0, graceUsed: 0, brokenOn: null, prevStreak: 0, events: [], milestones: [], lastActive: null, savedYesterday: false, lastRepairDate: null, doneDays: active.size, finishedOn: null };
  if (cfg.finisher?.required) {
    const sorted = [...active].filter((d) => d <= today).sort();
    if (sorted.length >= cfg.finisher.required) out.finishedOn = sorted[cfg.finisher.required - 1];
  }
  if (!dates.length) return out;
  let streak = 0;
  let sinceSaveEarn = 0;
  const keep = (d, type) => {
    gap = 0;
    streak++;
    sinceSaveEarn++;
    out.lastActive = d;
    if (type) out.events.push({ date: d, type });
    if (sinceSaveEarn >= cfg.streak_saves.earn_every) {
      sinceSaveEarn = 0;
      if (out.savesBanked < cfg.streak_saves.bank_max) {
        out.savesBanked++;
        out.events.push({ date: d, type: "streak_save_earned" });
      }
    }
    if (cfg.milestones.includes(streak)) out.milestones.push({ date: d, days: streak });
    out.longest = Math.max(out.longest, streak);
  };
  for (let d = dates[0]; d <= today; d = addDays(d, 1)) {
    if (active.has(d)) { keep(d); continue; }
    if (protectedDays.has(d)) { if (cfg.protected_counts) keep(d, "day_protected"); else out.events.push({ date: d, type: "day_protected" }); continue; }
    if (d === today) continue; // today still open
    if (flex) { gap++; if (gap <= flexGap) continue; } // flex: rest days between sessions are neutral; a longer gap is a missed day
    else if (restDays.has(d) || !scheduled(cfg, d, opts.trainDays)) continue; // rest days neutral
    if (cfg.grace && partial.has(d)) {
      const ok = cfg.grace.mode === "items_per_day" ? partial.get(d) <= cfg.grace.items : out.graceUsed < cfg.grace.per_run;
      if (ok) {
        out.graceUsed++;
        if (cfg.grace.counts_toward_streak !== false) keep(d, "grace_used"); else out.events.push({ date: d, type: "grace_used" });
        continue;
      }
    }
    if (out.savesBanked > 0) {
      out.savesBanked--;
      out.savesUsed++;
      out.events.push({ date: d, type: "streak_save_used" });
      if (d === addDays(today, -1)) out.savedYesterday = true;
      continue;
    }
    const rDate = repairFor.get(d);
    const allowed = rDate && (!out.lastRepairDate || daysBetween(out.lastRepairDate, rDate) >= 7);
    if (allowed && daysBetween(d, rDate) <= cfg.repair.window_hours / 24) {
      out.lastRepairDate = rDate;
      out.repairsUsed++;
      out.events.push({ date: d, type: "repair_completed" });
      continue;
    }
    if (streak > 0) { out.prevStreak = streak; out.brokenOn = d; }
    streak = 0;
    sinceSaveEarn = 0;
  }
  out.current = streak;
  return out;
}

export function repairOffer(cfgIn, activities, today, opts) {
  const cfg = mergeConfig(cfgIn);
  const st = computeStreak(cfg, activities, today, opts);
  if (!st.brokenOn || st.prevStreak < 1) return null;
  if (daysBetween(st.brokenOn, today) > cfg.repair.window_hours / 24) return null;
  if ((activities || []).some((e) => e.kind === "repair" && e.repairFor === st.brokenOn)) return null;
  if (st.lastRepairDate && daysBetween(st.lastRepairDate, today) < 7) return null;
  return { brokenOn: st.brokenOn, prevStreak: st.prevStreak };
}

export function inactiveDays(st, today) {
  return st.lastActive ? daysBetween(st.lastActive, today) : 0;
}

/* ---------- access window ---------- */
export function accessEnd(cfgIn, startISO, daysPerWeek) {
  const w = mergeConfig(cfgIn).window || { type: "none" };
  if (w.type === "months") return addMonthsMinusDay(startISO, w.months);
  if (w.type === "weeks_by_dpw") return addDays(startISO, w.weeks[String(daysPerWeek)] * 7 - 1);
  return null; // never expires
}
export function windowStatus(cfgIn, run, today) {
  if (!run) return { status: "none" };
  if (run.finishedOn) return { status: "finished" };
  if (!run.windowEnd) return { status: "active", daysLeft: null };
  if (today > run.windowEnd) return { status: "expired", offerDay: daysBetween(run.windowEnd, today) };
  return { status: "active", daysLeft: Math.max(0, daysBetween(today, run.windowEnd) + 1) };
}

/* ---------- which ONE message today (template ids; text lives in copy packs) ----------
 * Precedence follows the ladder: expired offers, window warnings, can't finish, pause, already trained,
 * save used, then the design's nudge ladder (repair offer, floor version, comeback), then the daily reminder. */
export function pickReminder(cfgIn, { activities, today, run, trainDays, flags = {} }) {
  const cfg = mergeConfig(cfgIn);
  const ws = windowStatus(cfg, run, today);
  if (ws.status === "none" || ws.status === "finished") return null;
  if (ws.status === "expired") {
    if (cfg.restart && ws.offerDay === 1) return { id: "restart_day0", offer: true };
    if (cfg.restart && ws.offerDay === cfg.restart.reminder_day) return { id: `restart_day${cfg.restart.reminder_day}`, offer: true };
    return null;
  }
  for (const d of cfg.warnings_days_left) if (ws.daysLeft === d) return { id: `warn_${d}`, transactional: true };
  if (run.cantFinish && !flags[`cantFinishSent:${run.id}`]) return { id: "cant_finish", transactional: true, once: `cantFinishSent:${run.id}` };
  const st = computeStreak(cfg, activities, today, { trainDays });
  const inactive = inactiveDays(st, today);
  if (inactive >= cfg.reminder_stop_after_inactive_days) return inactive === cfg.reminder_stop_after_inactive_days ? { id: "paused" } : null;
  if ((activities || []).some((e) => e.date === today && isDone(e))) return null;
  if (st.savedYesterday) return { id: "save_used", streak: st.current };
  if (repairOffer(cfg, activities, today, { trainDays })) return { id: "repair_offer", streak: st.prevStreak };
  if (!st.lastActive) return { id: "day1" };
  if (inactive >= 4) return { id: "comeback" };
  if (inactive >= 2) return { id: "floor_offer" };
  return { id: "daily", streak: st.current };
}

/* ---------- timing ---------- */
/* Minutes after local midnight for an instant in a time zone. */
export function localMinutes(tz, ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return (+p.hour % 24) * 60 + +p.minute;
}
export function localDate(tz, ms) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
}
const inQuiet = (min, q) => q && (q.start <= q.end ? min >= q.start && min < q.end : min >= q.start || min < q.end);
/* Adaptive: 23.5 hours after the first session of the last active day, pushed out of quiet hours.
 * quiet = { start, end } in minutes after local midnight (e.g. { start: 1320, end: 420 } = 10 PM to 7 AM). */
export function nextReminderAt(cfgIn, { firstSessionAt, tz, quiet }) {
  const cfg = mergeConfig(cfgIn);
  if (firstSessionAt == null) return null;
  let t = firstSessionAt + cfg.adaptive_offset_minutes * 60000;
  for (let i = 0; i < 96 && inQuiet(localMinutes(tz, t), quiet); i++) t += 15 * 60000;
  return t;
}

/* ---------- cross-app ---------- */
/* Salim, Dec 9 2026: with more than one app, the one daily reminder comes from the app trained in most recently. */
export function pickApp(lastActiveByApp) {
  let best = null;
  for (const [app, at] of Object.entries(lastActiveByApp || {})) if (at && (!best || at > best.at)) best = { app, at };
  return best?.app ?? null;
}
