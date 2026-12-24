/**
 * Subtle photo parallax for prominent marketing photographs.
 * Desktop: follow the pointer. Phone: device tilt when allowed, otherwise
 * gentle scroll parallax. No camera. Honors prefers-reduced-motion.
 */
(function () {
  "use strict";

  var nodes = Array.prototype.slice.call(document.querySelectorAll("[data-photo-parallax]"));
  if (!nodes.length) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var finePointer = window.matchMedia("(pointer: fine)");
  var MAX = 8;
  var targetX = 0;
  var targetY = 0;
  var currentX = 0;
  var currentY = 0;
  var raf = 0;
  var mode = "none";
  var tiltReady = false;
  var permissionAsked = false;
  var tiltTimer = 0;

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function setMode(next) {
    mode = next;
    document.documentElement.setAttribute("data-photo-parallax-mode", next);
  }

  function apply() {
    raf = 0;
    currentX += (targetX - currentX) * 0.16;
    currentY += (targetY - currentY) * 0.16;
    if (Math.abs(targetX - currentX) < 0.05) currentX = targetX;
    if (Math.abs(targetY - currentY) < 0.05) currentY = targetY;

    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      el.style.transform = "translate3d(" + currentX.toFixed(2) + "px," + currentY.toFixed(2) + "px,0)";
      el.setAttribute("data-parallax-x", currentX.toFixed(2));
      el.setAttribute("data-parallax-y", currentY.toFixed(2));
    }

    if (currentX !== targetX || currentY !== targetY) {
      raf = window.requestAnimationFrame(apply);
    }
  }

  function queue() {
    if (!raf) raf = window.requestAnimationFrame(apply);
  }

  function clearMotion() {
    targetX = 0;
    targetY = 0;
    currentX = 0;
    currentY = 0;
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].style.transform = "";
      nodes[i].removeAttribute("data-parallax-x");
      nodes[i].removeAttribute("data-parallax-y");
    }
  }

  function onPointer(e) {
    if (mode !== "pointer") return;
    var x = (e.clientX / window.innerWidth) * 2 - 1;
    var y = (e.clientY / window.innerHeight) * 2 - 1;
    targetX = clamp(x, -1, 1) * MAX;
    targetY = clamp(y, -1, 1) * MAX;
    queue();
  }

  function onTilt(e) {
    if (mode !== "tilt") return;
    if (e.gamma == null && e.beta == null) return;
    tiltReady = true;
    if (tiltTimer) {
      window.clearTimeout(tiltTimer);
      tiltTimer = 0;
    }
    var x = clamp((e.gamma || 0) / 24, -1, 1);
    var y = clamp(((e.beta || 0) - 45) / 24, -1, 1);
    targetX = x * MAX;
    targetY = y * MAX;
    queue();
  }

  function onScroll() {
    if (mode !== "scroll") return;
    var mid = window.innerHeight / 2;
    var sum = 0;
    var count = 0;
    for (var i = 0; i < nodes.length; i++) {
      var rect = nodes[i].getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) continue;
      var center = rect.top + rect.height / 2;
      sum += clamp((center - mid) / mid, -1, 1);
      count++;
    }
    targetX = 0;
    targetY = count ? (sum / count) * -MAX : 0;
    queue();
  }

  function stopScroll() {
    window.removeEventListener("scroll", onScroll);
  }

  function startScroll() {
    stopScroll();
    setMode("scroll");
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function startTilt() {
    stopScroll();
    tiltReady = false;
    setMode("tilt");
    window.addEventListener("deviceorientation", onTilt, { passive: true });
    tiltTimer = window.setTimeout(function () {
      if (!tiltReady && mode === "tilt") startScroll();
    }, 1200);
  }

  function askTiltPermission() {
    if (permissionAsked) return;
    permissionAsked = true;
    var req = window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission;
    if (typeof req !== "function") {
      startTilt();
      return;
    }
    req.call(DeviceOrientationEvent).then(function (state) {
      if (state === "granted") startTilt();
      else startScroll();
    }).catch(function () {
      startScroll();
    });
  }

  function startPhone() {
    var needsPermission = window.DeviceOrientationEvent &&
      typeof DeviceOrientationEvent.requestPermission === "function";
    if (needsPermission) {
      startScroll();
      window.addEventListener("touchend", askTiltPermission, { passive: true, once: true });
      return;
    }
    if (window.DeviceOrientationEvent) startTilt();
    else startScroll();
  }

  function start() {
    if (reduceMotion.matches) {
      setMode("reduced");
      clearMotion();
      return;
    }

    if (finePointer.matches) {
      setMode("pointer");
      window.addEventListener("pointermove", onPointer, { passive: true });
      return;
    }

    startPhone();
  }

  if (typeof reduceMotion.addEventListener === "function") {
    reduceMotion.addEventListener("change", function () {
      window.location.reload();
    });
  }

  start();
})();
