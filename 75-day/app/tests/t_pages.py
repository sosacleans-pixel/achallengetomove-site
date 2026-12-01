"""Static checks for the 75-Day product pages, terms and policy pages (no browser). Reads the repo files."""
import json, os, re, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
FAILS = []
def rd(p): return open(os.path.join(ROOT, p), encoding="utf-8").read()
def check(name, cond):
    print(("PASS " if cond else "FAIL ") + name)
    if not cond: FAILS.append(name)

terms, allin, adapt = rd("purchase-terms/index.html"), rd("75-all-in/index.html"), rd("75-adaptive/index.html")
chd, priv, man, sw = rd("privacy/consumer-health-data/index.html"), rd("privacy/index.html"), json.loads(rd("75-day/app/manifest.webmanifest")), rd("75-day/app/sw.js")

check("F1 EN switch line", "You can switch between tracks at any time at no charge, except that 75 All-In is not available on a device where your readiness answers show it isn't a good fit." in terms)
check("F1 ES switch line", "Puedes cambiar de opción en cualquier momento sin costo, salvo que 75 All-In no está disponible en un dispositivo donde tus respuestas de preparación indiquen que no es una buena opción." in terms)
check("F2 EN language line in terms after Your data", re.search(r"<strong>Your data\.</strong>.*?</p>\s*<p><strong>Language\.</strong> The 75-Day app is in English\. Its health and safety, readiness, privacy and legal screens are also in Spanish\.</p>", terms, re.S) is not None)
check("F2 ES language line in terms after Tus datos", re.search(r"<strong>Tus datos\.</strong>.*?</p>\s*<p><strong>Idioma\.</strong> La app de 75 días está en inglés\. Sus pantallas de salud y seguridad, de preparación, de privacidad y legales también están en español\.</p>", terms, re.S) is not None)
for n, h in (("all-in", allin), ("adaptive", adapt)):
    check(f"F2 {n} disclaimer has EN and ES language sentence", "The 75-Day app is in English. Its health and safety, readiness, privacy and legal screens are also in Spanish. <span lang=\"es\">La app de 75 días está en inglés." in h)
    check(f"F5 {n} no full-commitment wording", not re.search(r"full[- ]commitment", h, re.I))
    check(f"{n} no checkout link, still coming soon", "buy.stripe" not in h and "stripe" not in h.lower() and "Coming soon" in h)
check("F5 all-in title, og, twitter", allin.count("A Challenge to Move: 75 All-In | Structured 75-Day Habit Challenge App") == 3)
check("F5 all-in h1", "<h1>75 All-In: A Structured 75-Day Habit Challenge</h1>" in allin)
check("F5 adaptive title, og, twitter", adapt.count("A Challenge to Move: 75 Adaptive | Flexible 75-Day Habit Challenge App") == 3)
check("F5 adaptive line", 'Want a stricter daily structure? See <a class="text-link" href="/75-all-in/">75 All-In</a>.' in adapt)
check("F5 manifest name and short name", man["name"] == "A Challenge to Move: 75-Day app" and man["short_name"] == "75 Day")
check("F3 CHD single date", "Updated: November 30, 2026." in chd and "November 29, 2026" not in chd)
check("F4 ES companion apps paragraph and same-meaning line", "Las apps de 75 días (75 Adaptive y 75 All-In) también guardan" in priv and re.search(r'es-75-privacy.*?tienen el mismo significado', priv, re.S) is not None)
check("terms still say not on sale yet", "These apps are not on sale yet." in terms and "Estas apps todavía no están a la venta." in terms)
check("service worker cache bumped", "seventy-five-v13" in sw)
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
