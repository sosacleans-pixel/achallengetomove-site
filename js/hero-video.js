(function () {
  var video = document.querySelector(".hx-hero2-video");
  if (!video) return;
  var query = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function stopIfReduced() {
    if (query && query.matches) {
      video.pause();
      if (video.parentNode) video.parentNode.removeChild(video);
    }
  }
  stopIfReduced();
  if (query && query.addEventListener) query.addEventListener("change", stopIfReduced);
})();
