/* Whole Food Plan app: Follow-Up Engine adapter. PREVIEW. A day counts when you logged your meals and none were marked off plan (Salim decision 5,
 * Attorney Q8 rule 10). Only "this day counted" ever leaves the device, and only after reminders are turned on: never what was logged, never the
 * off-plan days, never meals, calories, notes or check-ins. No reminder text for this app ever mentions food. */
import APPS from "./apps.json" with { type: "json" };
import { loadState, dateKey } from "../storage.js";
import { pickLang, ymd } from "./util.js";

export default {
  app: "whole-food", name: "30-Day Whole Food Plan", config: APPS["whole-food"],
  sessionKey: "actm-wf-auth", privacyUrl: "https://achallengetomove.com/privacy/",
  showCard: true, shortSessionOk: false, emailAllowed: false, uploadNeedsOptIn: true,
  finisherKey: null, repairTaskKey: null, graceExplainer: false,
  footerKeys: ["whole_food_on_plan_day", "whole_food_care_line"], // the on-plan line is approved; the care line is proposed (apps-copy.json)
  today: ymd,
  lang: (storage, search) => pickLang(search, storage, {}), // the app itself is English only today, so only ?lang=es (preview) shows Spanish
  collect(_storage, _nowMs, today) {
    const state = loadState(); const start = state?.profile?.startDate;
    if (!start || !state.logs) return [];
    const rows = [];
    for (const key of Object.keys(state.logs).sort()) {
      if (key < start || key > today) continue;
      const entries = Object.values(state.logs[key]?.meals || {}).flat();
      if (entries.length > 0 && !entries.some((e) => e?.compliance === "off")) rows.push({ date: key, kind: "done" });
    }
    return rows;
  },
};
void dateKey;
