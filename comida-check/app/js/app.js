(function () {
  "use strict";
  var KEY = "actm.comidaCheck.v1";
  var SHOW_ES = false; // Preview stays English until Attorney reviews Spanish.
  var SCAN_CAP = 10;
  var app = document.getElementById("app");
  var lang = "en";
  var pending = null;

  var PROMO = [
    { name: "Doing a 5K", href: "https://achallengetomove.com/doing-a-5k/" },
    { name: "5K to Half Marathon", href: "https://achallengetomove.com/5k-to-half-marathon/" },
    { name: "75 Adaptive", href: "https://achallengetomove.com/75-adaptive/" },
    { name: "75 All-In", href: "https://achallengetomove.com/75-all-in/" },
    { name: "30-Day Whole Food Plan", href: "https://achallengetomove.com/whole-food-plan/" }
  ];

  var T = {
    en: {
      title: "Comida Check",
      sub: "A photo estimate for your daily target.",
      goal: "What is your goal?",
      lose: "Lose fat",
      maintain: "Maintain",
      gain: "Gain muscle",
      target: "Daily calorie target",
      own: "I will enter my own target",
      estimate: "Use a simple estimate",
      estimateNote: "This estimate is not advice.",
      age: "Age",
      height: "Height in cm",
      weight: "Weight in kg",
      sex: "Estimate formula",
      female: "Female",
      male: "Male",
      activity: "Activity",
      low: "Mostly seated",
      mid: "Some walking",
      high: "On your feet most days",
      save: "Save and continue",
      today: "Today",
      logged: "Logged",
      scan: "Snap or upload a meal",
      consentTitle: "Before the first scan",
      consent: "Photos are sent to an AI service only to make the estimate. We do not keep the photos. Estimates can be wrong. This is not medical or nutrition advice. You must be 18 or older.",
      agree: "I understand and agree",
      range: "Approximate range",
      tips: "Swap ideas",
      edit: "Calories to log",
      log: "Log this meal",
      manual: "Enter calories yourself",
      cap: "You have reached today's scan limit on this device.",
      offline: "The photo estimate needs a connection. You can still enter calories yourself.",
      unavailable: "The photo estimate is not available yet. You can enter calories yourself.",
      month: "This log keeps one month on this device, then resets.",
      promo: "More from Coach Salim",
      promoSub: "Paid programs, if you want a longer plan.",
      disclaimer: "General wellness information for adults 18 and older. Not medical or nutrition advice. Coach Salim Heyaime LLC.",
      reset: "Start a new month",
      lang: "Español"
    },
    es: {
      title: "Comida Check",
      sub: "Una estimacion con foto para tu meta diaria.",
      goal: "Cual es tu meta?",
      lose: "Bajar grasa",
      maintain: "Mantener",
      gain: "Ganar musculo",
      target: "Meta diaria de calorias",
      own: "Voy a escribir mi propia meta",
      estimate: "Usar una estimacion simple",
      estimateNote: "Esta estimacion no es un consejo.",
      age: "Edad",
      height: "Estatura en cm",
      weight: "Peso en kg",
      sex: "Formula de estimacion",
      female: "Mujer",
      male: "Hombre",
      activity: "Actividad",
      low: "Casi siempre sentado",
      mid: "Camino un poco",
      high: "De pie la mayor parte del dia",
      save: "Guardar y seguir",
      today: "Hoy",
      logged: "Registrado",
      scan: "Toma o sube una foto de tu comida",
      consentTitle: "Antes del primer escaneo",
      consent: "Las fotos se envian a un servicio de inteligencia artificial solo para hacer la estimacion. No guardamos las fotos. Las estimaciones pueden fallar. Esto no es consejo medico ni de nutricion. Debes tener 18 anos o mas.",
      agree: "Entiendo y acepto",
      range: "Rango aproximado",
      tips: "Ideas de cambio",
      edit: "Calorias a registrar",
      log: "Registrar esta comida",
      manual: "Escribe las calorias tu mismo",
      cap: "Llegaste al limite de escaneos de hoy en este dispositivo.",
      offline: "La estimacion con foto necesita conexion. Aun puedes escribir las calorias.",
      unavailable: "La estimacion con foto aun no esta disponible. Puedes escribir las calorias.",
      month: "Este registro guarda un mes en este dispositivo y luego se reinicia.",
      promo: "Mas de Coach Salim",
      promoSub: "Programas de pago, si quieres un plan mas largo.",
      disclaimer: "Informacion general de bienestar para adultos de 18 anos o mas. No es consejo medico ni de nutricion. Coach Salim Heyaime LLC.",
      reset: "Empezar un mes nuevo",
      lang: "English"
    }
  };

  function t(key) { return (T[lang] || T.en)[key] || T.en[key] || key; }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function save(state) { localStorage.setItem(KEY, JSON.stringify(state)); }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function monthKey() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
  }
  function blank() {
    return { goal: "", target: 0, consent: false, month: monthKey(), days: {}, scans: {}, deviceId: deviceId() };
  }
  function deviceId() {
    var id = localStorage.getItem("actm.comidaCheck.device");
    if (!id) {
      id = "d" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("actm.comidaCheck.device", id);
    }
    return id;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function ensureMonth(state) {
    if (state.month !== monthKey()) {
      state.month = monthKey();
      state.days = {};
      save(state);
    }
    return state;
  }
  function dayTotal(state) {
    var list = state.days[todayKey()] || [];
    return list.reduce(function (sum, item) { return sum + Number(item.kcal || 0); }, 0);
  }
  function header() {
    var toggle = SHOW_ES ? '<p><button type="button" class="btn" data-lang="1">' + esc(t("lang")) + "</button></p>" : "";
    return '<header class="hero"><div class="brand"><img src="./icons/icon.svg" width="52" height="52" alt=""><div><h1>' + esc(t("title")) + "</h1><p>" + esc(t("sub")) + "</p></div></div></header>" + toggle;
  }
  function promo() {
    return '<section class="card promo"><h2>' + esc(t("promo")) + '</h2><p class="muted">' + esc(t("promoSub")) + "</p><ul>" +
      PROMO.map(function (p) { return '<li><a href="' + p.href + '">' + esc(p.name) + "</a></li>"; }).join("") +
      "</ul></section>";
  }
  function disclaimer() { return '<p class="disclaimer">' + esc(t("disclaimer")) + "</p>"; }

  var draft = { goal: "", mode: "own", target: "", age: "", height: "", weight: "", sex: "female", activity: "mid" };

  function estimateTarget() {
    var age = Number(draft.age), cm = Number(draft.height), kg = Number(draft.weight);
    if (!age || !cm || !kg) return 0;
    var bmr = draft.sex === "male" ? (10 * kg + 6.25 * cm - 5 * age + 5) : (10 * kg + 6.25 * cm - 5 * age - 161);
    var mult = draft.activity === "high" ? 1.55 : draft.activity === "low" ? 1.3 : 1.4;
    var tdee = Math.round(bmr * mult);
    var target = tdee;
    if (draft.goal === "lose") target = tdee - 300;
    if (draft.goal === "gain") target = tdee + 250;
    var floor = draft.sex === "male" ? 1800 : 1500;
    if (target < floor) target = floor;
    return target;
  }

  function renderSetup() {
    var html = header() + '<section class="card"><h2>' + esc(t("goal")) + "</h2>" +
      choice("goal", "lose", t("lose")) + choice("goal", "maintain", t("maintain")) + choice("goal", "gain", t("gain")) +
      "<h2>" + esc(t("target")) + "</h2>" +
      choice("mode", "own", t("own")) + choice("mode", "estimate", t("estimate"));
    if (draft.mode === "estimate") {
      html += "<label>" + esc(t("age")) + '</label><input data-input="age" inputmode="numeric" value="' + esc(draft.age) + '">' +
        "<label>" + esc(t("height")) + '</label><input data-input="height" inputmode="numeric" value="' + esc(draft.height) + '">' +
        "<label>" + esc(t("weight")) + '</label><input data-input="weight" inputmode="numeric" value="' + esc(draft.weight) + '">' +
        "<label>" + esc(t("sex")) + "</label>" + choice("sex", "female", t("female")) + choice("sex", "male", t("male")) +
        "<label>" + esc(t("activity")) + "</label>" + choice("activity", "low", t("low")) + choice("activity", "mid", t("mid")) + choice("activity", "high", t("high")) +
        '<p class="fine">' + esc(t("estimateNote")) + "</p>";
      var est = estimateTarget();
      if (est) html += "<p><strong>" + est + "</strong></p>";
    } else {
      html += '<input data-input="target" inputmode="numeric" value="' + esc(draft.target) + '" placeholder="2000">';
    }
    html += '<button class="btn btn-primary" data-save="1">' + esc(t("save")) + "</button></section>" + disclaimer();
    app.innerHTML = html;
  }
  function choice(field, value, label) {
    var on = String(draft[field]) === String(value) ? " is-on" : "";
    return '<button type="button" class="choice' + on + '" data-field="' + field + '" data-value="' + value + '">' + esc(label) + "</button>";
  }

  function renderHome(state) {
    state = ensureMonth(state);
    var total = dayTotal(state);
    var pct = state.target ? Math.min(100, Math.round(total / state.target * 100)) : 0;
    var scans = state.scans[todayKey()] || 0;
    var html = header() + '<section class="card"><h2>' + esc(t("today")) + '</h2><div class="ring-wrap"><div class="ring" style="--pct:' + pct + '%"><span>' + total + "<br><small>/ " + state.target + "</small></span></div></div>";
    html += '<p class="fine">' + esc(t("month")) + "</p>";
    if (!state.consent) html += '<button class="btn btn-primary" data-need-consent="1">' + esc(t("scan")) + "</button>";
    else html += '<label class="btn btn-primary" style="display:block;text-align:center">' + esc(t("scan")) + '<input id="photo" type="file" accept="image/*" capture="environment" hidden></label>';
    html += '<button class="btn" data-manual="1">' + esc(t("manual")) + "</button>";
    html += "<p class=\"fine\">" + scans + " / " + SCAN_CAP + "</p></section>";
    var list = state.days[todayKey()] || [];
    html += '<section class="card"><h2>' + esc(t("logged")) + "</h2>";
    html += list.length ? list.map(function (item) { return "<p>" + esc(item.label) + ": " + item.kcal + "</p>"; }).join("") : '<p class="muted">0</p>';
    html += "</section>" + promo() + disclaimer();
    app.innerHTML = html;
  }

  function renderConsent() {
    app.innerHTML = header() + '<section class="card"><h2>' + esc(t("consentTitle")) + "</h2><p>" + esc(t("consent")) + '</p><button class="btn btn-primary" data-consent="1">' + esc(t("agree")) + "</button></section>" + disclaimer();
  }

  function renderReview(state, result) {
    pending = result;
    var mid = Math.round((Number(result.low) + Number(result.high)) / 2);
    app.innerHTML = header() + '<section class="card"><h2>' + esc(t("range")) + "</h2><p>" + esc(result.low) + " to " + esc(result.high) + "</p>" +
      (result.preview ? '<img class="preview" alt="" src="' + result.preview + '">' : "") +
      "<h2>" + esc(t("tips")) + "</h2><ul>" + (result.tips || []).map(function (tip) { return "<li>" + esc(tip) + "</li>"; }).join("") + "</ul>" +
      "<label>" + esc(t("edit")) + '</label><input id="kcal" inputmode="numeric" value="' + mid + '">' +
      '<button class="btn btn-primary" data-log="1">' + esc(t("log")) + "</button></section>" + disclaimer();
  }

  function compress(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        var scale = Math.min(1, 1024 / Math.max(img.width, img.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  async function scanFile(file) {
    var state = ensureMonth(load() || blank());
    if (!state.consent) { renderConsent(); return; }
    var used = state.scans[todayKey()] || 0;
    if (used >= SCAN_CAP) { alert(t("cap")); renderHome(state); return; }
    var dataUrl = await compress(file);
    try {
      var res = await fetch("/api/comida-estimate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ image: dataUrl, goal: state.goal, deviceId: state.deviceId || deviceId(), lang: lang })
      });
      var body = await res.json().catch(function () { return {}; });
      if (!res.ok || !body.ok) {
        renderReview(state, { low: "", high: "", tips: [body.error || t("unavailable")], preview: dataUrl, manual: true });
        return;
      }
      state.scans[todayKey()] = used + 1;
      save(state);
      renderReview(state, { low: body.low, high: body.high, tips: body.tips || [], preview: dataUrl, label: body.label || "Meal" });
    } catch (e) {
      renderReview(state, { low: "", high: "", tips: [t("offline")], preview: dataUrl, manual: true });
    }
  }

  app.addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    var state = load();
    if (btn.dataset.lang && SHOW_ES) { lang = lang === "en" ? "es" : "en"; state && state.goal ? renderHome(state) : renderSetup(); return; }
    if (btn.dataset.field) { draft[btn.dataset.field] = btn.dataset.value; renderSetup(); return; }
    if (btn.dataset.save) {
      if (!draft.goal) return;
      var target = draft.mode === "estimate" ? estimateTarget() : Number(draft.target);
      if (!target) return;
      state = blank();
      state.goal = draft.goal;
      state.target = target;
      save(state);
      renderHome(state);
      return;
    }
    if (btn.dataset.needConsent) { renderConsent(); return; }
    if (btn.dataset.consent) {
      state = load() || blank();
      state.consent = true;
      save(state);
      renderHome(state);
      return;
    }
    if (btn.dataset.manual) {
      renderReview(state, { low: "", high: "", tips: [], preview: "", label: "Meal", manual: true });
      return;
    }
    if (btn.dataset.log) {
      var kcal = Number((document.getElementById("kcal") || {}).value || 0);
      if (!kcal) return;
      state = ensureMonth(load());
      var day = todayKey();
      state.days[day] = state.days[day] || [];
      state.days[day].push({ label: (pending && pending.label) || "Meal", kcal: kcal });
      save(state);
      pending = null;
      renderHome(state);
    }
  });

  app.addEventListener("change", function (e) {
    if (e.target && e.target.id === "photo" && e.target.files && e.target.files[0]) scanFile(e.target.files[0]);
  });
  app.addEventListener("input", function (e) {
    if (e.target && e.target.dataset.input) draft[e.target.dataset.input] = e.target.value;
  });

  var state = load();
  if (!state || !state.goal || !state.target) renderSetup();
  else renderHome(state);

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(function () {});
})();
