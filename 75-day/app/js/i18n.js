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
    en: "75 days in a row of training, eating well, water, reading and a daily check-in. Miss a day and you begin again at Day 1. Safety days never count against you.",
    es: "75 días seguidos de entrenamiento, buena alimentación, agua, lectura y un registro diario. Si fallas un día, vuelves a empezar en el Día 1. Los días de seguridad nunca cuentan en tu contra.",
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
    en: "Tasks you skipped with a Safety day count as done.",
    es: "Las tareas que omitiste con un Día de seguridad cuentan como hechas.",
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
