/* App Wellness Consultation ($35, 45 min, online video). Optional card for the workout apps.
   PREVIEW BUILD. Nothing here is live until Salim says yes. The policy and credit lines are Attorney's cleared text.

   Config: window.CONSULT_CONFIG (see consult-config.js)
     consultBookingUrl     One booking page (Cal.com with Stripe connected: pick a slot and pay $35 in one step).
                           Placeholder "{{BOOKING_URL}}" (or empty, or "#") keeps the card HIDDEN in production.
     consultPolicyText     Policy line under the button, EN. Filled with Attorney's cleared text (brief lines 25, 49).
                           Empty = the cleared default below is used.
     consultPolicyTextEs   Same, ES (draft translation, for review). Empty = ES default below.
     consultCreditNote     "$35 credited toward coaching" line, EN. Filled with the cleared card line (brief line 46).
     consultCreditNoteEs   Same, ES (draft translation, for review).
     consultTermsUrl       Consultation Terms page. Not live yet. Empty or placeholder = "Consultation Terms" stays
                           plain text (no link). Only an https URL turns it into a link (new tab, rel=noopener).

   To hide the policy or credit line entirely, set it to false in config.

   Preview flag: ?consultpreview=1 shows the card even while the URL is a placeholder. The button then uses "#"
   and does nothing when tapped.

   The card is added by this add-on only, in a spot each app picks (see PLACEMENTS). It is never on a gate, a sign-in,
   a checkout, a timer or onboarding screen, and it never blocks or delays starting a program. No popups, no motion. */
(function () {
  "use strict";
  if (window.__ACTM_CONSULT_LOADED__) return;
  window.__ACTM_CONSULT_LOADED__ = true;

  var script = document.currentScript;
  var APP = (script && script.getAttribute("data-app")) || "";
  var STRIPE_DIR = (script && script.getAttribute("data-stripe-dir")) || "/img/stripe/";
  var ID = "awc-consult";

  var COPY = {
    en: {
      title: "App Wellness Consultation",
      button: "Book an App Wellness Consultation with Coach Salim, $35",
      body: "Want to talk through your goals and your app workouts 1:1? Book an optional 45-minute online video consultation with Coach Salim.",
      newTab: "Opens the booking page in a new tab."
    },
    /* ES: draft translation, for review. */
    es: {
      title: "Consulta de Bienestar de la App",
      button: "Reserva una Consulta de Bienestar de la App con Coach Salim, $35",
      body: "\u00bfQuieres hablar de tus metas y de tus entrenamientos en la app, uno a uno? Reserva una consulta opcional de 45 minutos por videollamada en l\u00ednea con Coach Salim.",
      newTab: "Abre la p\u00e1gina de reservas en una pesta\u00f1a nueva."
    }
  };
  /* Attorney-cleared lines (web-manager-brief.md lines 25 and 49: policy with the forfeit rule; line 46: credit).
     Used when the config value is empty. Set the config value to false to hide a line. */
  var CLEARED = {
    policy: {
      en: "Optional. 45-minute online video call. $35 paid when you book. Full refund if you cancel within 3 business days of booking. After that, free changes up to 24 hours before; inside 24 hours or a missed call, the $35 isn't refunded (one courtesy reschedule). Details in the Consultation Terms.",
      es: "Opcional. Videollamada en l\u00ednea de 45 minutos. Pagas $35 al reservar. Reembolso completo si cancelas dentro de los 3 d\u00edas h\u00e1biles despu\u00e9s de reservar. Despu\u00e9s de eso, cambios sin costo hasta 24 horas antes; dentro de las 24 horas o si no asistes a la llamada, los $35 no se reembolsan (un cambio de horario de cortes\u00eda). Consulta los detalles en los T\u00e9rminos de la Consulta."
    },
    credit: {
      en: "The $35 is credited toward coaching if you sign up within 30 days.",
      es: "Los $35 se acreditan a tu coaching si te inscribes dentro de los 30 d\u00edas."
    }
  };

  function cfg() { return window.CONSULT_CONFIG || window.FOUNDATIONS_CONFIG || {}; }
  function previewFlag() {
    try { return new URLSearchParams(location.search).get("consultpreview") === "1"; } catch (e) { return false; }
  }
  function isPlaceholder(u) {
    u = String(u || "").trim();
    return !u || u === "#" || /\{\{|\}\}/.test(u) || /BOOKING_URL/i.test(u);
  }
  function bookingUrl() {
    var u = String(cfg().consultBookingUrl || "").trim();
    if (isPlaceholder(u)) return "";
    if (!/^https:\/\//i.test(u)) return ""; /* only https booking pages */
    return u;
  }
  function cardEnabled() { return !!bookingUrl() || previewFlag(); }

  /* Policy and credit lines: config string if set, cleared default if empty, hidden if config is false. */
  function line(key, L) {
    var name = key === "consultPolicyText" ? "policy" : "credit";
    /* false on the EN key hides the line in both languages; false on the ES key hides only ES. */
    if (cfg()[key] === false) return "";
    if (L === "es" && cfg()[key + "Es"] === false) return "";
    var v = cfg()[L === "es" ? key + "Es" : key];
    v = typeof v === "string" ? v.trim() : "";
    if (v) return v;
    return CLEARED[name][L] || CLEARED[name].en;
  }
  function termsUrl() {
    var u = String(cfg().consultTermsUrl || "").trim();
    if (!u || u === "#" || /\{\{|\}\}/.test(u) || /TERMS_URL/i.test(u)) return "";
    if (!/^https:\/\//i.test(u)) return "";
    return u;
  }
  /* Writes the policy line. "Consultation Terms" / "T\u00e9rminos de la Consulta" becomes a link only if consultTermsUrl is set. */
  function fillPolicy(p, text, L) {
    var phrase = L === "es" ? "T\u00e9rminos de la Consulta" : "Consultation Terms";
    var url = termsUrl();
    var i = text.lastIndexOf(phrase);
    if (!url || i < 0) { p.textContent = text; return; }
    p.appendChild(document.createTextNode(text.slice(0, i)));
    p.appendChild(el("a", { class: "awc-terms", href: url, target: "_blank", rel: "noopener" }, phrase));
    p.appendChild(document.createTextNode(text.slice(i + phrase.length)));
  }

  function ls(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function lang() {
    var keys = ["actm.healthAck." + APP, "seventy-five-lang", "half-marathon-lang"];
    for (var i = 0; i < keys.length; i++) {
      var v = null;
      try { v = localStorage.getItem(keys[i]); } catch (e) {}
      if (!v) continue;
      if (v === "es" || v === "en") return v;
      try { var j = JSON.parse(v); if (j && (j.lang === "es" || j.lang === "en")) return j.lang; } catch (e) {}
    }
    return "en";
  }
  function overlayOpen() {
    /* Full-screen gates only. The reminders sheet (.rf-ov) is not a gate and does not hide the card. */
    var sel = ".hs-ack, .bg-gate, #hm-gate, #acc-signin, .gate";
    var nodes = document.querySelectorAll(sel);
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.hidden) continue;
      var cs = getComputedStyle(n);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      return true;
    }
    return false;
  }
  function hashRoute() { return location.hash.replace(/^#\/?/, "").split("?")[0]; }

  /* ---- where the card goes, per app ---- */
  var PLACEMENTS = {
    /* 22-Day: signed-in calendar home and day pages, after the page content (outside the React root). */
    "22-day": function () {
      var p = location.pathname.replace(/\/index\.html$/, "/");
      var isHome = p === "/";
      var isDay = /^\/day\/([1-9]|1[0-9]|2[0-2])\/?$/.test(p);
      if (!isHome && !isDay) return null;
      if (!document.querySelector(".actm-topbar-nav--account")) return null; /* signed out: landing / sign-in */
      if (!document.querySelector("#root main")) return null;
      return { parent: document.body, before: null, after: document.getElementById("root") };
    },
    /* Foundations: program home and each workout page, after the workout content, before the safety note. */
    "foundations": function () {
      var root = document.getElementById("app");
      if (!root || root.querySelector(".gate")) return null;
      var h = hashRoute();
      var isHome = h === "";
      var isWorkout = /^w\/[12]\/[a-e]$/.test(h);
      if (!isHome && !isWorkout) return null;
      var safety = root.querySelector(":scope > p.safety");
      return { parent: root, before: safety, after: null };
    },
    /* Hub apps: bottom of Settings only (a tab the user opens). */
    "doing-a-5k": function () {
      if (hashRoute() !== "l-settings") return null;
      return hubSlot();
    },
    "5k-to-half-marathon": function () {
      if (hashRoute() !== "settings") return null;
      return hubSlot();
    },
    "75-day": function () {
      if (hashRoute() !== "settings") return null;
      return hubSlot();
    },
    "whole-food-plan": function () {
      if (hashRoute() !== "settings") return null;
      return hubSlot();
    }
  };
  function hubSlot() {
    var root = document.querySelector("main#app, main#app-main");
    var screen = (root && root.querySelector(":scope > .app-screen")) || root;
    if (!screen) return null;
    var footer = screen.querySelector(":scope > footer, :scope > .app-footer");
    var nav = screen.querySelector(":scope > nav.app-nav");
    return { parent: screen, before: nav || footer || null, after: null };
  }

  /* ---- card ---- */
  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  function buildCard() {
    var L = lang();
    var c = COPY[L] || COPY.en;
    var url = bookingUrl();
    var preview = previewFlag();
    var theme = APP === "foundations" ? "dark" : "light";

    var card = el("aside", { id: ID, class: "awc-card awc-" + theme, "aria-labelledby": ID + "-title", "data-app": APP });
    if (L === "es") card.setAttribute("lang", "es");
    if (preview && !url) {
      card.appendChild(el("p", { class: "awc-preview" }, L === "es" ? "Solo vista previa. El enlace de reserva a\u00fan no est\u00e1 listo." : "Preview only. The booking link is not set yet."));
    }
    card.appendChild(el("p", { class: "awc-eyebrow" }, L === "es" ? "Opcional" : "Optional"));
    card.appendChild(el("h2", { class: "awc-title", id: ID + "-title" }, c.title));
    card.appendChild(el("p", { class: "awc-body" }, c.body));

    var credit = line("consultCreditNote", L);
    if (credit) card.appendChild(el("p", { class: "awc-credit" }, credit));

    var row = el("div", { class: "awc-actions" });
    var a = el("a", {
      class: "awc-btn",
      href: url || "#",
      target: "_blank",
      rel: "noopener",
      "aria-describedby": ID + "-newtab"
    }, c.button);
    if (!url) {
      a.setAttribute("data-awc-placeholder", "1");
      a.addEventListener("click", function (e) { e.preventDefault(); });
    }
    row.appendChild(a);
    var badge = el("p", { class: "awc-stripe" });
    var ba = el("a", { href: "https://stripe.com", target: "_blank", rel: "noopener noreferrer" });
    ba.appendChild(el("img", {
      src: STRIPE_DIR + (theme === "dark" ? "powered-by-stripe-white.svg" : "powered-by-stripe-blurple.svg"),
      width: "106", height: "24", alt: "Powered by Stripe", loading: "lazy", decoding: "async"
    }));
    badge.appendChild(ba);
    row.appendChild(badge);
    card.appendChild(row);
    card.appendChild(el("span", { class: "awc-sr", id: ID + "-newtab" }, c.newTab));

    var policy = line("consultPolicyText", L);
    if (policy) {
      var pol = el("p", { class: "awc-policy" });
      fillPolicy(pol, policy, L);
      card.appendChild(pol);
    }
    card.__awcSig = signature(L, url, preview, credit, policy, termsUrl());
    return card;
  }
  function signature(L, url, preview, credit, policy, terms) {
    return [APP, L, url, preview ? 1 : 0, credit, policy, terms].join("|");
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () { scheduled = false; sync(); }, 50);
  }
  function removeCard() {
    var have = document.getElementById(ID);
    if (have && have.parentNode) have.parentNode.removeChild(have);
  }
  function sync() {
    var place = PLACEMENTS[APP];
    if (!place || !cardEnabled() || overlayOpen()) return removeCard();
    var slot = null;
    try { slot = place(); } catch (e) { slot = null; }
    if (!slot || !slot.parent) return removeCard();
    var have = document.getElementById(ID);
    var L = lang();
    var url = bookingUrl();
    var preview = previewFlag();
    var credit = line("consultCreditNote", L);
    var policy = line("consultPolicyText", L);
    var sig = signature(L, url, preview, credit, policy, termsUrl());
    if (have && have.__awcSig !== sig) { removeCard(); have = null; }
    if (!have) have = buildCard();
    var ref = slot.before || (slot.after ? slot.after.nextSibling : null);
    if (have.parentNode === slot.parent && have.nextSibling === ref) return;
    if (ref && ref.parentNode === slot.parent) slot.parent.insertBefore(have, ref);
    else slot.parent.appendChild(have);
  }

  function start() {
    sync();
    if (window.MutationObserver) {
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    }
    window.addEventListener("hashchange", schedule);
    window.addEventListener("popstate", schedule);
    /* React Router pushState does not fire popstate; poll the path lightly. */
    if (APP === "22-day") {
      var last = location.href;
      setInterval(function () { if (location.href !== last) { last = location.href; schedule(); } }, 700);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
