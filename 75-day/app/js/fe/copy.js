/* Follow-Up Engine copy helpers. Plain ES module shared by the server (Deno) and the browser. PREVIEW.
 * Rules: a text is sendable only if nothing is left unfilled ({token}) and no [PLACEHOLDER] or em/en dash is in it,
 * AND the pack is marked approved. Coach Fit's copy (Dec 9 2026) is PROPOSED and pending Attorney review, so it can be
 * shown in previews but is never sent. */

export const TOKENS = ["streak", "day", "required", "app", "end_date", "left", "grace_left", "slot"];
const TOKEN_RE = /\{([^{}]*)\}/g;
const LANGS = ["en", "es"];

export const normLang = (lang) => (String(lang || "").toLowerCase().startsWith("es") ? "es" : "en");

/** True only when the pack's _status says approved and does not say proposed, placeholder or pending. */
export function isApproved(pack) {
  const s = String(pack?._status || "");
  return /approved/i.test(s) && !/proposed|placeholder|pending/i.test(s);
}

/** Fills {tokens}. A token with no value (missing, null, "") is left as written so the caller can see it is unfilled. */
export function fillTokens(text, vars = {}) {
  return String(text ?? "").replace(TOKEN_RE, (m, k) => {
    const v = vars[k];
    return v === undefined || v === null || v === "" ? m : String(v);
  });
}
export const unfilledTokens = (text) => [...String(text ?? "").matchAll(TOKEN_RE)].map((m) => m[0]);
export const isClean = (text) => unfilledTokens(text).length === 0 && !/\[PLACEHOLDER/i.test(text) && !/[\u2013\u2014]/.test(text);

/** One reminder template, filled. Returns null when the id is unknown, a token is unfilled, a placeholder remains,
 * there is a dash, or (unless preview) the pack is not approved. */
export function renderReminder(pack, templateId, vars = {}, { preview = false } = {}) {
  const c = pack?.reminders?.[templateId];
  if (!c) return null;
  const out = { pushTitle: fillTokens(c.push_title, vars), pushBody: fillTokens(c.push_body, vars), emailSubject: fillTokens(c.email_subject, vars), emailBody: fillTokens(c.email_body, vars), inApp: fillTokens(c.in_app, vars) };
  if (!Object.values(out).every(isClean)) return null;
  if (!preview && !isApproved(pack)) return null;
  return out;
}

/** Any other string: group "in_app" | "settings", or ["repair_tasks", "22_day"]. Filled and checked the same way. */
export function text(pack, group, key, vars = {}) {
  let o = pack;
  for (const g of Array.isArray(group) ? group : [group]) o = o?.[g];
  const v = o?.[key];
  if (typeof v !== "string") return null;
  const out = fillTokens(v, vars);
  return isClean(out) ? out : null;
}

/** Spanish/English label for a fixed slot id ("morning", "afternoon", "evening"). Unknown ids give null. */
export function slotLabel(pack, slot) {
  const v = pack?.slot_labels?.[String(slot || "").toLowerCase()];
  return typeof v === "string" ? v : null;
}

export { LANGS };
