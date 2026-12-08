/* App Wellness Consultation ($35, 45 min, online video). Optional card for the workout apps.
   PREVIEW BUILD. Nothing here is live until Salim says yes. Card copy is card-copy-v2-CLEARED.md (Attorney, Dec 8).

   Config: window.CONSULT_CONFIG (see consult-config.js)
     consultEnabled        Master switch. Default false = card hidden in production, even with a real booking URL.
     consultBookingUrl     One booking page (Cal.com with Stripe connected: pick a slot and pay $35 in one step).
     consultPolicyText     Small print under the button, EN. Filled with the cleared v2 text.
                           Empty = the cleared default below is used.
     consultPolicyTextEs   Same, ES, from the cleared v2 file. Empty = ES default below.
     consultCreditNote     Optional extra line above the button, EN. Default "" = hidden, because the cleared v2
     consultCreditNoteEs   credit wording is part of the body. Same, ES.
     consultTermsUrl       Consultation Terms page. Not live yet. Empty or placeholder = "Consultation Terms" stays
                           plain text (no link). Only an https URL turns it into a link (new tab, rel=noopener).

   To hide the policy line, set consultPolicyText to false in config.

   Preview flag: ?consultpreview=1 shows the card even while consultEnabled is false. If the booking URL is a
   placeholder, the button uses "#" and does nothing when tapped.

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

  /* Card copy: word for word from card-copy-v2-CLEARED.md (Attorney, Dec 8, 2026). The credit is part of the body. */
  var COPY = {
    en: {
      eyebrow: "Optional paid consultation",
      title: "45-minute App Wellness Consultation",
      body: "A full 45-minute online video call with Coach Salim about your own goals and your app workouts, with clear next steps. This is different from the free intro call, which is a short chat about whether coaching is a fit. $35, paid when you book. If you sign up for an eligible coaching program within 30 days of your consultation, the $35 comes off your upfront 12-week coaching payment.",
      notice: "",
      button: "Book the consultation, $35",
      newTab: "Opens the booking page in a new tab."
    },
    es: {
      eyebrow: "Consulta opcional de pago",
      title: "Consulta de bienestar de la app de 45 minutos",
      body: "Una videollamada en l\u00ednea de 45 minutos completos con Coach Salim sobre tus propios objetivos y tus entrenamientos de la app, con pr\u00f3ximos pasos claros. Es distinta de la llamada de introducci\u00f3n gratuita, que es una charla corta para ver si el coaching es para ti. Cuesta $35 y se paga al reservar. Si te inscribes en un programa de coaching elegible dentro de los 30 d\u00edas posteriores a tu consulta, los $35 se descuentan de tu pago inicial de coaching de 12 semanas.",
      notice: "La videollamada puede ser en espa\u00f1ol. La p\u00e1gina de reserva, los T\u00e9rminos de la Consulta y los correos est\u00e1n en ingl\u00e9s.",
      button: "Reservar la consulta, $35",
      newTab: "Abre la p\u00e1gina de reservas en una pesta\u00f1a nueva."
    }
  };
  /* Small print (policy line) from card-copy-v2-CLEARED.md. Used when the config value is empty.
     Set the config value to false to hide the line. */
  var CLEARED = {
    policy: {
      en: "Optional. 45-minute online video call. $35 paid when you book. Full refund if you cancel within 3 business days of booking or at least 24 hours before your call. After that, if you cancel less than 24 hours before your call or miss it, the $35 isn't refunded, but you get one courtesy reschedule. Details in the Consultation Terms.",
      es: "Opcional. Videollamada en l\u00ednea de 45 minutos. Los $35 se pagan al reservar. Reembolso completo si cancelas dentro de los 3 d\u00edas h\u00e1biles despu\u00e9s de reservar o al menos 24 horas antes de tu llamada. Pasado ese plazo, si cancelas con menos de 24 horas de aviso o no te presentas, los $35 no se reembolsan, pero tienes un cambio de horario de cortes\u00eda. Detalles en los T\u00e9rminos de la Consulta (en ingl\u00e9s)."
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
  /* Off by default. The card shows in production only if consultEnabled is exactly true AND the booking URL is a
     real https URL. ?consultpreview=1 shows it for review regardless of consultEnabled. */
  function enabledFlag() { return cfg().consultEnabled === true; }
  function cardEnabled() { return previewFlag() || (enabledFlag() && !!bookingUrl()); }

  /* Policy (small print): config string if set, cleared v2 default if empty, hidden if config is false.
     Extra credit line: only shown if the config sets a string. Default hidden (v2 credit is in the body). */
  function line(key, L) {
    /* false on the EN key hides the line in both languages; false on the ES key hides only ES. */
    if (cfg()[key] === false) return "";
    if (L === "es" && cfg()[key + "Es"] === false) return "";
    var v = cfg()[L === "es" ? key + "Es" : key];
    v = typeof v === "string" ? v.trim() : "";
    if (v) return v;
    if (key !== "consultPolicyText") return "";
    return CLEARED.policy[L] || CLEARED.policy.en;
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
    /* 22-Day: signed-in calendar home and day pages 1 to 21, after the page content (outside the React root).
       Not Day 22: that page keeps only the existing free intro call invite (HQ, Dec 8). */
    "22-day": function () {
      var p = location.pathname.replace(/\/index\.html$/, "/");
      var isHome = p === "/";
      var isDay = /^\/day\/([1-9]|1[0-9]|2[01])\/?$/.test(p);
      if (!isHome && !isDay) return null;
      if (!document.querySelector(".actm-topbar-nav--account")) return null; /* signed out: landing / sign-in */
      if (!document.querySelector("#root main")) return null;
      return { parent: document.body, before: null, after: document.getElementById("root") };
    },
    /* Foundations: program home and workout pages, after the workout content, before the safety note.
       Not workout 2d (end of program): that page keeps only the existing free intro call invite (HQ, Dec 8). */
    "foundations": function () {
      var root = document.getElementById("app");
      if (!root || root.querySelector(".gate")) return null;
      var h = hashRoute();
      var isHome = h === "";
      var isWorkout = /^w\/[12]\/[a-e]$/.test(h) && h !== "w/2/d";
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
    card.appendChild(el("p", { class: "awc-eyebrow" }, c.eyebrow));
    card.appendChild(el("h2", { class: "awc-title", id: ID + "-title" }, c.title));
    card.appendChild(el("p", { class: "awc-body" }, c.body));

    var credit = line("consultCreditNote", L);
    if (credit) card.appendChild(el("p", { class: "awc-credit" }, credit));

    /* ES only: required English-only notice, directly above the button, same size as the body. */
    if (c.notice) card.appendChild(el("p", { class: "awc-notice" }, c.notice));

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
