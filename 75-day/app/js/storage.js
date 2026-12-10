import { dateKey, getClockNow, datesToEvaluate, isDateEditable, activeWorkDate, addDays, daysBetween } from "./dates.js";
import { dayFullyComplete, currentStreak, taskListForMode, taskCompletion } from "./tasks.js";
import { programDayIndex } from "./program.js";
import { readinessFlags, clearReadiness, READINESS_KEY, SAFETY_KEY } from "./readiness.js";
import { LANG_KEY_NAME } from "./i18n.js";
import { defaultWaterMl } from "./tasks.js";
import { flags, GRACE_PER_ATTEMPT } from "./flags.js";

export const STORAGE_KEY = "seventy-five-v1";

export const HEALTH_ACK_KEY = "actm.healthAck.75-day";

export function defaultSettings() {
  // Default water target is 2.5 L (84 oz). A person whose readiness answers say a provider limits their
  // fluids gets no default at all and sets their own number.
  const providerLimit = readinessFlags().q4;
  return {
    units: "imperial",
    waterTargetMl: providerLimit ? null : defaultWaterMl("imperial"),
    waterTargetUserSet: false,
    reminderTime: "07:00",
  };
}

export function defaultJourney() {
  return {
    onboardingStep: "intro",
    onboardingComplete: false,
    myWhy: "",
    committedAt: null,
    prepChecklist: {},
    day0: null,
    milestonesSeen: [],
    weeklyRecapsSeen: [],
    keepGoing: null,
    finishSeen: false,
  };
}

export function defaultAdaptive() {
  return {
    workoutDaysPerWeek: 6,
    workoutMinutes: 45,
    fitnessLevel: "moderate",
    weeklyRestDay: true,
    flexibleMealsUsed: {},
  };
}

export function createState(mode, extra = {}) {
  const today = dateKey(getClockNow());
  return {
    version: 2,
    mode,
    startDate: today,
    currentAttemptStart: today,
    attemptNumber: 1,
    attempts: [],
    bestStreak: 0,
    bestAllInDay: 0,
    settings: defaultSettings(),
    adaptive: mode === "adaptive" ? defaultAdaptive() : null,
    days: {},
    pendingRestart: null,
    journey: defaultJourney(),
    ...extra,
  };
}

function migrate(state) {
  if (!state) return state;
  if (!state.journey) {
    state.journey = defaultJourney();
    state.journey.onboardingComplete = true;
  }
  if (!state.attemptNumber) state.attemptNumber = 1;
  // Old versions set a weight-based default of about 3 to 3.8 L. Move those defaults to 2.5 L (84 oz),
  // and cap anything above 4 L. A target the person chose themselves is kept as is.
  if (state.settings) {
    const s = state.settings;
    const providerLimit = readinessFlags().q4;
    if (!s.waterTargetUserSet && [3785, 3700, 3000].includes(s.waterTargetMl)) {
      s.waterTargetMl = providerLimit ? null : defaultWaterMl(s.units === "metric" ? "metric" : "imperial");
    }
    if (typeof s.waterTargetMl === "number" && s.waterTargetMl > 4000 && !providerLimit) s.waterTargetMl = 4000;
    delete s.bodyWeightLb;
    delete s.bodyWeightKg;
  }
  if (state.mode === "adaptive" && state.adaptive) {
    if (state.adaptive.workoutMinutes === 30 && !state.journey.onboardingComplete) {
      Object.assign(state.adaptive, defaultAdaptive());
    }
  }
  return state;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return migrate(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetState() {
  localStorage.removeItem(STORAGE_KEY);
}

/** Remove everything this app keeps in localStorage on this device: the state, the readiness answers,
    the All-In block, the language choice and the health acknowledgement. Photos are removed
    separately (IndexedDB, see photos.js deleteAllPhotos). */
export function resetAllLocalData() {
  // The last three belong to the paid-access check (sign-in session, access dates, where to land after the sign-in link).
  for (const k of [STORAGE_KEY, READINESS_KEY, SAFETY_KEY, LANG_KEY_NAME, HEALTH_ACK_KEY, "seventy-five-auth", "seventy-five-access", "seventy-five-intent"]) {
    try {
      localStorage.removeItem(k);
    } catch {}
  }
  clearReadiness();
}

/** Every photo id the state points at. */
export function photoIdsInState(state, { dayZero = true } = {}) {
  const ids = [];
  for (const d of Object.values(state?.days || {})) if (d?.photoThumbId) ids.push(d.photoThumbId);
  if (dayZero) for (const id of Object.values(state?.journey?.day0?.photos || {})) if (id) ids.push(id);
  return ids;
}

/** Forget the photo references (after the photos themselves are deleted). */
export function clearPhotoRefs(state) {
  const days = {};
  for (const [k, d] of Object.entries(state.days || {})) {
    const { photoThumbId, ...rest } = d;
    days[k] = rest;
  }
  const j = state.journey || defaultJourney();
  const day0 = j.day0 ? { ...j.day0, photos: {} } : j.day0;
  const attempts = (state.attempts || []).map(({ photoIds, ...rest }) => rest);
  return { ...state, days, attempts, journey: { ...j, day0 } };
}

/** Restart pattern: after the 3rd restart, or 2 restarts within 14 days, we show a gentle check-in. */
export function restartPatternCheck(state) {
  const ended = (state.attempts || []).filter((a) => a.mode === "all-in" && a.endedAt);
  if (ended.length >= 3) return true;
  if (ended.length >= 2) {
    const last = ended.slice(-2).map((a) => new Date(a.endedAt).getTime());
    if (last.every((n) => Number.isFinite(n)) && Math.abs(last[1] - last[0]) <= 14 * 86400000) return true;
  }
  return false;
}

export function exportStateJson() {
  return JSON.stringify(loadState() ?? {}, null, 2);
}

export function ensureDay(state, key) {
  if (!state.days[key]) {
    state.days[key] = {
      tasks: {},
      waterMl: 0,
      workouts: [],
      reading: {},
      alcoholDrinks: 0,
      checkin: {},
      recovery: {},
    };
  }
  return state.days[key];
}

function recordAttemptEnd(state, endKey, daysReached) {
  const attempts = [...(state.attempts || [])];
  attempts.push({
    mode: state.mode,
    attemptNumber: state.attemptNumber || 1,
    startDate: state.currentAttemptStart || state.startDate,
    endDate: endKey,
    daysReached,
    endedAt: getClockNow().toISOString(),
  });
  state.attempts = attempts;
  if (daysReached > (state.bestAllInDay || 0)) state.bestAllInDay = daysReached;
}

export function triggerRestart(state, failedDate, reason) {
  const daysReached = programDayIndex(state.currentAttemptStart || state.startDate, failedDate);
  recordAttemptEnd(state, failedDate, daysReached);
  const streak = currentStreak(state, addDays(failedDate, -1));
  if (streak > (state.bestStreak || 0)) state.bestStreak = streak;
  return {
    ...state,
    pendingRestart: {
      failedDate,
      daysReached,
      reason,
    },
  };
}

/** A missed day can still become a Safety day for this many days after it was missed. */
export const LATE_SAFETY_DAYS = 3;

/** True when a pending restart came from a day that is no more than 3 days old. */
export function canLateSafetyDay(state, now = getClockNow()) {
  const p = state?.pendingRestart;
  if (!p?.failedDate) return false;
  const age = daysBetween(p.failedDate, dateKey(now));
  return age >= 0 && age <= LATE_SAFETY_DAYS;
}

/**
 * Turn the missed day into a Safety day and cancel the pending restart.
 * The ended attempt is removed from the history, and the day counts toward the Safety days in 7 nudge like any other.
 */
export function applyLateSafetyDay(state, now = getClockNow()) {
  if (!canLateSafetyDay(state, now)) return state;
  const key = state.pendingRestart.failedDate;
  const attempts = [...(state.attempts || [])];
  const last = attempts[attempts.length - 1];
  if (last && last.endDate === key) attempts.pop();
  const bestAllInDay = attempts
    .filter((a) => a.mode === "all-in")
    .reduce((m, a) => Math.max(m, a.daysReached || 0), 0);
  let next = { ...state, attempts, bestAllInDay, pendingRestart: null };
  const all = taskListForMode(state.mode).map((tk) => tk.id);
  const open = all.filter((id) => !taskCompletion(next, key, id));
  next = setSafetyDay(next, key, open.length ? open : all);
  next.days[key] = { ...next.days[key], dayClosed: true, evaluated: true, complete: true };
  return next;
}

/** Grace days used in the current attempt (state.days holds only this attempt; it is cleared when a new attempt begins). */
export function graceDaysUsed(state) {
  return Object.values(state?.days || {}).filter((d) => d?.graceDay).length;
}
export function graceDaysLeft(state) {
  return Math.max(0, GRACE_PER_ATTEMPT - graceDaysUsed(state));
}
/** Days with a Safety day, for the recap. Never counted against grace. */
export function safetyDaysUsed(state) {
  return Object.values(state?.days || {}).filter((d) => d?.safetyDay).length;
}

/** Use a grace day on an incomplete day. The day counts for the streak and the attempt goes on. */
function useGraceDay(state, key, now = getClockNow()) {
  const day = ensureDay(state, key);
  state.days[key] = { ...day, evaluated: true, complete: true, dayClosed: true, graceDay: true, graceAt: now.toISOString(), graceAck: false };
  return state;
}

/** A grace day within the last 3 days can still become a Safety day (sick, injured, warning signs, not safe, told to rest). The grace day is given back. */
export function canSafetyOnGraceDay(state, key, now = getClockNow()) {
  if (!state?.days?.[key]?.graceDay) return false;
  const age = daysBetween(key, dateKey(now));
  return age >= 0 && age <= LATE_SAFETY_DAYS;
}
export function applySafetyToGraceDay(state, key, now = getClockNow()) {
  if (!canSafetyOnGraceDay(state, key, now)) return state;
  const all = taskListForMode(state.mode).map((tk) => tk.id);
  const open = all.filter((id) => !taskCompletion({ ...state, days: { ...state.days, [key]: { ...state.days[key], graceDay: false } } }, key, id));
  let next = setSafetyDay({ ...state, days: { ...state.days, [key]: { ...state.days[key], graceDay: false } } }, key, open.length ? open : all);
  next.days[key] = { ...next.days[key], graceDay: false, graceAt: null, graceAck: true, dayClosed: true, evaluated: true, complete: true };
  return next;
}
export function acknowledgeGraceDay(state, key) {
  if (!state?.days?.[key]?.graceDay) return state;
  return { ...state, days: { ...state.days, [key]: { ...state.days[key], graceAck: true } } };
}

/** Process locked days for All-In restarts. */
export function processDayLocks(state, now = getClockNow()) {
  if (!state || state.mode !== "all-in" || state.pendingRestart) return state;
  if (!state.journey?.onboardingComplete) return state;

  const keys = datesToEvaluate(state, now);
  const locked = keys.filter((k) => !isDateEditable(k, now) && k !== activeWorkDate(now));
  if (!locked.length) return state;

  let next = { ...state, days: { ...state.days } };
  for (const k of locked) {
    if (next.days[k]?.evaluated) continue;
    ensureDay(next, k);
    const tasksOk = dayFullyComplete(next, k);
    // A Safety day never ends an attempt, even if the day was not closed.
    const closed = !!next.days[k].dayClosed || !!next.days[k].safetyDay;
    const complete = tasksOk && closed;
    next.days[k] = { ...next.days[k], evaluated: true, complete };
    if (!complete) {
      // Grace days (flag off today): an incomplete day uses one if any is left; only a day with none left restarts.
      if (flags.graceDays && graceDaysLeft(next) > 0) { useGraceDay(next, k, now); continue; }
      return triggerRestart(next, k, tasksOk && !closed ? "honesty" : "missed");
    }
  }
  const streak = currentStreak(next, activeWorkDate(now));
  if (streak > (next.bestStreak || 0)) next.bestStreak = streak;
  return next;
}

export function confirmRestart(state) {
  const today = dateKey(getClockNow());
  const next = {
    ...state,
    pendingRestart: null,
    attemptNumber: (state.attemptNumber || 1) + 1,
    startDate: today,
    currentAttemptStart: today,
    days: {},
    journey: {
      ...state.journey,
      milestonesSeen: [],
      weeklyRecapsSeen: [],
      finishSeen: false,
    },
  };
  return next;
}

export function switchToAllIn(state) {
  const today = dateKey(getClockNow());
  return createState("all-in", {
    settings: state.settings,
    attempts: state.attempts || [],
    bestStreak: state.bestStreak || 0,
    bestAllInDay: state.bestAllInDay || 0,
    attemptNumber: (state.attemptNumber || 1),
    startDate: today,
    currentAttemptStart: today,
    // Starting All-In always goes through the intro, the rules and safety text, and the commitment step.
    journey: {
      ...defaultJourney(),
      myWhy: state.journey?.myWhy || "",
      day0: state.journey?.day0 || null,
    },
  });
}

/** Start 75 Adaptive from an existing state, keeping the attempt history and settings. */
export function switchToAdaptive(state, adaptive) {
  const today = dateKey(getClockNow());
  const s = createState("adaptive", {
    settings: { ...state.settings },
    attempts: state.attempts || [],
    bestStreak: state.bestStreak || 0,
    bestAllInDay: state.bestAllInDay || 0,
    attemptNumber: state.attemptNumber || 1,
    startDate: today,
    currentAttemptStart: today,
    adaptive,
    journey: { ...defaultJourney(), myWhy: state.journey?.myWhy || "", day0: state.journey?.day0 || null },
  });
  return s;
}

export function updateJourney(state, patch) {
  return { ...state, journey: { ...state.journey, ...patch } };
}

export function setStartDate(state, startKey) {
  return { ...state, startDate: startKey, currentAttemptStart: startKey };
}

export function markDayClosed(state, key, { honesty = true } = {}) {
  const next = { ...state, days: { ...state.days } };
  const day = ensureDay(next, key);
  next.days[key] = {
    ...day,
    dayClosed: true,
    honestyConfirmed: honesty,
    closedAt: getClockNow().toISOString(),
  };
  return next;
}

export function honestyRestart(state, key) {
  let next = markDayClosed(state, key, { honesty: false });
  // "Not today": an incomplete day. With a grace day left (flag off today) it uses one and the attempt goes on.
  if (flags.graceDays && graceDaysLeft(next) > 0) {
    next = { ...next, days: { ...next.days } };
    return useGraceDay(next, key);
  }
  next = triggerRestart(next, key, "honesty");
  return next;
}

export function toggleTask(state, key, taskId) {
  const next = { ...state, days: { ...state.days } };
  const day = ensureDay(next, key);
  const tasks = { ...day.tasks };
  tasks[taskId] = !tasks[taskId];
  next.days[key] = { ...day, tasks };
  return next;
}

export function addWater(state, key, ml) {
  const next = { ...state, days: { ...state.days } };
  const day = ensureDay(next, key);
  next.days[key] = { ...day, waterMl: Math.max(0, (day.waterMl || 0) + ml) };
  return next;
}

export function logWorkout(state, key, entry) {
  const next = { ...state, days: { ...state.days } };
  const day = ensureDay(next, key);
  const workouts = [...(day.workouts || []), entry];
  next.days[key] = { ...day, workouts };
  return next;
}

export function updateReading(state, key, patch) {
  const next = { ...state, days: { ...state.days } };
  const day = ensureDay(next, key);
  next.days[key] = { ...day, reading: { ...day.reading, ...patch } };
  return next;
}

export function updateCheckin(state, key, patch) {
  const next = { ...state, days: { ...state.days } };
  const day = ensureDay(next, key);
  next.days[key] = { ...day, checkin: { ...day.checkin, ...patch } };
  return next;
}

export function setPhotoRef(state, key, thumbId) {
  const next = { ...state, days: { ...state.days } };
  const day = ensureDay(next, key);
  next.days[key] = { ...day, photoThumbId: thumbId };
  return next;
}

export function setDay0Photo(state, angle, thumbId) {
  const j = state.journey || defaultJourney();
  const day0 = { ...(j.day0 || {}), photos: { ...(j.day0?.photos || {}), [angle]: thumbId } };
  return updateJourney(state, { day0 });
}

export function updateDay0(state, patch) {
  const j = state.journey || defaultJourney();
  return updateJourney(state, { day0: { ...(j.day0 || {}), ...patch } });
}

export function setRecoveryDone(state, key, done) {
  const next = { ...state, days: { ...state.days } };
  const day = ensureDay(next, key);
  next.days[key] = { ...day, recovery: { done } };
  return next;
}

export function setAlcoholDrinks(state, key, n) {
  const next = { ...state, days: { ...state.days } };
  const day = ensureDay(next, key);
  next.days[key] = { ...day, alcoholDrinks: Math.max(0, n) };
  return next;
}

export function updateSettings(state, patch) {
  return { ...state, settings: { ...state.settings, ...patch } };
}

export function updateAdaptive(state, patch) {
  return { ...state, adaptive: { ...state.adaptive, ...patch } };
}

/** Safety day: the tasks listed count as done for this day and the day never restarts the attempt. */
export function setSafetyDay(state, key, taskIds) {
  const next = { ...state, days: { ...state.days } };
  const day = ensureDay(next, key);
  const ids = [...new Set(taskIds || [])];
  next.days[key] = {
    ...day,
    safetyTasks: ids,
    safetyDay: ids.length > 0,
    safetyAt: ids.length ? getClockNow().toISOString() : null,
  };
  // A Safety day never uses a grace day: if this day had one, it is given back.
  if (ids.length > 0 && next.days[key].graceDay) next.days[key] = { ...next.days[key], graceDay: false, graceAt: null };
  return next;
}

/** Safety days in the 7 days up to and including key. */
export function safetyDaysInWeek(state, key) {
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const d = state.days?.[addDays(key, -i)];
    if (d?.safetyDay) n++;
  }
  return n;
}

export function updateSleep(state, key, hours) {
  const next = { ...state, days: { ...state.days } };
  const day = ensureDay(next, key);
  next.days[key] = { ...day, sleepHours: hours };
  return next;
}

export function setWeatherException(state, key, enabled) {
  const next = { ...state, days: { ...state.days } };
  const day = ensureDay(next, key);
  next.days[key] = {
    ...day,
    weatherException: !!enabled,
    weatherExceptionAt: enabled ? getClockNow().toISOString() : null,
  };
  return next;
}

export function startKeepGoing(state) {
  const today = dateKey(getClockNow());
  return updateJourney(state, {
    keepGoing: { active: true, startDate: today, days: {}, duration: 30 },
    finishSeen: true,
  });
}
