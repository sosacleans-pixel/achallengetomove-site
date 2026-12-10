/* 5K to Half Marathon app: Follow-Up Engine adapter. PREVIEW. Any completed run or strength session is a day (the app's own streak rule). The run days of the
 * plan are the required days; every other weekday is a planned rest day and is uploaded as a 'rest' row so it never counts as a miss.
 * Only app, date, kind of day and time finished leave the device, and only after reminders are turned on. Never notes, how it felt, or the plan. */
import APPS from "./apps.json" with { type: "json" };
import { loadState } from "../storage.js";
import { getLang } from "../i18n.js";
import { ymd, isoOrNull, restRows } from "./util.js";

export default {
  app: "half-marathon", name: "5K to Half Marathon", config: APPS["half-marathon"],
  sessionKey: "half-marathon-auth", privacyUrl: "https://achallengetomove.com/privacy/",
  showCard: true, shortSessionOk: false, emailAllowed: false, uploadNeedsOptIn: true,
  finisherKey: null, repairTaskKey: null, footerKeys: [], graceExplainer: false,
  today: ymd,
  lang: (storage, search) => { const q = new URLSearchParams(search || "").get("lang"); return q === "en" || q === "es" ? q : getLang(); },
  collect(_storage, nowMs, today) {
    const state = loadState(); if (!state) return [];
    const byDate = new Map();
    for (const c of [...(state.completed || []), ...(state.strengthCompleted || [])]) {
      const t = Date.parse(c.completedAt); if (!Number.isFinite(t) || t > nowMs) continue;
      const date = ymd(t); const prev = byDate.get(date);
      if (!prev || t < prev) byDate.set(date, t); // the first session of the day sets the 23.5 hour timing
    }
    const done = [...byDate].map(([date, t]) => ({ date, kind: "done", completedAt: isoOrNull(t) })).filter((r) => r.date <= today);
    const trainDays = [...new Set((state.workouts || []).map((w) => w.weekday).filter((n) => Number.isInteger(n)))];
    return [...done, ...restRows(trainDays, done.map((r) => r.date), today)];
  },
};
