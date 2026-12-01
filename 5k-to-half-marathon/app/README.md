# 5K to Half Marathon app (STAGED, sales OFF)

Its own app, separate from Doing a 5K. The sales switch is `js/sales.js` (`window.ACTM_HM_SALES.on`). While it is `false` the app shows a
"not on sale yet" screen, makes no network calls, and never loads the plan. Nothing on the site links to this app yet; the product page still
says "Coming soon" with the Notify form.

With the switch on: email sign-in, paid-access check (Supabase `hm-access`), Health and safety acknowledgement, then the plan file is fetched from
`hm-plan` (active access only) and the app opens. The plan file is paid content and is NOT in this repository.

Tests: `HM_PLAN_FILE=/path/to/half-marathon-plan.json bash 5k-to-half-marathon/app/tests/run.sh` (without `HM_PLAN_FILE` the plan tests are skipped).
Go-live steps live in the backend README ("5K to Half Marathon").
