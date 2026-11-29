// Guestbook of the lost: short notes left for the next person who gets lost.
// Stored in Cloudflare KV under one key. Optional: with no GUESTBOOK binding the
// page simply hides the guestbook. No cookies, no raw IPs, no tracking.

const KEY = "notes:v1";
const MAX_NOTES = 200;     // append-only, oldest fall off the end
const MAX_LEN = 140;
const MIN_LEN = 3;
const RATE_SECONDS = 60;   // one note per visitor per minute (KV's minimum TTL)

// Kept short on purpose: blocks the obvious, the rest is caught by the tone of the place.
const BLOCKED = [
  "fuck", "shit", "cunt", "bitch", "bastard", "dick", "pussy", "whore", "slut", "porn", "rape",
  "nigger", "nigga", "faggot", "fag", "retard", "tranny", "kike", "spic", "chink", "paki", "nazi", "hitler",
  "killyourself", "kys", "suicide",
  "chutiya", "madarchod", "bhenchod", "behenchod", "bhosdi", "randi", "gaand", "lund", "harami",
  "puta", "puto", "mierda", "pendejo", "cabron", "verga", "coño", "maricon",
];

const LEET = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s", "!": "i" };

function normalizeForCheck(text) {
  return text
    .toLowerCase()
    .replace(/[013457@$!]/g, (c) => LEET[c])
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zऀ-ॿ]/g, "");
}

/** Returns { text } when the note is acceptable, or { error } in plain words. */
export function cleanNote(input) {
  if (typeof input !== "string") return { error: "That note didn't come through." };
  const text = input
    .replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]/g, " ")
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length < MIN_LEN) return { error: "A few more words, please." };
  if (text.length > MAX_LEN) return { error: `Keep it under ${MAX_LEN} characters.` };
  if (/(https?:|www\.|\.(com|net|org|io|xyz|ru|in)\b)/i.test(text)) return { error: "No links on the desk, please. Just words." };
  const flat = normalizeForCheck(text);
  if (BLOCKED.some((w) => flat.includes(normalizeForCheck(w)))) return { error: "The station only keeps kind notes." };
  return { text };
}

async function hashVisitor(request) {
  const ip = request.headers.get("CF-Connecting-IP") || "local";
  const day = new Date().toISOString().slice(0, 10); // rotates daily, never stored raw
  const bytes = new TextEncoder().encode(`harrow-point:${day}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const json = (body, status, headers) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });

async function readNotes(kv) {
  try {
    const list = await kv.get(KEY, "json");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export async function handleGuestbook(request, env, headers) {
  const kv = env.GUESTBOOK;
  if (!kv) {
    if (request.method === "GET" || request.method === "HEAD") return json({ enabled: false, notes: [] }, 200, headers);
    return json({ enabled: false, error: "The guestbook is closed tonight." }, 503, headers);
  }

  if (request.method === "GET" || request.method === "HEAD") {
    const notes = await readNotes(kv);
    return json({ enabled: true, notes: notes.slice(-40) }, 200, headers);
  }

  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, { ...headers, Allow: "GET, POST" });

  const url = new URL(request.url);
  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return json({ error: "Notes can only be left from this page." }, 403, headers);
  if (!/application\/json/.test(request.headers.get("Content-Type") || "")) return json({ error: "Send JSON." }, 415, headers);
  if (Number(request.headers.get("Content-Length") || 0) > 2048) return json({ error: "That note is too long." }, 413, headers);

  let body;
  try { body = await request.json(); } catch { return json({ error: "That note didn't come through." }, 400, headers); }

  const { text, error } = cleanNote(body && body.text);
  if (error) return json({ error }, 400, headers);
  const freq = /^\d{2,4}(\.\d)?$/.test(String(body.f || "")) ? String(body.f) : "";

  const rateKey = `rate:${await hashVisitor(request)}`;
  if (await kv.get(rateKey)) return json({ error: "One note a minute. The ink needs time to dry." }, 429, headers);
  await kv.put(rateKey, "1", { expirationTtl: RATE_SECONDS });

  const notes = await readNotes(kv);
  const note = { text, f: freq, t: Date.now() };
  notes.push(note);
  await kv.put(KEY, JSON.stringify(notes.slice(-MAX_NOTES)));
  return json({ ok: true, note }, 201, headers);
}
