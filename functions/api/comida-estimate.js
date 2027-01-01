/* Cloudflare Pages Function: Comida Check photo estimate.
   The Anthropic key stays in the hosting environment as ANTHROPIC_API_KEY.
   Photos are read in memory for one request and are not stored. */

const hits = new Map();
const dayHits = new Map();

function json(status, body, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      "access-control-allow-origin": origin || "*"
    }
  });
}

function rateLimited(key, windowMs, max) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

function dayCount(key) {
  const day = new Date().toISOString().slice(0, 10);
  const stamp = key + ":" + day;
  return { stamp, count: dayHits.get(stamp) || 0 };
}

export async function onRequest(context) {
  const req = context.request;
  const origin = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return new Response(null, { status: 204 });
  if (req.method !== "POST") return json(405, { ok: false, error: "Method not allowed" }, origin);

  const ip = req.headers.get("cf-connecting-ip") || "local";
  if (rateLimited("ip:" + ip, 60_000, 8)) {
    return json(429, { ok: false, error: "Please wait a minute and try again." }, origin);
  }

  let body;
  try { body = await req.json(); } catch (e) { return json(400, { ok: false, error: "Invalid request" }, origin); }
  const image = String(body.image || "");
  const goal = String(body.goal || "maintain");
  const deviceId = String(body.deviceId || "unknown").slice(0, 80);
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(image)) {
    return json(400, { ok: false, error: "Send a meal photo." }, origin);
  }
  if (image.length > 1_800_000) return json(413, { ok: false, error: "That photo is too large." }, origin);

  const day = dayCount("dev:" + deviceId);
  if (day.count >= 10) return json(429, { ok: false, error: "Daily scan limit reached on this device." }, origin);

  const key = context.env && context.env.ANTHROPIC_API_KEY;
  if (!key) {
    return json(200, { ok: false, error: "The photo estimate is not configured yet." }, origin);
  }

  const media = image.slice(5, image.indexOf(";"));
  const data = image.slice(image.indexOf(",") + 1);
  const prompt = [
    "You estimate a meal from one photo for a general wellness log.",
    "Return JSON only with keys: low, high, label, tips.",
    "low and high are integers for an approximate calorie range.",
    "label is a short food name.",
    "tips is an array of 1 or 2 short practical swap tips for this goal: " + goal + ".",
    "Keep tips to general wellness. No diagnosis, no disease talk, no aggressive deficit advice.",
    "If the photo is not food, set low and high to 0 and say so in the label."
  ].join(" ");

  const ai = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 300,
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: media === "image/jpg" ? "image/jpeg" : media, data } },
          { type: "text", text: prompt }
        ]
      }]
    })
  });

  if (!ai.ok) return json(502, { ok: false, error: "The estimate service did not return a result." }, origin);
  const payload = await ai.json();
  const text = (((payload.content || [])[0] || {}).text) || "";
  let parsed;
  try {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    parsed = JSON.parse(text.slice(start, end + 1));
  } catch (e) {
    return json(502, { ok: false, error: "The estimate could not be read." }, origin);
  }

  dayHits.set(day.stamp, day.count + 1);
  return json(200, {
    ok: true,
    low: Math.max(0, Math.round(Number(parsed.low) || 0)),
    high: Math.max(0, Math.round(Number(parsed.high) || 0)),
    label: String(parsed.label || "Meal").slice(0, 80),
    tips: (Array.isArray(parsed.tips) ? parsed.tips : []).slice(0, 2).map((tip) => String(tip).slice(0, 160))
  }, origin);
}
