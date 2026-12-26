/* achallengetomove.com: Google Analytics 4 tag + event tracking (the ONLY GA file for this site).
 * Measurement ID: G-CZNZSJ2290 (set in GA_ID below). If GA_ID is ever reset to a
 * G-XXXX... placeholder, gtag.js is not loaded and nothing is sent.
 */
(function () {
  'use strict';
  var GA_ID = 'G-CZNZSJ2290'; // <-- GA4 Measurement ID goes here

  if (!/^G-XXXX/i.test(GA_ID)) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
    window.gtag('js', new Date());
    if (window.ACTM_GA_APP) {
      /* App mode (the 5K and 10K app): its URL hash can hold a magic-link token, a gift code or a Stripe
         session id, so nothing from the hash or query string is ever sent. Only the screen name is.
         No page_view is sent automatically; one is sent here and on each screen change. */
      var cleanLoc = function () {
        var h = (location.hash || '').replace(/^#/, '').split(/[?&]/)[0];
        return location.origin + location.pathname + (/^[a-z0-9-]+$/i.test(h) ? '#' + h : '');
      };
      var cleanRef = function () {
        try { return document.referrer ? new URL(document.referrer).origin + '/' : ''; } catch (e) { return ''; }
      };
      var view = function () {
        var loc = cleanLoc();
        window.gtag('set', { page_location: loc, page_referrer: cleanRef() });
        window.gtag('event', 'page_view', { page_location: loc, page_referrer: cleanRef(), page_title: document.title });
      };
      window.gtag('config', GA_ID, { send_page_view: false, page_location: cleanLoc(), page_referrer: cleanRef() });
      view();
      window.addEventListener('hashchange', view);
    } else {
      window.gtag('config', GA_ID);
    }
  }

  /* ---- GA4 events (same names and params on every Coach Salim site) ----
     amazon_click  : link to amazon.com / a.co / amzn.to -> link_url, link_text, asin, page_location
     buy_app_click : link to buy.stripe.com              -> link_url, product
     app_buy_click : Get the app links to an in-app buy screen -> app_name, page_path, link_url
     generate_lead : <form data-ga-lead="form_name"> submitted (after the site's own validation)
     No names, emails or other personal data are ever sent. Links keep working as normal:
     we never call preventDefault, and transport_type 'beacon' lets the hit survive navigation. */
  function send(name, params) {
    try { if (typeof window.gtag === 'function') window.gtag('event', name, params); } catch (e) {}
  }
  window.gaEvent = send;

  function label(a) {
    var img = a.querySelector('img[alt]');
    var t = a.getAttribute('aria-label') || (a.textContent || '').trim() || (img && img.alt) || a.title || '';
    return t.replace(/\s+/g, ' ').trim().slice(0, 100);
  }
  var AMAZON = /(^|\.)(amazon\.com|a\.co|amzn\.to)$/i;

  function normPath(p) {
    p = p || '/';
    p = p.replace(/\/index\.html?$/i, '/');
    if (p.charAt(p.length - 1) !== '/' && !/\.[a-z0-9]+$/i.test(p.split('/').pop())) p += '/';
    return p;
  }
  function appBuyName(pagePath, destPath) {
    var page = normPath(pagePath);
    if (page === '/75-adaptive/') return '75 Adaptive';
    if (page === '/75-all-in/') return '75 All-In';
    if (page === '/5k-to-half-marathon/') return '5K to Half Marathon';
    if (destPath === '/5k-to-half-marathon/app/') return '5K to Half Marathon';
    if (destPath === '/75-day/app/') return '75 Adaptive';
    return '';
  }
  function isAppBuyLink(u) {
    if (u.origin !== location.origin) return false;
    var dest = normPath(u.pathname);
    var hash = (u.hash || '').replace(/^#/, '').split('?')[0];
    return (dest === '/75-day/app/' || dest === '/5k-to-half-marathon/app/') && (hash === '/buy' || hash.indexOf('/buy/') === 0);
  }

  // One delegated listener (capture phase, so other handlers can't swallow it).
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    var u;
    try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (AMAZON.test(u.hostname)) {
      var m = u.pathname.match(/\/dp\/([A-Z0-9]{10})(?:[/?]|$)/i);
      send('amazon_click', {
        link_url: u.href,
        link_text: label(a),
        asin: m ? m[1].toUpperCase() : (a.getAttribute('data-asin') || '(none)'),
        page_location: location.href,
        transport_type: 'beacon'
      });
    } else if (u.hostname === 'buy.stripe.com') {
      send('buy_app_click', {
        link_url: u.href,
        product: a.getAttribute('data-product') || label(a),
        transport_type: 'beacon'
      });
    } else if (isAppBuyLink(u)) {
      var dest = normPath(u.pathname);
      var appName = appBuyName(location.pathname, dest);
      if (!appName) return;
      send('app_buy_click', {
        app_name: appName,
        page_path: location.pathname,
        link_url: u.href,
        transport_type: 'beacon'
      });
    }
  }, true);

  // generate_lead on forms marked data-ga-lead. Bubble phase on document, so it runs after the
  // form's own submit handler; skipped if that handler blocked the submit (failed validation).
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || !f.getAttribute || !f.getAttribute('data-ga-lead') || e.defaultPrevented) return;
    send('generate_lead', { form_name: f.getAttribute('data-ga-lead'), transport_type: 'beacon' });
  });
})();
