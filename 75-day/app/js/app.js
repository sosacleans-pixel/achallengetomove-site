import { runGate } from "./access-ui.js";
import * as ACCESS from "./access.js";
import {
  loadState,
  saveState,
  exportStateJson,
  createState,
  processDayLocks,
  confirmRestart,
  switchToAllIn,
  toggleTask,
  addWater,
  logWorkout,
  updateReading,
  updateCheckin,
  setPhotoRef,
  setRecoveryDone,
  updateSettings,
  updateAdaptive,
  setWeatherException,
  ensureDay,
  updateJourney,
  setStartDate,
  markDayClosed,
  honestyRestart,
  graceDaysLeft,
  canSafetyOnGraceDay,
  applySafetyToGraceDay,
  acknowledgeGraceDay,
  setDay0Photo,
  updateDay0,
  startKeepGoing,
  defaultAdaptive,
  resetAllLocalData,
  photoIdsInState,
  clearPhotoRefs,
  restartPatternCheck,
  setSafetyDay,
  canLateSafetyDay,
  applyLateSafetyDay,
  safetyDaysInWeek,
  updateSleep,
  switchToAdaptive,
  resetState as resetProgressState,
} from "./storage.js";
import {
  activeWorkDate,
  programDayNumber,
  isDateEditable,
  formatShortDate,
  dateKey,
  getClockNow,
  addDays,
} from "./dates.js";
import {
  taskListForMode,
  taskCompletion,
  dayFullyComplete,
  dayCompletionRatio,
  weekConsistency,
  currentStreak,
  defaultWaterTarget,
  dayHasWeatherException,
  isWorkoutDay,
  safetyTasksFor,
  waterBoundsMl,
  defaultWaterMl,
} from "./tasks.js";
import { t, rich, getLang, setLang } from "./i18n.js";
import { flags } from "./flags.js";
import {
  loadReadiness,
  readinessDone,
  readinessFlags,
  saveReadiness,
  markReadinessSeen,
  allInBlocked,
  QUESTION_IDS,
} from "./readiness.js";
import { SUGGESTED_WORKOUTS, SEVEN_MIN_APP_URL, workoutOptionsHtml, findWorkout } from "./workouts.js";
import {
  compressImage,
  savePhotoThumb,
  getPhotoThumb,
  deletePhotoThumb,
  deletePhotoThumbs,
  deleteAllPhotos,
} from "./photos.js";
import { programIntro, dailyRules, PREP_ITEMS, KEEP_GOING_HABITS, MILESTONE_DAYS } from "./rules.js";
import {
  programDayIndex,
  isProgramActive,
  isPrepDay,
  pendingMilestone,
  shouldShowWeeklyRecap,
  weekRecapStats,
  computeProgramStats,
  dateForProgramDay,
  dayClosed,
} from "./program.js";
import { renderCompletionCard } from "./completion-card.js";

let state = loadState();
let draftMode = null;
let safetyOpen = false;
let restRequested = false;

function esc(x) {
  return String(x ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
// Spanish legal text is wrapped so screen readers use the right voice.
const inLang = (html) => (getLang() === "es" ? `<span lang="es">${html}</span>` : html);
const E = (key, vars) => inLang(esc(t(key, vars)));
const R = (key, vars) => inLang(rich(key, vars));

/** A small choice box (no animation) used for the keep or delete photos question. */
function askChoice(message, choices) {
  return new Promise((resolve) => {
    const wrap = document.createElement("div");
    wrap.className = "modal-wrap";
    wrap.innerHTML = `<div class="modal card" role="dialog" aria-modal="true" aria-labelledby="modal-msg"><p id="modal-msg">${esc(message)}</p><div class="modal-actions">${choices
      .map((c, i) => `<button type="button" class="btn ${c.primary ? "btn-primary" : "btn-secondary"}" data-choice="${i}">${esc(c.label)}</button>`)
      .join("")}</div></div>`;
    document.body.appendChild(wrap);
    wrap.addEventListener("click", (e) => {
      const b = e.target.closest("[data-choice]");
      if (!b) return;
      wrap.remove();
      resolve(Number(b.dataset.choice));
    });
    wrap.querySelector("button")?.focus();
  });
}

function langButton() {
  const b = $("#lang-toggle");
  if (b) b.textContent = t("lang_btn");
}

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function commit(next, { skipLocks = false } = {}) {
  state = skipLocks ? next : processDayLocks(next);
  saveState(state);
  syncBranding();
  render();
}

function syncBranding() {
  const mode = state?.mode || "all-in";
  const prefix = mode === "adaptive" ? "75-adaptive" : "75-all-in";
  const title = mode === "adaptive" ? "75 Adaptive" : "75 All-In";
  const icon = $("#app-header-icon");
  const fav = $("#app-favicon");
  const apple = $("#app-apple-icon");
  const ht = $("#app-header-title");
  if (icon) icon.src = `./icons/${prefix}-192.png?v=aligned75`;
  if (fav) fav.href = `./icons/${prefix}.svg?v=aligned75`;
  if (apple) apple.href = `./icons/${prefix}-180.png?v=aligned75`;
  if (ht) ht.textContent = title;
  document.documentElement.classList.toggle("mode-adaptive", mode === "adaptive");
  const tc = document.querySelector('meta[name="theme-color"]');
  if (tc) tc.setAttribute("content", mode === "adaptive" ? "#0B2422" : "#0D0D0D");
}

function toast(msg) {
  const host = $("#toast-host");
  if (!host) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

function routeParts() {
  const raw = location.hash.replace(/^#\/?/, "");
  const parts = raw.split("/").filter(Boolean);
  return { view: parts[0] || "", sub: parts[1] || "" };
}

function navigate(path) {
  const hash = path.startsWith("#") ? path : `#/${path}`;
  if (location.hash !== hash) location.hash = hash;
  else render();
}

function workKey() {
  return activeWorkDate();
}

function waterIncrementMl() {
  return state?.settings?.units === "imperial" ? 237 : 250;
}

function formatWater(ml) {
  if (state?.settings?.units === "imperial") {
    return `${Math.round(ml / 29.5735)} oz`;
  }
  return `${Math.round(ml)} ml`;
}

function hideNav() {
  $("#bottom-nav")?.classList.add("hidden");
}

function showNav() {
  const nav = $("#bottom-nav");
  if (!nav) return;
  nav.classList.remove("hidden");
  const view = routeParts().view;
  const items = [
    ["today", "Today"],
    ["workout", "Workout"],
    ["water", "Water"],
    ["progress", "Progress"],
    ["settings", "Settings"],
  ];
  if (state?.mode === "all-in") items.splice(2, 0, ["photos", "Photos"]);
  nav.innerHTML = items
    .map(
      ([id, label]) =>
        `<a href="#/${id}" class="${view === id ? "is-active" : ""}" ${view === id ? 'aria-current="page"' : ""}>${label}</a>`
    )
    .join("");
}

function onboardingDone() {
  return !!state?.journey?.onboardingComplete;
}

function renderReadiness() {
  const a = loadReadiness()?.answers || {};
  const qs = QUESTION_IDS.map(
    (id) => `<fieldset class="field ready-q" id="ready-${id}">
      <legend>${E(id)}</legend>
      <div class="chip-row">
        <label class="chip"><input type="radio" name="${id}" value="yes" ${a[id] === true ? "checked" : ""}> ${E("yes")}</label>
        <label class="chip"><input type="radio" name="${id}" value="no" ${a[id] === false ? "checked" : ""}> ${E("no")}</label>
      </div>
    </fieldset>`
  ).join("");
  return `
    <h1 class="page-title">${E("ready_title")}</h1>
    <p>${E("ready_lead")}</p>
    <form class="card" id="ready-form">
      ${qs}
      <p class="notice" id="ready-err" role="alert" hidden>${E("ready_need_all")}</p>
      <button type="submit" class="btn btn-primary btn-block">${E("ready_btn")}</button>
    </form>
    <p class="muted small">${E("same_meaning")}</p>`;
}

function bindReadiness() {
  $("#ready-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const answers = {};
    for (const id of QUESTION_IDS) {
      const v = fd.get(id);
      if (v !== "yes" && v !== "no") {
        const err = $("#ready-err");
        if (err) err.hidden = false;
        $(`#ready-${id}`)?.scrollIntoView?.({ block: "center" });
        return;
      }
      answers[id] = v === "yes";
    }
    saveReadiness(answers, getLang());
    // New water default rules depend on the answers, so refresh an existing state's target if needed.
    if (state && answers.q4 && !state.settings?.waterTargetUserSet) {
      saveState({ ...state, settings: { ...state.settings, waterTargetMl: null } });
    }
    if (routeParts().view === "readiness") location.hash = "#/readiness-result";
    render();
  });
}

function readinessMessages(flags) {
  const out = [];
  if (flags.q7) out.push(["r_q7", "ready-ed"]);
  if (flags.medical) out.push(["r_med", "ready-med"]);
  else if (!flags.q7) out.push(["r_allno", "ready-ok"]);
  if (flags.q4) out.push(["r_q4", "ready-q4"]);
  if (flags.q6) out.push(["r_q6", "ready-q6"]);
  if (flags.q8) out.push(["r_q8", "ready-q8"]);
  if (flags.q10) out.push(["r_q10", "ready-q10"]);
  return out;
}

function renderReadinessResult() {
  const flags = readinessFlags();
  const msgs = readinessMessages(flags)
    .map(([k, id]) => `<div class="notice" id="${id}"><p>${R(k)}</p></div>`)
    .join("");
  return `
    <h1 class="page-title">${E("ready_result_title")}</h1>
    <div class="card" id="ready-result">${msgs}</div>
    <button type="button" class="btn btn-primary btn-block" id="ready-continue">${E("ready_continue")}</button>
    <a class="btn btn-secondary btn-block" href="#/readiness" id="ready-edit">${E("ready_edit")}</a>
    <p class="muted small">${E("same_meaning")}</p>`;
}

function bindReadinessResult() {
  $("#ready-continue")?.addEventListener("click", () => {
    markReadinessSeen();
    navigate(state ? "today" : "picker");
  });
}

function renderAllInBlocked() {
  const hasState = !!state;
  return `
    <h1 class="page-title">${E("allin_blocked_title")}</h1>
    <div class="card" id="allin-blocked">
      <div class="notice"><p>${R("r_q7")}</p></div>
      <button type="button" class="btn btn-primary btn-block" id="blocked-adaptive">${E("switch_adaptive")}</button>
      ${hasState ? "" : `<button type="button" class="btn btn-secondary btn-block" id="blocked-back">${E("back")}</button>`}
    </div>
    <p class="muted small">${E("same_meaning")}</p>`;
}

function bindAllInBlocked() {
  $("#blocked-adaptive")?.addEventListener("click", () => navigate("setup-adaptive"));
  $("#blocked-back")?.addEventListener("click", () => navigate("picker"));
}

function render() {
  const main = $("#app-main");
  if (!main) return;

  state = loadState();
  if (state) state = processDayLocks(state);
  if (state) saveState(state);
  langButton();

  const rview = routeParts().view;

  // The readiness questions come first, after the Health and safety acknowledgement and before any track.
  if (!readinessDone() || rview === "readiness") {
    hideNav();
    main.innerHTML = renderReadiness();
    bindReadiness();
    return;
  }
  if (!loadReadiness()?.seen) {
    hideNav();
    main.innerHTML = renderReadinessResult();
    bindReadinessResult();
    return;
  }

  if (rview === "setup-adaptive" && !(state && state.mode === "adaptive" && onboardingDone())) {
    hideNav();
    main.innerHTML = renderAdaptiveSetup();
    bindAdaptiveSetup();
    return;
  }

  if (rview === "all-in-blocked" || (state?.mode === "all-in" && allInBlocked())) {
    hideNav();
    main.innerHTML = renderAllInBlocked();
    bindAllInBlocked();
    return;
  }

  if (state?.pendingRestart) {
    hideNav();
    main.innerHTML = renderRestart();
    bindRestart();
    return;
  }

  if (!state) {
    hideNav();
    if (routeParts().view === "setup-adaptive") {
      main.innerHTML = renderAdaptiveSetup();
      bindAdaptiveSetup();
      return;
    }
    main.innerHTML = renderPicker();
    bindPicker();
    return;
  }

  const { view, sub } = routeParts();

  if (!onboardingDone()) {
    hideNav();
    if (view === "setup-adaptive" || (draftMode === "adaptive" && !state)) {
      main.innerHTML = renderAdaptiveSetup();
      bindAdaptiveSetup();
      return;
    }
    const step = view.startsWith("onboarding") ? sub || state.journey.onboardingStep : state.journey.onboardingStep;
    switch (step || "intro") {
      case "intro":
        main.innerHTML = renderOnboardingIntro();
        bindOnboardingIntro();
        break;
      case "rules":
        main.innerHTML = renderOnboardingRules();
        bindOnboardingRules();
        break;
      case "commitment":
        main.innerHTML = renderOnboardingCommitment();
        bindOnboardingCommitment();
        break;
      case "start":
        main.innerHTML = renderOnboardingStart();
        bindOnboardingStart();
        break;
      case "day0":
        main.innerHTML = renderOnboardingDay0();
        bindOnboardingDay0();
        break;
      default:
        navigate("onboarding/intro");
    }
    return;
  }

  if (state.journey?.keepGoing?.active && view === "keep-going") {
    showNav();
    main.innerHTML = renderKeepGoing();
    bindKeepGoing();
    return;
  }

  if (view === "finish" || (programDayIndex(state.startDate, workKey()) >= 75 && dayClosed(state, dateForProgramDay(state.startDate, 75)) && !state.journey.finishSeen)) {
    hideNav();
    main.innerHTML = renderFinish();
    bindFinish();
    return;
  }

  if (view === "whats-next") {
    hideNav();
    main.innerHTML = renderWhatsNext();
    bindWhatsNext();
    return;
  }

  if (view === "milestone") {
    hideNav();
    main.innerHTML = renderMilestone();
    bindMilestone();
    return;
  }

  if (view === "weekly-recap") {
    hideNav();
    main.innerHTML = renderWeeklyRecap();
    bindWeeklyRecap();
    return;
  }

  if (view === "day-complete") {
    hideNav();
    main.innerHTML = renderDayComplete();
    bindDayComplete();
    return;
  }

  if (view === "honesty") {
    hideNav();
    main.innerHTML = renderHonesty();
    bindHonesty();
    return;
  }

  if (isPrepDay(state)) {
    hideNav();
    main.innerHTML = renderPrep();
    bindPrep();
    return;
  }

  showNav();

  switch (view) {
    case "picker":
      main.innerHTML = renderPicker();
      bindPicker();
      hideNav();
      break;
    case "setup-adaptive":
      main.innerHTML = renderAdaptiveSetup();
      bindAdaptiveSetup();
      hideNav();
      break;
    case "today":
      main.innerHTML = renderToday();
      bindToday();
      maybePromptDayClose();
      break;
    case "workout":
      main.innerHTML = renderWorkout();
      bindWorkout();
      break;
    case "water":
      main.innerHTML = renderWater();
      bindWater();
      break;
    case "reading":
      main.innerHTML = renderReading();
      bindReading();
      break;
    case "photos":
      main.innerHTML = renderPhotos();
      bindPhotos();
      break;
    case "progress":
      main.innerHTML = renderProgress();
      break;
    case "settings":
      main.innerHTML = renderSettings();
      bindSettings();
      break;
    default:
      navigate("today");
  }
}

function maybePromptDayClose() {
  const key = workKey();
  if (!isProgramActive(state)) return;
  if (dayClosed(state, key)) return;
  if (!dayFullyComplete(state, key)) return;
  if (routeParts().view !== "today") return;
  navigate("day-complete");
}

function safetyBlock(key) {
  const day = state.days?.[key] || {};
  const tasks = taskListForMode(state.mode);
  const active = safetyTasksFor(day);
  const many = safetyDaysInWeek(state, key) > 3;
  const editable = isDateEditable(key);
  const status = active.length ? `<p class="notice" id="sd-active">${E("sd_active")}</p>` : "";
  const manyNote = many && !safetyOpen ? `<p class="notice" id="sd-many">${E("sd_many")}</p>` : "";
  const sheet = safetyOpen
    ? `<div class="card safety-sheet" id="safety-sheet">
        <h2>${E("sd_btn")}</h2>
        <p>${E("sd_sheet")}</p>
        <fieldset class="field"><legend>${E("sd_tasks")}</legend>
          ${tasks.map((tk) => `<label class="field prep-item"><input type="checkbox" data-sd-task="${tk.id}" ${active.includes(tk.id) ? "checked" : ""}> ${esc(tk.label)}</label>`).join("")}
        </fieldset>
        ${many ? `<p class="notice" id="sd-many">${E("sd_many")}</p>` : ""}
        <p class="notice" id="sd-err" role="alert" hidden>${E("sd_pick")}</p>
        <button type="button" class="btn btn-primary btn-block" id="sd-save">${E("sd_save")}</button>
        ${active.length ? `<button type="button" class="btn btn-secondary btn-block" id="sd-undo">${E("sd_undo")}</button>` : ""}
        <button type="button" class="btn btn-secondary btn-block" id="sd-close">${E("sd_cancel")}</button>
      </div>`
    : "";
  return `${status}${manyNote}<button type="button" class="btn btn-secondary btn-block" id="sd-open" ${!editable ? "disabled" : ""}>${E("sd_btn")}</button>${sheet}`;
}

function bindSafety() {
  const key = workKey();
  $("#sd-open")?.addEventListener("click", () => {
    safetyOpen = true;
    render();
  });
  $("#sd-close")?.addEventListener("click", () => {
    safetyOpen = false;
    render();
  });
  $("#sd-save")?.addEventListener("click", () => {
    const ids = $$("[data-sd-task]")
      .filter((c) => c.checked)
      .map((c) => c.dataset.sdTask);
    if (!ids.length) {
      const err = $("#sd-err");
      if (err) err.hidden = false;
      return;
    }
    safetyOpen = false;
    commit(setSafetyDay(state, key, ids));
  });
  $("#sd-undo")?.addEventListener("click", () => {
    safetyOpen = false;
    commit(setSafetyDay(state, key, []));
  });
}

function renderPicker() {
  const flags = readinessFlags();
  const blocked = allInBlocked();
  const allIn = blocked
    ? `<button type="button" class="mode-card is-blocked" data-mode="all-in" id="mode-all-in" aria-describedby="allin-note">
        <img src="./icons/75-all-in-192.png?v=aligned75" alt="" width="64" height="64">
        <h2>75 All-In</h2>
        <p class="muted" id="allin-note">${E("allin_blocked_card")}</p>
      </button>`
    : `<button type="button" class="mode-card" data-mode="all-in" id="mode-all-in" aria-describedby="allin-note">
        <img src="./icons/75-all-in-192.png?v=aligned75" alt="" width="64" height="64">
        <h2>75 All-In</h2>
        <p class="muted small">${E("allin_tagline")}</p>
        <p class="muted" id="allin-note">${E(flags.graceDays ? "allin_desc_grace" : "allin_desc")}</p>
        ${flags.medical ? `<p class="muted small"><strong>${E("allin_not_suggested")}</strong></p>` : ""}
      </button>`;
  const adaptive = `<button type="button" class="mode-card is-suggested" data-mode="adaptive" id="mode-adaptive">
        <img src="./icons/75-adaptive-192.png?v=aligned75" alt="" width="64" height="64">
        <h2>75 Adaptive <span class="suggested-tag">${E("suggested")}</span></h2>
        <p class="muted">${E("adaptive_desc")}</p>
      </button>`;
  return `
    <h1 class="page-title">${E("picker_title")}</h1>
    <p class="muted">${E("picker_sub")}</p>
    <div class="mode-grid" id="mode-picker">
      ${adaptive}
      ${allIn}
    </div>
    <p class="muted small"><a href="#/readiness" id="picker-readiness">${E("ready_edit")}</a></p>`;
}

function bindPicker() {
  $$("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.mode;
      draftMode = mode;
      if (mode === "adaptive") navigate("setup-adaptive");
      else if (allInBlocked()) navigate("all-in-blocked");
      else {
        commit(createState("all-in"), { skipLocks: true });
        navigate("onboarding/intro");
      }
    });
  });
}

function renderAdaptiveSetup() {
  const ad = defaultAdaptive();
  return `
    <h1 class="page-title">75 Adaptive setup</h1>
    <p class="muted">Default: 45-minute workouts daily with one active-recovery day per week. Mostly whole foods; one flexible meal weekly; alcohol only at social occasions.</p>
    <form class="card" id="adaptive-form">
      <fieldset class="field">
        <legend>Workout days per week (6 + 1 recovery is default)</legend>
        <div class="chip-row">
          ${[3, 4, 5, 6, 7]
            .map((n) => `<label class="chip"><input type="radio" name="wpw" value="${n}" ${n === ad.workoutDaysPerWeek ? "checked" : ""}> ${n}</label>`)
            .join("")}
        </div>
      </fieldset>
      <fieldset class="field">
        <legend>Minutes per workout</legend>
        <div class="chip-row">
          ${[20, 30, 45]
            .map((n) => `<label class="chip"><input type="radio" name="mins" value="${n}" ${n === ad.workoutMinutes ? "checked" : ""}> ${n}</label>`)
            .join("")}
        </div>
      </fieldset>
      <fieldset class="field">
        <legend>Fitness level</legend>
        <select name="level">
          <option value="beginner">Beginner</option>
          <option value="moderate" selected>Moderate</option>
          <option value="advanced">Advanced</option>
        </select>
      </fieldset>
      <label class="field"><input type="checkbox" name="rest" checked> Weekly active-recovery day (Sundays)</label>
      <button type="submit" class="btn btn-primary btn-block">Continue</button>
    </form>`;
}

function bindAdaptiveSetup() {
  $("#adaptive-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const s = createState("adaptive");
    s.adaptive = {
      workoutDaysPerWeek: Number(fd.get("wpw") || 6),
      workoutMinutes: Number(fd.get("mins") || 45),
      fitnessLevel: fd.get("level") || "moderate",
      weeklyRestDay: !!fd.get("rest"),
      flexibleMealsUsed: {},
    };
    if (state && state.mode === "all-in") {
      // Switching from 75 All-In: keep the attempt history, best streak and settings.
      commit(switchToAdaptive(state, s.adaptive), { skipLocks: true });
    } else {
      commit(s, { skipLocks: true });
    }
    navigate("onboarding/intro");
  });
}

function renderOnboardingIntro() {
  const intro = programIntro(state.mode);
  return `
    <h1 class="page-title">${intro.title}</h1>
    <div class="card"><p>${intro.body}</p></div>
    <button type="button" class="btn btn-primary btn-block" id="ob-next">See daily rules</button>`;
}

function bindOnboardingIntro() {
  $("#ob-next")?.addEventListener("click", () => {
    commit(updateJourney(state, { onboardingStep: "rules" }), { skipLocks: true });
    navigate("onboarding/rules");
  });
}

function renderOnboardingRules() {
  const rules = dailyRules(state.mode);
  const flags = readinessFlags();
  const safe = state.mode === "all-in" ? `<div class="notice safe-block" id="safe-allin"><p>${E("safe_allin")}</p></div>` : "";
  const alcohol = state.mode === "all-in" || flags.q8 ? `<p class="notice" id="alcohol-note">${E("alcohol_rule_note")}</p>` : "";
  const nutrition = `<p class="notice" id="nutrition-caution">${R(state.mode === "all-in" ? "nutrition_caution" : "nutrition_caution_adaptive")}</p>`;
  return `
    <h1 class="page-title">Daily rules</h1>
    ${safe}
    <p class="muted">Your daily tasks for each program day.</p>
    <ol class="rules-list">${rules.map((r) => `<li>${r}</li>`).join("")}</ol>
    ${alcohol}
    ${nutrition}
    <p class="notice" id="water-stop-rules">${E("water_stop")}</p>
    <button type="button" class="btn btn-primary btn-block" id="ob-rules-next">Continue</button>`;
}

function bindOnboardingRules() {
  $("#ob-rules-next")?.addEventListener("click", () => {
    commit(updateJourney(state, { onboardingStep: "commitment" }), { skipLocks: true });
    navigate("onboarding/commitment");
  });
}

function renderOnboardingCommitment() {
  const safe = state.mode === "all-in" ? `<div class="notice safe-block" id="safe-allin-commit"><p>${E("safe_allin")}</p></div>` : "";
  return `
    <h1 class="page-title">Your daily tasks</h1>
    ${safe}
    <p class="muted">Read your daily tasks once more. You can open Settings at any time to see them again.</p>
    <div class="card commitment-card" id="commitment-step">
      <ul class="rules-list compact">${dailyRules(state.mode).map((r) => `<li>${r}</li>`).join("")}</ul>
      <label class="field">My why (optional, shown on Today)
        <input type="text" id="my-why" maxlength="120" placeholder="I'm doing this because…" value="${esc(state.journey?.myWhy || "")}">
      </label>
      <p class="muted small">Stays on this device. It is never printed on your share card.</p>
      <button type="button" class="btn btn-primary btn-block" id="commit-btn">I understand, continue</button>
    </div>`;
}

function bindOnboardingCommitment() {
  $("#commit-btn")?.addEventListener("click", () => {
    const why = $("#my-why")?.value?.trim() || "";
    commit(
      updateJourney(state, {
        onboardingStep: "start",
        myWhy: why,
        committedAt: getClockNow().toISOString(),
      }),
      { skipLocks: true }
    );
    navigate("onboarding/start");
  });
}

function renderOnboardingStart() {
  const today = dateKey(getClockNow());
  const tomorrow = addDays(today, 1);
  return `
    <h1 class="page-title">Start date</h1>
    <p class="muted">Starting tomorrow gives you time to prepare (recommended).</p>
    <div class="card">
      <button type="button" class="btn btn-primary btn-block" data-start="${tomorrow}" id="start-tomorrow">Start tomorrow (${formatShortDate(tomorrow)}), recommended</button>
      <button type="button" class="btn btn-secondary btn-block" data-start="${today}" id="start-today">Start today (${formatShortDate(today)})</button>
    </div>`;
}

function bindOnboardingStart() {
  $$("[data-start]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const start = btn.dataset.start;
      let next = setStartDate(state, start);
      next = updateJourney(next, { onboardingStep: "day0" });
      commit(next, { skipLocks: true });
      navigate("onboarding/day0");
    });
  });
}

function renderOnboardingDay0() {
  const d0 = state.journey?.day0 || {};
  return `
    <h1 class="page-title">Your starting point (Day 1)</h1>
    <p class="muted">${E("day0_note")}</p>
    <form class="card" id="day0-form">
      <div class="photo-row">
        ${["front", "side", "back"]
          .map(
            (a) => `<label class="field">Photo: ${a} (optional)
          <input type="file" accept="image/*" capture="environment" data-angle="${a}" class="day0-photo">
          <span class="muted" id="d0-${a}">${d0.photos?.[a] ? "Saved" : "Not yet"}</span></label>`
          )
          .join("")}
      </div>
      <details class="field" id="body-measurements">
        <summary>Add body measurements (optional)</summary>
        <label class="field">Weight (optional)<input name="weight" type="number" step="0.1" value="${d0.weight ?? ""}"></label>
        <label class="field">Waist (optional, in/cm)<input name="waist" type="number" step="0.1" value="${d0.waist ?? ""}"></label>
      </details>
      <label class="field">Energy (1 to 10)<input name="energy" type="number" min="1" max="10" required value="${d0.energy ?? ""}"></label>
      <label class="field">Mood (1 to 10)<input name="mood" type="number" min="1" max="10" required value="${d0.mood ?? ""}"></label>
      <button type="submit" class="btn btn-primary btn-block">Save and continue</button>
    </form>`;
}

function bindOnboardingDay0() {
  $$(".day0-photo").forEach((input) => {
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) return;
      const angle = input.dataset.angle;
      const blob = await compressImage(file);
      const id = `day0-${angle}-${Date.now()}`;
      const prev = state.journey?.day0?.photos?.[angle];
      await savePhotoThumb(id, blob);
      if (prev) await deletePhotoThumb(prev);
      commit(setDay0Photo(state, angle, id), { skipLocks: true });
      const el = $(`#d0-${angle}`);
      if (el) el.textContent = "Saved on device";
    });
  });
  $("#day0-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    let next = updateDay0(state, {
      weight: fd.get("weight") ? Number(fd.get("weight")) : null,
      waist: fd.get("waist") ? Number(fd.get("waist")) : null,
      energy: Number(fd.get("energy")),
      mood: Number(fd.get("mood")),
    });
    next = updateJourney(next, { onboardingStep: "done", onboardingComplete: true });
    commit(next, { skipLocks: true });
    if (isPrepDay(next)) navigate("prep");
    else navigate("today");
  });
}

function renderPrep() {
  const prep = state.journey?.prepChecklist || {};
  return `
    <h1 class="page-title">Prep day</h1>
    <p class="muted">Day 1 begins ${formatShortDate(state.startDate)}. Use today to get ready.</p>
    <div class="card" id="prep-checklist">
      ${PREP_ITEMS.map(
        (item) => `<label class="field prep-item"><input type="checkbox" data-prep="${item.id}" ${prep[item.id] ? "checked" : ""}> ${item.label}</label>`
      ).join("")}
    </div>
    <button type="button" class="btn btn-primary btn-block" id="prep-done">I'm ready</button>`;
}

function bindPrep() {
  $$("[data-prep]").forEach((cb) => {
    cb.addEventListener("change", () => {
      const prep = { ...(state.journey.prepChecklist || {}) };
      prep[cb.dataset.prep] = cb.checked;
      commit(updateJourney(state, { prepChecklist: prep }), { skipLocks: true });
    });
  });
  $("#prep-done")?.addEventListener("click", () => navigate("today"));
}

/** After a grace day is used: the plain facts (Attorney text), a way to turn it into a Safety day if that is what it was, and "Got it". No countdown, no pressure. */
function graceNoticeHtml() {
  if (!flags.graceDays || state.mode !== "all-in") return "";
  const k = Object.keys(state.days || {}).filter((x) => state.days[x]?.graceDay && !state.days[x].graceAck).sort().pop();
  if (!k) return "";
  const late = canSafetyOnGraceDay(state, k);
  return `<div class="notice" id="grace-notice" data-day="${k}"><p>${E("grace_used", { grace_left: graceDaysLeft(state) })}</p>
    ${late ? `<p>${E("late_safety_q")}</p><button type="button" class="btn btn-secondary btn-block" id="grace-safety">${E("late_safety_btn")}</button>` : ""}
    <button type="button" class="btn btn-secondary btn-block" id="grace-ok">${E("grace_ok")}</button></div>`;
}

function renderToday() {
  const key = workKey();
  const dayNum = programDayIndex(state.startDate, key);
  const tasks = taskListForMode(state.mode);
  const target = defaultWaterTarget(state);
  const day = state.days?.[key] || {};
  const editable = isDateEditable(key);
  const streak = currentStreak(state, key);
  const weekPct = state.mode === "adaptive" ? weekConsistency(state, key) : null;
  const why = state.journey?.myWhy;

  const tiles = tasks
    .map((tk) => {
      const done = taskCompletion(state, key, tk.id);
      const extra =
        tk.id === "nutrition" && state.mode === "all-in"
          ? `<p class="muted small">Recommended: <a href="/whole-food-plan/">30-Day Whole Food Plan</a></p>`
          : tk.id === "nutrition" && state.mode === "adaptive"
            ? `<p class="muted small">Mostly whole foods · 1 flexible meal/week</p>`
            : "";
      const viaSafety = safetyTasksFor(day).includes(tk.id) ? `<p class="muted small">${E("sd_btn")}</p>` : "";
      return `<button type="button" class="task-tile ${done ? "done" : ""}" data-task="${tk.id}" ${!editable ? "disabled" : ""}>
        <span class="check" aria-hidden="true"></span>
        <span><span class="task-tile-label">${esc(tk.label)}</span>${extra}${viaSafety}</span>
      </button>`;
    })
    .join("");

  const closeBtn =
    dayFullyComplete(state, key) && !dayClosed(state, key)
      ? `<button type="button" class="btn btn-primary btn-block" id="close-day">Finish Day ${dayNum}</button>`
      : "";

  const waterLine = target
    ? `<p class="muted">${formatWater(day.waterMl || 0)} / ${formatWater(target)}</p>
      <div class="water-bar"><div class="water-bar-fill" style="width:${Math.min(100, ((day.waterMl || 0) / target) * 100)}%"></div></div>`
    : `<p class="muted">${formatWater(day.waterMl || 0)}</p><p class="notice" id="water-set-needed">${E("water_set_needed")}</p>`;

  return `
    <h1 class="page-title">Day ${dayNum} of 75</h1>
    ${why ? `<p class="why-banner">"${esc(why)}"</p>` : ""}
    <p class="muted">${formatShortDate(key)} · Attempt ${state.attemptNumber || 1}</p>
    ${graceNoticeHtml()}
    <div class="stat-row">
      <span class="stat-pill">Streak: ${streak}</span>
      ${state.bestStreak ? `<span class="stat-pill">Best: ${state.bestStreak}</span>` : ""}
    </div>
    ${state.mode === "adaptive" ? `<p class="muted">Weekly consistency: <strong>${weekPct}%</strong></p>` : ""}
    <div class="card">
      <h2>Checklist</h2>
      <div class="task-tiles" id="task-tiles">${tiles}</div>
      ${closeBtn}
      <p class="muted small" id="nutrition-caution-today">${R(state.mode === "all-in" ? "nutrition_caution" : "nutrition_caution_adaptive")}</p>
    </div>
    <div class="card">
      <h2>Water</h2>
      ${waterLine}
      <button type="button" class="btn btn-secondary btn-small" id="water-quick" ${!editable ? "disabled" : ""}>+ ${state.settings?.units === "imperial" ? "8 oz" : "250 ml"}</button>
      <p class="muted small">${E("water_stop")}</p>
    </div>
    <div class="card" id="safety-card">${safetyBlock(key)}</div>`;
}

function bindToday() {
  const key = workKey();
  $("#task-tiles")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-task]");
    if (!btn || btn.disabled) return;
    const id = btn.dataset.task;
    if (id === "workouts" || id === "movement") return navigate("workout");
    if (id === "water") return navigate("water");
    if (id === "reading" || id === "checkin") return navigate("reading");
    commit(toggleTask(state, key, id));
  });
  $("#water-quick")?.addEventListener("click", () => commit(addWater(state, key, waterIncrementMl())));
  $("#grace-ok")?.addEventListener("click", (e) => { const k = e.target.closest("#grace-notice")?.dataset.day; if (k) commit(acknowledgeGraceDay(state, k), { skipLocks: true }); });
  $("#grace-safety")?.addEventListener("click", (e) => { const k = e.target.closest("#grace-notice")?.dataset.day; if (k) commit(applySafetyToGraceDay(state, k), { skipLocks: true }); });
  $("#close-day")?.addEventListener("click", () => navigate("day-complete"));
  bindSafety();
}

function renderDayComplete() {
  const key = workKey();
  const day = state.days?.[key] || {};
  const dayNum = programDayIndex(state.startDate, key);
  const pct = Math.round(dayCompletionRatio(state, key) * 100);
  return `
    <div class="card card-celebrate" id="day-complete-screen">
      <h1 class="page-title">Day ${dayNum} complete</h1>
      <p>You showed up. ${
        day.safetyDay
          ? "Safety day logged. Your day counts and your streak is kept."
          : state.mode === "adaptive"
            ? `Today: ${pct}% of tasks.`
            : "Every box checked."
      }</p>
      <button type="button" class="btn btn-primary btn-block" id="day-complete-continue">${state.mode === "all-in" ? "Continue" : "Onward"}</button>
    </div>`;
}

function bindDayComplete() {
  $("#day-complete-continue")?.addEventListener("click", () => {
    if (state.mode === "all-in") navigate("honesty");
    else finishDayAdaptive();
  });
}

function finishDayAdaptive() {
  const key = workKey();
  const dayNum = programDayIndex(state.startDate, key);
  let next = markDayClosed(state, key, { honesty: true });
  commit(next);
  afterDayClosed(dayNum);
}

function renderHonesty() {
  return `
    <div class="card" id="honesty-screen">
      <h1 class="page-title">Daily check</h1>
      <p>${E("honesty_q")}</p>
      <p class="muted small">${E("honesty_note")}</p>
      <button type="button" class="btn btn-primary btn-block" id="honesty-yes">${E("honesty_yes")}</button>
      <button type="button" class="btn btn-secondary btn-block" id="honesty-no">${E("honesty_no")}</button>
    </div>`;
}

function bindHonesty() {
  const key = workKey();
  $("#honesty-yes")?.addEventListener("click", () => {
    let next = markDayClosed(state, key, { honesty: true });
    const dayNum = programDayIndex(state.startDate, key);
    commit(next);
    afterDayClosed(dayNum);
  });
  $("#honesty-no")?.addEventListener("click", () => {
    commit(honestyRestart(state, key));
  });
}

function afterDayClosed(dayNum) {
  const ms = pendingMilestone(state, dayNum);
  if (ms) {
    commit(updateJourney(state, { pendingMilestone: ms }), { skipLocks: true });
    navigate("milestone");
    return;
  }
  if (shouldShowWeeklyRecap(state, dayNum)) {
    navigate("weekly-recap");
    return;
  }
  if (dayNum >= 75) navigate("finish");
  else navigate("today");
}

function renderMilestone() {
  const ms = state.journey?.pendingMilestone || pendingMilestone(state, programDayIndex(state.startDate, workKey()));
  const day = ms?.day || 7;
  return `
    <div class="card card-celebrate" id="milestone-screen">
      <h1 class="page-title">${ms?.title || "Milestone"}</h1>
      <p>Day ${day}: keep building.</p>
      <button type="button" class="btn btn-primary btn-block" id="milestone-ok">Continue</button>
    </div>`;
}

function bindMilestone() {
  $("#milestone-ok")?.addEventListener("click", () => {
    const ms = state.journey?.pendingMilestone;
    const day = ms?.day;
    const seen = [...(state.journey.milestonesSeen || [])];
    if (day && !seen.includes(day)) seen.push(day);
    let next = updateJourney(state, { milestonesSeen: seen, pendingMilestone: null });
    commit(next, { skipLocks: true });
    if (day && shouldShowWeeklyRecap(state, day)) navigate("weekly-recap");
    else if (day >= 75) navigate("finish");
    else navigate("today");
  });
}

function renderWeeklyRecap() {
  const dayNum = programDayIndex(state.startDate, workKey());
  const stats = weekRecapStats(state, dayNum);
  return `
    <div class="card" id="weekly-recap">
      <h1 class="page-title">Week recap</h1>
      <p>Days ${stats.fromDay} to ${stats.toDay}</p>
      <ul class="recap-list">
        <li>Tasks completed: <strong>${stats.taskPct}%</strong></li>
        <li>Workouts: <strong>${stats.workouts}</strong> (${stats.minutes} min)</li>
        <li>Water daily avg: <strong>${formatWater(stats.waterAvgMl)}</strong></li>
        <li>Pages read: <strong>${stats.pages}</strong></li>
      </ul>
      <button type="button" class="btn btn-primary btn-block" id="recap-ok">Keep going</button>
    </div>`;
}

function bindWeeklyRecap() {
  $("#recap-ok")?.addEventListener("click", () => {
    const dayNum = programDayIndex(state.startDate, workKey());
    const id = `week-${dayNum}`;
    const seen = [...(state.journey.weeklyRecapsSeen || [])];
    if (!seen.includes(id)) seen.push(id);
    commit(updateJourney(state, { weeklyRecapsSeen: seen }), { skipLocks: true });
    navigate("today");
  });
}

function renderWorkout() {
  const key = workKey();
  const day = ensureDay(state, key);
  const editable = isDateEditable(key);
  const list = (day.workouts || [])
    .map((w) => `<li>${esc(w.type || "Workout")} · ${esc(w.minutes)} min · ${w.outdoor ? "outdoors" : "indoors"}${w.easy ? " · easy" : ""}</li>`)
    .join("");

  const weatherBlock =
    state.mode === "all-in"
      ? `<p class="muted" id="outdoor-rule">${E("outdoor_rule")}</p>
      <div class="weather-toggle">
        <label>
          <input type="checkbox" id="weather-exception" ${day.weatherException ? "checked" : ""} ${!editable ? "disabled" : ""}>
          <span><strong>${E("outdoor_toggle_head")}</strong>${E("outdoor_toggle_body")}</span>
        </label>
      </div>
      <p class="muted small" id="heat-cold">${E("heatcold")}</p>`
      : "";

  const recovery =
    state.mode === "adaptive" && !isWorkoutDay(state, key)
      ? `<label class="field"><input type="checkbox" id="recovery-done" ${day.recovery?.done ? "checked" : ""}> Active recovery (walk or stretching) done</label>`
      : "";

  return `
    <h1 class="page-title">Workout log</h1>
    ${weatherBlock}
    <ul class="workout-list">${list || "<li class='muted'>No workouts logged yet.</li>"}</ul>
    ${recovery}
    <form class="card" id="workout-form">
      <label class="field"><span>Suggested</span><select name="preset" id="workout-preset">${workoutOptionsHtml()}</select></label>
      <label class="field"><span>Type</span><input name="type" id="workout-type" required></label>
      <label class="field"><span>Minutes</span><input name="minutes" type="number" min="5" max="180" value="45" required></label>
      <label class="field"><input type="checkbox" name="outdoor" id="workout-outdoor"> Outdoors</label>
      <label class="field"><input type="checkbox" name="easy" id="workout-easy"> Easy session (a walk, mobility or stretching)</label>
      <button type="submit" class="btn btn-primary btn-block" ${!editable ? "disabled" : ""}>Log workout</button>
    </form>
    <div class="card" id="safety-card">${safetyBlock(key)}</div>
    <p class="muted"><a href="${SEVEN_MIN_APP_URL}" target="_blank" rel="noopener">22-Day / 7-Minute Workout Challenge</a> app</p>`;
}

function bindWorkout() {
  const key = workKey();
  $("#weather-exception")?.addEventListener("change", (e) => commit(setWeatherException(state, key, e.target.checked)));
  $("#recovery-done")?.addEventListener("change", (e) => commit(setRecoveryDone(state, key, e.target.checked)));
  const preset = $("#workout-preset");
  const applyPreset = () => {
    const w = findWorkout(preset?.value);
    if (!w) return;
    if ($("#workout-type")) $("#workout-type").value = w.label;
    const mins = $("input[name=minutes]");
    if (mins) mins.value = w.minutes;
    if ($("#workout-outdoor")) $("#workout-outdoor").checked = w.outdoor;
    if ($("#workout-easy")) $("#workout-easy").checked = !!w.easy;
  };
  preset?.addEventListener("change", applyPreset);
  applyPreset();
  bindSafety();
  $("#workout-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    commit(
      logWorkout(state, key, {
        type: fd.get("type"),
        minutes: Number(fd.get("minutes")),
        outdoor: !!fd.get("outdoor"),
        easy: !!fd.get("easy"),
        loggedAt: getClockNow().getTime(),
      })
    );
    toast("Workout logged");
  });
}

function renderWater() {
  const key = workKey();
  const day = ensureDay(state, key);
  const target = defaultWaterTarget(state);
  const label = state.settings?.units === "imperial" ? "+8 oz" : "+250 ml";
  const done = !!day.tasks?.water;
  const body = target
    ? `<p><strong>${formatWater(day.waterMl || 0)}</strong> of ${formatWater(target)}</p>
      <div class="water-bar"><div class="water-bar-fill" style="width:${Math.min(100, ((day.waterMl || 0) / target) * 100)}%"></div></div>`
    : `<p><strong>${formatWater(day.waterMl || 0)}</strong></p>
      <p class="notice" id="water-set-needed">${E("water_set_needed")} <a href="#/settings">Settings</a></p>
      <button type="button" class="btn btn-secondary btn-block" id="water-manual">${done ? "Unmark today's water" : "Mark today's water as done"}</button>`;
  return `
    <h1 class="page-title">Water</h1>
    <div class="card">
      <p class="muted small">${E("water_rule")}</p>
      ${body}
      <button type="button" class="btn btn-primary" id="water-add">${label}</button>
      <button type="button" class="btn btn-secondary" id="water-reset">Reset today</button>
    </div>
    <div class="notice" id="water-stop">
      <p>${E("water_stop")}</p>
    </div>`;
}

function bindWater() {
  const key = workKey();
  $("#water-add")?.addEventListener("click", () => commit(addWater(state, key, waterIncrementMl())));
  $("#water-manual")?.addEventListener("click", () => commit(toggleTask(state, key, "water")));
  $("#water-reset")?.addEventListener("click", () => {
    const next = { ...state, days: { ...state.days } };
    const day = ensureDay(next, key);
    next.days[key] = { ...day, waterMl: 0 };
    commit(next);
  });
}

function renderReading() {
  const key = workKey();
  const day = ensureDay(state, key);
  const r = day.reading || {};
  const c = day.checkin || {};
  const sleep =
    state.mode === "all-in"
      ? `<label class="field">Sleep last night, in hours (optional)<input type="number" name="sleep" min="0" max="24" step="0.5" value="${day.sleepHours ?? ""}"></label>
      <p class="muted small" id="sleep-note">Sleep: aim for 7 or more hours. It is a target we track. It never restarts you.</p>`
      : "";
  return `
    <h1 class="page-title">Reading &amp; check-in</h1>
    <form class="card" id="reading-form">
      <label class="field">Book or topic<input name="title" value="${esc(r.title || "")}"></label>
      <label class="field">Minutes${state.mode === "all-in" ? " (15 for the day)" : ""}<input type="number" name="minutes" min="0" value="${r.minutes || ""}"></label>
      <label class="field">Pages (optional)<input type="number" name="pages" min="0" value="${r.pages || ""}"></label>
      <h2>Check-in</h2>
      <label class="field">Energy (1 to 5)<input type="number" name="energy" min="1" max="5" value="${c.energy ?? ""}"></label>
      <label class="field">Mood (1 to 5)<input type="number" name="mood" min="1" max="5" value="${c.mood ?? ""}"></label>
      <label class="field">Note<textarea name="note" rows="2">${esc(c.note || "")}</textarea></label>
      ${sleep}
      <button type="submit" class="btn btn-primary btn-block">Save</button>
    </form>`;
}

function bindReading() {
  const key = workKey();
  $("#reading-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const num = (v) => (v === "" || v == null ? null : Number(v));
    let next = updateReading(state, key, {
      title: fd.get("title"),
      pages: Number(fd.get("pages") || 0),
      minutes: Number(fd.get("minutes") || 0),
    });
    next = updateCheckin(next, key, {
      energy: num(fd.get("energy")),
      mood: num(fd.get("mood")),
      note: fd.get("note"),
    });
    if (state.mode === "all-in") next = updateSleep(next, key, num(fd.get("sleep")));
    commit(next);
    toast("Saved");
  });
}

function renderPhotos() {
  return `
    <h1 class="page-title">Progress photos</h1>
    <p class="muted" id="photos-note">${E("photos_note")}</p>
    <label class="btn btn-primary btn-block">
      Take or choose photo (optional)
      <input type="file" accept="image/*" capture="environment" id="photo-input" hidden>
    </label>
    <div id="photo-timeline" class="card muted">Loading…</div>`;
}

async function bindPhotos() {
  const key = workKey();
  $("#photo-input")?.addEventListener("change", async () => {
    const file = $("#photo-input").files?.[0];
    if (!file) return;
    const blob = await compressImage(file);
    const id = `${key}-${Date.now()}`;
    const prev = state.days?.[key]?.photoThumbId;
    await savePhotoThumb(id, blob);
    if (prev) await deletePhotoThumb(prev);
    commit(setPhotoRef(state, key, id));
    showTimeline();
  });
  showTimeline();
}

async function showTimeline() {
  const host = $("#photo-timeline");
  if (!host || !state) return;
  const entries = Object.entries(state.days || {}).filter(([, d]) => d.photoThumbId);
  const earlier = (state.attempts || []).flatMap((a, i) => (a.photoIds || []).map((id) => [i + 1, id]));
  if (!entries.length && !earlier.length) {
    host.textContent = "No photos yet.";
    return;
  }
  host.innerHTML = "";
  for (const [k, d] of entries.sort((a, b) => a[0].localeCompare(b[0]))) {
    const blob = await getPhotoThumb(d.photoThumbId);
    if (!blob) continue;
    const url = URL.createObjectURL(blob);
    const fig = document.createElement("figure");
    fig.innerHTML = `<img src="${url}" alt="${formatShortDate(k)}" style="max-width:100%;border-radius:8px"><figcaption class="muted">${formatShortDate(k)}</figcaption>`;
    host.appendChild(fig);
  }
  if (earlier.length) {
    const h = document.createElement("h2");
    h.textContent = "Earlier attempts";
    host.appendChild(h);
    for (const [n, id] of earlier) {
      const blob = await getPhotoThumb(id);
      if (!blob) continue;
      const url = URL.createObjectURL(blob);
      const fig = document.createElement("figure");
      fig.innerHTML = `<img src="${url}" alt="Photo from attempt ${n}" style="max-width:100%;border-radius:8px"><figcaption class="muted">Attempt ${n}</figcaption>`;
      host.appendChild(fig);
    }
  }
}

function renderProgress() {
  const key = workKey();
  const cur = programDayIndex(state.startDate, key);
  const dots = [];
  for (let i = 1; i <= 75; i++) {
    const dk = dateForProgramDay(state.startDate, i);
    const ratio = dayCompletionRatio(state, dk);
    let cls = "progress-dot";
    if (ratio >= 1 && dayClosed(state, dk)) cls += " done";
    else if (ratio > 0) cls += " partial";
    const day = state.days?.[dk];
    if (day && dayHasWeatherException(day)) cls += " weather";
    dots.push(`<div class="${cls}" id="grid-day-${i}" title="Day ${i}">${i <= cur ? i : ""}</div>`);
  }
  return `
    <h1 class="page-title">75-day grid</h1>
    ${state.mode === "all-in" ? `<p class="muted">${E("indoor_swap_legend")}</p>` : ""}
    <div class="progress-grid" id="progress-grid">${dots.join("")}</div>`;
}

/** Accurate recap (Attorney Q7): "You finished all 75 days (3 with grace days)", never "75 perfect days". Real counts of grace and Safety days; only when grace days are on. */
function finishDaysLine(stats) {
  if (!stats.reportDayCounts || stats.daysComplete < 75) return "";
  const parts = [];
  if (stats.graceDays) parts.push(t(stats.graceDays === 1 ? "finish_with_grace_one" : "finish_with_grace_many", { n: stats.graceDays }));
  if (stats.safetyDays) parts.push(t(stats.safetyDays === 1 ? "finish_with_safety_one" : "finish_with_safety_many", { n: stats.safetyDays }));
  return `<p id="finish-days-line">${E("finish_all_days", { extra: parts.length ? ` (${parts.join(", ")})` : "" })}</p>`;
}

function renderFinish() {
  const stats = computeProgramStats(state);
  const d0 = state.journey?.day0 || {};
  return `
    <h1 class="page-title">Day 75 finish</h1>
    <div class="card" id="finish-summary">
      <h2>Your 75 days</h2>
      <ul class="recap-list">
        <li>Workouts: ${stats.workouts} (${stats.minutes} min)</li>
        <li>Pages: ${stats.pages}</li>
        <li>Water logged: ${formatWater(stats.waterTotal)}</li>
        <li>Best streak: ${stats.bestStreak}</li>
        <li>Attempts: ${stats.attempts + 1} (current #${stats.attemptNumber})</li>
      </ul>
      ${finishDaysLine(stats)}
      <p class="muted small" id="results-line">${E("results_line")}</p>
    </div>
    <div class="card" id="finish-compare">
      <h2>${E("day1_day75_title")}</h2>
      <div class="compare-row" id="compare-photos">Loading photos…</div>
    </div>
    <form class="card" id="finish-rating">
      <h2>Re-rate yourself</h2>
      <label class="field">Energy (1 to 10)<input name="energy" type="number" min="1" max="10" value="${d0.finishEnergy ?? ""}"></label>
      <label class="field">Mood (1 to 10)<input name="mood" type="number" min="1" max="10" value="${d0.finishMood ?? ""}"></label>
      <h2>Share card (optional)</h2>
      <label class="field">${E("share_name")}<input type="text" name="card-name" id="card-name" maxlength="40" autocomplete="off" value=""></label>
      <label class="field"><input type="checkbox" name="include-photo" id="include-photo-card"> ${E("share_photo")}</label>
      <label class="field"><input type="checkbox" name="show-attempt" id="show-attempt-card" checked> ${E("share_attempt")}</label>
      <p class="notice" id="share-warning">${E("share_warning")}</p>
      <button type="submit" class="btn btn-primary btn-block">Generate completion card</button>
    </form>
    <canvas id="completion-canvas" class="hidden" width="1080" height="1350"></canvas>
    <div id="card-download-wrap" class="hidden">
      <p class="notice" id="share-warning-download">${E("share_warning")}</p>
      <a id="card-download" class="btn btn-secondary btn-block" download="75-complete.png">Download card</a>
    </div>
    <button type="button" class="btn btn-primary btn-block" id="finish-whats-next">What&apos;s next?</button>`;
}

async function bindFinish() {
  const row = $("#compare-photos");
  if (row) {
    row.innerHTML = "";
    const frontId = state.journey?.day0?.photos?.front;
    const lastDay = dateForProgramDay(state.startDate, 75);
    const afterId = state.days?.[lastDay]?.photoThumbId;
    const addImg = async (label, id) => {
      const div = document.createElement("div");
      div.className = "compare-cell";
      if (!id) {
        div.innerHTML = `<p class="muted">${label}<br>No photo</p>`;
        return div;
      }
      const blob = await getPhotoThumb(id);
      const url = blob ? URL.createObjectURL(blob) : "";
      div.innerHTML = `<p>${label}</p>${url ? `<img src="${url}" alt="${label}">` : ""}`;
      return div;
    };
    row.appendChild(await addImg(t("day1"), frontId));
    row.appendChild(await addImg(t("day75"), afterId));
  }

  $("#finish-rating")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    let photoBlob = null;
    if (fd.get("include-photo")) {
      const lastDay = dateForProgramDay(state.startDate, 75);
      const id = state.days?.[lastDay]?.photoThumbId;
      if (id) photoBlob = await getPhotoThumb(id);
    }
    const stats = computeProgramStats(state);
    const blob = await renderCompletionCard({
      name: String(fd.get("card-name") || ""),
      mode: state.mode,
      stats,
      includePhotoBlob: photoBlob,
      showAttempt: !!fd.get("show-attempt"),
    });
    const url = URL.createObjectURL(blob);
    const link = $("#card-download");
    if (link) {
      link.href = url;
      $("#card-download-wrap")?.classList.remove("hidden");
    }
    // The photo needs a new tick for every card.
    const photoTick = $("#include-photo-card");
    if (photoTick) photoTick.checked = false;
    // Save quietly. A full re-render here would hide the download link and clear the form.
    state = updateDay0(state, { finishEnergy: Number(fd.get("energy")), finishMood: Number(fd.get("mood")) });
    saveState(state);
    toast("Card ready");
  });

  $("#finish-whats-next")?.addEventListener("click", () => {
    commit(updateJourney(state, { finishSeen: true }), { skipLocks: true });
    navigate("whats-next");
  });
}

function renderWhatsNext() {
  const blocked = allInBlocked();
  const allIn = blocked
    ? ""
    : `<button type="button" class="btn btn-secondary btn-block" id="opt-all-in">Switch to 75 All-In (starts Day 1)</button>${
        readinessFlags().medical ? `<p class="muted small">${E("allin_not_suggested")}</p>` : ""
      }`;
  return `
    <h1 class="page-title">What&apos;s next?</h1>
    <div class="card">
      <button type="button" class="btn btn-primary btn-block" id="opt-keep-going">30-day Keep Going phase (extra daily habits)</button>
      ${allIn}
      <button type="button" class="btn btn-secondary btn-block" id="opt-restart">Start the 75 again</button>
    </div>`;
}

function bindWhatsNext() {
  $("#opt-keep-going")?.addEventListener("click", () => {
    commit(startKeepGoing(state), { skipLocks: true });
    navigate("keep-going");
  });
  $("#opt-all-in")?.addEventListener("click", () => {
    if (allInBlocked()) return;
    if (confirm("Start 75 All-In at Day 1?")) {
      commit(switchToAllIn(state), { skipLocks: true });
      navigate("onboarding/intro");
    }
  });
  $("#opt-restart")?.addEventListener("click", async () => {
    if (!confirm(t("reset_confirm"))) return;
    await eraseProgress();
    navigate("picker");
    render();
  });
}

/** Erase this app's progress and every photo (the progress is gone, so the photos would be orphaned). */
async function eraseProgress() {
  resetProgressState();
  await deleteAllPhotos();
  state = null;
}

function renderKeepGoing() {
  const habits = KEEP_GOING_HABITS;
  const today = dateKey(getClockNow());
  const done = state.journey.keepGoing?.days?.[today] || {};
  return `
    <h1 class="page-title">Keep Going</h1>
    <p class="muted">Optional 30-day add-on habits.</p>
    <div class="task-tiles">
      ${habits
        .map(
          (h) => `<button type="button" class="task-tile ${done[h.id] ? "done" : ""}" data-habit="${h.id}">
        <span class="check"></span><span class="task-tile-label">${h.label}</span></button>`
        )
        .join("")}
    </div>`;
}

function bindKeepGoing() {
  $$("[data-habit]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.habit;
      const today = dateKey(getClockNow());
      const kg = state.journey.keepGoing || {};
      const days = { ...(kg.days || {}) };
      const day = { ...(days[today] || {}) };
      day[id] = !day[id];
      days[today] = day;
      commit(updateJourney(state, { keepGoing: { ...kg, days } }), { skipLocks: true });
    });
  });
}

function renderSettings() {
  const s = state.settings || {};
  const imperial = s.units === "imperial";
  const flags = readinessFlags();
  const b = waterBoundsMl(state, flags.q4);
  const unitLabel = imperial ? "oz" : "L";
  const val = s.waterTargetMl ? (imperial ? Math.round(s.waterTargetMl / 29.5735) : Math.round(s.waterTargetMl / 100) / 10) : "";
  const min = imperial ? Math.round(b.min / 29.5735) : b.min / 1000;
  const max = imperial ? Math.round(b.max / 29.5735) : b.max / 1000;
  return `
    <h1 class="page-title">Settings</h1>
    <form class="card" id="settings-form">
      <label class="field">Units<select name="units">
        <option value="imperial" ${imperial ? "selected" : ""}>oz</option>
        <option value="metric" ${!imperial ? "selected" : ""}>L / ml</option>
      </select></label>
      <label class="field">Water target (${unitLabel})<input name="water" id="water-target" type="number" min="${min}" max="${max}" step="${imperial ? 1 : 0.1}" value="${val}"></label>
      <p class="muted small" id="water-settings-note">${E("water_settings_note")}</p>
      <label class="field">Reminder (note only)<input name="reminder" type="time" value="${s.reminderTime || "07:00"}"></label>
      <button type="submit" class="btn btn-primary btn-block">Save</button>
    </form>
    <div class="card" id="safety-info">
      <h2>${E("safe_title")}</h2>
      ${state.mode === "all-in" ? `<p>${E("safe_allin")}</p>` : ""}
      <p>${R(state.mode === "all-in" ? "nutrition_caution" : "nutrition_caution_adaptive")}</p>
      <p>${E("water_stop")}</p>
      <p class="muted small" id="results-line-settings">${E("results_line")}</p>
    </div>
    ${accessCard()}
    <a class="btn btn-secondary btn-block" href="#/readiness" id="edit-readiness">${E("ready_edit")}</a>
    <button type="button" class="btn btn-secondary btn-block" id="export-json">Export JSON</button>
    <button type="button" class="btn btn-secondary btn-block" id="delete-photos">${E("delete_photos")}</button>
    ${state.mode === "adaptive" && !allInBlocked() ? `<button type="button" class="btn btn-secondary btn-block" id="switch-all-in">Switch to 75 All-In</button>` : ""}
    ${state.mode === "all-in" ? `<button type="button" class="btn btn-secondary btn-block" id="switch-adaptive">${E("switch_adaptive")}</button>` : ""}
    <button type="button" class="btn btn-secondary btn-block" id="reset-app">Reset all data</button>
    <p class="muted small">${E("same_meaning")}</p>`;
}

function bindSettings() {
  // Changing units saves right away, so the water target is shown and checked in the new unit.
  $("#settings-form select[name=units]")?.addEventListener("change", (e) => {
    commit(updateSettings(state, { units: e.target.value }));
  });
  $("#settings-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const units = fd.get("units");
    const raw = fd.get("water");
    const patch = { units, reminderTime: fd.get("reminder") };
    if (raw !== "" && raw != null) {
      const asMl = units === "imperial" ? Number(raw) * 29.5735 : Number(raw) * 1000;
      const b = waterBoundsMl({ settings: { units } }, readinessFlags().q4);
      const clamped = Math.min(b.max, Math.max(b.min, Math.round(asMl)));
      patch.waterTargetMl = clamped;
      patch.waterTargetUserSet = true;
      if (clamped !== Math.round(asMl)) toast("Water target adjusted to the allowed range");
    }
    commit(updateSettings(state, patch));
  });
  $("#acc-signout")?.addEventListener("click", () => {
    ACCESS.signOut();
    location.hash = "";
    location.reload();
  });
  $("#export-json")?.addEventListener("click", () => {
    if (!confirm(t("export_confirm"))) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([exportStateJson()], { type: "application/json" }));
    a.download = "seventy-five-export.json";
    a.click();
  });
  $("#delete-photos")?.addEventListener("click", async () => {
    if (!confirm(t("delete_photos_confirm"))) return;
    await deleteAllPhotos();
    commit(clearPhotoRefs(state), { skipLocks: true });
    toast(t("delete_photos"));
  });
  $("#switch-all-in")?.addEventListener("click", () => {
    if (allInBlocked()) return;
    if (confirm("Switch to All-In at Day 1?")) {
      commit(switchToAllIn(state), { skipLocks: true });
      navigate("onboarding/intro");
    }
  });
  $("#switch-adaptive")?.addEventListener("click", () => navigate("setup-adaptive"));
  $("#reset-app")?.addEventListener("click", async () => {
    if (!confirm(t("reset_confirm"))) return;
    // Everything this app keeps on this device: progress, readiness answers, language, the health
    // acknowledgement, and every photo in the photo database.
    await deleteAllPhotos();
    resetAllLocalData();
    state = null;
    location.hash = "#/picker";
    location.reload();
  });
}

function renderRestart() {
  const p = state.pendingRestart;
  const n = p?.daysReached || 0;
  const late = canLateSafetyDay(state);
  if (restRequested) {
    return `
      <div class="card restart-panel" id="restart-rest">
        <h1 class="page-title">${E("restart_rest")}</h1>
        <p>${E("restart_rest_note")}</p>
        <button type="button" class="btn btn-primary btn-block" id="confirm-restart">${E("restart_begin")}</button>
        <button type="button" class="btn btn-secondary btn-block" id="restart-adaptive">${E("restart_switch")}</button>
      </div>`;
  }
  return `
    <div class="card restart-panel" id="restart-screen">
      <h1 class="page-title">${E("restart_title")}</h1>
      <p>${E(flags.graceDays ? "restart_body_grace" : "restart_body", { n, best: state.bestStreak || 0 })}</p>
      <p class="muted">Attempt ${state.attemptNumber || 1} ended at Day ${n}. Best streak: ${state.bestStreak || 0}.</p>
      ${late ? `<div class="notice" id="late-safety-block"><p>${E("late_safety_q")}</p><button type="button" class="btn btn-primary btn-block" id="late-safety">${E("late_safety_btn")}</button></div>` : ""}
      ${restartPatternCheck(state) ? `<div class="notice" id="restart-pattern"><p>${R("restart_pattern")}</p></div>` : ""}
      <button type="button" class="btn ${late ? "btn-secondary" : "btn-primary"} btn-block" id="confirm-restart">${E("restart_begin")}</button>
      <button type="button" class="btn btn-secondary btn-block" id="restart-adaptive">${E("restart_switch")}</button>
      <button type="button" class="btn btn-secondary btn-block" id="restart-rest">${E("restart_rest")}</button>
      <p class="muted small">${E("same_meaning")}</p>
    </div>`;
}

function bindRestart() {
  $("#late-safety")?.addEventListener("click", () => {
    restRequested = false;
    commit(applyLateSafetyDay(state));
    navigate("today");
  });
  $("#restart-rest")?.addEventListener("click", () => {
    restRequested = true;
    render();
  });
  $("#restart-adaptive")?.addEventListener("click", () => navigate("setup-adaptive"));
  $("#confirm-restart")?.addEventListener("click", async () => {
    let next = state;
    const attemptIds = photoIdsInState(state, { dayZero: false });
    const allIds = photoIdsInState(state, { dayZero: true });
    if (allIds.length) {
      const pick = await askChoice(t("restart_photo_q"), [
        { label: t("keep"), primary: true },
        { label: t("delete") },
      ]);
      if (pick === 1) {
        await deletePhotoThumbs(allIds);
        next = clearPhotoRefs(next);
      } else if (attemptIds.length) {
        // Keep: the photos from this attempt stay on this device and are listed under "Earlier attempts".
        const attempts = [...(next.attempts || [])];
        const last = attempts.length - 1;
        if (last >= 0) attempts[last] = { ...attempts[last], photoIds: attemptIds };
        next = { ...next, attempts };
      }
    }
    restRequested = false;
    commit(confirmRestart(next));
    navigate("today");
  });
}

let gateView = null;

function loadHealthAck() {
  // With sales on, the acknowledgement comes after sign-in (sales.js loads it itself when sales are off).
  if (window.ACTM_HEALTH_ACK || document.querySelector("script[data-ack-loader]")) return;
  const sc = document.createElement("script");
  sc.src = "../../js/health-ack.js";
  sc.setAttribute("data-app", "75-day");
  sc.setAttribute("data-ack-loader", "1");
  document.body.appendChild(sc);
}

function exportForGate() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([exportStateJson()], { type: "application/json" }));
  a.download = "seventy-five-export.json";
  a.click();
}

async function deleteForGate() {
  if (!confirm(t("reset_confirm"))) return;
  await deleteAllPhotos();
  resetAllLocalData();
  location.hash = "";
  location.reload();
}

function accessCard() {
  if (!ACCESS.salesOn()) return "";
  const c = ACCESS.readCache();
  const until = c?.access_end ? `<p>${E("acc_settings_until", { end: ACCESS.fullDate(c.access_end, getLang()) })}</p>` : "";
  return `<div class="card" id="access-card"><h2>${E("acc_settings_title")}</h2>${until}<p class="muted small">${E("acc_settings_note")}</p><button type="button" class="btn btn-secondary" id="acc-signout">${E("acc_signout")}</button></div>`;
}

function init() {
  if (state) {
    state = processDayLocks(state);
    saveState(state);
    syncBranding();
  }
  window.addEventListener("hashchange", render);
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(() => {});
  }
  if (!location.hash) location.hash = state ? "#/today" : "#/picker";
  render();
}

function boot() {
  $("#lang-toggle")?.addEventListener("click", () => {
    setLang(getLang() === "es" ? "en" : "es");
    langButton();
    if (gateView) gateView();
    else render();
  });
  if (!ACCESS.salesOn()) {
    init();
    return;
  }
  // Sales on: sign-in and the paid-access check come first. Then the Health and safety acknowledgement, then the
  // readiness questions, then the track picker (render() already puts the readiness screen before any track).
  langButton();
  runGate({
    main: $("#app-main"),
    hideNav,
    setView: (fn) => { gateView = fn; },
    exportData: exportForGate,
    deleteData: deleteForGate,
  }).then(() => {
    gateView = null;
    loadHealthAck();
    init();
  });
}

boot();
