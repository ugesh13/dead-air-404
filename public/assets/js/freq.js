// Shared by the browser and the Cloudflare Worker.
// Turns any requested path into a stable radio frequency, and guesses
// which real page the visitor probably meant.

export const FM_MIN = 88.0;
export const FM_MAX = 108.0;
export const AM_MIN = 400;
export const AM_MAX = 1700;
export const SECRET_AM = 404; // the operator's own channel

export const ROUTES = [
  { path: "/", title: "The station", note: "home, off air", keys: ["home", "index", "station", "start", "main", "lobby", "relay", "harrow"] },
  { path: "/about", title: "About the station", note: "the story and the credits", keys: ["about", "story", "info", "credits", "who", "contact", "team", "faq", "help"] },
  { path: "/log", title: "The station log", note: "the last pages", keys: ["log", "logs", "logbook", "blog", "journal", "notes", "diary", "posts", "news", "archive"] },
];

/** Lowercase, collapse slashes, drop trailing slash and file extension. */
export function normalizePath(path) {
  let p = String(path || "/");
  try { p = decodeURIComponent(p); } catch { /* keep raw */ }
  p = p.toLowerCase().replace(/\/{2,}/g, "/").replace(/\/+$/, "");
  return p === "" ? "/" : p;
}

/** Human-readable path for display (decoded where possible, trimmed). */
export function displayPath(path) {
  let p = String(path || "/");
  try { p = decodeURIComponent(p); } catch { /* keep raw */ }
  return p.length > 64 ? p.slice(0, 61) + "..." : p;
}

/** FNV-1a 32-bit. Small, stable, good enough to scatter paths. */
export function hashPath(path) {
  let h = 0x811c9dc5;
  for (const ch of normalizePath(path)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Stable FM frequency in tenths: 88.1 to 107.9 MHz. */
export function frequencyFor(path) {
  const tenths = 881 + (hashPath(path) % 199);
  return tenths / 10;
}

export function fragmentIndexFor(path, count) {
  return (hashPath(path) >>> 11) % count;
}

export function formatFreq(f) {
  return f.toFixed(1);
}

// Edit distance that counts a swapped pair of letters ("abuot") as one typo.
function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** Best real route for a mistyped path, or null when nothing is close. */
export function guessRoute(path) {
  const words = normalizePath(path)
    .split(/[\/\-_.\s]+/)
    .map((w) => w.replace(/(\.html?|\.php|\.aspx?)$/, ""))
    .filter((w) => w && !/^(html?|php|aspx?|www)$/.test(w));
  if (!words.length) return null;
  let best = null;
  for (const word of words) {
    for (const route of ROUTES) {
      for (const key of route.keys) {
        const d = editDistance(word, key);
        const limit = key.length <= 4 ? 1 : Math.floor(key.length / 3);
        if (d <= limit && (!best || d < best.d)) best = { d, route };
      }
    }
  }
  return best ? best.route : null;
}

/** Fuzzy filter used by the "Where were you going?" box. */
export function searchRoutes(query) {
  const q = query.trim().toLowerCase();
  if (!q) return ROUTES;
  return ROUTES.filter((r) => {
    const hay = (r.title + " " + r.note + " " + r.keys.join(" ") + " " + r.path).toLowerCase();
    return hay.includes(q) || r.keys.some((k) => editDistance(q, k) <= Math.max(1, Math.floor(k.length / 3)));
  });
}
