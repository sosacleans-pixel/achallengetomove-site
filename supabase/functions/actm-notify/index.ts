// Supabase Edge Function: actm-notify
// Receives the achallengetomove.com home "notify me" sign-up, stores it in
// public.actm_notify_signups (insert-only RLS, anon key) and emails a notification via Resend
// from no-reply@coachsalimheyaime.com to the coach inbox.
// Same pattern as coach-site-contact and personal-site-contact.
// Secrets used: RESEND_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY.
// Deploy with verify_jwt = false (public form endpoint).

const TO = "coachsalimheyaime@gmail.com"; // public business address already shown on the site
const FROM = "A Challenge to Move website <no-reply@coachsalimheyaime.com>";
const ALLOWED = [
  "https://achallengetomove.com",
  "https://www.achallengetomove.com",
  "https://preview.actm-site-preview.pages.dev",
  "https://sosacleans-pixel.github.io",
  "http://localhost:8080",
  "http://127.0.0.1:8080",
];
const previewHost = (o: string) => /^https:\/\/[a-z0-9-]+\.actm-site-preview\.pages\.dev$/.test(o);
const allowed = (o: string | null) => !o || ALLOWED.includes(o) || previewHost(o);

const env = (k: string) => Deno.env.get(k) ?? "";
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function cors(origin: string | null) {
  const o = origin && allowed(origin) ? origin : ALLOWED[0];
  return {
    "Access-Control-Allow-Origin": o,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Vary": "Origin",
  };
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const h = { ...cors(origin), "Content-Type": "application/json" };
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: h });

  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== "POST") return reply(405, { ok: false, error: "Method not allowed" });
  if (!allowed(origin)) return reply(403, { ok: false, error: "Origin not allowed" });

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return reply(400, { ok: false, error: "Invalid request" }); }

  const s = (k: string, max: number) => String(b[k] ?? "").trim().slice(0, max);
  // Honeypot: real visitors never fill "company". Pretend success so bots learn nothing.
  if (s("company", 200) || s("_honey", 200)) return reply(200, { ok: true });
  // Submitted implausibly fast after page load -> treat as bot.
  const elapsed = Number(b["elapsed_ms"] ?? 0);
  if (Number.isFinite(elapsed) && elapsed > 0 && elapsed < 2500) return reply(200, { ok: true });

  const email = s("email", 200), program = s("program", 120), list = s("list", 120), lang = s("lang", 10);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return reply(400, { ok: false, error: "Please enter a valid email address." });
  const ua = (req.headers.get("user-agent") ?? "").slice(0, 400);
  let host = "";
  try { host = origin ? new URL(origin).hostname : ""; } catch { host = ""; }
  const source = ("achallengetomove.com" + (host && host !== "achallengetomove.com" ? " (" + host + ")" : "")).slice(0, 100);

  const ins = await fetch(`${env("SUPABASE_URL")}/rest/v1/actm_notify_signups`, {
    method: "POST",
    headers: {
      apikey: env("SUPABASE_ANON_KEY"),
      Authorization: `Bearer ${env("SUPABASE_ANON_KEY")}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({ email, program: program || null, list: list || null, lang: lang || null, source, user_agent: ua || null }),
  });
  if (!ins.ok) {
    console.error("insert failed", ins.status, await ins.text());
    return reply(500, { ok: false, error: "Something went wrong. Please try again later." });
  }

  const subject = `A Challenge to Move: notify me: ${email}`.replace(/[\r\n]+/g, " ").slice(0, 150);
  const extra = (program ? `<br><strong>Program:</strong> ${esc(program)}` : "") + (list ? `<br><strong>List:</strong> ${esc(list)}` : "") + (lang ? `<br><strong>Language:</strong> ${esc(lang)}` : "");
  const html = `<h2 style="font-family:Georgia,serif">New notify-me sign-up on achallengetomove.com</h2>
<p><strong>Email:</strong> ${esc(email)}${extra}</p>`;
  const text = `New notify-me sign-up on achallengetomove.com\n\nEmail: ${email}` + (program ? `\nProgram: ${program}` : "") + (list ? `\nList: ${list}` : "") + (lang ? `\nLanguage: ${lang}` : "");
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env("RESEND_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [TO], reply_to: email, subject, html, text }),
  });
  if (!r.ok) {
    // Sign-up is already saved in the table; log and still tell the visitor it was received.
    console.error("resend failed", r.status, await r.text());
  }
  return reply(200, { ok: true });
});
