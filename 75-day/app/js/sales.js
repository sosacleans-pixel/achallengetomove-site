/* Sales switch for the 75-Day apps. A classic script, loaded before the app.
   on: false  The app opens for everyone, as it always has. It makes no network calls of its own.
   on: true   The app asks for an email sign-in and a paid (or redeemed gift) access period before it opens.
   Salim turns sales on (see the backend README, "75-Day"); until then this stays false.
   While off, this file puts the Health and safety acknowledgement script on the page, exactly where the page used to.
   While on, the app loads that script itself after sign-in, so the order is: sign-in, health acknowledgement, readiness. */
window.ACTM_75_SALES = { on: false };
if (!window.ACTM_75_SALES.on) {
  document.write('<script src="../../js/health-ack.js" data-app="75-day"><\/script>');
}
