/* App Wellness Consultation config. PREVIEW BUILD: the card stays hidden in production while consultEnabled is false.
   Never put a secret here. Card copy: card-copy-v2-CLEARED.md (Attorney, Dec 8, 2026). */
window.CONSULT_CONFIG = {
  /* Master switch, off by default. The card shows in production only if this is true AND consultBookingUrl is a real
     https URL. ?consultpreview=1 shows the card for review even while this is false. */
  consultEnabled: false,
  /* One booking page: Cal.com with Stripe connected (pick a slot and pay $35 in one step). */
  consultBookingUrl: "https://cal.com/coachsalim/app-wellness-consultation",

  /* Small print under the button. Cleared v2 text (card-copy-v2-CLEARED.md).
     Empty = this same cleared text is used from the script. Set false to hide the line. */
  consultPolicyText: "Optional. 45-minute online video call. $35 paid when you book. Full refund if you cancel within 3 business days of booking or at least 24 hours before your call. After that, if you cancel less than 24 hours before your call or miss it, the $35 isn't refunded, but you get one courtesy reschedule. Details in the Consultation Terms.",
  consultPolicyTextEs: "Opcional. Videollamada en l\u00ednea de 45 minutos. Los $35 se pagan al reservar. Reembolso completo si cancelas dentro de los 3 d\u00edas h\u00e1biles despu\u00e9s de reservar o al menos 24 horas antes de tu llamada. Pasado ese plazo, si cancelas con menos de 24 horas de aviso o no te presentas, los $35 no se reembolsan, pero tienes un cambio de horario de cortes\u00eda. Detalles en los T\u00e9rminos de la Consulta (en ingl\u00e9s).",

  /* Optional extra line above the button. Empty = hidden: the cleared v2 credit wording is part of the body. */
  consultCreditNote: "",
  consultCreditNoteEs: "",

  /* Consultation Terms page (proposed coachsalimheyaime.com/consult-terms/, not live).
     Empty or placeholder = "Consultation Terms" in the small print stays plain text. Set the full https:// URL only
     after that page is live. */
  consultTermsUrl: ""
};
