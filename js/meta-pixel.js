/* achallengetomove.com: Meta Pixel loader for marketing and landing pages only. PREVIEW.
 * PIXEL_ID is an empty placeholder. While it is empty this file makes ZERO network requests:
 * it does not load fbevents.js and sends nothing to Meta.
 * To turn it on later (only after Salim links Meta Business Suite, Attorney clears it and Salim
 * says yes to go live), set PIXEL_ID to the numeric Pixel ID from Meta Events Manager.
 * Only PageView is sent. No Lead, InitiateCheckout, Purchase or custom events are wired.
 * Safety guard: even if this file were ever added to another page by mistake, it does nothing
 * unless the path is on the marketing allowlist below. It must never be added to /book/try/,
 * any app, checkout, health-input, health-safety, privacy or terms page.
 */
(function () {
  'use strict';
  var PIXEL_ID = ''; // <-- Meta Pixel ID goes here (digits only). Empty = off, no requests.

  var ALLOWLIST = [
    '/',
    '/book/',
    '/doing-a-5k/',
    '/5k-to-half-marathon/',
    '/75-adaptive/',
    '/75-all-in/',
    '/whole-food-plan/',
    '/gear/'
  ];

  if (!/^[0-9]{5,20}$/.test(PIXEL_ID)) return;

  var path = location.pathname.replace(/\/index\.html?$/i, '/');
  if (path.charAt(path.length - 1) !== '/') path += '/';
  if (ALLOWLIST.indexOf(path) === -1 && path.indexOf('/guides/') !== 0) return;

  /* Standard Meta Pixel base code, PageView only. */
  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return;
    n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!f._fbq) f._fbq = n;
    n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
    t = b.createElement(e); t.async = !0; t.src = v;
    s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  window.fbq('init', PIXEL_ID);
  window.fbq('track', 'PageView');
})();
