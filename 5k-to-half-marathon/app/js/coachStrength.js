/**
 * Coach half-marathon strength sessions (from half-marathon-plan.json).
 */

import coach from "./coachData.js";

const REST_SEC = 45;

function equipmentTier(equipment = []) {
  const set = new Set(equipment);
  if (set.has("kettlebells_essentials") || set.has("kettlebell")) return "kettlebell";
  if (set.has("dumbbells")) return "dumbbell";
  return "bodyweight";
}

function pushupExercise(pushups, strengthLevel) {
  const table = coach.strength.pushup_progression;
  const score = Number(pushups) || 0;
  let row = table[0];
  for (const r of table) {
    const range = r.score;
    if (range.includes("+") && score >= Number(range.replace("+", ""))) row = r;
    else if (range.includes("-")) {
      const [a, b] = range.split("-").map(Number);
      if (score >= a && score <= b) row = r;
    }
  }
  if (strengthLevel === "beginner" && score >= 8) {
    row = table.find((r) => r.level === "Average" && r.score.startsWith("8")) || row;
  }
  return row;
}

function phaseKey(phaseName) {
  const p = (phaseName || "Base").toLowerCase();
  if (p.includes("taper")) return "Taper";
  if (p.includes("peak")) return "Peak (maintain)";
  if (p.includes("build")) return "Build";
  return "Base";
}

function dosing(phaseName, strengthLevel) {
  const key = phaseKey(phaseName);
  const row = coach.strength.phase_dosing.find((d) => d.phase === key || d.phase.startsWith(key.split(" ")[0]));
  if (!row) return { sets: 2, reps: 10, rpe: "5-6" };
  const text = strengthLevel === "average" ? row.average : row.beginner;
  const setsMatch = text.match(/(\d+)(?:-\d+)? sets/i);
  const repsMatch = text.match(/x (\d+)(?:-(\d+))? reps/i);
  return {
    sets: setsMatch ? Number(setsMatch[1]) : 2,
    reps: repsMatch ? Number(repsMatch[1]) : 10,
    rpe: text.match(/RPE ([\d-]+)/i)?.[1] || "6",
    note: text,
  };
}

function movementFor(pattern, session, tier) {
  const m = coach.strength.movements.find((x) => x.pattern === pattern || x.pattern.startsWith(pattern.split(" ")[0]));
  if (!m) return { label: pattern, cue: "" };
  const key = tier === "kettlebell" ? "kettlebell" : tier === "dumbbell" ? "dumbbell" : "bodyweight";
  return { label: m.pattern, cue: m[key] || m.bodyweight, easier: m.beginner, harder: m.average };
}

function parseStrengthSlots(strengthLabel) {
  if (!strengthLabel || /^None/i.test(strengthLabel)) return [];
  if (/A only/i.test(strengthLabel)) return ["A"];
  const slots = [];
  if (strengthLabel.includes("A")) slots.push("A");
  if (/\bB\b/.test(strengthLabel)) slots.push("B");
  return [...new Set(slots)];
}

function buildSessionSteps(sessionType, weekPhase, options) {
  const { strengthLevel, equipment, pushups } = options;
  const tier = equipmentTier(equipment);
  const dose = dosing(weekPhase, strengthLevel);
  const push = pushupExercise(pushups, strengthLevel);
  const steps = [];
  steps.push({
    mode: "timed",
    label: "Coach warm-up",
    description: coach.strength.sessions.warmup,
    durationSeconds: 5 * 60,
    voiceCue: "Strength warm-up.",
  });

  const patterns =
    sessionType === "A"
      ? ["Squat", "Row / pull", "Hinge", "Push (tied to the push-up test)", "Calf / foot", "Core anti-rotation"]
      : ["Lunge / split squat", "Push (tied to the push-up test)", "Row / pull", "Hip stability - glute bridge", "Hip stability - side plank", "Calf / foot"];

  for (let set = 1; set <= dose.sets; set++) {
    for (const pat of patterns) {
      if (pat.includes("Push")) {
        steps.push({
          mode: "reps",
          label: push.exercise,
          description: `${push.notes} · RPE ${dose.rpe}`,
          reps: Math.max(6, Math.round(dose.reps * 0.8)),
          round: set,
          voiceCue: `Push: ${push.exercise}`,
        });
      } else {
        const mv = movementFor(pat, sessionType, tier);
        steps.push({
          mode: "reps",
          label: mv.label,
          description: `${mv.cue} · RPE ${dose.rpe}`,
          easier: mv.easier,
          harder: mv.harder,
          reps: dose.reps,
          round: set,
          voiceCue: `Next: ${mv.label}`,
        });
      }
      steps.push({ mode: "rest", label: "Rest", durationSeconds: REST_SEC, round: set, voiceCue: "Rest." });
    }
  }

  steps.push({
    mode: "timed",
    label: "Cool-down stretch",
    description: "Easy breathing and light stretching.",
    durationSeconds: 2 * 60,
    voiceCue: "Cool down.",
  });
  return steps;
}

export function generateCoachStrengthWorkouts({
  planWeeks,
  strengthPreferredDays,
  strengthLevel,
  equipment,
  pushups,
}) {
  const workouts = [];
  for (let w = 0; w < planWeeks.length; w++) {
    const week = planWeeks[w];
    const slots = parseStrengthSlots(week.strength);
    for (let s = 0; s < slots.length; s++) {
      const sessionType = slots[s];
      const steps = buildSessionSteps(sessionType, week.phase, { strengthLevel, equipment, pushups });
      workouts.push({
        id: `coach-strength-w${w}-${sessionType}`,
        kind: "strength",
        weekIndex: w,
        strengthSlot: s,
        sessionType,
        weekday: strengthPreferredDays[s] ?? strengthPreferredDays[0],
        title: `Strength ${sessionType} · coach plan`,
        summary: `${week.phase} · ${week.strength}`,
        phase: week.phase.toLowerCase().replace(/\s+.*/, ""),
        equipment,
        strengthLevel,
        coach: true,
        steps,
      });
    }
  }
  return workouts;
}

export function coachEquipmentSummary(equipment) {
  const map = {
    none: "Bodyweight",
    dumbbells: "Dumbbells",
    kettlebells_essentials: "Kettlebells + essentials",
  };
  if (!equipment?.length || equipment.includes("none")) return map.none;
  return equipment.map((e) => map[e] || e).join(", ");
}


/* One-line circuit preview for the strength overview screen, computed from the session's own steps. */
export function coachStrengthOverview(workout) {
  const steps = workout.steps || [];
  const seen = new Set();
  const circuit = [];
  for (const st of steps) {
    if (st.mode !== "reps" || seen.has(st.label)) continue;
    seen.add(st.label);
    circuit.push({ key: st.label, label: st.label, amount: `${st.reps} reps`, description: st.description || "", easier: st.easier || "", harder: st.harder || "" });
  }
  const rounds = Math.max(1, ...steps.map((st) => st.round || 1));
  const warm = steps.find((st) => st.mode === "timed" && /warm/i.test(st.label));
  const cool = steps.find((st) => st.mode === "timed" && /cool/i.test(st.label));
  const total = steps.reduce((a, st) => a + (st.mode === "reps" ? (st.reps || 10) * 3 : st.durationSeconds || 0), 0);
  const phaseLabel = String(workout.phase || "").replace(/^./, (c) => c.toUpperCase());
  return { rounds, circuit, phaseLabel, restSeconds: REST_SEC, warmMin: Math.round((warm?.durationSeconds || 300) / 60), coolMin: Math.round((cool?.durationSeconds || 120) / 60), minutes: Math.max(10, Math.round(total / 60)) };
}
