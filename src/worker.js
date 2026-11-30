// Harrow Point Relay: Cloudflare Worker.
//
// Static files in /public are served by Workers Static Assets before this
// code runs. Anything that does not match a real file lands here, and gets
// the Dead Air page with a real HTTP 404 status. There is no SPA fallback.

import template from "./broadcast.html";
import { handleGuestbook } from "./guestbook.js";
import { frequencyFor, formatFreq, displayPath, fragmentIndexFor, guessRoute } from "../public/assets/js/freq.js";
import { FRAGMENTS } from "../public/assets/js/fragments.js";

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy":
    "default-src 'self'; img-src 'self' data: https://*.plerdy.com; media-src 'self' blob:; style-src 'self' https://*.plerdy.com; script-src 'self' 'sha256-d0i03KSSvA5K6NO8kSNw8P+zf6vVWHDEccfo6TPd4t8=' https://*.plerdy.com; font-src 'self'; connect-src 'self' https://*.plerdy.com wss://*.plerdy.com; worker-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
};

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function renderBroadcast(pathname) {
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/guestbook") {
      try {
        return await handleGuestbook(request, env, SECURITY_HEADERS);
      } catch {
        // Storage trouble never breaks the page; the guestbook just goes quiet.
        return new Response(JSON.stringify({ enabled: false, notes: [] }), {
          status: 200,
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...SECURITY_HEADERS },
        });
      }
    }

    // A missing image, script or font gets a tiny plain 404, not a whole page.
    if (url.pathname.startsWith("/assets/")) {
      return new Response("Not found\n", {
        status: 404,
        headers: { "Content-Type": "text/plain; charset=utf-8", ...SECURITY_HEADERS },
      });
    }

    const html = renderBroadcast(url.pathname);
    return new Response(request.method === "HEAD" ? null : html, {
      status: 404,
      statusText: "Not Found",
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
        ...SECURITY_HEADERS,
      },
    });
  },
};
