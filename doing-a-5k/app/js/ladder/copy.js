/* Customer copy from the Attorney's memo, word for word (EN and ES). v7 (Dec 6, 2026): §15.4 and §15.5 applied as written
 * (access 20 weeks on the 2-day plan, 14 weeks on the 3-, 4- and 5-day plans; head start; 10K safety paragraph 2). Strings marked
 * "[Pending legal review]" are not in the memo (ES tagline is a legal translation only; ES 12-minute routing line).
 * §11 (v6: names, access by days a week, 2-day disclosure, 10K safety, timer caps, goal question, end-date
 * screen, restart and repeat), §12 and §13 (7:51 PM review: ES restart and warnings, finish screens, Web Manager copy), plus the unchanged approved text (§7.5 and §7.7 EN, §10.1 ES).
 * Level names are tokens {name:<id>} filled from config.js, so the name pick is a one-line swap there.
 * The terms lead-in names the umbrella on purpose (static terms page). Generated from the memo; do not hand-edit. */
import { NAMES } from "./config.js";

export const COPY = {
  "en": {
    "tagline": "Walk to your first 5K, then run it faster or go the distance to 10K. Train 2 to 5 days a week.",
    "termsLead": "A Challenge to Move running plans are sold as three levels: A Challenge to Move: Walk to 5K, A Challenge to Move: 5K Faster and A Challenge to Move: 10K. Plan length depends on how many days a week you train: 18, 12, 10 or 9 weeks. Your access lasts 20 weeks if you train 2 days a week, or 14 weeks if you train 3, 4 or 5 days a week. This section applies to these plans in place of the 12-month Access Period and the gift and refund terms above, where they differ.",
    "q1No": "If brisk walking for 30 minutes is not comfortable right now, this program may not be a fit yet. Check with your doctor before you start. If you still want to begin, {name:walk-to-5k} starts with mostly walking, and you can repeat any session as often as you like. This suggestion is not a medical clearance.",
    "checkout": "One-time payment of $[PRICE]. This is not a subscription and will not renew or charge you again. Your purchase gives you access to this level for {accessWeeks} weeks, starting on the date of purchase. Because you chose {days} days a week, your plan runs {planWeeks} weeks and your access lasts {accessWeeks} weeks, through {end date}. Access is 20 weeks if you train 2 days a week, or 14 weeks if you train 3, 4 or 5 days a week. After that, you cannot start new sessions in this window. Your history, badges and streak record stay visible. If the window ends before you finish, you can restart the same level for $2.99 within 30 days, which starts a new access window of the length that applies to the days a week you choose (20 weeks for 2 days, or 14 weeks for 3, 4 or 5 days). After those 30 days, the regular price applies. Repeating a finished level is $2.99 at any time and also starts a new access window of that same kind. You can request a full refund within 3 days (72 hours) of purchase by emailing coachsalimheyaime@gmail.com. After that, all sales are final, except where the law requires otherwise. Refunds go to the original payment method. A refund ends your access.",
    "gift": "One-time payment of $[PRICE] for a gift of [LEVEL]. This is not a subscription and will not renew or charge you again. The gift code can be redeemed for at least 5 years from the date of purchase. Once the recipient redeems it, they choose how many days a week to train, and they get access starting on the redemption date: 20 weeks if they choose the 2-day plan, or 14 weeks if they choose 3, 4 or 5 days a week. You can request a full refund within 3 days (72 hours) of purchase only if the code has not been redeemed. Once redeemed, the gift is non-refundable, except where the law requires otherwise. Refunds go to the original payment method. Gift codes have no cash value and can't be resold, except where the law requires otherwise. Gifts may only be given to an adult 18 or older. The recipient must accept the App Terms and the Health and safety information personally.",
    "giftAccess": "When you redeem it, you choose how many days a week to train, and you get access starting on the day you redeem: 20 weeks if you choose the 2-day plan, or 14 weeks if you choose 3, 4 or 5 days a week.",
    "termsAccess": "Each level is a one-time purchase at the price shown at checkout. There is no subscription and no automatic renewal, and you will not be charged again. Before you pay (or, for a gift, before the recipient redeems), you choose 2, 3, 4 or 5 days a week. Your purchase gives you a personal, non-transferable license to use that level starting on the date of purchase (the \"Access Period\"): 20 weeks if you train 2 days a week, or 14 weeks if you train 3, 4 or 5 days a week. For a gift, the gift code can be redeemed for at least 5 years from the date of purchase, and the Access Period starts when the recipient redeems the gift code, using the days-a-week choice made at redemption (20 weeks for the 2-day plan, or 14 weeks for 3, 4 or 5 days). When the Access Period ends, you cannot start new sessions in that window. Your history, badges and streak record stay visible. If you change days a week during a window, the end date does not change. To continue an unfinished level, you may buy a restart at the then-current restart price if the restart offer is still open, or otherwise at the then-current full price. To repeat a finished level, you may buy a repeat at the then-current repeat price. Each restart or repeat is a new one-time purchase and starts a new Access Period of the length that applies to the days-a-week choice for that purchase (20 weeks for 2 days, or 14 weeks for 3, 4 or 5 days). We will never charge you automatically.",
    "midPlanChange": "You can change how many days a week you train. Your access still ends on {end date}. If the new plan is longer than the time you have left, you may not finish in this window.",
    "twoDay": "The 2-day plan runs 18 weeks (36 sessions, 2 days a week). Your access lasts 20 weeks, starting on the date of purchase, and runs through {end date}.",
    "twoDayGift": "The 2-day plan runs 18 weeks (36 sessions, 2 days a week). Your access lasts 20 weeks, starting on the day you redeem, and runs through {end date}.",
    "tenKSafety": [
      "{name:10k} is general fitness education from Coach Salim Heyaime LLC, not medical advice. It is for healthy adults 18 and older who can already run 5K (3.1 miles) or 30 minutes nonstop. It is not a starting plan for new runners.",
      "Sessions can last up to about 85 minutes. The 10K check-in timer stops at 90 minutes; with warm-up and cool-down, that day can last up to about 103 minutes. Build up gradually, keep your rest and easy days, and don't add extra hard sessions. Walk breaks are always fine.",
      "In heat, slow down, shorten the session, or move it to a cooler time, and drink water before, during and after you go out.",
      "Check with your doctor or a qualified healthcare provider before you start, especially if you are returning after time off, pregnant or postpartum, or have a heart, breathing, joint or other health condition. Stop right away if you feel sharp or worsening discomfort, chest pain or pressure, unusual shortness of breath, dizziness, fainting, or an irregular heartbeat, and get medical help if symptoms are severe or don't settle with rest. The Health and safety information and the App Terms, including the Assumption of Risk and the Release of Liability in favor of Coach Salim Heyaime LLC, apply."
    ],
    "cap90": "Great work, that's 90 minutes on your feet. Log it as done, or edit your time if you finished.",
    "cap60": "Great work, that's 60 minutes on your feet. Log it as done, or edit your time if you finished.",
    "cap45": "Great work, that's 45 minutes on your feet. Log it as done, or edit your time if you finished.",
    "q4": "What's your next goal? This only helps us suggest a level. It is not a fitness test or a medical clearance.",
    "q4Options": [
      "Run my 5K faster",
      "Run farther, up to 10K"
    ],
    "headStart": "Suggested starting point: A Challenge to Move: Walk to 5K, beginning at the week-6 point of the standard 3-day plan, which starts with longer jogs. This is only a suggestion, not a medical clearance. You can start at week 1. After you pick how many days a week to train, you will see the exact starting week.",
    "daysTitle": "How many days a week can you train?",
    "daysOptions": [
      "2 days: 18 weeks (20 weeks of access)",
      "3 days: 12 weeks (14 weeks of access). Our standard plan.",
      "4 days: 10 weeks (14 weeks of access)",
      "5 days: 9 weeks (14 weeks of access)"
    ],
    "daysHelper": "Pick what fits your real week. You can change it later. Extra days are easy movement or recovery, so your body gets time to adapt.",
    "accessLine": "Your access runs through {end date} ({accessWeeks} weeks from today; your plan is {planWeeks} weeks).",
    "keyConflict": "Let's keep a rest or easy day between your harder sessions.",
    "restartResume": "One-time payment of $2.99 for a new {accessWeeks}-week access window for {levelName} that resumes at session {n} unless you choose to start from session 1.",
    "restartStart": "One-time payment of $2.99 for a new {accessWeeks}-week access window for {levelName} that starts at session 1.",
    "repeat": "One-time payment of $2.99 to repeat {levelName}: a new {accessWeeks}-week access window that starts at session 1.",
    "placementSub": "Three quick questions to suggest a starting level. This is not a medical screening or a medical clearance, and it does not decide whether running is safe for you. You can always start at an easier level.",
    "safetyPara": "This program is general fitness education from Coach Salim Heyaime LLC, not medical advice. It is for healthy adults 18 and older. Check with your doctor or a qualified healthcare provider before you start, especially if you are new to exercise, returning after time off, pregnant or postpartum, or have a heart, breathing, joint or other health condition. Stop right away if you feel sharp or worsening discomfort, chest pain or pressure, unusual shortness of breath, dizziness, fainting, or an irregular heartbeat, and get medical help if symptoms are severe or don't settle with rest. The Health and safety information and the App Terms, including the Assumption of Risk and the Release of Liability in favor of Coach Salim Heyaime LLC, apply.",
    "resultLine": "Suggested starting point: {level}. This is only a suggestion, not a medical clearance. You can start at an easier level.",
    "check12": "This is an optional fitness check, not a medical test or clearance. Adults 18 and older only. Check with your doctor before you try it. Walk and jog at an easy pace. Stop right away if you feel sharp or worsening discomfort, chest pain or pressure, unusual shortness of breath, dizziness, fainting, or an irregular heartbeat. Tap Stop if you need to walk or can't speak in full sentences.",
    "chdText": "At the first and last session of a level, you can rate your energy before and after the session. Energy ratings are consumer health data. They stay off unless you opt in, they stay on this device, they never appear in reminders, and you can turn them off anytime in settings. Please also read our Consumer Health Data Privacy Policy.",
    "chdBox": "I want to use optional energy check-ins. I understand they are consumer health data, they stay on this device, and I can turn them off anytime.",
    "refundTerms": "You can request a full refund within 3 days (72 hours) of purchase by emailing coachsalimheyaime@gmail.com from, or including, the email you used at checkout. After that, all sales are final, except where the law requires otherwise. Refunds go to the original payment method; your bank may take several business days to post them. When a refund is issued, access ends right away. Gifts can be refunded within 3 days of purchase only if the gift code has not been redeemed; once redeemed, the gift is non-refundable, except where the law requires otherwise. If a payment is disputed or charged back, access is suspended while the dispute is open and ends if the dispute is decided in the payer's favor. Nothing here limits any refund right you have under the law.",
    "placementTitle": "Find your starting level.",
    "restartDay0": "Your {level} window closed at session {n}. Your progress and badges stay. Want a fresh {accessWeeks}-week window? Restart {level} for $2.99 and pick up right where you left off.",
    "finish_walkHeadTimed": "You ran a 5K. From walking to this. Let that sink in.",
    "finish_walkHead": "From walking to this. Let that sink in.",
    "finish_walkBody": "Every session built more energy, stronger legs and real confidence.",
    "finish_walkAsk": [
      "Where to next? Pick your goal:",
      "Run it smoother and quicker: {name:5k-faster} adds speed play, hills and tempo runs.",
      "Go the distance: {name:10k} builds your long run, step by step, toward 10K."
    ],
    "finish_fasterAsk": "Want to go longer? {name:10k} builds your long run, step by step, toward 10K, with long easy runs and steady sessions.",
    "finish_tenHeadTimed": "10K. Done. That's a whole lot of energy and strength you built.",
    "finish_tenHead": "That's a whole lot of energy and strength you built.",
    "finish_fasterHeadTimed": "Your 5K: {fin}. First session: {base}.",
    "finish_fasterHead": "Speed, strength and confidence, all built. Nice work.",
    "finish_tenAsk": "What's next? Run it again with fresh goals, or sharpen your speed.",
    "remStreak": "🔥 {streak}-day streak, {name}! Today's session is {minutes} minutes. Lace up and keep that energy going.",
    "remSaveUsed": "Life got busy? Your streak save has you covered. Your {streak}-day streak is safe. One easy session today keeps it rolling.",
    "remEasyDay": "Easy day today: {minutes} minutes of easy movement. Loosen up and recharge.",
    "remOnPace": "Week {w}, session {n} of {total}. Right on pace. Keep the rhythm going.",
    "remPaused": "Looks like these reminders aren't helping right now, so we'll pause them. Your plan is ready whenever you are. Welcome back anytime.",
    "storeDesc": "Three levels: Walk to 5K, 5K Faster and 10K. The 10K level is for people who can already run a 5K. Guided sessions 2 to 5 days a week.",
    "storeNote": "$6.99 per level. One-time payment. Access lasts 20 weeks on the 2-day plan, or 14 weeks on the 3-, 4- or 5-day plan. No subscription.",
    "moreDistance": "Want more distance later? See the 5K to Half Marathon plan.",
    "levelsFooter": "Train 2, 3, 4 or 5 days a week: 18, 12, 10 or 9 weeks. Access lasts 20 weeks if you train 2 days a week, or 14 weeks if you train 3, 4 or 5 days a week. You'll see the exact end date before you buy.",
    "midPlanNoFit": "At {n} days a week, there isn't enough time left to finish the remaining sessions before {date}.",
    "timeOnFeet": "Time on your feet",
    "check12Routing": "Under 12:00 suggests {name:walk-to-5k} from week 1. 12:00 or more suggests {name:walk-to-5k} from the week-6 point of the standard 3-day plan. The check is free, counts toward nothing and starts no access window."
  },
  "es": {
    "tagline": "[Pending legal review] Camina hasta tu primer 5K, luego córrelo más rápido o cubre la distancia hasta 10K. Entrena de 2 a 5 días a la semana.",
    "termsLead": "Los planes para correr de A Challenge to Move se venden en tres niveles: A Challenge to Move: Walk to 5K, A Challenge to Move: 5K Faster y A Challenge to Move: 10K. La duración del plan depende de cuántos días a la semana entrenes: 18, 12, 10 o 9 semanas. Tu acceso dura 20 semanas si entrenas 2 días a la semana, o 14 semanas si entrenas 3, 4 o 5 días a la semana. Esta sección se aplica a estos planes en lugar del Periodo de acceso de 12 meses y de los términos de regalo y reembolso de arriba, cuando sean distintos.",
    "q1No": "Si caminar a paso ligero durante 30 minutos no te resulta cómodo ahora, es posible que este programa todavía no sea adecuado para ti. Consulta a tu médico antes de empezar. Si aun así quieres comenzar, {name:walk-to-5k} empieza sobre todo con caminata, y puedes repetir cualquier sesión las veces que quieras. Esta sugerencia no es una autorización médica.",
    "checkout": "Pago único de $[PRICE]. Esto no es una suscripción y no se renovará ni se te volverá a cobrar. Tu compra te da acceso a este nivel durante {accessWeeks} semanas, a partir de la fecha de compra. Como elegiste {days} días a la semana, tu plan dura {planWeeks} semanas y tu acceso dura {accessWeeks} semanas, hasta el {end date}. El acceso es de 20 semanas si entrenas 2 días a la semana, o de 14 semanas si entrenas 3, 4 o 5 días a la semana. Después, no podrás comenzar sesiones nuevas en este periodo. Tu historial, tus insignias y tu racha siguen visibles. Si el periodo termina antes de que termines, puedes reiniciar el mismo nivel por $2.99 durante 30 días, lo que inicia un nuevo periodo de acceso de la duración que corresponda a los días a la semana que elijas (20 semanas para 2 días, o 14 semanas para 3, 4 o 5 días). Después de esos 30 días, se aplica el precio regular. Repetir un nivel que ya terminaste cuesta $2.99 en cualquier momento y también inicia un nuevo periodo de acceso de ese mismo tipo. Puedes pedir un reembolso completo dentro de los 3 días (72 horas) posteriores a la compra escribiendo a coachsalimheyaime@gmail.com. Después de eso, todas las ventas son definitivas, salvo cuando la ley exija otra cosa. Los reembolsos se hacen al método de pago original. Un reembolso termina tu acceso.",
    "gift": "Pago único de $[PRICE] para un regalo de [LEVEL]. Esto no es una suscripción y no se renovará ni se te volverá a cobrar. El código de regalo se puede canjear durante al menos 5 años a partir de la fecha de compra. Cuando la persona destinataria lo canjee, elige cuántos días a la semana entrenar y obtiene acceso a partir de la fecha de canje: 20 semanas si elige el plan de 2 días, o 14 semanas si elige 3, 4 o 5 días a la semana. Puedes pedir un reembolso completo dentro de los 3 días (72 horas) posteriores a la compra solo si el código no ha sido canjeado. Una vez canjeado, el regalo no tiene reembolso, salvo cuando la ley exija otra cosa. Los reembolsos se hacen al método de pago original. Los códigos de regalo no tienen valor en efectivo y no se pueden revender, salvo cuando la ley exija otra cosa. Los regalos solo pueden entregarse a una persona adulta de 18 años o más. La persona destinataria debe aceptar personalmente los Términos de las apps y la información de Salud y seguridad.",
    "giftAccess": "Cuando lo canjees, eliges cuántos días a la semana entrenar y obtienes acceso a partir del día en que lo canjees: 20 semanas si eliges el plan de 2 días, o 14 semanas si eliges 3, 4 o 5 días a la semana.",
    "termsAccess": "Cada nivel es una compra única al precio indicado en el pago. No hay suscripción ni renovación automática, y no se te volverá a cobrar. Antes de pagar (o, en un regalo, antes de que la persona destinataria canjee el código), eliges 2, 3, 4 o 5 días a la semana. Tu compra te otorga una licencia personal e intransferible para usar ese nivel a partir de la fecha de compra (el \"Periodo de acceso\"): 20 semanas si entrenas 2 días a la semana, o 14 semanas si entrenas 3, 4 o 5 días a la semana. En el caso de un regalo, el código se puede canjear durante al menos 5 años a partir de la fecha de compra, y el Periodo de acceso empieza cuando la persona destinataria canjea el código, según los días a la semana que elija al canjearlo (20 semanas para el plan de 2 días, o 14 semanas para 3, 4 o 5 días). Cuando termina el Periodo de acceso, no puedes comenzar sesiones nuevas en ese periodo. Tu historial, tus insignias y tu racha siguen visibles. Si cambias los días a la semana durante un periodo, la fecha de término no cambia. Para continuar un nivel sin terminar, puedes comprar un reinicio al precio de reinicio vigente en ese momento si la oferta de reinicio sigue abierta, o, si no, al precio regular vigente. Para repetir un nivel que ya terminaste, puedes comprar una repetición al precio de repetición vigente en ese momento. Cada reinicio o repetición es una compra única nueva y empieza un nuevo Periodo de acceso de la duración que corresponda a los días a la semana de esa compra (20 semanas para 2 días, o 14 semanas para 3, 4 o 5 días). Nunca se te cobrará de forma automática.",
    "midPlanChange": "Puedes cambiar cuántos días a la semana entrenas. Tu acceso sigue terminando el {end date}. Si el plan nuevo dura más que el tiempo que te queda, es posible que no termines en este período.",
    "twoDay": "El plan de 2 días dura 18 semanas (36 sesiones, 2 días a la semana). Tu acceso dura 20 semanas, a partir de la fecha de compra, y se extiende hasta el {end date}.",
    "twoDayGift": "El plan de 2 días dura 18 semanas (36 sesiones, 2 días a la semana). Tu acceso dura 20 semanas, a partir del día en que canjees el código, y se extiende hasta el {end date}.",
    "tenKSafety": [
      "{name:10k} es educación general sobre acondicionamiento físico de Coach Salim Heyaime LLC, no consejo médico. Es para adultos sanos de 18 años o más que ya pueden correr 5K (3.1 millas) o 30 minutos sin parar. No es un plan de inicio para quienes recién empiezan a correr.",
      "Las sesiones pueden durar hasta unos 85 minutos. El temporizador de la comprobación de 10K se detiene a los 90 minutos; con el calentamiento y la vuelta a la calma, ese día puede durar hasta unos 103 minutos. Avanza poco a poco, respeta tus días de descanso y de trabajo suave, y no agregues sesiones fuertes de más. Siempre puedes caminar en los descansos.",
      "Si hace calor, ve más despacio, acorta la sesión o muévela a una hora más fresca, y bebe agua antes, durante y después de salir.",
      "Consulta a tu médico o a un profesional de la salud calificado antes de empezar, sobre todo si estás volviendo después de un tiempo, si estás embarazada o en el posparto, o si tienes una afección del corazón, de la respiración, de las articulaciones u otra afección de salud. Detente de inmediato si sientes molestia aguda o que empeora, dolor u opresión en el pecho, falta de aire inusual, mareo, desmayo o un latido irregular, y busca ayuda médica si los síntomas son graves o no mejoran con el descanso. Se aplican la información de Salud y seguridad y los Términos de las apps, incluidas la Asunción de riesgos y la Exoneración de responsabilidad a favor de Coach Salim Heyaime LLC."
    ],
    "cap90": "Buen trabajo, son 90 minutos en movimiento. Regístralo como hecho, o edita tu tiempo si ya terminaste.",
    "cap60": "Buen trabajo, son 60 minutos en movimiento. Regístralo como hecho, o edita tu tiempo si ya terminaste.",
    "cap45": "Buen trabajo, son 45 minutos en movimiento. Regístralo como hecho, o edita tu tiempo si ya terminaste.",
    "q4": "¿Cuál es tu siguiente meta? Esto solo nos ayuda a sugerirte un nivel. No es una prueba de condición física ni una autorización médica.",
    "q4Options": [
      "Correr mi 5K más rápido",
      "Correr más lejos, hasta 10K"
    ],
    "headStart": "Punto de partida sugerido: A Challenge to Move: Walk to 5K, comenzando en el punto de la semana 6 del plan estándar de 3 días, que empieza con trotes más largos. Esto es solo una sugerencia, no una autorización médica. Puedes empezar en la semana 1. Cuando elijas cuántos días a la semana entrenar, verás la semana exacta de inicio.",
    "daysTitle": "¿Cuántos días a la semana puedes entrenar?",
    "daysOptions": [
      "2 días: 18 semanas (20 semanas de acceso)",
      "3 días: 12 semanas (14 semanas de acceso). Nuestro plan estándar.",
      "4 días: 10 semanas (14 semanas de acceso)",
      "5 días: 9 semanas (14 semanas de acceso)"
    ],
    "daysHelper": "Elige lo que encaje con tu semana real. Puedes cambiarlo después. Los días extra son movimiento suave o recuperación, para que tu cuerpo tenga tiempo de adaptarse.",
    "accessLine": "Tu acceso se extiende hasta el {end date} ({accessWeeks} semanas a partir de hoy; tu plan es de {planWeeks} semanas).",
    "keyConflict": "Dejemos un día de descanso o de trabajo suave entre tus sesiones más fuertes.",
    "restartResume": "Pago único de $2.99 por un nuevo período de acceso de {accessWeeks} semanas para {levelName}, que retoma en la sesión {n} a menos que elijas empezar desde la sesión 1.",
    "restartStart": "Pago único de $2.99 por un nuevo período de acceso de {accessWeeks} semanas para {levelName}, que empieza en la sesión 1.",
    "repeat": "Pago único de $2.99 para repetir {levelName}: un nuevo período de acceso de {accessWeeks} semanas que empieza en la sesión 1.",
    "placementSub": "Tres preguntas breves para sugerirte un nivel inicial. Esto no es una evaluación médica ni una autorización médica, y no decide si correr es seguro para ti. Siempre puedes empezar en un nivel más fácil.",
    "safetyPara": "Este programa es educación general sobre acondicionamiento físico de Coach Salim Heyaime LLC, no consejo médico. Es para adultos sanos de 18 años o más. Consulta a tu médico o a un profesional de la salud calificado antes de empezar, sobre todo si eres nuevo en el ejercicio, si estás volviendo después de un tiempo, si estás embarazada o en el posparto, o si tienes una afección del corazón, de la respiración, de las articulaciones u otra afección de salud. Detente de inmediato si sientes molestia aguda o que empeora, dolor u opresión en el pecho, falta de aire inusual, mareo, desmayo o un latido irregular, y busca ayuda médica si los síntomas son graves o no mejoran con el descanso. Se aplican la información de Salud y seguridad y los Términos de las apps, incluidas la Asunción de riesgos y la Exoneración de responsabilidad a favor de Coach Salim Heyaime LLC.",
    "resultLine": "Punto de partida sugerido: {level}. Esto es solo una sugerencia, no una autorización médica. Puedes empezar en un nivel más fácil.",
    "check12": "Esta es una comprobación de condición física opcional, no una prueba médica ni una autorización médica. Solo para adultos de 18 años o más. Consulta a tu médico antes de intentarlo. Camina y trota a un ritmo fácil. Detente de inmediato si sientes molestia aguda o que empeora, dolor u opresión en el pecho, falta de aire inusual, mareo, desmayo o un latido irregular. Toca Detener si necesitas caminar o no puedes hablar en oraciones completas.",
    "cantFinish": "Aviso: no quedan días suficientes para terminar este nivel en este período. Sigue avanzando mientras esté abierto. Tu progreso y tus insignias siguen visibles si el período se cierra.",
    "warn28": "Vas en la sesión {n} de tu programa {level}, y te quedan 4 semanas en este período de acceso. Las sesiones constantes te ayudan a llegar.",
    "warn14": "Quedan 2 semanas en tu período de {level}, y vas en la sesión {n}. Unas cuantas sesiones a la semana te llevan a la meta. La de hoy dura {minutes} minutos.",
    "warn5": "Quedan 5 días en tu período de {level}. Cada sesión que registres cuenta. Vamos.",
    "chdText": "En la primera y la última sesión de un nivel, puedes calificar tu energía antes y después de la sesión. Las calificaciones de energía son datos de salud del consumidor. Permanecen desactivadas a menos que las actives; se quedan en este dispositivo; nunca aparecen en los recordatorios; y puedes desactivarlas cuando quieras en la configuración. Lee también nuestra Política de privacidad de datos de salud del consumidor.",
    "chdBox": "Quiero usar las revisiones opcionales de energía. Entiendo que son datos de salud del consumidor, que se quedan en este dispositivo y que puedo desactivarlas cuando quiera.",
    "refundTerms": "Puedes pedir un reembolso completo dentro de los 3 días (72 horas) posteriores a la compra escribiendo a coachsalimheyaime@gmail.com desde el correo que usaste en el pago, o incluyéndolo en el mensaje. Después de eso, todas las ventas son definitivas, salvo cuando la ley exija otra cosa. Los reembolsos se hacen al método de pago original; tu banco puede tardar varios días hábiles en reflejarlos. Cuando se emite un reembolso, el acceso termina de inmediato. Los regalos se pueden reembolsar dentro de los 3 días posteriores a la compra solo si el código de regalo no ha sido canjeado; una vez canjeado, el regalo no tiene reembolso, salvo cuando la ley exija otra cosa. Si un pago se disputa o se contracarga, el acceso se suspende mientras la disputa esté abierta y termina si se resuelve a favor de quien pagó. Nada de lo anterior limita cualquier derecho de reembolso que te otorgue la ley.",
    "placementTitle": "Encuentra tu nivel inicial.",
    "restartDay0": "Tu período de {level} se cerró en la sesión {n}. Tu progreso y tus insignias se quedan. ¿Quieres un nuevo período de {accessWeeks} semanas? Reinicia {level} por $2.99 y sigue desde donde lo dejaste.",
    "restartDay25": "Últimos días para reiniciar {level} por $2.99. Tus piernas recuerdan más de lo que crees.",
    "finish_walkHeadTimed": "Corriste un 5K. De caminar a esto. Tómate un momento para sentirlo.",
    "finish_walkHead": "De caminar a esto. Tómate un momento para sentirlo.",
    "finish_walkBody": "Cada sesión sumó más energía, piernas más fuertes y confianza de verdad.",
    "finish_walkAsk": [
      "¿Qué sigue? Elige tu meta:",
      "Hazlo más fluido y más rápido: {name:5k-faster} suma juego de velocidad, cuestas y trotes tempo.",
      "Suma distancia: {name:10k} construye tu carrera larga, paso a paso, hacia los 10K."
    ],
    "finish_fasterAsk": "¿Quieres ir más lejos? {name:10k} construye tu carrera larga, paso a paso, hacia los 10K, con tiradas fáciles largas y sesiones constantes.",
    "finish_tenHeadTimed": "10K. Listo. Es mucha la energía y la fuerza que construiste.",
    "finish_tenHead": "Es mucha la energía y la fuerza que construiste.",
    "finish_fasterHeadTimed": "Tu 5K: {fin}. Primera sesión: {base}.",
    "finish_fasterHead": "Velocidad, fuerza y confianza, todo eso que fuiste construyendo. Buen trabajo.",
    "finish_tenAsk": "¿Qué sigue? Corre el plan otra vez con metas nuevas, o trabaja tu velocidad.",
    "remStreak": "🔥 ¡Racha de {streak} días, {name}! La sesión de hoy dura {minutes} minutos. Ponte los tenis y sigue con esa energía.",
    "remSaveUsed": "¿Se te complicó el día? Tu guardado de racha te cubre. Tu racha de {streak} días está a salvo. Una sesión suave hoy la mantiene en marcha.",
    "remEasyDay": "Hoy es un día suave: {minutes} minutos de movimiento fácil. Afloja el cuerpo y recarga.",
    "remOnPace": "Semana {w}, sesión {n} de {total}. Vas al ritmo. Sigue con la misma cadencia.",
    "remPaused": "Parece que estos recordatorios no te están ayudando ahora, así que los vamos a pausar. Tu plan sigue disponible cuando quieras volver. Vuelve cuando gustes.",
    "storeDesc": "Tres niveles: Walk to 5K, 5K Faster y 10K. El nivel de 10K es para quienes ya pueden correr un 5K. Sesiones guiadas de 2 a 5 días a la semana.",
    "storeNote": "$6.99 por nivel. Pago único. El acceso dura 20 semanas en el plan de 2 días, o 14 semanas en el plan de 3, 4 o 5 días. Sin suscripción.",
    "moreDistance": "¿Quieres más distancia más adelante? Mira el plan 5K to Half Marathon.",
    "levelsFooter": "Entrena 2, 3, 4 o 5 días a la semana: 18, 12, 10 o 9 semanas. El acceso dura 20 semanas si entrenas 2 días a la semana, o 14 semanas si entrenas 3, 4 o 5 días a la semana. Verás la fecha exacta de término antes de comprar.",
    "midPlanNoFit": "Con {n} días a la semana, no queda tiempo suficiente para terminar las sesiones que faltan antes del {date}.",
    "timeOnFeet": "Tiempo en movimiento",
    "check12Routing": "[Pending legal review] Menos de 12:00 sugiere {name:walk-to-5k} desde la semana 1. 12:00 o más sugiere {name:walk-to-5k} desde el punto de la semana 6 del plan estándar de 3 días. La comprobación es gratis, no cuenta para el plan y no inicia ningún período de acceso."
  }
};

/* Fill {name:id} tokens and {key} placeholders. Also fills $[PRICE] and [LEVEL] when given. */
export function t(key, vars = {}, lang = "en") {
  return fillCopy(COPY[lang][key], vars);
}

export function fillCopy(str, vars = {}) {
  if (Array.isArray(str)) return str.map((x) => fillCopy(x, vars));
  return String(str)
    .replace(/\{name:([\w-]+)\}/g, (_, id) => NAMES.levels[id] ?? id)
    .replace(/\$\[PRICE\]/g, vars.price != null ? `$${vars.price}` : "$[PRICE]")
    .replace(/\[LEVEL\]/g, vars.level ?? "[LEVEL]")
    .replace(/\{([\w ]+)\}/g, (m, k) => (vars[k] ?? vars[k.replace(/ (\w)/g, (_, c) => c.toUpperCase())] ?? m));
}
