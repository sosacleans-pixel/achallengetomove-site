/* App Wellness Consultation config. PREVIEW BUILD: the card stays hidden in production while consultBookingUrl is a placeholder.
   Never put a secret here. */
window.CONSULT_CONFIG = {
  /* One booking page: Cal.com with Stripe connected (pick a slot and pay $35 in one step).
     Placeholder. Leave "{{BOOKING_URL}}" to keep the card hidden. Use the full https:// URL when it exists. */
  consultBookingUrl: "{{BOOKING_URL}}",

  /* Policy line under the button. Attorney-cleared text (web-manager-brief.md lines 25 and 49), with the forfeit rule.
     Empty = this same cleared text is used from the script. Set false to hide the line. */
  consultPolicyText: "Optional. 45-minute online video call. $35 paid when you book. Full refund if you cancel within 3 business days of booking. After that, free changes up to 24 hours before; inside 24 hours or a missed call, the $35 isn't refunded (one courtesy reschedule). Details in the Consultation Terms.",
  consultPolicyTextEs: "Opcional. Videollamada en l\u00ednea de 45 minutos. Pagas $35 al reservar. Reembolso completo si cancelas dentro de los 3 d\u00edas h\u00e1biles despu\u00e9s de reservar. Despu\u00e9s de eso, cambios sin costo hasta 24 horas antes; dentro de las 24 horas o si no asistes a la llamada, los $35 no se reembolsan (un cambio de horario de cortes\u00eda). Consulta los detalles en los T\u00e9rminos de la Consulta.", /* ES draft, for review */

  /* "$35 credited toward coaching" line, from the cleared card text (web-manager-brief.md line 46).
     Empty = this same cleared text is used from the script. Set false to hide the line. */
  consultCreditNote: "The $35 is credited toward coaching if you sign up within 30 days.",
  consultCreditNoteEs: "Los $35 se acreditan a tu coaching si te inscribes dentro de los 30 d\u00edas.", /* ES draft, for review */

  /* Consultation Terms page (proposed coachsalimheyaime.com/consult-terms/, not live).
     Empty or placeholder = "Consultation Terms" in the policy line stays plain text. Set the full https:// URL only
     after that page is live. */
  consultTermsUrl: ""
};
