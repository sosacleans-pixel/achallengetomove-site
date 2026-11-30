/* Meal plan math: meals are sized to the daily calorie estimate, names read like a menu line. Run: node tests/plan.test.mjs */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generateMealPlan, mealName } from "../js/planGenerator.js";
import { defaultEatSelections } from "../js/masterFood.js";
import { formatDateLong } from "../js/storage.js";

const master = JSON.parse(readFileSync(new URL("../data/master-list.json", import.meta.url)));
for (const target of [1200, 1312, 1500, 1800, 2000, 2400]) {
  const profile = { calorieTarget: target, startDate: "2026-12-01", eatSelections: defaultEatSelections(master) };
  const plan = generateMealPlan(profile, null, master);
  assert.equal(plan.version, 4);
  let sumDev = 0;
  for (const d of plan.days) {
    const total = Object.values(d.meals).filter(Boolean).reduce((a, m) => a + m.calories, 0);
    const dev = Math.abs(total - target) / target;
    assert.ok(dev <= 0.15, `day ${d.day} at ${target}: ${total}`);
    sumDev += dev;
    for (const m of Object.values(d.meals).filter(Boolean)) {
      assert.ok(!/ (Breakfast|Lunch|Dinner|Snack)$/.test(m.name), m.name);
      assert.ok(m.name.includes(" with "), m.name);
    }
  }
  assert.ok(sumDev / 30 <= 0.06, `average deviation at ${target}`);
}
assert.equal(mealName("lunch", ["Clams", "Sweet potato", "Olive oil", "Brussels sprouts"]), "Clams with sweet potato and Brussels sprouts");
assert.equal(mealName("snack", ["", "Apples", "Sunflower seeds", ""]), "Apples with sunflower seeds");
assert.equal(formatDateLong("2026-11-29"), "Sunday, November 29, 2026");
console.log("whole food plan: all checks passed");
