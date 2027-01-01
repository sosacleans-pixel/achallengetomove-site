(function () {
  "use strict";
  var KEY = "actm.todaysWorkout.v1";
  var app = document.getElementById("app");
  var timerId = null;
  var elapsed = 0;

  var PROMO = [
    { name: "Doing a 5K", href: "https://achallengetomove.com/doing-a-5k/" },
    { name: "5K to Half Marathon", href: "https://achallengetomove.com/5k-to-half-marathon/" },
    { name: "75 Adaptive", href: "https://achallengetomove.com/75-adaptive/" },
    { name: "75 All-In", href: "https://achallengetomove.com/75-all-in/" },
    { name: "30-Day Whole Food Plan", href: "https://achallengetomove.com/whole-food-plan/" }
  ];

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; }
  }
  function save(state) {
    localStorage.setItem(KEY, JSON.stringify(state));
  }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function yesterdayKey() {
    var d = new Date();
    d.setDate(d.getDate() - 1);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function blank() {
    return {
      profile: null,
      cycleDay: 0,
      cycleRound: 0,
      streak: 0,
      lastDone: "",
      doneDates: [],
      session: null
    };
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function promoHtml() {
    return '<section class="card promo"><h2>More from Coach Salim</h2><p class="muted">Paid programs, if you want a longer plan.</p><ul>' +
      PROMO.map(function (p) { return '<li><a href="' + p.href + '">' + esc(p.name) + "</a></li>"; }).join("") +
      '</ul></section>';
  }
  function disclaimer() {
    return '<p class="disclaimer">General fitness information for healthy adults 18 and older. Not medical advice. Coach Salim Heyaime LLC. Stop if something hurts, and check with a qualified professional before you start.</p>';
  }
  function header(title, sub) {
    return '<header class="hero"><div class="brand"><img src="./icons/icon.svg" width="52" height="52" alt=""><div><h1>' + esc(title) + '</h1><p class="muted">' + esc(sub) + "</p></div></div></header>";
  }

  var draft = { goal: "", experience: "", equipment: "", minutes: 0 };

  function renderOnboard(step) {
    var html = header("Today's Workout", "A set program that progresses as you go.");
    if (step === 1) {
      html += '<section class="card"><h2>What is your goal?</h2>' +
        choice("goal", "everyday", "Everyday fitness") +
        choice("goal", "strength", "Build strength") +
        choice("goal", "stamina", "Build stamina") +
        '<button class="btn btn-primary" data-next="2">Continue</button></section>';
    } else if (step === 2) {
      html += '<section class="card"><h2>How much training have you done?</h2>' +
        choice("experience", "new", "New to training") +
        choice("experience", "some", "Some experience") +
        choice("experience", "regular", "Training regularly") +
        '<button class="btn btn-primary" data-next="3">Continue</button></section>';
    } else if (step === 3) {
      html += '<section class="card"><h2>What equipment do you have?</h2>' +
        choice("equipment", "none", "None") +
        choice("equipment", "bells", "Dumbbells or kettlebell") +
        choice("equipment", "gym", "Gym") +
        '<p class="fine">A bodyweight option is always available.</p>' +
        '<button class="btn btn-primary" data-next="4">Continue</button></section>';
    } else {
      html += '<section class="card"><h2>How long is a usual session?</h2>' +
        choice("minutes", "15", "15 min") +
        choice("minutes", "20", "20 min") +
        choice("minutes", "30", "30 min") +
        choice("minutes", "45", "45 min") +
        '<button class="btn btn-primary" data-finish="1">Save and see today</button></section>';
    }
    html += disclaimer();
    app.innerHTML = html;
  }
  function choice(field, value, label, current) {
    var selected = current ? current[field] : draft[field];
    var on = String(selected) === String(value) ? " is-on" : "";
    return '<button type="button" class="choice' + on + '" data-field="' + field + '" data-value="' + value + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(label) + "</button>";
  }

  function weekHtml(state) {
    var labels = ["1", "2", "3", "4", "5", "6", "7"];
    return '<div class="week" aria-label="Program cycle">' + labels.map(function (n, i) {
      var cls = i < (state.cycleDay % 7) ? "done" : (i === (state.cycleDay % 7) ? "today" : "");
      return '<span class="' + cls + '">' + n + "</span>";
    }).join("") + "</div>";
  }

  function renderToday(state) {
    var session = state.session && state.session.date === todayKey() ? state.session : null;
    if (!session) {
      session = window.TWProgram.buildSession(state.profile, state, null);
      session.date = todayKey();
      session.modified = false;
      state.session = session;
      save(state);
    }
    var html = header("Today's Workout", "Cycle day " + ((state.cycleDay % 7) + 1) + " of 7");
    html += '<section class="card"><p class="muted">Streak: ' + state.streak + (state.streak === 1 ? " day" : " days") + "</p>" + weekHtml(state) + "</section>";
    if (session.painArea) {
      html += '<section class="card stop"><h2>Stop and get checked</h2><p>You reported pain. Skip work for that area today. If pain is sharp, worsening, or worrying, stop training and see a qualified healthcare professional. This app cannot assess an injury.</p></section>';
    }
    html += '<section class="card"><h2>' + esc(session.title) + '</h2><p class="muted">About ' + session.minutes + " min. " + (session.modified ? "Modified for today." : "From your set program.") + "</p>";
    html += block("Warm-up", session.warmup);
    html += block("Main work", session.main);
    html += block("Cool-down", session.cooldown);
    html += '<button class="btn btn-primary" data-start="1">Start session</button>';
    html += '<button class="btn btn-secondary" data-modify="1">Modify workout</button></section>';
    html += promoHtml() + disclaimer();
    app.innerHTML = html;
  }
  function block(title, items) {
    if (!items.length) return "<h3>" + esc(title) + '</h3><p class="muted">No moves for this part today.</p>';
    return "<h3>" + esc(title) + "</h3>" + items.map(function (item) {
      var dose = item.sets ? item.sets + " x " + item.reps : item.time;
      return '<div class="ex"><strong>' + esc(item.name) + "</strong><div class=\"muted\">" + esc(dose) + ". " + esc(item.cue) + "</div></div>";
    }).join("");
  }

  function renderModify() {
    app.innerHTML = header("Modify workout", "A few questions, then today's session adjusts on this device.") +
      '<section class="card"><h2>Time today</h2>' +
      choice("modMinutes", "15", "15 min", modifyDraft) + choice("modMinutes", "20", "20 min", modifyDraft) + choice("modMinutes", "30", "30 min", modifyDraft) + choice("modMinutes", "45", "45 min", modifyDraft) +
      "<h2>Energy</h2>" +
      choice("energy", "low", "Low", modifyDraft) + choice("energy", "ok", "OK", modifyDraft) + choice("energy", "good", "Good", modifyDraft) +
      "<h2>Soreness or pain</h2>" +
      choice("feel", "none", "None", modifyDraft) + choice("feel", "sore", "Sore", modifyDraft) + choice("feel", "pain", "Pain", modifyDraft) +
      "<h2>Area, if any</h2>" +
      choice("area", "none", "No area", modifyDraft) + choice("area", "knee", "Knee", modifyDraft) + choice("area", "back", "Back", modifyDraft) + choice("area", "shoulder", "Shoulder", modifyDraft) + choice("area", "hip", "Hip", modifyDraft) + choice("area", "other", "Other", modifyDraft) +
      "<h2>Equipment today</h2>" +
      choice("modGear", "none", "None", modifyDraft) + choice("modGear", "bells", "Dumbbells or kettlebell", modifyDraft) + choice("modGear", "gym", "Gym", modifyDraft) +
      '<button class="btn btn-primary" data-apply="1">Update today</button>' +
      '<button class="btn btn-secondary" data-home="1">Back</button></section>' + disclaimer();
  }

  function renderSession(state) {
    var session = state.session;
    app.innerHTML = header(session.title, "Session timer") +
      '<section class="card"><p class="timer" id="timer">0:00</p><div class="row"><button class="btn btn-secondary" data-toggle="1" id="toggle">Pause</button><button class="btn btn-primary" data-done="1">Mark done</button></div></section>' +
      '<section class="card">' + block("Warm-up", session.warmup) + block("Main work", session.main) + block("Cool-down", session.cooldown) + "</section>" +
      disclaimer();
    startTimer();
  }

  function startTimer() {
    stopTimer();
    var started = Date.now() - elapsed * 1000;
    timerId = setInterval(function () {
      elapsed = Math.floor((Date.now() - started) / 1000);
      var node = document.getElementById("timer");
      if (!node) return;
      var m = Math.floor(elapsed / 60);
      var s = String(elapsed % 60).padStart(2, "0");
      node.textContent = m + ":" + s;
    }, 250);
  }
  function stopTimer() {
    if (timerId) clearInterval(timerId);
    timerId = null;
  }

  function markDone(state) {
    var today = todayKey();
    if (state.lastDone !== today) {
      state.streak = state.lastDone === yesterdayKey() ? state.streak + 1 : 1;
      state.lastDone = today;
      state.doneDates = (state.doneDates || []).concat([today]).slice(-60);
      state.cycleDay += 1;
      if (state.cycleDay % 7 === 0) state.cycleRound += 1;
    }
    state.session = null;
    save(state);
    stopTimer();
    elapsed = 0;
    renderToday(state);
  }

  var modifyDraft = { modMinutes: "", energy: "", feel: "", area: "none", modGear: "" };

  app.addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    var state = load() || blank();
    if (btn.dataset.field) {
      var field = btn.dataset.field;
      var value = btn.dataset.value;
      if (field in draft) draft[field] = field === "minutes" ? Number(value) : value;
      if (field in modifyDraft) modifyDraft[field] = field === "modMinutes" ? Number(value) : value;
      if (!state.profile) {
        var stay = field === "goal" ? 1 : field === "experience" ? 2 : field === "equipment" ? 3 : 4;
        renderOnboard(stay);
      } else renderModify();
      return;
    }
    if (btn.dataset.next) {
      var step = Number(btn.dataset.next);
      if (step === 2 && !draft.goal) return;
      if (step === 3 && !draft.experience) return;
      if (step === 4 && !draft.equipment) return;
      renderOnboard(step);
      return;
    }
    if (btn.dataset.finish) {
      if (!draft.minutes) return;
      state.profile = { goal: draft.goal, experience: draft.experience, equipment: draft.equipment, minutes: draft.minutes };
      save(state);
      renderToday(state);
      return;
    }
    if (btn.dataset.modify) {
      modifyDraft = { modMinutes: state.profile.minutes, energy: "ok", feel: "none", area: "none", modGear: state.profile.equipment };
      renderModify();
      return;
    }
    if (btn.dataset.apply) {
      var pain = modifyDraft.feel === "pain" ? (modifyDraft.area || "other") : "";
      var sore = modifyDraft.feel === "sore" ? (modifyDraft.area || "other") : "";
      var session = window.TWProgram.buildSession(state.profile, state, {
        minutes: modifyDraft.modMinutes || state.profile.minutes,
        equipment: modifyDraft.modGear || state.profile.equipment,
        energy: modifyDraft.energy || "ok",
        pain: pain || "none",
        sore: sore || "none"
      });
      session.date = todayKey();
      session.modified = true;
      state.session = session;
      save(state);
      renderToday(state);
      return;
    }
    if (btn.dataset.home) { renderToday(state); return; }
    if (btn.dataset.start) { elapsed = 0; renderSession(state); return; }
    if (btn.dataset.toggle) {
      if (timerId) { stopTimer(); btn.textContent = "Resume"; }
      else { startTimer(); btn.textContent = "Pause"; }
      return;
    }
    if (btn.dataset.done) markDone(state);
  });

  var state = load();
  if (!state || !state.profile) renderOnboard(1);
  else renderToday(state);

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(function () {});
  }
})();
