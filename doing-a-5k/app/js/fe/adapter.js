/* 5K ladder (Doing a 5K): Follow-Up Engine adapter. PREVIEW. The ladder keeps its own in-app engine, streak card and approved reminder copy, so this adapter
 * only feeds the SERVER side (reminders by push, later email): a completed session is a day, a repair is a repair, and every planned rest weekday is a 'rest' row.
 * Only app, date, kind of day, time finished and repair target leave the device, and only after reminders are turned on. Restart, repeat and price offers
 * stay in the app: they never go in a reminder (Attorney Q1). */
import APPS from "./apps.json" with { type: "json" };
import { loadLadder, DEFAULT_TRAIN_DAYS, dpw } from "../ladder/engine.js";
import { ymd, isoOrNull, restRows, pickLang } from "./util.js";

export default {
  app: "doing-a-5k", name: "Doing a 5K ladder", config: APPS["doing-a-5k"],
  sessionKey: "actm-ladder-auth", privacyUrl: "https://achallengetomove.com/privacy/",
  showCard: false, shortSessionOk: false, emailAllowed: false, uploadNeedsOptIn: true,
  finisherKey: null, repairTaskKey: null, footerKeys: [], graceExplainer: false,
  today: ymd,
  lang: (storage, search) => { let own = null; try { own = loadLadder()?.settings?.lang ?? null; } catch { /* ignore */ } return pickLang(search, storage, { own, ackKey: "actm.healthAck.doing-a-5k" }); },
  collect(_storage, nowMs, today) {
    const L = loadLadder(); if (!L?.log) return [];
    const byDate = new Map(), repairs = [];
    for (const e of L.log) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || "") || e.date > today) continue;
      if (e.kind === "repair") { if (/^\d{4}-\d{2}-\d{2}$/.test(e.repairFor || "")) repairs.push({ date: e.date, kind: "repair", repairFor: e.repairFor, completedAt: isoOrNull(e.at) }); continue; }
      const t = Date.parse(e.at); const ok = Number.isFinite(t) && t <= nowMs; const prev = byDate.get(e.date);
      if (!prev || (ok && (!prev.t || t < prev.t))) byDate.set(e.date, { t: ok ? t : prev?.t });
    }
    const done = [...byDate].map(([date, v]) => ({ date, kind: "done", completedAt: isoOrNull(v.t) }));
    const trainDays = L.settings?.trainDays || DEFAULT_TRAIN_DAYS[dpw(L)] || [];
    return [...done, ...repairs, ...restRows(trainDays, done.map((r) => r.date), today)];
  },
};
