/* Follow-Up Engine kit: settings screen, the "turn on reminders" ask, and the one-time streak notice. PREVIEW.
 * Rules built in (Salim and Attorney, Dec 9 2026):
 *  - New users get adaptive timing (about 23.5 hours after the last workout). Fixed-slot 22-Day users keep their slot until THEY tap "Switch".
 *  - The push permission ask appears after the first completed day and only opens the browser prompt from a tap.
 *  - Reminder email is off for every app except 22-Day (adapter.emailAllowed false hides the checkbox).
 *  - The streak notice shows once, before the first upload. Per-app wording comes from apps-copy.json (proposed, not cleared). */
import { shouldAskPush, askPush } from "./push.js";
import { styles, esc } from "./card.js";
import { T, slot, pack, appPackApproved, isApproved, text } from "./strings.js";

/** Turns the words "Privacy Policy" (EN) or "Política de privacidad" (ES) in already-escaped text into a link that opens in a new tab (Attorney MF-5). */
export const linkPrivacy = (html, url) => String(html).replace(/(Privacy Policy|Política de privacidad)/, `<a href="${url}" target="_blank" rel="noopener" style="color:#FFC700">$1</a>`);
const CSS = `.fe-set{background:#000;color:#fff;border-top:4px solid #FFC700;border-radius:18px;padding:18px;font-family:Lato,system-ui,sans-serif;max-width:480px;margin:0 auto;box-sizing:border-box;text-align:left}
.fe-set h2{font-family:Anton,Impact,sans-serif;font-weight:400;font-size:24px;text-transform:uppercase;color:#FFC700;margin:6px 0 10px}
.fe-sec{background:#141414;border-radius:12px;padding:14px;margin-top:12px}.fe-sec h3{margin:0 0 6px;font-size:15px}.fe-sec p{margin:6px 0;font-size:14px;line-height:1.45;color:#ddd}
.fe-pill{display:inline-block;font-size:12px;font-weight:700;border-radius:999px;padding:3px 10px;background:#222;color:#FFC700;border:1px solid #FFC700}
.fe-chk{display:flex;gap:12px;align-items:flex-start;margin-top:8px;font-size:15px;line-height:1.35}.fe-chk input{width:24px;height:24px;margin:0;flex:none;accent-color:#FFC700}
.fe-q{display:flex;gap:10px;margin-top:8px}.fe-q label{flex:1;font-size:12px;color:#bbb;text-transform:uppercase;letter-spacing:1px}.fe-q input{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border-radius:8px;border:1px solid #444;background:#000;color:#fff;font-size:16px}
.fe-btn.alt{background:transparent;color:#FFC700;border:1px solid #FFC700}.fe-btn[disabled]{opacity:.4}.fe-msg{font-size:13px;color:#FFC700;margin-top:8px;min-height:16px}
.fe-ask{background:#000;border:2px solid #FFC700;border-radius:18px;padding:16px;max-width:480px;margin:0 auto 12px;box-sizing:border-box;color:#fff;font-family:Lato,system-ui,sans-serif;text-align:left;font-size:14px;line-height:1.45}`;
function css() { styles(); if (!document.getElementById("fe-ui-css")) { const s = document.createElement("style"); s.id = "fe-ui-css"; s.textContent = CSS; document.head.appendChild(s); } }
const mm = (min) => (min == null ? "" : `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`);
const toMin = (v) => { const m = /^(\d\d):(\d\d)$/.exec(v || ""); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };

/** Pure HTML for the settings screen. status = fe_status result. */
export function settingsHtml({ adapter: a, status, doneDays = 0, perm = "default", msg = "", lang = "en" }) {
  const s = (k, v) => esc(T(a.app, lang, "settings", k, v));
  if (!status?.enabled) return `<div class="fe-set" lang="${lang}"><span class="fe-tag">Preview</span><h2>${s("settings_title")}</h2><p>${s("off_notice")}</p></div>`;
  const p = status.prefs || {};
  const legacy = !!status.legacy_slot;
  const timing = legacy
    ? `<div class="fe-sec" data-fe="timing"><h3>${s("timing_title")}</h3><span class="fe-pill" data-fe="timing-mode">${s("timing_fixed_pill", { slot: slot(lang, status.legacy_slot) })}</span>
       <p>${s("fixed_slot_note")}</p><button class="fe-btn alt" type="button" data-fe="switch">${s("switch_adaptive_btn")}</button></div>`
    : `<div class="fe-sec" data-fe="timing"><h3>${s("timing_title")}</h3><span class="fe-pill" data-fe="timing-mode">${s("timing_adaptive_pill")}</span>
       <p>${s("adaptive_explainer")}</p>
       <div class="fe-q"><label>${s("quiet_from")}<input type="time" data-fe="quiet-start" value="${mm(p.quiet_start_min)}"></label><label>${s("quiet_until")}<input type="time" data-fe="quiet-end" value="${mm(p.quiet_end_min)}"></label></div></div>`;
  const pushOn = !!p.push_opt_in;
  const pushBlock = legacy ? "" : `<div class="fe-sec" data-fe="push"><h3>${s("push_title")}</h3>
    ${pushOn ? `<span class="fe-pill" data-fe="push-state">${s("pill_on")}</span><p>${s("push_on_note")}</p><button class="fe-btn alt" type="button" data-fe="push-off">${s("push_off_btn")}</button>`
      : perm === "denied" ? `<span class="fe-pill" data-fe="push-state">${s("pill_blocked")}</span><p>${s("push_blocked_help")}</p>`
      : doneDays >= 1 ? `<span class="fe-pill" data-fe="push-state">${s("pill_off")}</span><p>${s("push_why")}</p><button class="fe-btn" type="button" data-fe="push-on">${s("push_on_btn")}</button>`
      : `<span class="fe-pill" data-fe="push-state">${s("pill_off")}</span><p>${s("push_after_first")}</p><button class="fe-btn" type="button" disabled data-fe="push-on">${s("push_on_btn")}</button>`}</div>`;
  const emailBlock = legacy || !a.emailAllowed ? "" : `<div class="fe-sec" data-fe="email"><h3>${s("email_title")}</h3>
    <label class="fe-chk"><input type="checkbox" data-fe="email-opt" ${p.email_opt_in ? "checked" : ""}><span>${s("email_checkbox")}</span></label>
    <p>${linkPrivacy(s("email_explainer"), a.privacyUrl)}</p></div>`;
  return `<div class="fe-set" lang="${lang}"><span class="fe-tag">Preview: streak engine</span><h2>${s("settings_title")}</h2>${timing}${pushBlock}${emailBlock}<div class="fe-msg" data-fe="msg" role="status">${esc(msg)}</div></div>`;
}

/** Mounts the settings screen into el and wires every control. ctx: { adapter, api, doneDays, perm, lang } */
export async function mountSettings(el, ctx) {
  css();
  let msg = "";
  const lang = ctx.lang || "en"; const a = ctx.adapter;
  const S = (k) => T(a.app, lang, "settings", k);
  const draw = async () => {
    const r = await ctx.api.status();
    const status = r.ok ? r.data : { enabled: false };
    el.innerHTML = settingsHtml({ adapter: a, status, doneDays: ctx.doneDays, perm: typeof ctx.perm === "function" ? ctx.perm() : ctx.perm || "default", msg, lang });
    msg = "";
    return status;
  };
  const say = (t) => { msg = t; };
  el.onchange = async (e) => {
    const d = e.target?.dataset?.fe;
    if (d === "email-opt" && a.emailAllowed) { const r = await ctx.api.savePrefs({ email: e.target.checked }); say(r.ok ? S("saved") : S("save_error")); await draw(); ctx.onChange?.(); }
    if (d === "quiet-start" || d === "quiet-end") {
      const s = toMin(el.querySelector('[data-fe="quiet-start"]').value), q = toMin(el.querySelector('[data-fe="quiet-end"]').value);
      if (s != null && q != null) { const r = await ctx.api.savePrefs({ quietStart: s, quietEnd: q }); say(r.ok ? S("saved") : S("save_error")); await draw(); }
    }
  };
  el.onclick = async (e) => {
    const b = e.target?.closest?.("[data-fe]"); const d = b?.dataset?.fe; if (!b || b.disabled) return;
    if (d === "switch") { const r = await ctx.api.switchToAdaptive(); say(r.ok ? S("switched_msg") : S("switch_error")); await draw(); }
    if (d === "push-on") { const r = await (ctx.askPush || ((api) => askPush(api)))(ctx.api); say(r.ok ? S("push_on_msg") : r.reason === "denied" ? S("push_blocked_msg") : S("turn_on_error")); await draw(); if (r.ok) ctx.onChange?.(); }
    if (d === "push-off") { const r = await ctx.api.savePrefs({ push: false }); say(r.ok ? S("push_off_msg") : S("save_error")); await draw(); }
  };
  return draw();
}

/** The ask card shown after the first completed day. The browser prompt opens only when the person taps "Turn on". */
export function mountPushAsk(el, ctx) {
  css();
  const { status, doneDays, perm, dismissedAt, adapter: a } = ctx; const lang = ctx.lang || "en";
  const legacy = !!status?.legacy_slot;
  if (!status?.enabled || legacy || !shouldAskPush({ doneDays, permission: perm, prefs: status.prefs, dismissedAt })) { el.innerHTML = ""; return false; }
  const S = (k) => T(a.app, lang, "settings", k);
  el.innerHTML = `<div class="fe-ask" data-fe="ask"><span class="fe-tag">Preview</span><p style="margin:0 0 8px">${linkPrivacy(esc(S("ask_card")), a.privacyUrl)}</p>
    <button class="fe-btn" type="button" data-fe="ask-yes">${esc(S("ask_yes"))}</button><button class="fe-btn alt" type="button" data-fe="ask-no">${esc(S("ask_no"))}</button><div class="fe-msg" data-fe="ask-msg" role="status"></div></div>`;
  el.onclick = async (e) => {
    const d = e.target?.dataset?.fe;
    if (d === "ask-no") { ctx.onDismiss?.(Date.now()); el.innerHTML = ""; }
    if (d === "ask-yes") { const r = await (ctx.askPush || ((api) => askPush(api)))(ctx.api); if (r.ok) { el.innerHTML = ""; ctx.onDone?.(); } else el.querySelector('[data-fe="ask-msg"]').textContent = r.reason === "denied" ? S("push_blocked_msg") : S("turn_on_error"); }
  };
  return true;
}

/** The one-time streak notice. Everyone sees it once, before the first upload. In live mode (no ?fe=1) it needs BOTH the shared pack and this app's
 * per-app strings to be approved; ?fe=1 (preview) skips only that check. The caller may let the first sync run once the card is on screen (it does not wait for a tap). */
export function streakNoticeShown({ adapter: a, status, lang = "en", seen = false, preview = false }) {
  if (seen) return false;
  if (!status?.enabled && !a.localOnly && !preview) return false; // local-only apps (Foundations) have no server status: nothing is ever uploaded; the ?fe=1 preview shows the notice even when the server flag is off
  if (!preview && !(isApproved(pack(lang)) && appPackApproved())) return false;
  return !!T(a.app, lang, "in_app", "streak_notice") && !!T(a.app, lang, "in_app", "streak_notice_ok");
}
export function mountStreakNotice(el, ctx) {
  css();
  const lang = ctx.lang || "en"; const a = ctx.adapter;
  if (el.querySelector('[data-fe="streak-notice"]')) return true; // already on screen: a re-run of the sync must not remove it before the person taps OK
  if (!streakNoticeShown({ adapter: a, status: ctx.status, lang, seen: !!ctx.seen, preview: !!ctx.preview })) { el.innerHTML = ""; return false; }
  el.innerHTML = `<div class="fe-ask" data-fe="streak-notice"><p style="margin:0 0 8px">${linkPrivacy(esc(T(a.app, lang, "in_app", "streak_notice")), a.privacyUrl)}</p><button class="fe-btn" type="button" data-fe="streak-notice-ok">${esc(T(a.app, lang, "in_app", "streak_notice_ok"))}</button></div>`;
  ctx.onShown?.(Date.now());   // the card is on screen: the caller may now let the first sync run
  el.onclick = (e) => { if (e.target?.dataset?.fe === "streak-notice-ok") el.innerHTML = ""; };
  return true;
}
export { text };
