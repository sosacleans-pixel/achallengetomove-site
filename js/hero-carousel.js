/**
 * Direction 3 Hero 6-App Interactive Swipeable Carousel
 * Supports Prev/Next buttons, pagination dots, clicking peeking side cards,
 * keyboard ArrowLeft/ArrowRight, and touch/pointer swipe on mobile & desktop.
 */
(function () {
  var root = document.querySelector("[data-d3-carousel]");
  if (!root) return;

  var stage = root.querySelector("[data-d3-stage]");
  var cards = Array.prototype.slice.call(root.querySelectorAll("[data-d3-card]"));
  var dots = Array.prototype.slice.call(root.querySelectorAll("[data-d3-dot]"));
  var prevBtn = root.querySelector("[data-d3-prev]");
  var nextBtn = root.querySelector("[data-d3-next]");
  var counter = root.querySelector("[data-d3-counter]");
  var total = cards.length;
  if (!total) return;

  // Start on index 1 ("5K and 10K plans") to match the approved hero layout
  var active = parseInt(root.getAttribute("data-initial-index") || "1", 10);
  if (isNaN(active) || active < 0 || active >= total) active = 1;

  function relOffset(idx, current) {
    var diff = (idx - current) % total;
    if (diff < 0) diff += total;
    // Map [0, 1, 2, 3, 4, 5] -> [0, 1, 2, 3, -2, -1]
    if (diff > Math.floor(total / 2)) diff -= total;
    return diff;
  }

  function render() {
    cards.forEach(function (card, idx) {
      var off = relOffset(idx, active);
      card.setAttribute("data-offset", String(off));
      var isFeatured = off === 0;
      card.classList.toggle("is-active", isFeatured);
      card.setAttribute("aria-current", isFeatured ? "true" : "false");
      if (off === 3 || off === -3) {
        card.setAttribute("aria-hidden", "true");
        card.setAttribute("tabindex", "-1");
      } else {
        card.removeAttribute("aria-hidden");
        card.setAttribute("tabindex", isFeatured ? "0" : "-1");
      }
    });

    dots.forEach(function (dot, idx) {
      var isCurrent = idx === active;
      dot.classList.toggle("is-active", isCurrent);
      dot.setAttribute("aria-pressed", isCurrent ? "true" : "false");
      if (isCurrent) {
        dot.setAttribute("aria-current", "true");
      } else {
        dot.removeAttribute("aria-current");
      }
    });

    if (counter) {
      counter.textContent = (active + 1) + " / " + total;
    }
  }

  function goTo(index) {
    active = ((index % total) + total) % total;
    render();
  }

  if (prevBtn) {
    prevBtn.addEventListener("click", function () {
      goTo(active - 1);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", function () {
      goTo(active + 1);
    });
  }

  dots.forEach(function (dot, idx) {
    dot.addEventListener("click", function () {
      goTo(idx);
    });
  });

  // Clicking a non-active peeking card brings it to center; clicking active card's link navigates normally
  cards.forEach(function (card, idx) {
    card.addEventListener("click", function (e) {
      if (idx !== active) {
        e.preventDefault();
        goTo(idx);
      }
    });
  });

  // Keyboard navigation
  root.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(active - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(active + 1);
    }
  });

  // Touch & pointer swipe support
  if (stage) {
    var startX = 0;
    var startY = 0;
    var tracking = false;
    var swiped = false;

    stage.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      startX = e.clientX;
      startY = e.clientY;
      tracking = true;
      swiped = false;
    });

    stage.addEventListener("pointermove", function (e) {
      if (!tracking) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        swiped = true;
        tracking = false;
        if (dx < 0) {
          goTo(active + 1);
        } else {
          goTo(active - 1);
        }
      }
    });

    stage.addEventListener("pointerup", function () {
      tracking = false;
    });

    stage.addEventListener("pointercancel", function () {
      tracking = false;
    });

    // Prevent accidental link click right after a swipe
    stage.addEventListener("click", function (e) {
      if (swiped) {
        e.preventDefault();
        e.stopPropagation();
        swiped = false;
      }
    }, true);
  }

  render();
})();
