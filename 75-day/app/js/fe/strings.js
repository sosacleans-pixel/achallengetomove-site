/* Follow-Up Engine kit: copy lookups. Shared packs (copy.en.json, copy.es.json) are the 22-Day packs Attorney and Salim approved on Dec 9 2026.
 * Per-app strings (apps-copy.json) are PROPOSED by Web Manager on Dec 10 2026 and NOT cleared by Attorney or Coach Fit: they show only with ?fe=1
 * until that file's _status says approved (see appPackApproved). */
import EN from "./copy.en.json" with { type: "json" };
import ES from "./copy.es.json" with { type: "json" };
import APPS from "./apps-copy.json" with { type: "json" };
import { normLang, text, slotLabel, renderReminder, fillTokens, isApproved } from "./copy.js";

export const pack = (lang) => (normLang(lang) === "es" ? ES : EN);
/** True only when the per-app strings file is marked approved (never while it says proposed, not cleared or pending). */
export const appPackApproved = () => isApproved({ _status: APPS._status });
/** The strings this app needs from its per-app file, in this language (or null if the app has none). */
export const appStrings = (app, lang) => APPS.apps?.[app]?.[normLang(lang)] ?? null;

/** group "in_app" | "settings": the per-app string if there is one, else the shared one. "" if neither, so a screen never shows "undefined". */
export function T(app, lang, group, key, vars) {
  const own = appStrings(app, lang)?.[group + "." + key];
  if (typeof own === "string") return fillTokens(own, vars);
  return text(pack(lang), group, key, vars) ?? "";
}
export const REM = (lang, id, part, vars) => { const r = renderReminder(pack(lang), id, vars, { preview: true }); return r ? r[part] : ""; };
export const slot = (lang, id) => slotLabel(pack(lang), id) ?? String(id ?? "");
export { normLang, fillTokens, isApproved, text };
