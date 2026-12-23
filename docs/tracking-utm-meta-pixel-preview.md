# PREVIEW: Sprint 1 tracking (UTM capture) and marketing-page Meta Pixel support

Branch: preview/tracking-and-meta-pixel (local only, based on origin/main 694ac46).
Status: preview only. Nothing here is live. Needs Attorney Gate 3 privacy clearance and Salim's
explicit yes before anything is published, migrated or deployed.

## 1. UTM capture (first party only)

New file js/utm.js. Loaded on: / , /book/ , /book/try/ , /doing-a-5k/ , /5k-to-half-marathon/ ,
/75-adaptive/ , /75-all-in/ , /whole-food-plan/ , /gear/ .

- Reads utm_source, utm_medium, utm_campaign, utm_content (and utm_term if present) from the URL.
- Remembers them for the current browser tab in sessionStorage (key actm.utm). No cookies, no
  third-party calls. A later tagged landing in the same tab replaces the stored set.
- Cleans values: keeps letters, digits, dot, underscore, hyphen; other characters become a hyphen;
  trims; caps at 100 characters.
- Copies the tags onto every link to /book/try/ (from /book/ and from the home page), so the trial
  page receives them in its URL even when the link opens in a new tab.
- /book/try/ adds utm_source, utm_medium, utm_campaign, utm_content to the trial_signups insert
  (null when absent). If the table rejects the insert with HTTP 400 (for example the columns are
  not there yet), the page sends the same sign-up again without the UTM fields, so no lead is lost.
- The home notify form (js/notify.js) adds the same four fields to its actm-notify request. The
  live function ignores fields it does not know, so this is safe before the function is updated.
- Amazon links are not changed. Amazon attribution stays with the existing associate tag and the
  GA4 amazon_click event (GA4 records session campaign from the landing URL by itself).

## 2. Stripe

The only Stripe link on achallengetomove.com is the 30-Day Whole Food Plan Payment Link
https://buy.stripe.com/dRm6oHdGW4SJgtQbv34ko03 (plink_1URcKBHF4792IyqdjkVZt6wY, active), shown on
/whole-food-plan/ (two buttons). The home page only names it inside structured data.
The book is sold on Amazon, not through Stripe.

When campaign tags are present, js/utm.js adds ?client_reference_id=VALUE to those Payment Link
buttons, on click as well. Format (max 200 characters, only A-Z a-z 0-9 _ -):

    utm_source-<v>_utm_medium-<v>_utm_campaign-<v>_utm_content-<v>[_utm_term-<v>]

Example: utm_source-meta_utm_medium-paid_utm_campaign-sprint1_utm_content-v1

Webhook safety: the Whole Food Plan webhook recognises purchases by payment_link plus price and
does not read client_reference_id (achallengetomove-backend supabase/functions/_shared/wf-core.ts).
Payment Links accept client_reference_id as a URL parameter natively. No Stripe object changes.

App checkouts created by backend Checkout Sessions (ladder-checkout, hm-checkout, s75-checkout)
run inside the apps, which are excluded pages. They are not touched. Some of those flows use
client_reference_id for a signed-in user id, so UTMs must not be put there.

## 3. Meta Pixel and domain verification (marketing pages only)

New file js/meta-pixel.js with PIXEL_ID = '' (empty placeholder). While empty it returns at once
and makes no request to Meta. When a numeric ID is set later it loads fbevents.js and sends
PageView only. It also checks the path against its own allowlist, so it does nothing on any other
page even if added by mistake.

Allowlist (script tag added): / , /book/ , /doing-a-5k/ , /5k-to-half-marathon/ , /75-adaptive/ ,
/75-all-in/ , /whole-food-plan/ , /gear/ .

Denylist (no Meta script, no reference at all): /book/try/ , /doing-a-5k/app/ ,
/5k-to-half-marathon/app/ , /75-day/app/ , /whole-food-plan/app/ , /whole-food-plan/sample/ ,
/health-safety/ , /privacy/ , /privacy/consumer-health-data/ , /purchase-terms/ , /404.html ,
/store/ , /holiday-challenge/ , /22-day-7-minute-workout/ (the last three are redirects),
and every Stripe checkout page (hosted by Stripe).

Domain verification: no meta tag is added. A comment on / only marks where
<meta name="facebook-domain-verification" content="CODE"> would go once the code exists.

Not wired: Lead, InitiateCheckout, Purchase, custom events, Meta Conversions API.

## 4. Steps for after approval (none done)

1. Supabase SQL: run supabase/sql/add_utm_columns.sql (idempotent) on project olncfwohfpgpmygxjpcm.
   First run the read-only grant check written in that file for trial_signups.
2. Redeploy Edge Function actm-notify from supabase/functions/actm-notify/index.ts
   (keep verify_jwt = false).
3. Publish the site from this branch (merge to main only with Salim's yes).
4. GA4 property G-CZNZSJ2290 (properties/559500228): Admin > Events (or Key events) > mark
   amazon_click, trial_signup, trial_complete and sign_up as key events. trial_signup,
   trial_complete and sign_up have not been recorded yet, so they may need "New key event" by name.
5. Send one real test through /book/try/ with UTM tags and one through the notify form, and check
   the rows carry the tags.
6. Meta Pixel ID and domain verification code: only after Salim links Meta Business Suite, and only
   after the privacy policy update below is cleared.

## 5. Privacy note for Attorney

The privacy policy and the Consumer Health Data Privacy Policy describe Google Analytics and say
data is never used or shared for advertising. Turning the Meta Pixel on would need those pages
updated first. The Pixel stays off (empty ID) in this preview.
