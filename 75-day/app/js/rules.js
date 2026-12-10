/** Original copy: daily rules for onboarding. */
import { t } from "./i18n.js";
import { flags } from "./flags.js";

export function programIntro(mode) {
  if (mode === "adaptive") {
    return {
      title: "75 Adaptive",
      body: `Seventy-five days to build strength, clarity, and consistency, on a schedule you can sustain. You will train most days, fuel your body with mostly whole foods, hydrate, learn daily, and check in with yourself. There is no restart: missed tasks are logged, and you keep moving forward. Suggested starting point.`,
    };
  }
  return {
    title: "75 All-In",
    body: t(flags.graceDays ? "allin_desc_grace" : "allin_desc"),
  };
}

/** Each rule is a plain string. Safe to put inside HTML. */
export function dailyRules(mode) {
  if (mode === "adaptive") {
    return [
      "One workout at your chosen length on training days; active recovery (walk or stretching) on recovery days. The default is daily 45-minute training with one recovery day per week.",
      "Balanced eating, aiming for mostly whole foods, with one flexible meal allowed each week.",
      "Limit alcohol: track drinks, aim for none on weekdays, and only at social occasions when you choose.",
      t("water_rule"),
      "Ten minutes of reading, learning, or mindfulness.",
      "Daily check-in: energy, mood, and a short note.",
    ];
  }
  return [
    t("outdoor_rule"),
    t("nutrition_rule_allin"),
    "No alcohol.",
    t("water_rule"),
    "15 minutes of reading or learning.",
    "A daily check-in: energy and mood. Photos are optional.",
    "Sleep: aim for 7 or more hours. It is a target we track. It never restarts you.",
  ];
}

export const PREP_ITEMS = [
  { id: "meals", label: "Plan meals and groceries for Week 1" },
  { id: "water", label: "Fill a water bottle and set your daily target" },
  { id: "book", label: "Pick a book or course for daily reading" },
  { id: "schedule", label: "Schedule workouts in your calendar" },
];

export const KEEP_GOING_HABITS = [
  { id: "viz", label: "10-minute visualization or journaling" },
  { id: "focus", label: "1 hour of focused work on a personal goal" },
  { id: "kindness", label: "1 intentional act of kindness" },
];

export const MILESTONE_DAYS = [7, 25, 50, 75];
