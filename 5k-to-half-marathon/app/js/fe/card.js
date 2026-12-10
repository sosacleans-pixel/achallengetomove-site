/* Follow-Up Engine kit: streak card. PREVIEW. Shown for the apps that have no streak card of their own (5K to Half, Whole Food, 75-Day, Foundations).
 * The 5K ladder keeps its own streak card and approved copy, so it does not use this file's render().
 * Text is the approved shared pack plus the per-app strings in apps-copy.json (proposed, not cleared). lang = "en" | "es". */
import * as FE from "./engine.js";
import { T, REM, pack } from "./strings.js";

const CSS = `.fe-card{background:#000;color:#fff;border-top:4px solid #FFC700;border-radius:18px;padding:20px;font-family:Lato,system-ui,sans-serif;max-width:480px;margin:0 auto;box-sizing:border-box;text-align:left}
.fe-tag{display:inline-block;background:#BF3404;color:#fff;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;border-radius:999px;padding:3px 10px;margin-bottom:10px}
.fe-live .fe-tag{display:none}
.fe-row{display:flex;gap:12px;align-items:stretch}.fe-box{flex:1;background:#141414;border-radius:12px;padding:12px;text-align:center}
.fe-num{font-family:Anton,Impact,sans-serif;font-size:40px;line-height:1;color:#FFC700}.fe-lbl{font-size:12px;color:#bbb;margin-top:4px;text-transform:uppercase;letter-spacing:1px}
.fe-shields{font-size:22px;letter-spacing:4px}.fe-shields .off{opacity:.2}
.fe-bar{height:10px;background:#222;border-radius:999px;margin:16px 0 6px;overflow:hidden}.fe-bar i{display:block;height:100%;background:#FFC700}
.fe-ms{display:flex;justify-content:space-between;font-size:12px;color:#999;margin-top:10px}.fe-ms span.hit{color:#FFC700;font-weight:700}
.fe-note{background:#1a1500;border:1px solid #FFC700;border-radius:12px;padding:12px;margin-top:14px;font-size:14px;line-height:1.45}
.fe-foot{font-size:13px;line-height:1.45;color:#ccc;margin:12px 0 0}
.fe-btn{display:block;width:100%;margin-top:10px;background:#FFC700;color:#000;border:0;border-radius:10px;padding:12px;font-weight:700;font-size:15px}
.fe-rt{margin-top:10px;font-size:14px}.fe-rt summary{cursor:pointer;color:#FFC700}.fe-rt h4{margin:10px 0 4px;font-size:13px;text-transform:uppercase;letter-spacing:1px;color:#FFC700}.fe-rt ul{margin:0;padding-left:18px}.fe-rt li{margin:3px 0}
.fe-cel{position:relative;text-align:center;padding:26px 16px;background:#000;border:2px solid #FFC700;border-radius:18px;margin-top:14px}.fe-cel .fe-num{font-size:64px}`;
export function styles() { if (!document.getElementById("fe-css")) { const s = document.createElement("style"); s.id = "fe-css"; s.textContent = CSS; document.head.appendChild(s); } }
export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/** Pure HTML of the card. a = adapter, activities = [{ date, kind }], today = YYYY-MM-DD. Returns { html, st }. */
export function cardHtml({ adapter: a, activities, today, lang = "en", best = 0 }) {
  const cfg = a.config;
  const st = FE.computeStreak(cfg, activities, today);
  const rep = a.repairTaskKey ? FE.repairOffer(cfg, activities, today) : null;
  const required = cfg.finisher?.required;
  const done = required ? Math.min(st.doneDays, required) : st.doneDays;
  const shields = [0, 1, 2].map((i) => `<span class="${i < st.savesBanked ? "" : "off"}">🛡️</span>`).join("");
  const msToday = st.milestones.find((m) => m.date === today);
  const finishedToday = !!required && st.finishedOn === today;
  const doneToday = activities.some((x) => x.date === today && FE.isDone(x));
  const vars = { streak: st.current, day: st.doneDays + (doneToday ? 0 : 1), required, app: a.name, grace_left: cfg.grace?.mode === "days_per_run" ? Math.max(0, cfg.grace.per_run - st.graceUsed) : undefined };
  const I = (k, v) => T(a.app, lang, "in_app", k, v);
  let note = "";
  if (rep) note = `<div class="fe-note"><span>${esc(REM(lang, "repair_offer", "inApp", { ...vars, streak: rep.prevStreak }))}</span><details class="fe-rt"><summary>${esc(I("repair_task_card"))}</summary>${repairTaskHtml(lang, a.repairTaskKey)}</details></div>`;
  else if (st.savedYesterday) note = `<div class="fe-note"><span>${esc(REM(lang, "save_used", "inApp", vars))}</span></div>`;
  else if (a.shortSessionOk && !doneToday && st.current > 0) note = `<div class="fe-note"><span>${esc(REM(lang, "daily", "inApp", vars))}</span></div>`;
  if (!note && cfg.grace?.mode === "days_per_run" && st.graceUsed > 0) note = `<div class="fe-note"><span>${esc(I("grace_used", vars))}</span></div>`;
  const finisherWord = required ? I("milestone_finisher_label", { required }).replace(String(required), "").trim() : "";
  const cel = finishedToday && a.finisherKey
    ? `<div class="fe-cel"><div class="fe-num">${required}</div><div class="fe-lbl">${esc(finisherWord)}</div><p>${esc(I(a.finisherKey))}</p></div>`
    : msToday ? `<div class="fe-cel"><div class="fe-num">${msToday.days}</div><div class="fe-lbl">${esc(I("streak_card_label"))}</div><p>${esc(I("milestone_" + msToday.days))}</p></div>` : "";
  const bar = required ? `<div class="fe-bar"><i style="width:${(done / required) * 100}%"></i></div><div class="fe-lbl" style="text-align:left">${esc(I("workouts_progress", { done, total: required }))}</div>` : "";
  const ms = (cfg.milestones || []).map((m) => `<span class="${st.longest >= m ? "hit" : ""}">${m}</span>`).join("") + (required ? `<span class="${st.finishedOn ? "hit" : ""}">${esc(I("milestone_finisher_label", { required }))}</span>` : "");
  const foot = (a.footerKeys || []).map((k) => I(k, vars)).filter(Boolean).map((t) => `<p class="fe-foot">${esc(t)}</p>`).join("");
  const expl = cfg.grace?.mode === "days_per_run" && a.graceExplainer !== false ? I("grace_explainer_75") : "";
  const grace = expl ? `<details class="fe-rt"><summary>${esc(expl.split(". ")[0])}.</summary><p class="fe-foot">${esc(expl)}</p></details>` : "";
  const html = `<div class="fe-card" lang="${lang}"><span class="fe-tag">Preview: streak engine</span>
  <div class="fe-row"><div class="fe-box"><div class="fe-num">${st.current}</div><div class="fe-lbl">${esc(I("streak_card_label"))}</div></div>
  <div class="fe-box"><div class="fe-num">${Math.max(best, st.longest)}</div><div class="fe-lbl">${esc(I("best_label"))}</div></div>
  <div class="fe-box"><div class="fe-shields">${shields}</div><div class="fe-lbl">${esc(I("saves_label"))} ${st.savesBanked}/3</div></div></div>
  ${bar}<div class="fe-ms">${ms}</div>${note}${cel}${grace}${foot}</div>`;
  return { html, st };
}
export function render(el, ctx) { styles(); const r = cardHtml(ctx); el.innerHTML = r.html; return r.st; }

/** A Repair Task from Coach Fit's repair_tasks.<key> (22_day or foundations). */
export function repairTaskHtml(lang = "en", key = "foundations") {
  const r = pack(lang).repair_tasks[key];
  const list = (arr) => `<ul>${(arr || []).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
  return `<p><b>${esc(r.title)}</b> (${esc(r.total_minutes)} min)</p><p>${esc(r.intro)}</p>` + ["warmup", "main", "finisher", "cooldown", "safety"].map((k) => list(r[k])).join("");
}
