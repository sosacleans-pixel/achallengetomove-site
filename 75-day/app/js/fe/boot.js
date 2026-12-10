/* Follow-Up Engine kit: boot. PREVIEW, flagged off. Each app's js/fe/adapter.js says what a "day" is for that app; this file does the rest.
 * The engine UI shows when the SERVER engine flag is on (fe_status.enabled) AND the shared pack and this app's per-app strings are approved.
 * ?fe=1 is only a PREVIEW override (it shows the panel even while the flag is off or the strings are not cleared).
 * With no ?fe=1 and the flag off, signed out, offline or an error, nothing is added to the page and nothing is uploaded.
 * Local-only apps (Foundations: no accounts) never call the server; they show the card and the notice when adapter.liveFlag is true (it is false).
 * Notice guard (Attorney R2): nothing is uploaded until the notice has been on screen. Opt-in guard (Attorney Q4): for every app except 22-Day nothing is
 * uploaded until push or email reminders are on. */
import { createApi, createAuth } from "./api.js";
import { render } from "./card.js";
import { syncDays, keysFor } from "./sync.js";
import { mountSettings, mountPushAsk, mountStreakNotice } from "./ui.js";
import { pack, isApproved, appPackApproved, T } from "./strings.js";
import { askPush } from "./push.js";
import * as FE from "./engine.js";

/** Decide whether the engine UI is shown. status = result of api.status(). */
export function engineUiMode({ previewParam = false, status = null, adapter } = {}) {
  if (previewParam) return "preview";
  if (adapter?.localOnly) return adapter.liveFlag === true ? "live" : "off";
  if (status?.ok && status.data?.enabled === true) return "live";
  return "off";
}
/** Live mode needs both the shared pack and this app's own strings approved. */
export const liveAllowed = (lang) => isApproved(pack(lang)) && appPackApproved();

export async function start(adapter, env = {}) {
  const loc = env.location ?? globalThis.location, storage = env.storage ?? globalThis.localStorage;
  const previewParam = new URLSearchParams(loc.search).get("fe") === "1";
  const api = adapter.localOnly ? null : createApi({ app: adapter.app, getAuth: createAuth({ storageKey: adapter.sessionKey, storage, fetchImpl: env.fetchImpl }).get, fetchImpl: env.fetchImpl });
  // Without ?fe=1, ask the server first. Signed out returns early inside the API with no network call.
  const first = previewParam || !api ? null : await api.status();
  const mode = engineUiMode({ previewParam, status: first, adapter });
  const lang = adapter.lang(storage, loc.search);
  if (mode === "live" && !liveAllowed(lang)) return null;
  if (mode === "off") return null;
  return boot(adapter, api, mode, first, { storage, lang, loc, perm: env.perm });
}

function boot(adapter, api, mode, knownStatus, { storage, lang, perm: permIn }) {
  const K = keysFor(adapter.app);
  const host = document.createElement("div"); host.id = "fe-preview"; host.setAttribute("data-fe-app", adapter.app);
  host.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:9998;padding:8px 12px;background:rgba(0,0,0,.6);max-height:85vh;overflow:auto";
  if (mode === "live") host.classList.add("fe-live"); // live: no "Preview" tags
  document.body.appendChild(host);
  const btn = `<button class="fe-btn" type="button" id="fe-open" style="background:#222;color:#FFC700;border:1px solid #FFC700">${T(adapter.app, lang, "settings", "settings_title")}</button>`;
  host.innerHTML = `<button type="button" id="fe-toggle" aria-expanded="true" style="display:block;width:100%;max-width:480px;margin:0 auto 6px;background:#000;color:#FFC700;border:1px solid #FFC700;border-radius:10px;padding:8px;font-weight:700;font-size:14px"></button><div id="fe-body"><div id="fe-new"></div><div id="fe-ask"></div><div id="fe-card"></div>${api ? `<div style="max-width:480px;margin:10px auto 0">${btn}</div><div id="fe-settings" style="margin-top:10px"></div>` : ""}</div>`;
  const perm = () => permIn ?? (window.Notification ? Notification.permission : "denied");
  const body = host.querySelector("#fe-body"), toggle = host.querySelector("#fe-toggle");
  const setOpen = (open) => { body.hidden = !open; toggle.setAttribute("aria-expanded", String(open)); };
  let current = 0;
  const label = () => { toggle.textContent = T(adapter.app, lang, "in_app", "streak_card_label") + " " + current; };
  toggle.onclick = () => setOpen(body.hidden);
  const drawCard = () => {
    const today = adapter.today(Date.now());
    const acts = adapter.collect(storage, Date.now(), today).map((r) => ({ date: r.date, kind: r.kind || "done", repairFor: r.repairFor, itemsMissed: r.itemsMissed }));
    if (adapter.showCard) current = render(host.querySelector("#fe-card"), { adapter, activities: acts, today, lang }).current;
    else current = FE.computeStreak(adapter.config, acts, today).current;
    label();
    return acts.filter(FE.isDone).map((a) => a.date).filter((d, i, arr) => arr.indexOf(d) === i).length;
  };
  let doneDays = drawCard();
  const run = async () => {
    doneDays = drawCard();
    if (!api) return;
    // Attorney M2: show the one-time notice BEFORE the first upload. The sync below runs only after the card is on screen (it does not wait for a tap).
    const st = knownStatus ?? await api.status();
    mountStreakNotice(host.querySelector("#fe-new"), { adapter, status: st.ok ? st.data : null, lang, preview: mode === "preview", seen: !!storage.getItem(K.notice), onShown: (t) => { if (mode !== "preview" || st.data?.enabled) storage.setItem(K.notice, String(t)); } }); // a preview with the server flag off never records the notice as seen
    if (!storage.getItem(K.notice)) { setOpen(true); return; }   // Attorney M2: no card on screen yet, so no upload
    const r = await syncDays(api, storage, adapter);
    const p = r.status?.prefs;
    if (r.status?.enabled && (p?.push_opt_in || p?.email_opt_in) && (p?.lang ?? "en") !== lang) await api.savePrefs({ lang }); // never before opt-in: that would create a server record for someone who has opted in to nothing
    const dismissedAt = Number(storage.getItem(K.ask)) || 0;
    const shown = mountPushAsk(host.querySelector("#fe-ask"), { adapter, status: r.status, doneDays, perm: perm(), dismissedAt, api, lang, onDismiss: (t) => storage.setItem(K.ask, String(t)),
      askPush: (a) => askPush(a, globalThis, { tz: Intl.DateTimeFormat().resolvedOptions().timeZone, lang }), onDone: () => { knownStatus = null; run(); } });
    setOpen(mode === "preview" || shown || !!host.querySelector("#fe-new").innerHTML);
  };
  if (!api) { mountStreakNotice(host.querySelector("#fe-new"), { adapter, status: null, lang, preview: mode === "preview", seen: !!storage.getItem(K.notice), onShown: (t) => storage.setItem(K.notice, String(t)) }); setOpen(mode === "preview" || !!host.querySelector("#fe-new").innerHTML); }
  else { setOpen(mode === "preview"); run(); }
  if (api) host.querySelector("#fe-open").onclick = () => { const s = host.querySelector("#fe-settings"); if (s.innerHTML) { s.innerHTML = ""; return; } mountSettings(s, { adapter, api, doneDays, perm, lang, askPush: (a) => askPush(a, globalThis, { tz: Intl.DateTimeFormat().resolvedOptions().timeZone, lang }), onChange: () => { knownStatus = null; run(); } }); };
  // the app is a single page: keep the card and the upload current as people complete days
  let t; const later = () => { clearTimeout(t); t = setTimeout(() => { knownStatus = null; run(); }, 800); };
  window.addEventListener("hashchange", later); document.addEventListener("visibilitychange", () => { if (!document.hidden) later(); });
  return host;
}
