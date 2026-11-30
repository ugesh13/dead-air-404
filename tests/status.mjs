// Proves the Worker answers unknown paths with a real HTTP 404 (not a 200
// SPA fallback) and that the real pages still answer 200.
// Usage: BASE_URL=https://your-site.workers.dev node tests/status.mjs
const BASE = (process.env.BASE_URL || "http://127.0.0.1:8787").replace(/\/$/, "");

const missing = [
  "/xyz",
  "/this/does/not/exist",
  "/deep/path/with/trailing/slash/",
  "/abuot",
  "/404",
  "/404.html",
  "/about/nope",
  "/%3Cscript%3Ealert(1)%3C%2Fscript%3E",
  "/caf%C3%A9-%E2%9C%A8",
  "/file.php?id=1&x=%00",
  "/..%2F..%2Fetc%2Fpasswd",
  "/" + "a".repeat(400),
];
const real = ["/", "/about", "/log", "/privacy", "/assets/css/station.css", "/sw.js"];

let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? "PASS" : "FAIL"}  ${msg}`); if (!ok) failed++; };

for (const p of missing) {
  const res = await fetch(BASE + p, { redirect: "manual" });
  const body = await res.text();
  check(res.status === 404 && /text\/html/.test(res.headers.get("content-type")) && body.includes("doesn't exist") && body.includes('href="/"'),
    `GET ${p.slice(0, 60)} -> ${res.status} with the Dead Air page and a link home`);
  check(!body.includes("<script>alert"), `GET ${p.slice(0, 60)} does not echo raw HTML`);
}
const head = await fetch(BASE + "/missing-by-head", { method: "HEAD" });
check(head.status === 404, `HEAD /missing-by-head -> ${head.status}`);
const asset = await fetch(BASE + "/assets/missing.png");
check(asset.status === 404, `GET /assets/missing.png -> ${asset.status}`);
for (const p of real) {
  const res = await fetch(BASE + p, { redirect: "manual" });
  check(res.status === 200, `GET ${p} -> ${res.status}`);
}
console.log(failed ? `\n${failed} check(s) failed` : "\nAll status checks passed");
process.exit(failed ? 1 : 0);
