/* Follow-Up Engine kit: push reminder handlers. Loaded into the app's service worker with importScripts("./js/fe/push-sw.js").
 * Harmless while nobody has a push subscription. Reminders never carry health details (Attorney): the server sends only streak, day count or access dates.
 * A tap opens the app's own page (this worker's scope), never another site. */
self.addEventListener("push", function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data && e.data.text() }; }
  var icon = self.FE_ICON || (self.registration.scope + "icons/icon-192.png"); // an app with a different icon file sets self.FE_ICON before importScripts
  e.waitUntil(self.registration.showNotification(d.title || "Coach Salim Heyaime LLC", { body: d.body || "", icon: icon, badge: icon, tag: "fe-reminder", renotify: true, data: { url: self.registration.scope } }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var u = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if ("focus" in cs[i]) return cs[i].focus(); }
    return clients.openWindow(u);
  }));
});
