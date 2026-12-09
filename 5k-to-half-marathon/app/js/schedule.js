/* Scheduling and formatting helpers for the 5K to Half Marathon app (dates are on this device, local time). */

export function defaultStrengthDays(runDays, count) {
  const run = new Set(runDays);
  const anchor = Math.min(...runDays);
  const candidates = [];
  for (let i = 1; i <= 7; i++) {
    const d = (anchor + i) % 7;
    if (!run.has(d)) candidates.push(d);
  }
  if (candidates.length < count) {
    for (let d = 0; d < 7 && candidates.length < count; d++) {
      if (!run.has(d) && !candidates.includes(d)) candidates.push(d);
    }
  }
  return candidates.slice(0, count);
}

export function strengthDaysValid(runDays, strengthDays) {
  const run = new Set(runDays);
  return strengthDays.every((d) => !run.has(d));
}

export function scheduledDateForWorkout(startDateISO, workout, allWorkouts, daysPerWeek) {
  const start = parseDateOnly(startDateISO);
  const ordered = [...allWorkouts].sort((a, b) => a.sessionIndex - b.sessionIndex);
  const idx = ordered.findIndex((w) => w.id === workout.id);
  if (idx < 0) return start;

  let cursor = start;
  let lastWeek = -1;
  for (let i = 0; i <= idx; i++) {
    const w = ordered[i];
    if (w.weekIndex !== lastWeek && i > 0) {
      cursor = nextWeekAnchor(cursor, ordered[i - 1].weekday, w.weekday);
    } else if (i > 0) {
      cursor = nextDayOnOrAfter(cursor, w.weekday);
    }
    lastWeek = w.weekIndex;
  }
  return cursor;
}

function parseDateOnly(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function nextDayOnOrAfter(from, weekday) {
  const d = new Date(from);
  d.setDate(d.getDate() + 1);
  while (d.getDay() !== weekday) {
    d.setDate(d.getDate() + 1);
  }
  return d;
}

function nextWeekAnchor(from, prevWeekday, weekday) {
  const d = new Date(from);
  d.setDate(d.getDate() + 1);
  while (d.getDay() !== weekday) {
    d.setDate(d.getDate() + 1);
  }
  return d;
}

export function formatDate(d) {
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

export function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function workoutTotalSeconds(workout) {
  return workout.steps.reduce((a, s) => a + s.durationSeconds, 0);
}

export const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
