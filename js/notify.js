/* Notify-me sign-up: posts to the Supabase Edge Function actm-notify (stores the sign-up and emails Coach Salim) and shows an inline thank-you. */
(function () {
  "use strict";
  var form = document.getElementById("notify-form");
  if (!form) return;
  var email = document.getElementById("notify-email");
  var status = document.getElementById("notify-status");
  var button = form.querySelector('button[type="submit"]');
  var ENDPOINT = "https://olncfwohfpgpmygxjpcm.supabase.co/functions/v1/actm-notify";
  var RATE_MS = 60 * 1000;
  var RATE_KEY = "actm.notify.cooldown";

  function say(msg) {
    status.textContent = msg;
  }

  function coolingDown() {
    try {
      var last = Number(localStorage.getItem(RATE_KEY) || 0);
      return last > 0 && (Date.now() - last) < RATE_MS;
    } catch (e) {
      return false;
    }
  }

  function markSent() {
    try { localStorage.setItem(RATE_KEY, String(Date.now())); } catch (e) {}
  }

  // Optional per-form messages (data-msg-invalid / -sending / -ok / -error), e.g. translated text.
  // Forms without them keep the default English messages below.
  function msg(key, fallback) {
    return form.getAttribute("data-msg-" + key) || fallback;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!email.value || !email.checkValidity()) {
      email.setAttribute("aria-invalid", "true");
      say(msg("invalid", "Please enter a valid email address."));
      email.focus();
      return;
    }
    email.removeAttribute("aria-invalid");
    if (coolingDown()) {
      say(msg("error", "Please wait a minute before sending again."));
      return;
    }
    var honey = form.querySelector('input[name="company"]');
    var payload = {
      email: email.value.trim(),
      company: honey ? honey.value : ""
    };
    // List tag: a form can name its list and subject with hidden fields (list, lang, _subject, program),
    // e.g. a list-specific sign-up. The homepage form sends the same fields as before.
    // A ?notify=75-adaptive#notify link from a "Get notified" button can set the subject too.
    ["list", "lang", "program"].forEach(function (name) {
      var f = form.querySelector('input[type="hidden"][name="' + name + '"]');
      if (f && f.value) payload[name] = f.value;
    });
    // Campaign tags (utm_source, utm_medium, utm_campaign, utm_content), cleaned and null when absent.
    // The current live actm-notify function ignores fields it does not know, so this is safe before
    // the staged function update and SQL migration are applied.
    try {
      if (window.ACTM_UTM) {
        var utm = window.ACTM_UTM.fields();
        ["utm_source", "utm_medium", "utm_campaign", "utm_content"].forEach(function (k) { payload[k] = utm[k] || null; });
      }
    } catch (err) {}
    button.disabled = true;
    button.setAttribute("aria-busy", "true");
    say(msg("sending", "Sending…"));

    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        return res.json().then(function (data) {
          if (!res.ok || !data || data.ok !== true) throw new Error("failed");
        });
      })
      .then(function () {
        markSent();
        // GA4: sign_up only after the server confirms success (no email or other personal data sent).
        if (typeof window.gtag === "function") window.gtag("event", "sign_up", { method: "notify_form" });
        form.hidden = true;
        say(msg("ok", "Thank you! You're on the list. We'll email you when new challenges launch."));
        status.focus();
      })
      .catch(function () {
        button.disabled = false;
        button.removeAttribute("aria-busy");
        say(msg("error", "Sorry, something went wrong. Please try again, or email coachsalimheyaime@gmail.com."));
      });
  });

  function applyNotifyPrefill() {
    var raw = (location.hash || "").replace(/^#/, "");
    var program = "";
    if (raw.indexOf("notify") === 0) {
      var q = raw.indexOf("?");
      if (q >= 0) {
        try { program = new URLSearchParams(raw.slice(q + 1)).get("program") || ""; } catch (e) {}
      }
    }
    if (!program) {
      try { program = new URLSearchParams(location.search).get("notify") || ""; } catch (e) {}
    }
    if (!program) return;
    var names = {
      "75-all-in": "75 All-In",
      "75-adaptive": "75 Adaptive",
      "5k-to-half-marathon": "5K to Half Marathon"
    };
    var label = names[program] || program.replace(/-/g, " ");
    var programField = form.querySelector('input[type="hidden"][name="program"]');
    if (!programField) {
      programField = document.createElement("input");
      programField.type = "hidden";
      programField.name = "program";
      form.appendChild(programField);
    }
    programField.value = label;
    var heading = document.getElementById("notify-heading");
    if (heading) heading.textContent = "Get notified: " + label;
  }
  applyNotifyPrefill();
  window.addEventListener("hashchange", applyNotifyPrefill);
})();
