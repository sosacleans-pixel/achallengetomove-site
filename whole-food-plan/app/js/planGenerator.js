import { getAllowedEatIds } from "./masterFood.js";
import { macroGroupForItem, getMacroNutrition } from "./macroGroups.js";

const SLOT_ORDER = ["breakfast", "lunch", "snack", "dinner"];
const THEME_NOTES = {
  1: "Keep it simple: pantry basics and easy prep.",
  2: "Build your plate: protein, veggies, smart carbs.",
  3: "Batch-friendly: cook once, eat twice.",
  4: "Real-life meals you can pack or share.",
  5: "Celebrate with balanced, flexible plates.",
};

/* Share of the daily calorie estimate each meal is sized to. When a day has no snack the other meals share it out. */
const MEAL_CAL_SHARE = { breakfast: 0.25, lunch: 0.3, dinner: 0.35, snack: 0.1 };
const PLAN_VERSION = 4;

/* Foods that read oddly as the main part of a plate (used as flavor or on their own, not in a composed meal). */
const NOT_A_MAIN_VEG = new Set(["Garlic", "Onion"]);
const JUICE_ONLY_CARBS = new Set(["Lemon", "Lime"]);
const FRUIT_LABELS = new Set(["Apples", "Berries", "Bananas", "Oranges", "Grapes", "Melon", "Pears", "Mango", "Pineapple"]);
const STARCH_LABELS = new Set(["Sweet potato", "Potato", "Butternut squash", "Brown rice", "Quinoa"]);
const DRINK_OR_BROTH = new Set(["Coffee", "Tea (unsweetened)", "Vegetable broth", "Chicken broth", "Apple cider or wine vinegar"]);
const KEEP_CAPITAL = new Set(["Brussels"]);

function hashSeed(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h << 5) - h + str.charCodeAt(i);
  return Math.abs(h);
}

function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildPools(allowedArr, masterById) {
  const pools = { protein: [], carbs: [], fat: [], vegetables: [], flavor: [] };
  for (const id of allowedArr) {
    const item = masterById[id];
    if (!item) continue;
    const g = macroGroupForItem(item);
    if (!pools[g]) continue;
    if (g === "vegetables" && NOT_A_MAIN_VEG.has(item.label)) continue;
    if (g === "carbs" && JUICE_ONLY_CARBS.has(item.label)) continue;
    if (g === "flavor" && DRINK_OR_BROTH.has(item.label)) continue;
    pools[g].push(id);
  }
  return pools;
}

function pickFrom(pool, rng, exclude = new Set()) {
  const options = pool.filter((id) => !exclude.has(id));
  if (!options.length) return pool.length ? pool[Math.floor(rng() * pool.length)] : null;
  return options[Math.floor(rng() * options.length)];
}

/* Lunch and dinner take a starch or grain, breakfast and snacks take fruit, oats or a starch. Falls back to any carb. */
function carbPoolFor(slot, pools, masterById) {
  const label = (id) => masterById[id]?.label;
  let pool;
  if (slot === "lunch" || slot === "dinner") pool = pools.carbs.filter((id) => STARCH_LABELS.has(label(id)));
  else if (slot === "snack") pool = pools.carbs.filter((id) => FRUIT_LABELS.has(label(id)));
  else pool = pools.carbs.filter((id) => FRUIT_LABELS.has(label(id)) || /oats/i.test(label(id) || "") || STARCH_LABELS.has(label(id)));
  return pool.length ? pool : pools.carbs;
}

function fatPoolFor(slot, pools, masterById) {
  if (slot !== "snack") return pools.fat;
  const pool = pools.fat.filter((id) => /seeds$|hearts$|^Flaxseed$|^Avocado$|^Coconut \(fresh\)$/.test(masterById[id]?.label || ""));
  return pool.length ? pool : pools.fat;
}

function scaleNutrition(nut, factor) {
  return {
    calories: Math.round(nut.calories * factor),
    protein: Math.round(nut.protein * factor * 10) / 10,
    carbs: Math.round(nut.carbs * factor * 10) / 10,
    fat: Math.round(nut.fat * factor * 10) / 10,
  };
}

/* "Ground beef (lean)" -> "ground beef", first word keeps its capital only where it must. */
function plainLabel(label) {
  return String(label || "").replace(/\s*\(.*?\)\s*/g, " ").trim();
}
function lowerFirst(text) {
  const first = text.split(" ")[0];
  return KEEP_CAPITAL.has(first) ? text : text.charAt(0).toLowerCase() + text.slice(1);
}
function upperFirst(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/* Meal names read like a menu line: "Clams with sweet potato and spinach", "Apples with sunflower seeds". */
export function mealName(slot, labels) {
  const [protein, carb, fat, veg1] = labels.map(plainLabel);
  if (slot === "snack") return upperFirst(`${carb || "Fruit"} with ${lowerFirst(fat || "seeds")}`);
  return upperFirst(`${protein || "Plate"} with ${lowerFirst(carb || "rice")} and ${lowerFirst(veg1 || "greens")}`);
}

const FRACTION_TEXT = { 0.25: "1/4", 0.5: "1/2", 0.75: "3/4", 1.25: "1 1/4", 1.5: "1 1/2", 1.75: "1 3/4", 2: "2" };
/* The amount shown is the amount the calories were counted for: "Halibut, 4 oz cooked x 3/4". */
function amountText(factor, serving) {
  if (factor === 1) return serving;
  if (serving === "1 serving") return `${FRACTION_TEXT[factor]} ${factor > 1 ? "servings" : "serving"}`;
  return `${serving} x ${FRACTION_TEXT[factor]}`;
}

/* shares: this day's meal shares (they add up to 1 across the meals the day has). */
function composeMeal(slot, pools, masterById, rng, dailyTarget, day, recentMeals, share) {
  const useShare = share ?? MEAL_CAL_SHARE[slot] ?? 0.25;
  const proteinId = slot === "snack" ? null : pickFrom(pools.protein, rng);
  const carbId = pickFrom(carbPoolFor(slot, pools, masterById), rng);
  const fatId = pickFrom(fatPoolFor(slot, pools, masterById), rng);
  const veg1 = slot === "snack" ? null : pickFrom(pools.vegetables, rng);
  const veg2 = slot === "snack" ? null : pickFrom(pools.vegetables, rng, new Set([veg1]));
  const flavorId = slot !== "snack" && pools.flavor.length ? pickFrom(pools.flavor, rng) : null;

  const main = [proteinId, carbId, fatId, veg1, veg2].filter(Boolean);
  const ids = [...main, flavorId].filter(Boolean);
  const labels = [proteinId, carbId, fatId, veg1].map((id) => masterById[id]?.label || "");

  // Size the plate to this meal's share of the daily estimate: main foods in quarter servings, herbs and spices as listed.
  const flavorCals = flavorId ? getMacroNutrition(masterById[flavorId]).calories : 0;
  const mainCals = main.reduce((sum, id) => sum + getMacroNutrition(masterById[id]).calories, 0) || 1;
  const wanted = Math.max(0, dailyTarget * useShare - flavorCals);
  const factor = Math.max(0.5, Math.min(2, Math.round((wanted / mainCals) * 4) / 4));

  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  const logItems = [];
  const ingredients = [];

  for (const id of ids) {
    const item = masterById[id];
    if (!item) continue;
    const nut = getMacroNutrition(item);
    const f = id === flavorId ? 1 : factor;
    const scaled = scaleNutrition(nut, f);
    calories += scaled.calories;
    protein += scaled.protein;
    carbs += scaled.carbs;
    fat += scaled.fat;
    ingredients.push(`${item.label}, ${amountText(f, nut.serving)}`);
    logItems.push({
      foodId: id,
      name: item.label,
      serving: amountText(f, nut.serving),
      calories: scaled.calories,
      protein: scaled.protein,
      carbs: scaled.carbs,
      fat: scaled.fat,
      tags: item.tags || [],
    });
  }

  const name = mealName(slot, labels);
  const mealId = `composed_${slot}_d${day}_${hashSeed(ids.join("-"))}`;

  if (recentMeals.includes(mealId)) {
    return composeMeal(slot, pools, masterById, rng, dailyTarget, day, recentMeals, share);
  }

  const steps =
    slot === "snack"
      ? ["Slice or portion the fruit.", "Add the seeds, avocado or other fat for staying power.", "Enjoy."]
      : [
          "Cook the protein with a little of your cooking fat.",
          "Prepare the starch and the vegetables.",
          "Plate together and season with the herbs or spices listed.",
        ];

  return {
    id: mealId,
    name,
    slot,
    ingredientIds: ids,
    ingredients,
    steps,
    calories: Math.round(calories),
    protein: Math.round(protein * 10) / 10,
    carbs: Math.round(carbs * 10) / 10,
    fat: Math.round(fat * 10) / 10,
    macrosApproximate: true,
    weekTags: [1, 2, 3, 4, 5],
    isComposed: true,
    logItems: [
      {
        name,
        serving: "1 meal",
        calories: Math.round(calories),
        protein: Math.round(protein * 10) / 10,
        carbs: Math.round(carbs * 10) / 10,
        fat: Math.round(fat * 10) / 10,
        tags: [],
      },
      ...logItems,
    ],
  };
}

export function buildFallbackMeal(slot, allowedIds, masterById, rng, week) {
  const pools = buildPools(allowedIds, masterById);
  return composeMeal(slot, pools, masterById, rng, 2000, week, [], MEAL_CAL_SHARE[slot]);
}

export function generateMealPlan(profile, _mealsData, masterList, options = {}) {
  const allowedArr = getAllowedEatIds(profile, masterList);
  const masterById = Object.fromEntries((masterList.eat || []).map((e) => [e.id, e]));
  const pools = buildPools(allowedArr, masterById);
  const seed = options.seed || hashSeed(JSON.stringify(allowedArr.sort()) + (profile.startDate || ""));
  const rng = mulberry32(seed);
  const dailyTarget = profile.calorieTarget || 2000;
  const recent = [];
  const days = [];

  for (let day = 1; day <= 30; day++) {
    const week = day <= 7 ? 1 : day <= 14 ? 2 : day <= 21 ? 3 : day <= 28 ? 4 : 5;
    const meals = {};
    const slotsToday = SLOT_ORDER.filter((slot) => !(slot === "snack" && day % 2 === 0));
    const shareTotal = slotsToday.reduce((sum, slot) => sum + MEAL_CAL_SHARE[slot], 0);
    for (const slot of SLOT_ORDER) {
      if (!slotsToday.includes(slot)) {
        meals[slot] = null;
        continue;
      }
      const meal = composeMeal(slot, pools, masterById, rng, dailyTarget, day, recent, MEAL_CAL_SHARE[slot] / shareTotal);
      recent.push(meal.id);
      if (recent.length > 12) recent.shift();
      meals[slot] = meal;
    }
    days.push({
      day,
      week,
      themeNote: THEME_NOTES[week] || THEME_NOTES[4],
      meals,
    });
  }
  return { version: PLAN_VERSION, seed, generatedAt: new Date().toISOString(), days };
}

export const CURRENT_PLAN_VERSION = PLAN_VERSION;

export function getDayFromPlan(plan, dayNum) {
  return plan?.days?.find((d) => d.day === dayNum) || null;
}

export function shuffleMealInPlan(plan, dayNum, slot, profile, _mealsData, masterList) {
  const day = getDayFromPlan(plan, dayNum);
  if (!day) return plan;
  const allowedArr = getAllowedEatIds(profile, masterList);
  const masterById = Object.fromEntries((masterList.eat || []).map((e) => [e.id, e]));
  const pools = buildPools(allowedArr, masterById);
  const rng = mulberry32(hashSeed(`${plan.seed}-${dayNum}-${slot}-${Date.now()}`));
  const dailyTarget = profile.calorieTarget || 2000;
  const present = Object.keys(day.meals).filter((k) => day.meals[k] || k === slot);
  const total = present.reduce((sum, k) => sum + MEAL_CAL_SHARE[k], 0);
  day.meals[slot] = composeMeal(slot, pools, masterById, rng, dailyTarget, dayNum, [], MEAL_CAL_SHARE[slot] / total);
  return { ...plan, days: plan.days.map((d) => (d.day === dayNum ? day : d)) };
}

export function mealLogEntries(meal) {
  if (!meal) return [];
  return [
    {
      id: meal.id,
      name: meal.name,
      serving: "1 meal",
      calories: meal.calories || 0,
      protein: meal.protein || 0,
      carbs: meal.carbs || 0,
      fat: meal.fat || 0,
      tags: [],
      packaged: false,
    },
  ];
}
