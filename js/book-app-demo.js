/* Home: interactive demo of the 22-Day / 7-Minute Workout Challenge companion app (preview only). */
(function () {
  'use strict';
  var demo = document.querySelector('[data-ba-demo]');
  if (!demo) return;
  var tabs = Array.prototype.slice.call(demo.querySelectorAll('[role="tab"]'));
  var panels = Array.prototype.slice.call(demo.querySelectorAll('[data-ba-panel]'));
  function select(i, focus) {
    tabs.forEach(function (t, j) {
      var on = i === j;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (p, j) { p.hidden = i !== j; });
    if (focus) tabs[i].focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(i, false); });
    t.addEventListener('keydown', function (e) {
      var n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = tabs.length - 1;
      if (n !== null) { e.preventDefault(); select(n, true); }
    });
  });
})();
