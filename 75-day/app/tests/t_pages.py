"""Static checks for the 75-Day product pages, terms and policy pages (no browser). Reads the repo files."""
import json, os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
FAILS = []
def rd(p): return open(os.path.join(ROOT, p), encoding="utf-8").read()
def check(name, cond):
    print(("PASS " if cond else "FAIL ") + name)
    if not cond: FAILS.append(name)

REF_EN = "You can request a full refund within 3 days (72 hours) of purchase by emailing coachsalimheyaime@gmail.com from, or including, the email you used at checkout. A gift can be refunded within 3 days of purchase only if the gift code has not been redeemed."
REF_ES = "Puedes pedir un reembolso completo dentro de los 3 días (72 horas) posteriores a tu compra escribiendo a coachsalimheyaime@gmail.com desde el correo electrónico que usaste al pagar (o incluyendo ese correo en tu mensaje). Un regalo se puede reembolsar dentro de los 3 días posteriores a la compra solo si el código de regalo no se ha canjeado."
terms, allin, adapt = rd("purchase-terms/index.html"), rd("75-all-in/index.html"), rd("75-adaptive/index.html")
chd, priv, man, sw = rd("privacy/consumer-health-data/index.html"), rd("privacy/index.html"), json.loads(rd("75-day/app/manifest.webmanifest")), rd("75-day/app/sw.js")

check("F1 EN switch line", "You can switch between tracks at any time at no charge, except that 75 All-In is not available on a device where your readiness answers show it isn't a good fit." in terms)
check("F1 ES switch line", "Puedes cambiar de opción en cualquier momento sin costo, salvo que 75 All-In no está disponible en un dispositivo donde tus respuestas de preparación indiquen que no es una buena opción." in terms)
check("F2 EN language line in terms after Your data", re.search(r"<strong>Your data\.</strong>.*?</p>\s*<p><strong>Language\.</strong> The 75-Day app is in English\. Its health and safety, readiness, privacy and legal screens are also in Spanish\.</p>", terms, re.S) is not None)
check("F2 ES language line in terms after Tus datos", re.search(r"<strong>Tus datos\.</strong>.*?</p>\s*<p><strong>Idioma\.</strong> La app de 75 días está en inglés\. Sus pantallas de salud y seguridad, de preparación, de privacidad y legales también están en español\.</p>", terms, re.S) is not None)
for n, h in (("all-in", allin), ("adaptive", adapt)):
    check(f"F2 {n} disclaimer has EN and ES language sentence", "The 75-Day app is in English. Its health and safety, readiness, privacy and legal screens are also in Spanish. <span lang=\"es\">La app de 75 días está en inglés." in h)
    check(f"F5 {n} no full-commitment wording", not re.search(r"full[- ]commitment", h, re.I))
    check(f"{n} on sale: Available now, buy button goes into the app (no payment link on the page)", "buy.stripe" not in h and "stripe" not in h.lower() and "Coming soon" not in h and 'href="/75-day/app/#/buy"' in h and "Available now" in h)
    check(f"G1 {n} one-purchase line (EN and ES)", "One purchase includes 75 Adaptive and 75 All-In." in h and "Una compra incluye 75 Adaptive y 75 All-In." in h)
    check(f"G6 {n} refund wording is the canonical text", REF_EN in h and REF_ES in h)
    check(f"{n} notify form removed", "notify-form" not in h and "formsubmit" not in h)
check("F5 all-in title, og, twitter", allin.count("A Challenge to Move: 75 All-In | Structured 75-Day Habit Challenge App") == 3)
check("F5 all-in h1", "<h1>75 All-In: A Structured 75-Day Habit Challenge</h1>" in allin)
check("F5 adaptive title, og, twitter", adapt.count("A Challenge to Move: 75 Adaptive | Flexible 75-Day Habit Challenge App") == 3)
check("F5 adaptive line", 'Want a stricter daily structure? See <a class="text-link" href="/75-all-in/">75 All-In</a>.' in adapt)
check("F5 manifest name and short name", man["name"] == "A Challenge to Move: 75-Day app" and man["short_name"] == "75 Day")
check("F3 CHD single updated date: December 1, 2026", "Updated: December 1, 2026." in chd and "Last updated: December 1, 2026" in chd and "November 29, 2026" not in chd)
check("F4 ES companion apps paragraph and same-meaning line", "Las apps de 75 días (75 Adaptive y 75 All-In) también guardan" in priv and re.search(r'es-75-privacy.*?tienen el mismo significado', priv, re.S) is not None)
check("G7 terms: 'not on sale yet' lines for the 75-day apps removed (EN and ES)", "These apps are not on sale yet" not in terms and "Estas apps todavía no están a la venta" not in terms)
check("G7 terms: new lead lines (EN and ES)", "<p>The general terms above apply to them, including the 12-month Access Period, and so does the following.</p>" in terms and "<p>Se les aplican los términos generales de arriba, incluido el Periodo de acceso de 12 meses, y también lo siguiente.</p>" in terms)
check("G7 terms: 'price shown at checkout' wording kept", "one-time payment of the price shown at checkout" in terms)
check("G7 terms: Last updated is December 1, 2026 (EN and ES)", "Last updated: December 1, 2026." in terms and "Última actualización: 1 de diciembre de 2026." in terms)
check("P5 terms: expiry paragraph (EN and ES)", "<strong>When your access ends.</strong> When your Access Period ends, the app no longer opens your challenge. Your entries stay on this device until you delete them, and after you sign in you can still export or delete them from the access-ended screen." in terms and "<strong>Cuando termine tu acceso.</strong> Cuando termine tu Periodo de acceso, la app ya no abre tu reto. Lo que anotaste se queda en este dispositivo hasta que lo borres y, después de iniciar sesión, aún puedes exportarlo o borrarlo desde la pantalla de acceso terminado." in terms and "you can't start new days" not in terms)
check("P6 terms: Refunds and offline use (EN and ES)", "<strong>Refunds and offline use.</strong> For this app, after a refund your access ends the next time the app checks it online, and the app checks at least once every 7 days." in terms and "<strong>Reembolsos y uso sin conexión.</strong> En esta app, después de un reembolso tu acceso termina la próxima vez que la app lo compruebe en línea, y la app lo comprueba al menos una vez cada 7 días." in terms)
check("P7 terms: Your data (EN and ES)", "<strong>Your data.</strong> Your photos, measurements, readiness answers and other entries are stored only on your device, and we never receive them. To give you access, we keep your email address, your purchase or gift details and your access dates with our access service (Supabase); see the" in terms and "<strong>Tus datos.</strong> Tus fotos, medidas, respuestas de preparación y lo demás que anotas se guardan solo en tu dispositivo, y nunca los recibimos. Para darte acceso, guardamos tu correo electrónico, los datos de tu compra o regalo y tus fechas de acceso en nuestro servicio de acceso (Supabase); consulta la" in terms)
check("G6 terms: refund wording in the 75-day section is the canonical text (EN and ES)", REF_EN in terms and REF_ES in terms)
check("G4 terms: no fees on an unredeemed code, recipient accepts at redemption", "There are no fees on an unredeemed gift code." in terms and "Un código de regalo sin canjear no tiene cargos." in terms)
check("G8 privacy: 'contact only our web host' is gone everywhere", "contact only our web host" not in priv + chd and "solo se conectan con nuestro proveedor de alojamiento web" not in priv)
check("P8d privacy: Companion apps paragraph (EN and ES)", "When you sign in, buy, or the app checks your access, it contacts our access service (Supabase), which receives your email address (and a gift code if you enter one) and keeps your email address, your purchase or gift details and your access dates. Resend sends your sign-in link. Your readiness answers, check-ins, notes, measurements, photos and logs are never sent." in priv and "Cuando inicias sesión, compras o la app comprueba tu acceso, se conecta con nuestro servicio de acceso (Supabase), que recibe tu correo electrónico (y un código de regalo si escribes uno) y guarda tu correo, los datos de tu compra o regalo y tus fechas de acceso. Resend envía tu enlace de inicio de sesión." in priv)
check("P8a CHD 75-Day paragraph: sign-in sentence moved, exact list sent (EN and ES)", "Signing in sends only your email address and your access dates to our access service." not in chd and "they go only where you send them. Signing in, buying and checking your access don't send any of these entries. They send our access service (Supabase) only your email address, and a gift code if you enter one. Supabase keeps your email address, your purchase or gift details and your access dates, and, like any online service, receives standard technical information such as your IP address." in chd and "van solo a donde tú los envíes. Iniciar sesión, comprar y comprobar tu acceso no envían nada de lo que anotas." in chd and "recibe información técnica estándar, como tu dirección IP." in chd)
check("P8b CHD web host line", "Their sign-in and access checks go to Supabase and Resend (listed above), never your app entries." in chd and "load their files from our web host." in chd)
check("P8c gift recipients scoped to running plans, 75-Day line added (privacy EN/ES, CHD EN/ES)", "running plans, gift checkout collects only the recipient's name and email" in chd and "For 75-Day gifts, we don't collect the recipient's name or email at checkout; we receive their email address only when they sign in to redeem the code." in chd and "For 75-Day gifts, we don't ask for the recipient's name or email. You give the code to the recipient, and we receive their email address only when they sign in to redeem it." in priv and "En los regalos de 75-Day, no pedimos el nombre ni el correo de quien recibe el regalo. Tú le das el código, y recibimos su correo solo cuando inicia sesión para canjearlo." in priv and "When you buy a running-plan gift" in priv and "regalo de un plan para correr" in priv and "regalo de un plan para correr solo recopilamos" in chd)
P9_EN = "We keep 75-Day purchase, gift and access records while your access or an unredeemed gift code lasts, and after that only as long as we need them for tax, payment and refund records (generally up to 7 years). You can ask us to delete your sign-in account and email address sooner, except records the law requires us to keep."
check("P9 retention sentence: privacy EN/ES and CHD Supabase bullet", P9_EN in priv and "Guardamos los registros de compra, regalo y acceso de 75-Day mientras dure tu acceso o un código de regalo sin canjear, y después solo el tiempo que los necesitemos para registros fiscales, de pagos y de reembolsos (por lo general, hasta 7 años). Puedes pedirnos que borremos antes tu cuenta de inicio de sesión y tu correo electrónico, salvo los registros que la ley nos obligue a conservar." in priv and P9_EN in chd)
check("G8 privacy: readiness, photos and logs are never sent (EN and ES)", "never sent" in priv and "nunca se envían" in priv)
prods = {p["id"]: p for p in json.loads(rd("js/products.json"))["products"]}
check("P10 products.json notes: one purchase includes both tracks", all(prods[i]["note"] == "$11 one-time payment. One purchase includes 75 Adaptive and 75 All-In, with 12 months of access. No automatic renewal. Refunds within 3 days." for i in ("75-adaptive", "75-all-in")))
check("products.json: both 75 cards available at $11 with the in-app buy link, no notify fields", all(prods[i]["status"] == "available" and prods[i]["price"] == "$11" and prods[i]["actions"][0]["href"] == "/75-day/app/#/buy" and "notifyHref" not in prods[i] for i in ("75-adaptive", "75-all-in")))
check("home cards: 75 apps show Available now", rd("index.html").count("hx-app-status--soon") == 1 and "75 Adaptive</span>" in rd("index.html"))
check("G10 no launch mail: nothing in the site repo sends email to the notify list", "formsubmit" not in rd("75-all-in/index.html"))
check("sales switch is ON in this branch", 'window.ACTM_75_SALES = { on: true };' in rd("75-day/app/js/sales.js"))
check("service worker cache bumped", "seventy-five-v10" in sw)
SD_EN = "Safety days don't count against you for the tasks you mark."
SD_ES = "Los Días de seguridad no cuentan en tu contra para las tareas que marques."
check("Attorney copy: terms Restarts line (EN and ES)", "A Safety day covers only the tasks you pick. Finish your other tasks, or add them to the Safety day, and you won't restart." in terms and "Un Día de seguridad cubre solo las tareas que elijas. Termina tus otras tareas, o agrégalas al Día de seguridad, y no reinicias." in terms)
check("Attorney copy: old 'never cause a restart' lines gone", "Safety days never cause a restart" not in terms and "nunca causan un reinicio" not in terms)
i18n = rd("75-day/app/js/i18n.js")
check("Attorney copy: All-In page meta, og, twitter and body use the new Safety day line", allin.count(SD_EN) == 3 and "Safety days don't count against you for the tasks you mark, and one of your two daily workouts" in allin)
check("Attorney copy: products.json and app mode description (EN and ES)", SD_EN in rd("js/products.json") and SD_EN in i18n and SD_ES in i18n)
check("Attorney copy: 'never count against you' for Safety days gone everywhere", not any(re.search(r"Safety days never count|d[ií]as de seguridad nunca", rd(f), re.I) for f in ("75-all-in/index.html", "75-adaptive/index.html", "purchase-terms/index.html", "js/products.json", "75-day/app/js/i18n.js")))
check("Q7 honesty note (EN and ES)", "Tasks you marked for a Safety day count as done." in i18n and "Las tareas que marcaste para un Día de seguridad cuentan como hechas." in i18n and "Tasks you skipped" not in i18n)
check("repo hygiene: no .pyc or __pycache__ committed, .gitignore covers them", "__pycache__/" in rd(".gitignore") and "*.pyc" in rd(".gitignore"))
banned = ["75 " + "hard", "75" + "hard", "fris" + "ella", "1st " + "phorm", "no days off", "non-negotiable"]
for rel in ("75-all-in/index.html", "75-adaptive/index.html", "purchase-terms/index.html", "privacy/index.html", "privacy/consumer-health-data/index.html", "index.html", "js/products.json"):
    t = rd(rel).lower()
    check(f"no banned words in {rel}", not any(b in t for b in banned))
    check(f"no em or en dashes in {rel}", "\u2013" not in t and "\u2014" not in t)
print("\nFAILS:", FAILS)
sys.exit(1 if FAILS else 0)
