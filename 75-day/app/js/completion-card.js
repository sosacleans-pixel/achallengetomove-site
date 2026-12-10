/** Render a shareable completion card.
    The card is drawn fresh on a canvas, so it carries no photo metadata or location data.
    It never prints "My why", check-ins, notes, weight or waist. The name is a separate optional field. */

import { t } from "./i18n.js";

export async function renderCompletionCard({ name, mode, stats, includePhotoBlob = null, showAttempt = true }) {
  const w = 1080;
  const h = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  try {
    await Promise.all([document.fonts?.load("56px Anton"), document.fonts?.load("28px Lato")]);
  } catch {}

  ctx.fillStyle = "#fff7e8";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#1e1e1e";
  ctx.fillRect(0, 0, w, 12);
  ctx.fillStyle = "#ffc700";
  ctx.fillRect(0, 12, w, 8);

  ctx.fillStyle = "#1e1e1e";
  ctx.font = "bold 56px Anton, Impact, sans-serif";
  ctx.fillText("75 DAYS COMPLETE", 60, 120);
  ctx.font = "32px Lato, sans-serif";
  ctx.fillText("A Challenge to Move", 60, 170);

  ctx.font = "28px Lato, sans-serif";
  const modeLabel = mode === "adaptive" ? "75 Adaptive" : "75 All-In";
  ctx.fillText(modeLabel, 60, 230);
  const cleanName = String(name || "").trim().slice(0, 40);
  if (cleanName) {
    ctx.fillStyle = "#bf3404";
    ctx.fillText(cleanName, 60, 280);
  }

  const lines = [
    `Workouts: ${stats.workouts}`,
    `Training minutes: ${stats.minutes}`,
    `Pages read: ${stats.pages}`,
    `Best streak: ${stats.bestStreak}`,
  ];
  if (showAttempt) lines.push(`Attempt: ${stats.attemptNumber}`);
  // Accurate counts (Attorney Q7): only when grace days are on, and only the ones that were used.
  if (stats.reportDayCounts && stats.graceDays) lines.push(t("card_grace_days_used", { n: stats.graceDays }));
  if (stats.reportDayCounts && stats.safetyDays) lines.push(t("card_safety_days", { n: stats.safetyDays }));
  ctx.fillStyle = "#1e1e1e";
  let y = 360;
  for (const line of lines) {
    ctx.fillText(line, 60, y);
    y += 48;
  }

  if (includePhotoBlob) {
    const bmp = await createImageBitmap(includePhotoBlob);
    const pw = 400;
    const ph = 400;
    // Fill the square without stretching the photo.
    const side = Math.min(bmp.width, bmp.height);
    ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, w - pw - 60, h - ph - 120, pw, ph);
  }

  ctx.fillStyle = "#5e584c";
  ctx.font = "22px Lato, sans-serif";
  ctx.fillText("Coach Salim Heyaime LLC · Not medical advice.", 60, h - 60);

  return new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b), "image/png");
  });
}
