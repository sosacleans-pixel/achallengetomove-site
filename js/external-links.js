/* Links that should open in a new tab (fallback for links added by JavaScript or missed in the HTML).
   Matches the coachsalimheyaime.com convention:
   - Any http(s) link whose hostname differs from this page's
   - Same-site links that lead to a different page (for example /book/, or /#apps from /book/)
   Each gets target="_blank" rel="noopener noreferrer", so the original page stays open.
   Same-page links stay in the same tab: #anchor jumps (such as #apps), skip-to-content links,
   app hash routes such as #/buy, and links back to the current page.
   mailto:, tel:, sms: and javascript: links are never touched.
   Doesn't cancel clicks, so the GA4 click events (beacon transport) fire exactly as before. */
(function () {
  'use strict';
  function addRel(a) {
    var rel = (a.getAttribute('rel') || '').split(/\s+/).filter(Boolean);
    if (rel.indexOf('noopener') === -1) rel.push('noopener');
    if (rel.indexOf('noreferrer') === -1) rel.push('noreferrer');
    a.setAttribute('rel', rel.join(' '));
  }
  function normPath(p) {
    p = p || '/';
    p = p.replace(/\/index\.html?$/i, '/');
    if (p.charAt(p.length - 1) !== '/' && !/\.[a-z0-9]+$/i.test(p.split('/').pop())) p += '/';
    return p;
  }
  function shouldOpenNewTab(href) {
    if (/^(#|\?)/.test(href)) return false;
    var u;
    try { u = new URL(href, location.href); } catch (e) { return false; }
    if (!/^https?:$/.test(u.protocol)) return false;
    if (u.hostname !== location.hostname) return true;
    return normPath(u.pathname) !== normPath(location.pathname);
  }
  function fix(a) {
    if (!a || !a.getAttribute) return;
    var href = a.getAttribute('href');
    if (href === null) return;
    if (a.hasAttribute('target')) {
      // Leave an explicit target alone, but complete rel on links that already open a new tab.
      if ((a.getAttribute('target') || '').toLowerCase() === '_blank' && shouldOpenNewTab(href)) addRel(a);
      return;
    }
    if (!shouldOpenNewTab(href)) return;
    a.setAttribute('target', '_blank');
    addRel(a);
  }
  function scan(root) {
    if (root.nodeName === 'A') fix(root);
    if (root.querySelectorAll) Array.prototype.forEach.call(root.querySelectorAll('a[href]'), fix);
  }
  scan(document);
  if (window.MutationObserver) {
    new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.type === 'attributes') fix(m.target);
        else Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) scan(n); });
      });
    }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
  }
  // Last check at click time (capture phase), for anything the observer hasn't processed yet.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (a) fix(a);
  }, true);
})();
