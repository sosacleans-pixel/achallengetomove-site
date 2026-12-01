/* Sales switch for the 5K to Half Marathon app. A classic script, loaded before the app.
   on: false  Sales are closed. The app shows a short "not on sale yet" screen. It makes no network calls and does not open.
   on: true   The app asks for an email sign-in and a paid (or redeemed gift) access period before it opens.
   Salim turns sales on (see the backend README, "5K to Half Marathon"); until then this stays false.
   While on, the app loads the Health and safety acknowledgement script itself after sign-in, so the order is:
   sign-in, health acknowledgement, plan. */
window.ACTM_HM_SALES = { on: false };
