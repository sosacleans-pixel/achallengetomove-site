/* Two-question program picker for /programs/. Vanilla JS, no libraries. */
(function () {
  "use strict";

  var form = document.querySelector("[data-program-picker]");
  if (!form) return;

  var cards = Array.prototype.slice.call(document.querySelectorAll("[data-program-card]"));
  var status = document.getElementById("picker-status");

  var MATCHES = {
    "habit|steady": ["book"],
    "habit|structured": ["book"],
    "running|steady": ["5k"],
    "running|structured": ["half", "5k"],
    "nutrition|steady": ["food"],
    "nutrition|structured": ["food"],
    "structure|steady": ["adaptive"],
    "structure|structured": ["allin"]
  };

  var LABELS = {
    book: "22-Day Roadmap book and companion app",
    "5k": "Doing a 5K: 5K and 10K plans",
    half: "5K to Half Marathon",
    food: "30-Day Whole Food Plan",
    adaptive: "75 Adaptive",
    allin: "75 All-In"
  };

  function selected(name) {
    var input = form.querySelector('input[name="' + name + '"]:checked');
    return input ? input.value : "";
  }

  function cardById(id) {
    for (var i = 0; i < cards.length; i += 1) {
      if (cards[i].getAttribute("data-program-id") === id) return cards[i];
    }
    return null;
  }

  function clearHighlights() {
    cards.forEach(function (card) {
      card.classList.remove("is-match", "is-dimmed");
      card.removeAttribute("aria-current");
    });
    if (status) status.textContent = "";
  }

  function applyHighlights() {
    var goal = selected("goal");
    var pace = selected("pace");
    if (!goal || !pace) {
      clearHighlights();
      return;
    }

    var ids = MATCHES[goal + "|" + pace] || [];
    cards.forEach(function (card) {
      var id = card.getAttribute("data-program-id");
      var match = ids.indexOf(id) !== -1;
      card.classList.toggle("is-match", match);
      card.classList.toggle("is-dimmed", !match);
      if (match) card.setAttribute("aria-current", "true");
      else card.removeAttribute("aria-current");
    });

    if (status) {
      var names = ids.map(function (id) { return LABELS[id]; }).filter(Boolean);
      if (names.length === 1) {
        status.textContent = "Best match: " + names[0] + ".";
      } else if (names.length === 2) {
        status.textContent = "Best matches: " + names[0] + " and " + names[1] + ".";
      } else {
        status.textContent = "";
      }
    }

    var first = ids.length ? cardById(ids[0]) : null;
    if (first && typeof first.scrollIntoView === "function") {
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      first.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
    }
  }

  form.addEventListener("change", applyHighlights);
  form.addEventListener("reset", function () {
    window.setTimeout(function () {
      clearHighlights();
      var firstInput = form.querySelector('input[name="goal"]');
      if (firstInput) firstInput.focus();
    }, 0);
  });
})();
