/* Legal and safety text for the 75-Day app, English and Spanish.
   The English and Spanish versions of each text have the same meaning.
   Only this file holds the Spanish copy; the rest of the app stays in English for now. */

const LANG_KEY = "seventy-five-lang";

export function getLang() {
  try {
    const v = localStorage.getItem(LANG_KEY);
    if (v === "es" || v === "en") return v;
    // Follow the language chosen on the Health and safety screen if there is no choice of our own yet.
    const ack = JSON.parse(localStorage.getItem("actm.healthAck.75-day") || "null");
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

const ANAD = "ANAD Helpline 1-888-375-7767";
const ANAD_ES = "Línea de ayuda de ANAD 1-888-375-7767";

export const STR = {
  /* ---------- Picker ---------- */
  picker_title: { en: "Choose your track", es: "Elige tu opción" },
  picker_sub: {
    en: "One app, two tracks. Created by Coach Salim Heyaime. Your entries stay on your device.",
    es: "Una app, dos opciones. Creada por Coach Salim Heyaime. Lo que anotas se queda en tu dispositivo.",
  },
  allin_tagline: {
    en: "All in for 75 days, with one easy session every day.",
    es: "Todo por 75 días, con una sesión suave cada día.",
  },
  allin_desc: {
    en: "75 days in a row of training, eating well, water, reading and a daily check-in. Miss a day and you begin again at Day 1. Safety days don't count against you for the tasks you mark.",
    es: "75 días seguidos de entrenamiento, buena alimentación, agua, lectura y un registro diario. Si fallas un día, vuelves a empezar en el Día 1. Los Días de seguridad no cuentan en tu contra para las tareas que marques.",
  },
  // Grace days (Attorney text of Dec 9 2026, pr-review section 2). Shown only when flags.graceDays is on; allin_desc above is used while it is off.
  allin_desc_grace: {
    en: "75 days in a row of training, eating well, water, reading and a daily check-in. Miss a day and you begin again at Day 1, unless you use one of your 3 grace days. Safety days don't count against you for the tasks you mark, and those tasks never use a grace day.",
    es: "75 días seguidos de entrenamiento, buena alimentación, agua, lectura y un registro diario. Si fallas un día, vuelves a empezar en el Día 1, a menos que uses uno de tus 3 días de gracia. Los Días de seguridad no cuentan en tu contra para las tareas que marques, y esas tareas nunca gastan un día de gracia.",
  },
  adaptive_desc: {
    en: "75 days on your schedule, with no restarts. Suggested starting point.",
    es: "75 días a tu ritmo, sin reinicios. Punto de partida sugerido.",
  },
  suggested: { en: "Suggested", es: "Sugerido" },
  allin_not_suggested: {
    en: "Not suggested until you have checked with your doctor.",
    es: "No se sugiere hasta que consultes con tu médico.",
  },
  allin_blocked_card: {
    en: "Not available on this device. Tap to see why.",
    es: "No disponible en este dispositivo. Toca para ver por qué.",
  },
  allin_blocked_title: { en: "75 All-In is not available here", es: "75 All-In no está disponible aquí" },
  switch_adaptive: { en: "Switch to 75 Adaptive", es: "Cambiar a 75 Adaptive" },
  back: { en: "Back", es: "Atrás" },
  results_line: {
    en: "Results vary. The 75-Day apps help you track habits; they are not a weight-loss program, and we don't promise any weight, body, fitness or health result.",
    es: "Los resultados varían. Las apps de 75 días te ayudan a registrar hábitos; no son un programa para bajar de peso y no prometemos ningún resultado de peso, cuerpo, condición física ni salud.",
  },
  same_meaning: {
    en: "The English and Spanish versions of this text have the same meaning.",
    es: "Las versiones en inglés y en español de este texto tienen el mismo significado.",
  },
  lang_btn: { en: "Español", es: "English" },

  /* ---------- Readiness ---------- */
  ready_title: { en: "Before you choose a track", es: "Antes de elegir una opción" },
  ready_lead: {
    en: "A few questions before you choose a track. This is not a medical screening or a medical clearance, and it does not decide whether this program is safe for you. Your answers stay on this device. Adults 18 and older only.",
    es: "Unas preguntas antes de elegir una opción. Esto no es una evaluación ni una autorización médica, y no decide si este programa es seguro para ti. Tus respuestas se quedan en este dispositivo. Solo para adultos de 18 años o más.",
  },
  yes: { en: "Yes", es: "Sí" },
  no: { en: "No", es: "No" },
  ready_btn: { en: "See my result", es: "Ver mi resultado" },
  ready_need_all: { en: "Please answer every question.", es: "Responde todas las preguntas." },
  ready_result_title: { en: "Your result", es: "Tu resultado" },
  ready_continue: { en: "Choose a track", es: "Elegir una opción" },
  ready_edit: { en: "Change my answers", es: "Cambiar mis respuestas" },
  q1: {
    en: "Has a doctor ever told you that you have a heart condition or high blood pressure?",
    es: "¿Algún médico te ha dicho que tienes una afección del corazón o presión arterial alta?",
  },
  q2: {
    en: "Do you have chest pain or pressure at rest, in daily activities or when you exercise?",
    es: "¿Tienes dolor o presión en el pecho en reposo, en tus actividades diarias o al hacer ejercicio?",
  },
  q3: {
    en: "In the last 12 months, have you fainted or lost your balance because of dizziness?",
    es: "En los últimos 12 meses, ¿te has desmayado o has perdido el equilibrio por mareo?",
  },
  q4: {
    en: "Do you have kidney, liver or heart failure, take water pills (diuretics), or have you been told to limit fluids or salt?",
    es: "¿Tienes insuficiencia renal, hepática o cardíaca, tomas diuréticos, o te han indicado limitar los líquidos o la sal?",
  },
  q5: {
    en: "Do you have diabetes or another long-term condition, or take prescription medicine for one?",
    es: "¿Tienes diabetes u otra afección crónica, o tomas medicamentos recetados para ella?",
  },
  q6: {
    en: "Are you pregnant, could you be pregnant, or have you given birth in the last 12 months?",
    es: "¿Estás embarazada, podrías estarlo o diste a luz en los últimos 12 meses?",
  },
  q7: {
    en: "Do you have, or have you ever had, an eating disorder, or do strict food rules or missing a day on a plan cause you a lot of distress?",
    es: "¿Tienes o has tenido un trastorno alimentario, o las reglas estrictas de comida o fallar un día de un plan te causan mucha angustia?",
  },
  q8: {
    en: "Do you drink alcohol every day or heavily, or have you ever felt shaky, sweaty or unwell when you stopped drinking?",
    es: "¿Bebes alcohol todos los días o en exceso, o alguna vez te has sentido tembloroso, con sudor o mal al dejar de beber?",
  },
  q9: {
    en: "Do you have a bone, joint or muscle problem, or a recent injury or surgery, that exercise could make worse?",
    es: "¿Tienes un problema de huesos, articulaciones o músculos, o una lesión o cirugía reciente, que el ejercicio podría empeorar?",
  },
  q10: {
    en: "Have you been mostly inactive for the last 3 months?",
    es: "¿Has estado mayormente inactivo en los últimos 3 meses?",
  },
  r_allno: {
    en: "Thanks. You can choose either track. We suggest starting with 75 Adaptive. This is not a medical clearance.",
    es: "Gracias. Puedes elegir cualquiera de las dos opciones. Te sugerimos empezar con 75 Adaptive. Esto no es una autorización médica.",
  },
  r_med: {
    en: "Please check with your doctor or a qualified healthcare provider before you start, and follow their advice. Until then, 75 All-In is not suggested. If you start 75 Adaptive, use the easiest options and stop if you feel sharp or worsening discomfort, chest pain or pressure, unusual shortness of breath, dizziness or an irregular heartbeat. This is not a medical clearance.",
    es: "Consulta con tu médico o un profesional de la salud calificado antes de empezar y sigue sus indicaciones. Hasta entonces, no te sugerimos 75 All-In. Si empiezas 75 Adaptive, usa las opciones más fáciles y detente si sientes una molestia aguda o que empeora, dolor o presión en el pecho, falta de aire inusual, mareo o latidos irregulares. Esto no es una autorización médica.",
  },
  r_q4: {
    en: "Don't use our default water target. Set it to the amount your healthcare provider gives you.",
    es: "No uses nuestra meta de agua predeterminada. Ajústala a la cantidad que te indique tu profesional de la salud.",
  },
  r_q6: {
    en: "During pregnancy and after giving birth, follow your provider's advice on exercise, food and fluids.",
    es: "Durante el embarazo y después del parto, sigue las indicaciones de tu profesional de la salud sobre ejercicio, alimentación y líquidos.",
  },
  r_q7: {
    en: `Thank you for telling us. 75 All-In isn't a good fit, because its strict daily rules and restarts can make a hard relationship with food harder. If you'd like, 75 Adaptive has no restarts and no food rules you can fail, but please talk with your doctor or a specialist first. You don't have to go through this alone: ${ANAD} (Mon to Fri, 9 a.m. to 9 p.m. Central Time; closed on some holidays); NEDA's free screening tool at nationaleatingdisorders.org/screening-tool; in a crisis, call or text 988. In an emergency, call 911.`,
    es: `Gracias por decírnoslo. 75 All-In no es una buena opción, porque sus reglas diarias estrictas y los reinicios pueden hacer más difícil una relación complicada con la comida. Si quieres, 75 Adaptive no tiene reinicios ni reglas de comida que puedas fallar, pero habla primero con tu médico o un especialista. No tienes que pasar por esto solo: ${ANAD_ES} (lun a vie, 9 a. m. a 9 p. m. hora del Centro; cerrada en algunos días festivos; el servicio puede estar solo en inglés); herramienta de evaluación gratuita de NEDA en nationaleatingdisorders.org/screening-tool; en una crisis, llama o envía un texto al 988. En una emergencia, llama al 911.`,
  },
  r_q8: {
    en: "Stopping alcohol suddenly can be dangerous for some people who drink every day or heavily. Talk to a doctor before you follow a no-alcohol rule. If you feel shaky, confused, have a racing heartbeat or see or hear things that aren't there after stopping, get medical help right away.",
    es: "Dejar el alcohol de golpe puede ser peligroso para algunas personas que beben todos los días o en exceso. Habla con un médico antes de seguir una regla de cero alcohol. Si después de dejarlo te sientes tembloroso o confundido, tienes el corazón acelerado o ves u oyes cosas que no están, busca ayuda médica de inmediato.",
  },
  r_q10: {
    en: "Start with 75 Adaptive, choose 20 or 30 minute sessions, and build up gradually.",
    es: "Empieza con 75 Adaptive, elige sesiones de 20 o 30 minutos y aumenta poco a poco.",
  },
  alcohol_rule_note: {
    en: "Stopping alcohol suddenly can be dangerous for some people who drink every day or heavily. Talk to a doctor before you follow a no-alcohol rule.",
    es: "Dejar el alcohol de golpe puede ser peligroso para algunas personas que beben todos los días o en exceso. Habla con un médico antes de seguir una regla de cero alcohol.",
  },

  /* ---------- All-In rules, safety block, overtraining ---------- */
  safe_allin: {
    en: "75 All-In is the hardest track: two workouts a day for 75 days. It is for healthy adults 18 and older who already exercise regularly. Make one of the two workouts easy every day: a walk, mobility or stretching all count. Signs you need more rest: soreness that lasts more than a few days, a resting heart rate that stays higher than usual, poor sleep, low mood, getting sick often, or workouts that keep getting harder. If you notice these, take a Safety day or switch to 75 Adaptive. Stop right away if you feel sharp or worsening discomfort, chest pain or pressure, unusual shortness of breath, dizziness, fainting or an irregular heartbeat, and get medical help if symptoms are severe or don't settle with rest. General fitness education from Coach Salim Heyaime LLC, not medical advice. The Health and safety information and the App Terms, including the Assumption of Risk and the Release of Liability, apply.",
    es: "75 All-In es la opción más exigente: dos entrenamientos al día durante 75 días. Es para adultos sanos de 18 años o más que ya hacen ejercicio con regularidad. Haz que uno de los dos entrenamientos sea suave cada día: caminar, movilidad o estiramientos cuentan. Señales de que necesitas más descanso: dolor muscular que dura más de unos días, pulso en reposo más alto de lo normal que no baja, mal sueño, ánimo bajo, enfermarte seguido o entrenamientos que cada vez cuestan más. Si las notas, toma un Día de seguridad o cambia a 75 Adaptive. Detente de inmediato si sientes una molestia aguda o que empeora, dolor o presión en el pecho, falta de aire inusual, mareo, desmayo o latidos irregulares, y busca ayuda médica si los síntomas son fuertes o no se calman con descanso. Educación general sobre ejercicio de Coach Salim Heyaime LLC, no es consejo médico. Se aplican la información de Salud y seguridad y los Términos de las apps, incluidas la Asunción de riesgos y la Exoneración de responsabilidad.",
  },
  safe_title: { en: "Safety and rest", es: "Seguridad y descanso" },

  /* ---------- Water ---------- */
  water_rule: {
    en: "Drink your water target. You set it (default 2.5 L / 84 oz). Water and other non-alcoholic drinks count.",
    es: "Toma tu meta de agua. Tú la eliges (predeterminado 2.5 L / 84 oz). El agua y otras bebidas sin alcohol cuentan.",
  },
  water_settings_note: {
    en: "Choose a target between 1.5 and 4 L (51 to 135 oz). Need more on hot days or when you sweat a lot? Spread it through the day, and don't force extra water. If a healthcare provider gave you a fluid limit, use their number.",
    es: "Elige una meta entre 1.5 y 4 L (51 a 135 oz). ¿Necesitas más en días de calor o cuando sudas mucho? Repártela durante el día y no te fuerces a tomar de más. Si un profesional de la salud te indicó un límite de líquidos, usa su cifra.",
  },
  water_stop: {
    en: "Too much water can be dangerous. Stop drinking extra water and get medical help if you have a headache, nausea or vomiting, confusion, muscle cramps or weakness, or swelling after drinking a lot. You never have to finish your water target if you feel unwell. Mark a Safety day instead.",
    es: "Tomar demasiada agua puede ser peligroso. Deja de tomar agua extra y busca ayuda médica si tienes dolor de cabeza, náuseas o vómitos, confusión, calambres o debilidad muscular, o hinchazón después de tomar mucha agua. Nunca tienes que terminar tu meta de agua si te sientes mal. Marca un Día de seguridad.",
  },
  water_set_needed: {
    en: "Set your water target in Settings. Use the number your healthcare provider gave you.",
    es: "Ajusta tu meta de agua en Configuración. Usa la cifra que te dio tu profesional de la salud.",
  },

  /* ---------- Outdoor ---------- */
  outdoor_rule: {
    en: "Two workouts of at least 45 minutes, at least 3 hours apart. One is outdoors when it's safe. One should be easy.",
    es: "Dos entrenamientos de al menos 45 minutos, con al menos 3 horas de diferencia. Uno es al aire libre cuando es seguro. Uno debe ser suave.",
  },
  outdoor_toggle_head: { en: "Not safe outside today.", es: "Hoy no es seguro afuera." },
  outdoor_toggle_body: {
    en: " Do your outdoor workout indoors if there's thunder or lightning, extreme heat or cold, ice or snow, high wind, smoke or an air quality index (AQI) over 100, or no safe, well-lit route. This never counts against you, and you can use it as often as you need.",
    es: " Haz tu entrenamiento al aire libre en interiores si hay truenos o rayos, calor o frío extremos, hielo o nieve, viento fuerte, humo o un índice de calidad del aire (AQI) mayor de 100, o no tienes una ruta segura e iluminada. Esto nunca cuenta en tu contra y puedes usarlo cuantas veces necesites.",
  },
  heatcold: {
    en: "In heat, go at a cooler time, slow down and drink water before, during and after. In cold, dress in layers and cover your hands, head and ears. If you hear thunder, go indoors.",
    es: "Con calor, sal en un horario más fresco, baja el ritmo y toma agua antes, durante y después. Con frío, usa varias capas y cubre manos, cabeza y orejas. Si oyes truenos, entra a un lugar cerrado.",
  },
  indoor_swap_legend: { en: "Dotted marker = indoor swap day.", es: "Marca de puntos = día con cambio a interiores." },

  /* ---------- Safety day ---------- */
  sd_btn: { en: "Safety day", es: "Día de seguridad" },
  sd_sheet: {
    en: "Use a Safety day if you are sick or injured, if you feel any of the stop-rule warning signs, if it isn't safe to exercise outside, or if a healthcare provider told you to rest or change your plan. Tell us which tasks you're skipping for safety. The tasks you pick count as done and your streak is kept. Finish your other tasks, or add them here too, and you won't restart. If symptoms are severe or don't settle with rest, get medical help.",
    es: "Usa un Día de seguridad si estás enfermo o lesionado, si sientes alguna de las señales de alerta para detenerte, si no es seguro hacer ejercicio afuera, o si un profesional de la salud te indicó descansar o cambiar tu plan. Indica qué tareas omites por seguridad. Las tareas que elijas cuentan como hechas y tu racha se mantiene. Termina tus otras tareas, o agrégalas aquí también, y no reinicias. Si los síntomas son fuertes o no se calman con descanso, busca ayuda médica.",
  },
  sd_many: {
    en: "You've needed several Safety days this week. Consider checking with a healthcare provider, or switching to 75 Adaptive.",
    es: "Esta semana has necesitado varios Días de seguridad. Considera consultar con un profesional de la salud o cambiar a 75 Adaptive.",
  },
  sd_tasks: { en: "Tasks I am skipping for safety", es: "Tareas que omito por seguridad" },
  sd_save: { en: "Mark Safety day", es: "Marcar Día de seguridad" },
  sd_undo: { en: "Remove Safety day", es: "Quitar Día de seguridad" },
  sd_cancel: { en: "Close", es: "Cerrar" },
  sd_pick: { en: "Pick at least one task.", es: "Elige al menos una tarea." },
  sd_active: {
    en: "Safety day is on. The tasks you picked count as done. Finish your other tasks, or add them to this Safety day, and you won't restart.",
    es: "El Día de seguridad está activo. Las tareas que elegiste cuentan como hechas. Termina tus otras tareas, o agrégalas a este Día de seguridad, y no reinicias.",
  },

  /* ---------- Nutrition ---------- */
  nutrition_rule_allin: {
    en: "Follow the eating plan you chose for the 75 days, built on mostly whole foods. This app sets no calorie limits. Never skip meals or eat less to make up for anything.",
    es: "Sigue el plan de alimentación que elegiste para los 75 días, basado sobre todo en alimentos integrales. Esta app no fija límites de calorías. Nunca te saltes comidas ni comas menos para compensar algo.",
  },
  nutrition_tile: { en: "Followed my eating plan", es: "Seguí mi plan de alimentación" },
  nutrition_caution: {
    en: `Eat enough to fuel two workouts a day. If you feel weak, dizzy or very tired, eat, rest and use a Safety day. If food rules start to feel consuming or frightening, stop and reach out: ${ANAD}; nationaleatingdisorders.org/screening-tool; call or text 988 in a crisis.`,
    es: `Come lo suficiente para sostener dos entrenamientos al día. Si te sientes débil, mareado o muy cansado, come, descansa y usa un Día de seguridad. Si las reglas de comida empiezan a sentirse abrumadoras o te dan miedo, detente y busca apoyo: ${ANAD_ES}; nationaleatingdisorders.org/screening-tool; en una crisis, llama o envía un texto al 988.`,
  },
  nutrition_caution_adaptive: {
    en: `Eat enough to fuel your workouts. If you feel weak, dizzy or very tired, eat, rest and use a Safety day. If food rules start to feel consuming or frightening, stop and reach out: ${ANAD}; nationaleatingdisorders.org/screening-tool; call or text 988 in a crisis.`,
    es: `Come lo suficiente para sostener tus entrenamientos. Si te sientes débil, mareado o muy cansado, come, descansa y usa un Día de seguridad. Si las reglas de comida empiezan a sentirse abrumadoras o te dan miedo, detente y busca apoyo: ${ANAD_ES}; nationaleatingdisorders.org/screening-tool; en una crisis, llama o envía un texto al 988.`,
  },

  /* ---------- Restart ---------- */
  restart_title: { en: "New attempt", es: "Nuevo intento" },
  late_safety_q: {
    en: "Was this day missed because you were sick or injured, had warning signs, it wasn't safe, or a healthcare provider told you to rest? Mark it as a Safety day and your attempt continues.",
    es: "¿No completaste este día porque estabas enfermo o lesionado, tuviste señales de alerta, no era seguro o un profesional de la salud te indicó descansar? Márcalo como Día de seguridad y tu intento continúa.",
  },
  late_safety_btn: { en: "Mark it as a Safety day", es: "Marcarlo como Día de seguridad" },
  restart_body: {
    en: "Day {n} wasn't complete, so this attempt ends here. That's information, not failure. Your best streak ({best}) and your attempt history are saved. Begin again whenever you're ready: today, after a rest, or in 75 Adaptive.",
    es: "El Día {n} no se completó, así que este intento termina aquí. Es información, no un fracaso. Tu mejor racha ({best}) y tu historial de intentos se guardan. Vuelve a empezar cuando estés listo: hoy, después de descansar o en 75 Adaptive.",
  },
  restart_body_grace: {
    en: "Day {n} wasn't complete and you have no grace days left, so this attempt ends here. That's information, not failure. Your best streak ({best}) and your attempt history are saved. Begin again whenever you're ready: today, after a rest, or in 75 Adaptive.",
    es: "El Día {n} no se completó y ya no te quedan días de gracia, así que este intento termina aquí. Es información, no un fracaso. Tu mejor racha ({best}) y tu historial de intentos se guardan. Vuelve a empezar cuando estés listo: hoy, después de descansar o en 75 Adaptive.",
  },
  // Coach Fit / Attorney text (grace_used in the shared pack). "Got it" and "Entendido" are Attorney's button words for the one-time cards.
  grace_used: {
    en: "A grace day kept your streak going. Grace days left: {grace_left}. Safety days are separate.",
    es: "Un día de gracia mantuvo tu racha. Días de gracia restantes: {grace_left}. Los Días de seguridad son aparte.",
  },
  grace_ok: { en: "Got it", es: "Entendido" },
  // INTERIM Spanish (Attorney re-check R5, cleared by Attorney Dec 9 2026). Coach Fit may improve these before go-live.
  finish_all_days: { en: "You finished all 75 days{extra}.", es: "Terminaste los 75 días{extra}." },
  finish_with_grace_one: { en: "1 with a grace day", es: "1 con un día de gracia" },
  finish_with_grace_many: { en: "{n} with grace days", es: "{n} con días de gracia" },
  finish_with_safety_one: { en: "1 with a Safety day", es: "1 con un Día de seguridad" },
  finish_with_safety_many: { en: "{n} with Safety days", es: "{n} con Días de seguridad" },
  // Share card lines (INTERIM Spanish, Attorney R5).
  card_grace_days_used: { en: "Grace days used: {n}", es: "Días de gracia usados: {n}" },
  card_safety_days: { en: "Safety days: {n}", es: "Días de seguridad: {n}" },
  restart_begin: { en: "Begin again at Day 1", es: "Empezar de nuevo en el Día 1" },
  restart_switch: { en: "Switch to 75 Adaptive", es: "Cambiar a 75 Adaptive" },
  restart_rest: { en: "Rest first", es: "Descansar primero" },
  restart_rest_note: {
    en: "Take the time you need. Nothing is counting down. Your attempt history and best streak stay saved on this device. Come back and begin again when you're ready.",
    es: "Tómate el tiempo que necesites. Nada está contando el tiempo. Tu historial de intentos y tu mejor racha se quedan guardados en este dispositivo. Vuelve y empieza de nuevo cuando estés listo.",
  },
  restart_pattern: {
    en: `You've started over a few times. That's common, and it's okay. If restarts are leaving you stressed about food, exercise or your body, 75 Adaptive may fit better right now, and talking to someone can help: ${ANAD}; call or text 988 in a crisis.`,
    es: `Has empezado de nuevo varias veces. Es común y está bien. Si los reinicios te están causando estrés con la comida, el ejercicio o tu cuerpo, 75 Adaptive puede funcionarte mejor ahora, y hablar con alguien puede ayudar: ${ANAD_ES}; en una crisis, llama o envía un texto al 988.`,
  },
  restart_photo_q: {
    en: "Keep the photos from this attempt on this device?",
    es: "¿Guardar en este dispositivo las fotos de este intento?",
  },
  keep: { en: "Keep", es: "Guardar" },
  delete: { en: "Delete", es: "Borrar" },
  honesty_q: {
    en: "Did you complete every task today? It's fine if not.",
    es: "¿Completaste todas las tareas hoy? Está bien si no.",
  },
  honesty_yes: { en: "Yes, every task", es: "Sí, todas" },
  honesty_no: { en: "Not today", es: "Hoy no" },
  honesty_note: {
    en: "Tasks you marked for a Safety day count as done.",
    es: "Las tareas que marcaste para un Día de seguridad cuentan como hechas.",
  },

  /* ---------- Photos, data, share ---------- */
  day1_day75_title: { en: "Day 1 and Day 75 photos (on this device)", es: "Fotos del Día 1 y del Día 75 (en este dispositivo)" },
  day1: { en: "Day 1", es: "Día 1" },
  day75: { en: "Day 75", es: "Día 75" },
  photos_note: {
    en: "Photos stay on this device. They're never uploaded to us. Photos are optional.",
    es: "Las fotos se quedan en este dispositivo. Nunca se suben a nuestros servidores. Las fotos son opcionales.",
  },
  day0_note: {
    en: "Optional. Photos and measurements stay on this device. Skip anything you'd rather not record.",
    es: "Opcional. Las fotos y medidas se quedan en este dispositivo. Omite lo que prefieras no registrar.",
  },
  export_confirm: {
    en: "This file includes your measurements, check-ins and notes. Anyone with the file can read them. Save it somewhere private.",
    es: "Este archivo incluye tus medidas, registros y notas. Cualquier persona con el archivo puede leerlos. Guárdalo en un lugar privado.",
  },
  reset_confirm: {
    en: "Erase everything in this app on this device, including photos? This can't be undone.",
    es: "¿Borrar todo lo de esta app en este dispositivo, incluidas las fotos? No se puede deshacer.",
  },
  delete_photos: { en: "Delete photos", es: "Borrar fotos" },
  delete_photos_confirm: {
    en: "Delete every photo saved in this app on this device? This can't be undone.",
    es: "¿Borrar todas las fotos guardadas en esta app en este dispositivo? No se puede deshacer.",
  },
  share_warning: {
    en: "Before you share: anyone who sees this card can save it and pass it on, and you can't take it back once it's posted. If you add a photo, check the background for your address, your face or other people's faces, children, documents or screens, and don't post other people without their permission. The card is a new image without your photo's location data, but your caption and the app you post with can add details. Leave the photo off if you're not sure.",
    es: "Antes de compartir: cualquiera que vea esta tarjeta puede guardarla y reenviarla, y no puedes retirarla una vez publicada. Si agregas una foto, revisa el fondo por si aparecen tu dirección, tu cara o la de otras personas, niños, documentos o pantallas, y no publiques a otras personas sin su permiso. La tarjeta es una imagen nueva sin los datos de ubicación de tu foto, pero tu texto y la app con la que publiques pueden agregar detalles. Si tienes dudas, no agregues la foto.",
  },
  share_name: { en: "Name on card (optional)", es: "Nombre en la tarjeta (opcional)" },
  share_photo: { en: "Add my Day 75 photo", es: "Agregar mi foto del Día 75" },
  share_attempt: { en: "Show attempt number", es: "Mostrar número de intento" },
  // Paid-access screens (used only when sales are on, see sales.js).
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
  acc_buy_title: { en: "Get the 75-Day apps", es: "Consigue las apps 75-Day" },
  acc_includes: { en: "One purchase includes 75 Adaptive and 75 All-In.", es: "Una compra incluye 75 Adaptive y 75 All-In." },
  acc_summary: { en: "One-time payment of $11. 12 months of access to both tracks, starting today and ending {end}. No automatic renewal. Refunds within 3 days. The app is in English; its health, safety, privacy and legal screens are also in Spanish.", es: "Pago único de $11. 12 meses de acceso a las dos opciones, desde hoy hasta el {end}. Sin renovación automática. Reembolsos dentro de 3 días. La app está en inglés; sus pantallas de salud, seguridad, privacidad y legales también están en español." },
  acc_summary_gift: { en: "One-time payment of $11 for a gift code. The recipient gets 12 months of access to both tracks. Access starts on the day the gift is redeemed, or the day after the recipient's current access ends if they already have access. The code can be redeemed until {redeemBy}, 5 years after the purchase. No automatic renewal. Refunds within 3 days, and a gift only while the code has not been redeemed. The app is in English; its health, safety, privacy and legal screens are also in Spanish.", es: "Pago único de $11 por un código de regalo. Quien lo reciba tendrá 12 meses de acceso a las dos opciones. El acceso empieza el día en que se canjea el regalo, o el día después de que termine el acceso actual de quien lo recibe si ya tiene acceso. El código se puede canjear hasta el {redeemBy}, 5 años después de la compra. Sin renovación automática. Reembolsos dentro de 3 días, y un regalo solo mientras el código no se haya canjeado. La app está en inglés; sus pantallas de salud, seguridad, privacidad y legales también están en español." },
  acc_refund: { en: "You can request a full refund within 3 days (72 hours) of purchase by emailing coachsalimheyaime@gmail.com from, or including, the email you used at checkout. A gift can be refunded within 3 days of purchase only if the gift code has not been redeemed.", es: "Puedes pedir un reembolso completo dentro de los 3 días (72 horas) posteriores a tu compra escribiendo a coachsalimheyaime@gmail.com desde el correo electrónico que usaste al pagar (o incluyendo ese correo en tu mensaje). Un regalo se puede reembolsar dentro de los 3 días posteriores a la compra solo si el código de regalo no se ha canjeado." },
  acc_terms_link: { en: "Purchase terms", es: "Términos de compra" },
  acc_health_link: { en: "Health and safety information", es: "información de salud y seguridad" },
  acc_buy_btn: { en: "Buy for $11", es: "Comprar por $11" },
  acc_gift_btn: { en: "Buy as a gift for $11", es: "Comprar como regalo por $11" },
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
  acc_gift_msg: { en: "A gift for you: the A Challenge to Move 75-Day app (75 Adaptive and 75 All-In). Gift code: {code}. Redeem it at https://achallengetomove.com/75-day/app/ by {date}. No fees. Your 12 months of access start when you redeem it, or the day after your current access ends if you already have access.", es: "Un regalo para ti: la app 75-Day de A Challenge to Move (75 Adaptive y 75 All-In). Código de regalo: {code}. Canjéalo en https://achallengetomove.com/75-day/app/ hasta el {date}. Sin cargos. Tus 12 meses de acceso empiezan cuando lo canjees, o el día después de que termine tu acceso actual si ya tienes acceso." },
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
  acc_expiry_note: { en: "When your Access Period ends, the app no longer opens your challenge. Your entries stay on this device until you delete them, and after you sign in you can still export or delete them from the access-ended screen. You can also buy a new 12-month Access Period or redeem a gift code from this screen.", es: "Cuando termine tu Período de acceso, la app ya no abre tu reto. Lo que anotaste se queda en este dispositivo hasta que lo borres y, después de iniciar sesión, aún puedes exportarlo o borrarlo desde la pantalla de acceso terminado. También puedes comprar un nuevo Período de acceso de 12 meses o canjear un código de regalo desde esta pantalla." },
  acc_buy_again: { en: "Buy again", es: "Volver a comprar" },
  acc_redeem_gift: { en: "Redeem a gift", es: "Canjear un regalo" },
  acc_export: { en: "Export my entries", es: "Exportar lo que anoté" },
  acc_delete: { en: "Delete my entries from this device", es: "Borrar lo que anoté de este dispositivo" },
  acc_settings_title: { en: "Access", es: "Acceso" },
  acc_settings_until: { en: "Your access ends on {end}.", es: "Tu acceso termina el {end}." },
  acc_settings_note: { en: "Signing out does not delete your entries on this device.", es: "Cerrar sesión no borra lo que anotaste en este dispositivo." },
};

export function t(key, vars) {
  const row = STR[key];
  const lang = getLang();
  let s = row ? row[lang] || row.en : key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Escape, then turn the known resource numbers and links into real links. */
export function linkify(plain) {
  let out = esc(plain);
  const a = (href, text, ext) => `<a href="${href}"${ext ? ' target="_blank" rel="noopener"' : ""}>${text}</a>`;
  out = out.split("1-888-375-7767").join(a("tel:+18883757767", "1-888-375-7767"));
  out = out
    .split("nationaleatingdisorders.org/screening-tool")
    .join(a("https://www.nationaleatingdisorders.org/screening-tool/", "nationaleatingdisorders.org/screening-tool", true));
  out = out.replace(/(call or text|llama o envía un texto al) 988/g, (m, p) => `${p} ${a("tel:988", "988")}`);
  return out;
}

/** Safe HTML paragraph(s) from a string key. */
export function rich(key, vars) {
  return linkify(t(key, vars));
}
