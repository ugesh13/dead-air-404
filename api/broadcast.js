// Vercel mirror of src/worker.js (phone preview host). Every path that is not a
// real file is rewritten here by vercel.json and answered with a real HTTP 404.
import template from "./_template.js";
import { handleGuestbook } from "../src/guestbook.js";
import { frequencyFor, formatFreq, displayPath, fragmentIndexFor, guessRoute } from "../public/assets/js/freq.js";
import { FRAGMENTS } from "../public/assets/js/fragments.js";

export const config = { runtime: "edge" };

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' data: https://*.plerdy.com; media-src 'self' blob:; style-src 'self' https://*.plerdy.com; script-src 'self' 'sha256-d0i03KSSvA5K6NO8kSNw8P+zf6vVWHDEccfo6TPd4t8=' https://*.plerdy.com; font-src 'self'; connect-src 'self' https://*.plerdy.com wss://*.plerdy.com; worker-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function renderBroadcast(pathname) {
  const freq = formatFreq(frequencyFor(pathname));
  const fragment = FRAGMENTS[fragmentIndexFor(pathname, FRAGMENTS.length)];
  const guess = guessRoute(pathname);
  const values = {
    PATH: escapeHtml(displayPath(pathname)),
    FREQ: freq,
    TRANSCRIPT: escapeHtml(fragment),
    GUESS_HIDDEN: guess ? "" : " hidden",
    GUESS_HREF: guess ? guess.path : "/",
    GUESS_TITLE: escapeHtml(guess ? guess.title : "The station"),
  };
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key] ?? "");
}

export default async function handler(request) {
  const url = new URL(request.url);
  const pathname = url.searchParams.get("__p") ?? url.pathname;

  if (pathname === "/api/guestbook") {
    try {
      return await handleGuestbook(request, {}, SECURITY_HEADERS);
    } catch {
      return new Response(JSON.stringify({ enabled: false, notes: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SECURITY_HEADERS },
      });
    }
  }

  if (pathname.startsWith("/assets/")) {
    return new Response("Not found\n", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", ...SECURITY_HEADERS },
    });
  }

  return new Response(request.method === "HEAD" ? null : renderBroadcast(pathname), {
    status: 404,
    statusText: "Not Found",
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex", ...SECURITY_HEADERS },
  });
}
