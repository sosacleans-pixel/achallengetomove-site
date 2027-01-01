/* Today's Workout program engine. Runs on device only. */
(function (root) {
  "use strict";

  var MOVES = {
    squat: {
      none: { name: "Bodyweight squat", cue: "Sit the hips back and stand tall.", regress: "Box squat to a chair" },
      bells: { name: "Goblet squat", cue: "Hold the weight close to your chest.", regress: "Bodyweight squat" },
      gym: { name: "Goblet or machine squat", cue: "Use a load you can control for every rep.", regress: "Bodyweight squat" }
    },
    hinge: {
      none: { name: "Hip hinge", cue: "Push the hips back and keep a long spine.", regress: "Glute bridge" },
      bells: { name: "Kettlebell or dumbbell deadlift", cue: "Keep the weight close to your legs.", regress: "Hip hinge" },
      gym: { name: "Dumbbell Romanian deadlift", cue: "Soft knees, hips back, stand tall.", regress: "Hip hinge" }
    },
    push: {
      none: { name: "Incline push-up", cue: "Hands on a bench or counter.", regress: "Wall push-up" },
      bells: { name: "Dumbbell floor press", cue: "Lower with control and press up.", regress: "Incline push-up" },
      gym: { name: "Dumbbell bench press", cue: "Feet planted, press without bouncing.", regress: "Incline push-up" }
    },
    pull: {
      none: { name: "Prone Y raise", cue: "Lie face down and lift the arms in a Y.", regress: "Standing reverse fly" },
      bells: { name: "One-arm row", cue: "Brace on a bench or chair and row.", regress: "Prone Y raise" },
      gym: { name: "Cable or dumbbell row", cue: "Pull the elbow back, then lower slowly.", regress: "One-arm row" }
    },
    lunge: {
      none: { name: "Split squat", cue: "Drop the back knee and stand up.", regress: "Supported split squat" },
      bells: { name: "Goblet split squat", cue: "Hold the weight close and stay tall.", regress: "Split squat" },
      gym: { name: "Dumbbell reverse lunge", cue: "Step back, then drive through the front foot.", regress: "Split squat" }
    },
    carry: {
      none: { name: "Bear plank hold", cue: "Knees hover, back stays long.", regress: "Front plank on knees" },
      bells: { name: "Farmer carry", cue: "Walk tall with the weights at your sides.", regress: "Suitcase hold in place" },
      gym: { name: "Farmer carry", cue: "Short steps, ribs down, breathe.", regress: "Farmer hold in place" }
    },
    core: {
      none: { name: "Dead bug", cue: "Low back stays gently down.", regress: "Dead bug with heels tapping" },
      bells: { name: "Dead bug", cue: "Move slowly and keep breathing.", regress: "Dead bug with heels tapping" },
      gym: { name: "Dead bug", cue: "Move slowly and keep breathing.", regress: "Dead bug with heels tapping" }
    },
    loco: {
      none: { name: "March or step jack", cue: "Easy rhythm, soft landings.", regress: "March in place" },
      bells: { name: "March or step jack", cue: "Easy rhythm, soft landings.", regress: "March in place" },
      gym: { name: "Bike or brisk march", cue: "Keep a pace where you can still talk.", regress: "March in place" }
    }
  };

  var DAYS = [
    { title: "Squat and push", patterns: ["squat", "push", "core", "loco"] },
    { title: "Hinge and pull", patterns: ["hinge", "pull", "carry", "core"] },
    { title: "Single leg and carry", patterns: ["lunge", "carry", "push", "loco"] },
    { title: "Full body", patterns: ["squat", "hinge", "push", "pull"] },
    { title: "Squat and pull", patterns: ["squat", "pull", "lunge", "core"] },
    { title: "Hinge and push", patterns: ["hinge", "push", "carry", "loco"] },
    { title: "Steady circuit", patterns: ["loco", "squat", "hinge", "core"] }
  ];

  var AREA_PATTERNS = {
    knee: ["squat", "lunge", "loco"],
    back: ["hinge", "carry"],
    shoulder: ["push", "pull"],
    hip: ["hinge", "lunge", "squat"],
    other: []
  };

  function gearKey(equipment) {
    if (equipment === "gym") return "gym";
    if (equipment === "bells") return "bells";
    return "none";
  }

  function setsFor(minutes, experience, cycle) {
    var base = minutes <= 15 ? 2 : minutes <= 20 ? 2 : minutes <= 30 ? 3 : 3;
    if (experience === "new") base = Math.max(2, base - 0);
    if (experience === "regular" && minutes >= 30) base = 3;
    if (cycle >= 2 && minutes >= 30) base = Math.min(4, base + 1);
    return base;
  }

  function repsFor(experience, cycle) {
    var reps = experience === "new" ? 6 : experience === "regular" ? 10 : 8;
    if (cycle >= 1) reps += 1;
    if (cycle >= 3) reps += 1;
    return Math.min(12, reps);
  }

  function moveCount(minutes) {
    if (minutes <= 15) return 3;
    if (minutes <= 20) return 4;
    if (minutes <= 30) return 4;
    return 5;
  }

  function buildSession(profile, state, modify) {
    var minutes = (modify && modify.minutes) || profile.minutes;
    var equipment = (modify && modify.equipment) || profile.equipment;
    var day = DAYS[state.cycleDay % DAYS.length];
    var patterns = day.patterns.slice(0, moveCount(minutes));
    if (minutes >= 45 && patterns.indexOf("core") === -1) patterns.push("core");
    var painArea = modify && modify.pain && modify.pain !== "none" ? modify.pain : "";
    var soreArea = modify && modify.sore && modify.sore !== "none" ? modify.sore : "";
    var blocked = painArea ? (AREA_PATTERNS[painArea] || []) : [];
    var ease = soreArea ? (AREA_PATTERNS[soreArea] || []) : [];
    var lowEnergy = modify && (modify.energy === "low");
    var sets = setsFor(minutes, profile.experience, state.cycleRound);
    var reps = repsFor(profile.experience, state.cycleRound);
    if (lowEnergy) {
      sets = Math.max(2, sets - 1);
      reps = Math.max(6, reps - 2);
    }
    var key = gearKey(equipment);
    var main = [];
    patterns.forEach(function (pattern) {
      if (blocked.indexOf(pattern) !== -1) return;
      var move = MOVES[pattern][key] || MOVES[pattern].none;
      var useRegress = ease.indexOf(pattern) !== -1 || profile.experience === "new";
      main.push({
        pattern: pattern,
        name: useRegress ? move.regress : move.name,
        cue: move.cue,
        sets: sets,
        reps: pattern === "carry" || pattern === "loco" || pattern === "core" ? (minutes <= 20 ? "20 sec" : "30 sec") : String(reps),
        bodyweight: key === "none" || useRegress
      });
    });
    return {
      title: day.title,
      minutes: minutes,
      painArea: painArea,
      warmup: [
        { name: "Easy march", cue: "Stand tall and breathe.", time: "60 sec" },
        { name: "Arm circles", cue: "Small circles, then larger ones.", time: "40 sec" },
        { name: "Hip hinge practice", cue: "Slow reps, no load.", time: "40 sec" }
      ],
      main: main,
      cooldown: [
        { name: "Easy walk or march", cue: "Let your breathing settle.", time: "60 sec" },
        { name: "Gentle squat to stand", cue: "Move only in a comfortable range.", time: "40 sec" }
      ]
    };
  }

  root.TWProgram = {
    DAYS: DAYS,
    buildSession: buildSession
  };
})(window);
