/* achallengetomove.com: first-party campaign tag (UTM) helper. PREVIEW.
 * Keeps utm_source, utm_medium, utm_campaign, utm_content (plus utm_term when present) from the
 * landing URL, remembers them for this browser tab only (sessionStorage, no cookies, nothing sent
 * to any third party), carries them onto links to the free Day 1 trial (/book/try/) and adds them
 * to the trial sign-up, the notify form and the Stripe Payment Link (client_reference_id).
 * Values are cleaned (letters, digits, dot, underscore, hyphen only) and capped at 100 characters.
 * Loaded only on the marketing pages that lead to the trial, the notify form or the Payment Link,
 * and on /book/try/ itself (first-party only; no Meta code is loaded there).
 */
(function () {
  'use strict';
  var KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var REQUIRED = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  var STORE = 'actm.utm';
  var MAX = 100;

  function clean(v) {
    if (v == null) return '';
    return String(v).trim().replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, MAX);
  }

  function fromUrl() {
    var out = {}, found = false, q;
    try { q = new URLSearchParams(location.search); } catch (e) { return null; }
    KEYS.forEach(function (k) {
      var v = clean(q.get(k));
      if (v) { out[k] = v; found = true; }
    });
    return found ? out : null;
  }

  function readStore() {
    try {
      var raw = sessionStorage.getItem(STORE);
      if (!raw) return {};
      var o = JSON.parse(raw), out = {};
      KEYS.forEach(function (k) { var v = clean(o && o[k]); if (v) out[k] = v; });
      return out;
    } catch (e) { return {}; }
  }

  function writeStore(o) {
    try { sessionStorage.setItem(STORE, JSON.stringify(o)); } catch (e) {}
  }

  // Last tagged landing in this tab wins; an untagged page view keeps what was stored.
  var current = fromUrl();
  if (current) writeStore(current); else current = readStore();

  function get() {
    var out = {};
    KEYS.forEach(function (k) { if (current[k]) out[k] = current[k]; });
    return out;
  }

  // Only the four required fields, always present, null when absent (for database rows).
  function fields() {
    var out = {};
    REQUIRED.forEach(function (k) { out[k] = current[k] || null; });
    return out;
  }

  function hasAny() {
    return KEYS.some(function (k) { return !!current[k]; });
  }

  function isTrialLink(a) {
    var u;
    try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return false; }
    if (u.origin !== location.origin) return false;
    var p = u.pathname.replace(/\/index\.html?$/i, '/');
    return p === '/book/try/' || p === '/book/try';
  }

  function isStripeLink(a) {
    var u;
    try { u = new URL(a.href, location.href); } catch (e) { return false; }
    return u.hostname === 'buy.stripe.com';
  }

  // Stripe client_reference_id: max 200 chars, only letters, digits, "_" and "-".
  // Format: utm_source-<v>_utm_medium-<v>_utm_campaign-<v>_utm_content-<v>[_utm_term-<v>]
  // Values cannot contain "_" after cleaning? They can (allowed), so decoding should split on the
  // known key names, not on "_".
  function stripeRef() {
    if (!hasAny()) return '';
    var parts = [];
    KEYS.forEach(function (k) {
      if (!current[k]) return;
      parts.push(k + '-' + current[k].replace(/[^A-Za-z0-9_-]+/g, '-'));
    });
    return parts.join('_').slice(0, 200).replace(/[-_]+$/, '');
  }

  function decorate(a) {
    if (!a || !a.getAttribute) return;
    if (isTrialLink(a)) {
      if (!hasAny()) return;
      var u = new URL(a.getAttribute('href'), location.href);
      KEYS.forEach(function (k) { if (current[k] && !u.searchParams.get(k)) u.searchParams.set(k, current[k]); });
      a.setAttribute('href', u.pathname + u.search + u.hash);
    } else if (isStripeLink(a)) {
      var ref = stripeRef();
      var s = new URL(a.href, location.href);
      if (ref) s.searchParams.set('client_reference_id', ref); else s.searchParams.delete('client_reference_id');
      a.setAttribute('href', s.toString());
    }
  }

  function decorateAll(root) {
    var list = (root || document).querySelectorAll('a[href]');
    for (var i = 0; i < list.length; i++) decorate(list[i]);
  }

  // Decorate right before navigation as well (covers links added later and keyboard activation).
  function onEvent(e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (a) decorate(a);
  }
  document.addEventListener('click', onEvent, true);
  document.addEventListener('auxclick', onEvent, true);
  document.addEventListener('contextmenu', onEvent, true);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { decorateAll(); });
  } else {
    decorateAll();
  }
  window.addEventListener('load', function () { decorateAll(); });

  window.ACTM_UTM = { get: get, fields: fields, hasAny: hasAny, stripeRef: stripeRef, decorateAll: decorateAll };
})();
