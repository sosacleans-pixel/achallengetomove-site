/* 75-Day app: Follow-Up Engine adapter. PREVIEW. Says what a "day" is for this app (Attorney, Dec 9 2026, Salim decisions 5 and 6):
 *  - done: the full task list for the track is complete (the app's own dayFullyComplete);
 *  - protected: a Safety day (counts toward the streak, never uses a grace day);
 *  - partial: a grace day (3 per run, counts toward the streak). A grace day also stops the All-In restart (the app's own rule, flags.graceDays).
 * Only app, date, kind of day and time finished leave the device, and only after reminders are turned on. Never readiness answers, notes, photos, measurements or logs. */
import APPS from "./apps.json" with { type: "json" };
import { loadState } from "../storage.js";
import { dayFullyComplete, taskListForMode, taskCompletion } from "../tasks.js";
import { getLang } from "../i18n.js";
import { ymd, isoOrNull } from "./util.js";

export default {
  app: "75-day", name: "75 Adaptive / 75 All-In", config: APPS["75-day"],
  sessionKey: "seventy-five-auth", privacyUrl: "https://achallengetomove.com/privacy/",
  showCard: true, shortSessionOk: false, emailAllowed: false, uploadNeedsOptIn: true,
  finisherKey: null, repairTaskKey: null, footerKeys: [], graceExplainer: true,
  today: ymd,
  lang: (storage, search) => { const q = new URLSearchParams(search || "").get("lang"); return q === "en" || q === "es" ? q : getLang(); },
  collect(_storage, nowMs, today) {
    const state = loadState(); if (!state?.days) return [];
    const rows = [];
    for (const key of Object.keys(state.days).sort()) {
      if (key > today) continue;
      const day = state.days[key] || {};
      if (day.graceDay) {
        const open = taskListForMode(state.mode).filter((t) => !taskCompletion({ ...state, days: { ...state.days, [key]: { ...day, graceDay: false } } }, key, t.id)).length;
        rows.push({ date: key, kind: "partial", itemsMissed: Math.min(50, Math.max(1, open)) });
      } else if (day.safetyDay) rows.push({ date: key, kind: "protected" });
      else if (dayFullyComplete(state, key)) {
        const t = (day.workouts || []).map((w) => Number(w.loggedAt)).filter((n) => Number.isFinite(n) && n <= nowMs).sort((a, b) => a - b)[0];
        rows.push({ date: key, kind: "done", completedAt: isoOrNull(t) });
      }
    }
    return rows;
  },
};
