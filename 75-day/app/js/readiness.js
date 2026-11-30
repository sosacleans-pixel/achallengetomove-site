/* Readiness answers and the All-In block, kept only in this browser (localStorage).
   Nothing here is sent anywhere. "Reset all data" removes it. */

export const READINESS_KEY = "seventy-five-readiness-v1";
export const SAFETY_KEY = "seventy-five-safety-v1";
export const QUESTION_IDS = ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9", "q10"];

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

export function loadReadiness() {
  const r = read(READINESS_KEY);
  return r && r.answers ? r : null;
}

export function readinessDone() {
  const r = loadReadiness();
  return !!r && QUESTION_IDS.every((q) => typeof r.answers[q] === "boolean");
}

export function readinessFlags(answers = loadReadiness()?.answers || {}) {
  const medical = ["q1", "q2", "q3", "q4", "q5", "q6", "q9"].some((q) => answers[q]);
  return {
    medical,
    q4: !!answers.q4,
    q6: !!answers.q6,
    q7: !!answers.q7,
    q8: !!answers.q8,
    q10: !!answers.q10,
    allNo: QUESTION_IDS.every((q) => answers[q] === false),
  };
}

/** Save the answers. A yes to the eating question blocks 75 All-In on this device, and the block stays
    even if the person changes the answer later. Only "Reset all data" clears it. */
export function saveReadiness(answers, lang) {
  const rec = { version: 1, at: new Date().toISOString(), lang, seen: false, answers: { ...answers } };
  localStorage.setItem(READINESS_KEY, JSON.stringify(rec));
  if (answers.q7) {
    const prev = read(SAFETY_KEY) || {};
    localStorage.setItem(SAFETY_KEY, JSON.stringify({ ...prev, allInBlocked: true, at: prev.at || rec.at }));
  }
  return rec;
}

/** The person has read their result and chosen to continue. */
export function markReadinessSeen() {
  const r = loadReadiness();
  if (!r) return;
  r.seen = true;
  localStorage.setItem(READINESS_KEY, JSON.stringify(r));
}

export function allInBlocked() {
  return !!read(SAFETY_KEY)?.allInBlocked;
}

export function clearReadiness() {
  localStorage.removeItem(READINESS_KEY);
  localStorage.removeItem(SAFETY_KEY);
}
