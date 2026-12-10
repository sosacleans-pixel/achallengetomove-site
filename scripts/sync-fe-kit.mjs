#!/usr/bin/env node
// Copies the shared Follow-Up Engine kit (fe-kit/) into each app's js/fe/ folder. The adapter in each app is its own file and is never overwritten.
//   node scripts/sync-fe-kit.mjs            copy
//   node scripts/sync-fe-kit.mjs --check    exit 1 if any copy differs (run in tests)
//   node scripts/sync-fe-kit.mjs --to <dir> copy into one other folder (used for the Foundations site, a separate repo)
import fs from "node:fs"; import path from "node:path";
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const kit = path.join(root, "fe-kit");
const files = fs.readdirSync(kit).filter((f) => /\.(js|json)$/.test(f) && fs.statSync(path.join(kit, f)).isFile());
const args = process.argv.slice(2), check = args.includes("--check"), toIdx = args.indexOf("--to");
const targets = toIdx >= 0 ? [path.resolve(args[toIdx + 1])] : ["doing-a-5k/app", "5k-to-half-marathon/app", "whole-food-plan/app", "75-day/app"].map((a) => path.join(root, a, "js/fe"));
let bad = 0;
for (const dir of targets) {
  if (!check) fs.mkdirSync(dir, { recursive: true });
  for (const f of files) {
    const src = fs.readFileSync(path.join(kit, f)), dst = path.join(dir, f);
    if (check) { if (!fs.existsSync(dst) || !fs.readFileSync(dst).equals(src)) { console.error("DIFFERS: " + path.relative(root, dst)); bad++; } }
    else fs.writeFileSync(dst, src);
  }
}
if (check) { if (bad) process.exit(1); console.log("fe-kit copies identical (" + targets.length + " apps, " + files.length + " files)"); }
else console.log("copied " + files.length + " files to " + targets.length + " folder(s)");
