/* App Wellness Consultation config. PREVIEW BUILD: the card stays hidden in production while consultBookingUrl is a placeholder.
   Fill these when Coach Salim HQ and Attorney send the details. Never put a secret here. */
window.CONSULT_CONFIG = {
  /* One booking page: Cal.com with Stripe connected (pick a slot and pay $35 in one step).
     Placeholder. Leave "{{BOOKING_URL}}" to keep the card hidden. Use the full https:// URL when it exists. */
  consultBookingUrl: "{{BOOKING_URL}}",

  /* Policy line under the button. Empty = hidden. Pending Attorney review.
     Draft: "Optional. 45-minute online video call. $35 paid when you book. Free reschedule up to 24 hours before." */
  consultPolicyText: "",
  consultPolicyTextEs: "", /* ES draft, for review */

  /* "$35 credited toward coaching" line. Empty = hidden. Pending Attorney review.
     Draft: "The $35 is credited toward coaching if you sign up within 30 days." */
  consultCreditNote: "",
  consultCreditNoteEs: "" /* ES draft, for review */
};
