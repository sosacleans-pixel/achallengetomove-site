/** Feature flags for the 75-Day app. All OFF. A flag turns on only with Salim's own yes, after the matching Terms, product page
 * and in-app rules text is live (Attorney, Dec 9 2026: "A benefit is allowed, a stale rule is not").
 *
 * graceDays: 3 grace days in each attempt for 75 All-In (Salim, Dec 9 2026, decision 4). With the flag off the app behaves exactly as before:
 * any incomplete day ends the attempt. With it on, an incomplete day uses a grace day if one is left, and only a day with none left restarts.
 * A Safety day never uses a grace day. Tests may set flags.graceDays = true; nothing in the app does. */
export const flags = { graceDays: false };

/** Grace days in each attempt (days are cleared when an attempt restarts, so the count starts again at Day 1). */
export const GRACE_PER_ATTEMPT = 3;
