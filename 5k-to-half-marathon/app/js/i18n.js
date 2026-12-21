/* Gate screen text for the 5K to Half Marathon app, English and Spanish.
   The English and Spanish versions of each text have the same meaning. The training screens themselves are in English;
   the sign-in, purchase, gift, access-ended, health and legal screens are also in Spanish. */

const LANG_KEY = "half-marathon-lang";

export function getLang() {
  try {
    const v = localStorage.getItem(LANG_KEY);
    if (v === "es" || v === "en") return v;
    // Follow the language chosen on the Health and safety screen if there is no choice of our own yet.
    const ack = JSON.parse(localStorage.getItem("actm.healthAck.5k-to-half-marathon") || "null");
    if (ack && ack.lang === "es") return "es";
  } catch {}
  return String(navigator.language || "en").toLowerCase().startsWith("es") ? "es" : "en";
}

export function setLang(lang) {
  try {
    localStorage.setItem(LANG_KEY, lang === "es" ? "es" : "en");
  } catch {}
}

export const LANG_KEY_NAME = LANG_KEY;

export const STR = {
  hm_closed_title: { en: "Not on sale yet", es: "Aún no está a la venta" },
  hm_closed_body: { en: "5K to Half Marathon is not on sale yet, so this app is not open. You can ask to be notified on the product page.", es: "5K to Half Marathon aún no está a la venta, así que esta app todavía no está abierta. Puedes pedir que te avisemos en la página del producto." },
  hm_closed_link: { en: "Go to the product page", es: "Ir a la página del producto" },
  hm_plan_net: { en: "We could not load your plan. It downloads once after you sign in, so you need a connection the first time. Check your connection and try again.", es: "No pudimos cargar tu plan. Se descarga una vez después de iniciar sesión, así que necesitas conexión la primera vez. Revisa tu conexión e inténtalo de nuevo." },
  hm_plan_err: { en: "We could not load your plan right now. Try again in a minute.", es: "No pudimos cargar tu plan en este momento. Inténtalo de nuevo en un minuto." },
  acc_delete_confirm: { en: "Delete your training data from this device? This cannot be undone.", es: "¿Borrar tus datos de entrenamiento de este dispositivo? Esto no se puede deshacer." },
  acc_signin_title: { en: "Sign in", es: "Inicia sesión" },
  acc_signin_lead: { en: "Enter your email and we will send you a sign-in link. There is no password. We use your email only to find your purchase and to send you the link.", es: "Escribe tu correo electrónico y te enviaremos un enlace para iniciar sesión. No hay contraseña. Usamos tu correo solo para encontrar tu compra y enviarte el enlace." },
  acc_signin_buy_title: { en: "Sign in to buy", es: "Inicia sesión para comprar" },
  acc_signin_buy_lead: { en: "Enter your email and we will send you a sign-in link. Open that link to finish your one-time purchase. No password needed.", es: "Escribe tu correo electrónico y te enviaremos un enlace para iniciar sesión. Abre ese enlace para completar tu compra única. No necesitas contraseña." },
  acc_signin_paid: { en: "Payment received. Sign in with the email you used at checkout to open the app.", es: "Pago recibido. Inicia sesión con el correo que usaste al pagar para abrir la app." },
  acc_email: { en: "Email", es: "Correo electrónico" },
  acc_send_link: { en: "Send me the link", es: "Envíame el enlace" },
  acc_link_sent: { en: "Check your email for the sign-in link, then open it on this device. If you don't see it, check your spam folder.", es: "Revisa tu correo para ver el enlace de inicio de sesión y ábrelo en este dispositivo. Si no lo ves, revisa tu carpeta de spam." },
  acc_link_failed: { en: "We could not send the link. Check the email address and try again.", es: "No pudimos enviar el enlace. Revisa el correo electrónico e inténtalo de nuevo." },
  acc_link_expired: { en: "That sign-in link has expired or was already used. Request a new one below.", es: "Ese enlace venció o ya se usó. Pide uno nuevo abajo." },
  acc_link_bad: { en: "That sign-in link did not work. Request a new one below.", es: "Ese enlace no funcionó. Pide uno nuevo abajo." },
  acc_checking: { en: "Checking your access...", es: "Comprobando tu acceso..." },
  acc_net_title: { en: "No connection", es: "Sin conexión" },
  acc_net: { en: "We could not reach the server, so we can't check your access right now. Check your connection and try again.", es: "No pudimos conectarnos al servidor, así que ahora no podemos comprobar tu acceso. Revisa tu conexión e inténtalo de nuevo." },
  acc_retry: { en: "Try again", es: "Intentar de nuevo" },
  acc_signout: { en: "Sign out", es: "Cerrar sesión" },
  acc_continue: { en: "Continue", es: "Continuar" },
  acc_back: { en: "Back", es: "Atrás" },
  acc_buy_title: { en: "Get 5K to Half Marathon", es: "Consigue 5K to Half Marathon" },
  acc_includes: { en: "One purchase includes the 16-week Beginner and 12-week Average half marathon plans (3 or 4 run days a week), each with strength sessions.", es: "Una compra incluye los planes de media maratón de 16 semanas (Beginner) y de 12 semanas (Average), con 3 o 4 días de carrera por semana y sesiones de fuerza." },
  acc_prereq: { en: "For adults 18 and older who can already do 30 minutes of easy running or run-walk.", es: "Para adultos de 18 años o más que ya pueden hacer 30 minutos de carrera suave o de correr y caminar." },
  acc_summary: { en: "One-time payment of $6.99. 12 months of access, starting today and ending {end}. No automatic renewal. Refunds within 3 days. The app is in English; its health, safety, privacy and legal screens are also in Spanish.", es: "Pago único de $6.99. 12 meses de acceso, desde hoy hasta el {end}. Sin renovación automática. Reembolsos dentro de 3 días. La app está en inglés; sus pantallas de salud, seguridad, privacidad y legales también están en español." },
  acc_summary_gift: { en: "One-time payment of $6.99 for a gift code. The recipient gets 12 months of access. Access starts on the day the gift is redeemed, or the day after the recipient's current access ends if they already have access. The code can be redeemed until {redeemBy}, 5 years after the purchase. No automatic renewal. Refunds within 3 days, and a gift only while the code has not been redeemed. The app is in English; its health, safety, privacy and legal screens are also in Spanish.", es: "Pago único de $6.99 por un código de regalo. Quien lo reciba tendrá 12 meses de acceso. El acceso empieza el día en que se canjea el regalo, o el día después de que termine el acceso actual de quien lo recibe si ya tiene acceso. El código se puede canjear hasta el {redeemBy}, 5 años después de la compra. Sin renovación automática. Reembolsos dentro de 3 días, y un regalo solo mientras el código no se haya canjeado. La app está en inglés; sus pantallas de salud, seguridad, privacidad y legales también están en español." },
  acc_refund: { en: "You can request a full refund within 3 days (72 hours) of purchase by emailing coachsalimheyaime@gmail.com from, or including, the email you used at checkout. A gift can be refunded within 3 days of purchase only if the gift code has not been redeemed.", es: "Puedes pedir un reembolso completo dentro de los 3 días (72 horas) posteriores a tu compra escribiendo a coachsalimheyaime@gmail.com desde el correo electrónico que usaste al pagar (o incluyendo ese correo en tu mensaje). Un regalo se puede reembolsar dentro de los 3 días posteriores a la compra solo si el código de regalo no se ha canjeado." },
  acc_terms_link: { en: "Purchase terms", es: "Términos de compra" },
  acc_health_link: { en: "Health and safety information", es: "información de salud y seguridad" },
  acc_buy_btn: { en: "Buy for $6.99", es: "Comprar por $6.99" },
  acc_gift_btn: { en: "Buy as a gift for $6.99", es: "Comprar como regalo por $6.99" },
  acc_have_code: { en: "I have a gift code", es: "Tengo un código de regalo" },
  acc_gift_heading: { en: "Giving it as a gift?", es: "¿Lo regalas?" },
  acc_opening: { en: "Opening checkout...", es: "Abriendo el pago..." },
  acc_checkout_err: { en: "We could not start checkout. Try again in a minute.", es: "No pudimos iniciar el pago. Inténtalo de nuevo en un minuto." },
  acc_not_open: { en: "Checkout is not open yet.", es: "El pago aún no está abierto." },
  acc_paid_title: { en: "Thank you", es: "Gracias" },
  acc_paid_wait: { en: "We are confirming your payment. This usually takes a few seconds.", es: "Estamos confirmando tu pago. Normalmente tarda unos segundos." },
  acc_paid_slow: { en: "Your payment is taking longer to confirm. You can try again in a minute. If it still doesn't open, email coachsalimheyaime@gmail.com from, or including, the email you used at checkout.", es: "Tu pago está tardando más en confirmarse. Puedes intentarlo de nuevo en un minuto. Si aún no se abre, escribe a coachsalimheyaime@gmail.com desde el correo electrónico que usaste al pagar (o incluyéndolo en tu mensaje)." },
  acc_paid_ok: { en: "Your access is active until {end}.", es: "Tu acceso está activo hasta el {end}." },
  acc_gift_title: { en: "Your gift code", es: "Tu código de regalo" },
  acc_rcpt_name: { en: "Recipient's name", es: "Nombre de quien recibe el regalo" },
  acc_rcpt_email: { en: "Recipient's email", es: "Correo electrónico de quien recibe el regalo" },
  acc_rcpt_from: { en: "Your name, shown to the recipient (optional)", es: "Tu nombre, que verá quien recibe el regalo (opcional)" },
  acc_rcpt_note: { en: "After checkout, we email the gift code to the recipient at this address, and you get a copy in your receipt. We use their name and email only to deliver the gift.", es: "Después de pagar, enviamos el código de regalo por correo electrónico a quien lo recibe, a la dirección que nos des, y tú recibes una copia en tu recibo. Usamos su nombre y su correo solo para entregar el regalo." },
  acc_rcpt_name_err: { en: "Names can't contain links, @ or slashes.", es: "Los nombres no pueden contener enlaces, @ ni barras." },
  acc_rcpt_err: { en: "Enter the recipient's name and a valid email address.", es: "Escribe el nombre de quien recibe el regalo y un correo electrónico válido." },
  acc_gift_sent: { en: "We are emailing this code to {name} at {email}. You can also give it to them yourself. Their access lasts 12 months. Access starts on the day the gift is redeemed, or the day after the recipient's current access ends if they already have access.", es: "Estamos enviando este código por correo electrónico a {name}, a la dirección {email}. También puedes dárselo tú. Su acceso dura 12 meses. El acceso empieza el día en que se canjea el regalo, o el día después de que termine el acceso actual de quien lo recibe si ya tiene acceso." },
  acc_gift_lead: { en: "Share this code with the person you are giving it to. Their access lasts 12 months. Access starts on the day the gift is redeemed, or the day after the recipient's current access ends if they already have access.", es: "Comparte este código con la persona a quien se lo regalas. Su acceso dura 12 meses. El acceso empieza el día en que se canjea el regalo, o el día después de que termine el acceso actual de quien lo recibe si ya tiene acceso." },
  acc_gift_redeemby: { en: "Redeem by {date}. That is 5 years from the purchase date.", es: "Canjéalo hasta el {date}. Son 5 años a partir de la fecha de compra." },
  acc_gift_nofees: { en: "There are no fees for an unused code.", es: "Un código sin usar no tiene cargos." },
  acc_gift_pending: { en: "Your gift is still being confirmed. Try again in a minute.", es: "Tu regalo aún se está confirmando. Inténtalo de nuevo en un minuto." },
  acc_gift_notyours: { en: "Sign in with the email you used at checkout to see this code.", es: "Inicia sesión con el correo que usaste al pagar para ver este código." },
  acc_gift_used: { en: "This code has been redeemed.", es: "Este código ya se canjeó." },
  acc_gift_refunded: { en: "This gift was refunded and the code no longer works.", es: "Este regalo se reembolsó y el código ya no funciona." },
  acc_copy: { en: "Copy gift message", es: "Copiar mensaje de regalo" },
  acc_copied: { en: "Gift message copied", es: "Mensaje de regalo copiado" },
  acc_gift_msg: { en: "A gift for you: the A Challenge to Move 5K to Half Marathon app. Gift code: {code}. Redeem it at https://achallengetomove.com/5k-to-half-marathon/app/ by {date}. No fees. Your 12 months of access start when you redeem it, or the day after your current access ends if you already have access.", es: "Un regalo para ti: la app 5K to Half Marathon de A Challenge to Move. Código de regalo: {code}. Canjéalo en https://achallengetomove.com/5k-to-half-marathon/app/ hasta el {date}. Sin cargos. Tus 12 meses de acceso empiezan cuando lo canjees, o el día después de que termine tu acceso actual si ya tienes acceso." },
  acc_redeem_title: { en: "Redeem a gift code", es: "Canjea un código de regalo" },
  acc_redeem_code: { en: "Gift code", es: "Código de regalo" },
  acc_check_code: { en: "Check code", es: "Revisar código" },
  acc_redeem_info: { en: "This code can be redeemed until {date}. Your 12 months of access start today, or the day after your current access ends if you already have access.", es: "Este código se puede canjear hasta el {date}. Tus 12 meses de acceso empiezan hoy, o el día después de que termine tu acceso actual si ya tienes acceso." },
  acc_adult: { en: "I am 18 or older.", es: "Tengo 18 años o más." },
  acc_accept: { en: "I have read and accept the {terms} and the {health}.", es: "He leído y acepto los {terms} y la {health}." },
  acc_redeem_btn: { en: "Redeem my gift", es: "Canjear mi regalo" },
  acc_redeem_ok: { en: "Your gift is redeemed. Your access is active until {end}.", es: "Tu regalo está canjeado. Tu acceso está activo hasta el {end}." },
  acc_err_notfound: { en: "That code wasn't found. Check it and try again.", es: "No encontramos ese código. Revísalo e inténtalo de nuevo." },
  acc_err_used: { en: "That code has already been redeemed.", es: "Ese código ya se canjeó." },
  acc_err_expired: { en: "That code is past its redeem-by date.", es: "Ese código ya pasó su fecha límite para canjearse." },
  acc_err_refunded: { en: "That code was refunded and can't be redeemed.", es: "Ese código se reembolsó y no se puede canjear." },
  acc_err_generic: { en: "We could not redeem the code. Try again in a minute.", es: "No pudimos canjear el código. Inténtalo de nuevo en un minuto." },
  acc_expired_title: { en: "Your access has ended", es: "Tu acceso terminó" },
  acc_expired_on: { en: "Your Access Period ended on {end}.", es: "Tu Período de acceso terminó el {end}." },
  acc_expiry_note: { en: "When your Access Period ends, the app no longer opens your plan. Your training data stays on this device until you delete it, and after you sign in you can still export or delete it from the access-ended screen. You can also buy a new 12-month Access Period or redeem a gift code from this screen.", es: "Cuando termine tu Período de acceso, la app ya no abre tu plan. Lo que anotaste se queda en este dispositivo hasta que lo borres y, después de iniciar sesión, aún puedes exportarlo o borrarlo desde la pantalla de acceso terminado. También puedes comprar un nuevo Período de acceso de 12 meses o canjear un código de regalo desde esta pantalla." },
  acc_buy_again: { en: "Buy again", es: "Volver a comprar" },
  acc_redeem_gift: { en: "Redeem a gift", es: "Canjear un regalo" },
  acc_export: { en: "Export my training data", es: "Exportar mis datos de entrenamiento" },
  acc_delete: { en: "Delete my training data from this device", es: "Borrar mis datos de entrenamiento de este dispositivo" },
  acc_settings_title: { en: "Access", es: "Acceso" },
  acc_settings_until: { en: "Your access ends on {end}.", es: "Tu acceso termina el {end}." },
  acc_settings_note: { en: "Signing out does not delete your training data on this device.", es: "Cerrar sesión no borra tus datos de entrenamiento en este dispositivo." },
};

export function t(key, vars) {
  const row = STR[key];
  const lang = getLang();
  let s = row ? row[lang] || row.en : key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}
