// Browser checks for Harrow Point Relay, run against `wrangler dev` or the live site.
//   BASE_URL=http://127.0.0.1:8787 node tests/browser.mjs
// Checks: no console errors or broken assets, axe accessibility (WCAG 2.1 AA),
// keyboard-only tuning, the secret channel, reduced motion, phone layout,
// repeat visits, offline support, and first-load weight on a slow connection.
// Set SHOTS=dir to save screenshots there.
import { chromium, devices } from "playwright";
import { readFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";

const BASE = (process.env.BASE_URL || "http://127.0.0.1:8787").replace(/\/$/, "");
const SHOTS = process.env.SHOTS || "";
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

let failed = 0;
const check = (ok, msg) => { console.log(`${ok ? "PASS" : "FAIL"}  ${msg}`); if (!ok) failed++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch();
// Plerdy (third-party analytics) is not our code and may be unreachable from CI or a
// sandbox. Stub it so these checks measure only this site. Set REAL_PLERDY=1 to let it load.
if (!process.env.REAL_PLERDY) {
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (opts) => {
    const ctx = await newContext(opts);
    await ctx.route(/^https:\/\/[^/]*plerdy\.com\//, (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
    return ctx;
  };
}

function watch(page) {
  const problems = [];
  // Third-party analytics (Plerdy) can be blocked by a network, ad blocker or sandbox; that is not a site bug.
  const thirdParty = (t) => /plerdy\.com/.test(t);
  page.on("console", (m) => { if (m.type() === "error" && !/status of 404|ERR_TUNNEL_CONNECTION_FAILED|ERR_BLOCKED/.test(m.text())) problems.push("console: " + m.text()); });
  page.on("pageerror", (e) => problems.push("pageerror: " + e.message));
  page.on("response", (r) => {
    const isMainDoc = r.request().isNavigationRequest();
    if (r.status() >= 400 && !isMainDoc && !r.url().includes("__lost-signal")) problems.push(`broken asset ${r.status()} ${r.url()}`);
  });
  page.on("requestfailed", (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText || "") && !thirdParty(r.url())) problems.push(`failed ${r.url()} ${r.failure()?.errorText}`); });
  return problems;
}

async function axe(page, label) {
  await page.addScriptTag({ content: axeSource });
  const res = await page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] });
    return r.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s) ${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" | ")}`);
  });
  check(res.length === 0, `axe ${label}: ${res.length ? res.join("; ") : "no violations"}`);
}

async function scrollThrough(page) {
  const h = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < h; y += 300) {
    await page.mouse.wheel(0, 300);
    await sleep(40);
  }
}

/* ---------- Desktop: first visit ---------- */
{
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: 1440, height: 900 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  const page = await ctx.newPage();
  const problems = watch(page);
  const res = await page.goto(BASE + "/blog/my-first-post", { waitUntil: "load" });
  check(res.status() === 404, `desktop: document status ${res.status()}`);
  check(await page.locator("h1").innerText().then((t) => /Dead air on \d+\.\d\sMHz/.test(t)), "desktop: headline names the frequency");
  check(await page.locator(".hero").getByText("doesn't exist on this site").isVisible(), "desktop: plain-language 404 sentence visible on first screen");
  check(await page.locator(".bar a[href='/']").first().isVisible(), "desktop: Home link visible in the bar");
  check(await page.locator("#guess").isVisible() && (await page.locator("#guess-link").getAttribute("href")) === "/log", "desktop: 'Did you mean' suggests /log for /blog/...");
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/desktop-1-hero.png` });

  await page.waitForFunction(() => document.querySelector(".film__video")?.classList.contains("is-ready"), null, { timeout: 15000 }).catch(() => {});
  check(await page.locator(".film__video.is-ready").count() === 1, "desktop: scrub video loaded lazily after first paint");
  await page.locator("#film").scrollIntoViewIfNeeded();
  const filmTop = await page.evaluate(() => document.querySelector("#film").offsetTop);
  const filmH = await page.evaluate(() => document.querySelector("#film").offsetHeight - innerHeight);
  for (const [i, frac] of [0.08, 0.42, 0.62, 0.78].entries()) {
    await page.evaluate((y) => window.scrollTo(0, y), filmTop + filmH * frac);
    await sleep(1400);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/desktop-2-film-${i + 1}.png` });
  }
  const t = await page.evaluate(() => document.querySelector(".film__video").currentTime);
  check(t > 4 && t < 9.9, `desktop: scroll scrubs the film (currentTime ${t.toFixed(2)}s at 78%)`);

  await page.locator("#tuner").scrollIntoViewIfNeeded();
  await sleep(500);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/desktop-3-tuner-static.png` });
  // Drag the needle with the mouse to the target.
  const target = parseFloat(await page.locator(".hero [data-freq]").innerText());
  const box = await page.locator("#dial").boundingBox();
  const x = (f) => box.x + 16 + ((f - 88) / 20) * (box.width - 32);
  await page.mouse.move(x(100), box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(x(target + 1.2), box.y + box.height / 2, { steps: 12 });
  await sleep(400);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/desktop-4-tuner-near.png` });
  await page.mouse.move(x(target), box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  let locked = await page.locator("#dial.is-locked").count();
  if (!locked) { // a pixel might land 0.1 off; nudge with the keyboard like a person would
    const now = parseFloat(await page.locator("#dial").getAttribute("aria-valuenow"));
    await page.locator("#dial").press(now < target ? "ArrowRight" : "ArrowLeft");
    locked = await page.locator("#dial.is-locked").count();
  }
  check(locked === 1, "desktop: dragging the needle locks the signal");
  check(await page.locator("#broadcast a.final[href='/']").isVisible(), "desktop: final word becomes a working link home");
  await page.locator("#broadcast").scrollIntoViewIfNeeded();
  await sleep(600);
  if (SHOTS) await page.locator("#tuner").screenshot({ path: `${SHOTS}/desktop-5-tuner-locked.png` });
  await page.locator("#way-home").scrollIntoViewIfNeeded();
  await sleep(1800);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/desktop-6-way-home.png` });
  check(/Advised: home/.test(await page.locator("#log-entries").innerText()), "desktop: the log writes the visit in, and marks it advised");

  // Sound: off by default, toggles, never autoplays.
  check((await page.locator("#sound-toggle").getAttribute("aria-pressed")) === "false", "desktop: sound starts off");
  await page.locator("#sound-toggle").click();
  await sleep(300);
  check((await page.locator("#sound-toggle").getAttribute("aria-pressed")) === "true", "desktop: sound button turns sound on, visibly");
  await page.locator("#sound-toggle").click();

  await scrollThrough(page);
  await axe(page, "404 page (desktop)");
  for (const p of ["/", "/about", "/log", "/privacy"]) {
    const r = await page.goto(BASE + p);
    check(r.status() === 200, `desktop: ${p} answers 200`);
    await axe(page, p);
  }
  // Clicking home from the 404 is welcomed on the lobby.
  await page.goto(BASE + "/somewhere-else");
  await page.locator(".home-link").click();
  await page.waitForURL(BASE + "/");
  check(await page.locator("#welcome").isVisible(), "desktop: lobby welcomes you back after the 404");
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/desktop-7-lobby.png` });
  check(problems.length === 0, `desktop: no console errors or broken assets ${problems.length ? JSON.stringify(problems) : ""}`);
  await ctx.close();
}

/* ---------- Keyboard only, and the secret ---------- */
{
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const problems = watch(page);
  await page.goto(BASE + "/old/coast/road");
  await page.keyboard.press("Tab");
  check(await page.evaluate(() => document.activeElement.classList.contains("skip")), "keyboard: first Tab lands on 'Skip to the way home'");
  await page.keyboard.press("Enter");
  await sleep(200);
  check(await page.evaluate(() => location.hash === "#way-home"), "keyboard: Skip jumps to the way home");
  await page.keyboard.press("Tab");
  const firstExit = await page.evaluate(() => document.activeElement.getAttribute("href"));
  check(firstExit === "/", `keyboard: next Tab after skipping is the home link (${firstExit})`);

  const target = parseFloat(await page.locator(".hero [data-freq]").innerText());
  await page.locator("#dial").focus();
  await page.keyboard.press("Home");
  const steps = Math.round((target - 88) * 10);
  const big = Math.floor(steps / 10);
  for (let i = 0; i < big; i++) await page.keyboard.press("PageUp");
  for (let i = 0; i < steps - big * 10; i++) await page.keyboard.press("ArrowRight");
  check((await page.locator("#dial").getAttribute("aria-valuetext")).includes("locked on"), "keyboard: arrow keys and Page Up tune to lock, aria-valuetext says so");
  await sleep(500);
  check((await page.locator("#tuner-status").innerText()).includes("Locked on"), "keyboard: screen-reader live region announces the lock");
  check((await page.locator("#broadcast").getAttribute("aria-hidden")) === null, "keyboard: locked broadcast is exposed to screen readers");

  // The secret: AM band, 404 kHz.
  await page.locator(".band [data-band=am]").click();
  await page.locator("#dial").focus();
  await page.keyboard.press("Home");
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
  check(await page.locator("#broadcast.is-secret").count() === 1 && (await page.locator("#broadcast").innerText()).includes("Edda Marr"), "secret: 404 kHz AM reveals the operator's last message");
  check(await page.evaluate(() => localStorage.getItem("da.secret")) === "true", "secret: remembered for the lobby");
  await page.goto(BASE + "/");
  check(await page.locator("#lamp").isVisible(), "secret: lobby shows the lamp left on");
  check(problems.length === 0, `keyboard: no console errors ${problems.length ? JSON.stringify(problems) : ""}`);
  await ctx.close();
}

/* ---------- Reduced motion ---------- */
{
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const problems = watch(page);
  await page.goto(BASE + "/missing", { waitUntil: "load" });
  await sleep(1500);
  check(!(await page.evaluate(() => document.documentElement.classList.contains("motion"))), "reduced motion: scroll film is off");
  check(await page.locator(".beat__img").first().isVisible(), "reduced motion: story shown as stills with captions");
  check(!(await page.evaluate(() => document.querySelector(".film__video").getAttribute("src"))), "reduced motion: video is never downloaded");
  await page.locator("#auto-tune").click();
  check(await page.locator("#dial.is-locked").count() === 1, "reduced motion: 'Tune it for me' locks instantly, no animation");
  await axe(page, "404 page (reduced motion)");
  check(problems.length === 0, `reduced motion: no console errors ${problems.length ? JSON.stringify(problems) : ""}`);
  await ctx.close();
}

/* ---------- Phone ---------- */
{
  const ctx = await browser.newContext({ bypassCSP: true, ...devices["iPhone 13"] });
  const page = await ctx.newPage();
  const problems = watch(page);
  const res = await page.goto(BASE + "/contcat", { waitUntil: "load" });
  check(res.status() === 404, "phone: 404 status");
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "phone: no horizontal scroll");
  check(await page.locator(".bar a[href='/']").first().isVisible(), "phone: Home visible");
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/phone-1-hero.png` });
  check(await page.locator(".hero a[href='#tuner']").isVisible(), "phone: 'Skip to the dial' is on the first screen");
  await page.evaluate(() => scrollTo({ top: document.querySelector("#film").offsetTop + innerHeight, behavior: "instant" }));
  await sleep(700);
  check(await page.locator("#signal.is-on").count() === 1 && await page.locator("#jump-dial").isVisible(), "phone: during the story, the signal strip and the jump-to-dial button show");
  await page.locator(".beat").nth(4).scrollIntoViewIfNeeded();
  await sleep(1500);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/phone-2-film.png` });
  await page.locator("#auto-tune").scrollIntoViewIfNeeded();
  await page.locator("#auto-tune").tap();
  await sleep(2400);
  check(await page.locator("#dial.is-locked").count() === 1, "phone: tap 'Tune it for me' locks");
  await page.locator("#dial").scrollIntoViewIfNeeded();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/phone-3-tuner.png` });
  // Tap on the scale moves the needle.
  const box = await page.locator("#dial").boundingBox();
  await page.touchscreen.tap(box.x + box.width * 0.2, box.y + box.height / 2);
  check(await page.locator("#dial.is-locked").count() === 0, "phone: tapping the scale retunes");
  check(await page.locator("#lock-home").isHidden(), "phone: 'take me home' button hides again when the lock is lost");
  // A finger lands near, not exactly on: the signal pulls the needle in.
  const target = parseFloat(await page.locator(".hero [data-freq]").innerText());
  const bx = (f) => box.x + 16 + ((f - 88) / 20) * (box.width - 32);
  await page.touchscreen.tap(bx(target + 0.25), box.y + box.height / 2);
  await sleep(900);
  check(await page.locator("#dial.is-locked").count() === 1, "phone: releasing near the frequency glides the needle into lock");
  check(await page.locator("#lock-home").isVisible(), "phone: lock reveals a big 'take me home' button");
  await page.locator("#tune-up").tap();
  check((await page.locator("#dial").getAttribute("aria-valuenow")) === (target + 0.1).toFixed(1), "phone: fine-tune button steps the dial by 0.1");
  await page.locator("#tune-down").tap();
  check(await page.locator("#dial.is-locked").count() === 1, "phone: fine-tune back down relocks");
  await page.locator("#way-home").scrollIntoViewIfNeeded();
  await sleep(1800);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/phone-4-way-home.png` });
  check(problems.length === 0, `phone: no console errors ${problems.length ? JSON.stringify(problems) : ""}`);
  await ctx.close();
}

/* ---------- Third visit changes the story ---------- */
{
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  for (let i = 0; i < 3; i++) await page.goto(BASE + "/same-wrong-link");
  check(/visit no\. 3/i.test(await page.locator("#rec-note").textContent()), "repeat: the station counts your visits");
  check((await page.locator("[data-visit-2]").textContent()).includes("two cups"), "repeat: third visit changes the room");
  check((await page.locator("#transcript").textContent()).startsWith("Third time on this frequency"), "repeat: the operator greets a third-time caller");
  check(await page.locator("#log-entries li.you").count() >= 4, "repeat: earlier visits stay in the log");
  await ctx.close();
}

/* ---------- Lost in three languages ---------- */
{
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: 360, height: 760 }, locale: "en-US" });
  const page = await ctx.newPage();
  const problems = watch(page);
  await page.goto(BASE + "/nested/missing/page");
  check(await page.locator(".hero .lang-switch button").count() === 3, "languages: switcher with English, Hindi, Kannada on the first screen");
  await page.locator(".hero .lang-switch button[data-lang=hi]").click();
  check((await page.locator(".hero [data-i18n='hero.plain']").getAttribute("lang")) === "hi", "languages: Hindi text is marked lang=hi");
  check((await page.locator(".hero [data-i18n='hero.plain'] [data-path]").innerText()) === "/nested/missing/page", "languages: the broken path survives translation");
  check((await page.locator(".bar [data-i18n='nav.home']").innerText()) === "होम", "languages: Home button translated");
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/phone-5-hindi.png` });
  await page.reload();
  check((await page.locator(".hero .lang-switch button[data-lang=hi]").getAttribute("aria-pressed")) === "true", "languages: choice remembered after reload");
  await page.locator(".hero .lang-switch button[data-lang=kn]").click();
  check((await page.locator("#home-title").getAttribute("lang")) === "kn" && (await page.locator(".routes a").first().innerText()) === "ನಿಲ್ದಾಣ", "languages: Kannada headings and route names");
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/phone-6-kannada.png` });
  await axe(page, "404 page in Kannada");
  await page.locator(".hero .lang-switch button[data-lang=en]").click();
  check((await page.locator(".bar [data-i18n='nav.home']").innerText()) === "Home" && !(await page.locator(".hero [data-i18n='hero.plain']").getAttribute("lang")), "languages: back to English cleanly");
  check(problems.length === 0, `languages: no console errors ${problems.length ? JSON.stringify(problems) : ""}`);
  await ctx.close();
}

/* ---------- Guestbook of the lost (only when storage is configured) ---------- */
{
  const GB = (process.env.GUESTBOOK_URL || BASE).replace(/\/$/, "");
  const state = await fetch(GB + "/api/guestbook").then((r) => r.json()).catch(() => ({ enabled: false }));
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const problems = watch(page);
  await page.goto(GB + "/a-quiet-lane");
  await page.locator("#way-home").scrollIntoViewIfNeeded();
  await sleep(800);
  if (!state.enabled) {
    check(await page.locator("#guestbook").isHidden(), "guestbook: hidden when no storage is configured, page still works");
  } else {
    check(await page.locator("#guestbook").isVisible(), "guestbook: shown when storage is configured");
    const note = `<img src=x onerror=alert(1)> keep the sea on your left ${Date.now() % 1000}`;
    await page.locator("#gb-text").fill(note);
    await page.locator("#gb-form button").click();
    await page.waitForFunction(() => document.querySelector("#gb-status").textContent.length > 0);
    const statusText = await page.locator("#gb-status").innerText();
    const ok = /on the desk/.test(statusText);
    check(ok || /ink needs time/.test(statusText), `guestbook: a note can be left (${statusText})`);
    if (ok) check((await page.locator("#gb-notes").innerText()).includes("keep the sea on your left") && (await page.locator("#gb-notes img").count()) === 0, "guestbook: note shows as plain text, markup stripped");
    await page.locator("#gb-text").fill("go to www.example.com now");
    await page.locator("#gb-form button").click();
    await page.waitForFunction((prev) => { const t = document.querySelector("#gb-status").textContent; return t && t !== prev; }, statusText);
    check(/No links|ink needs time/.test(await page.locator("#gb-status").innerText()), "guestbook: links and floods are refused politely");
    if (SHOTS) await page.locator("#guestbook").screenshot({ path: `${SHOTS}/desktop-8-guestbook.png` });
    await axe(page, "404 page with guestbook");
  }
  check(problems.filter((p) => !/429|400/.test(p)).length === 0, `guestbook: no console errors ${problems.length ? JSON.stringify(problems) : ""}`);
  await ctx.close();
}

/* ---------- Offline ---------- */
{
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(BASE + "/first-contact");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await sleep(1000);
  await ctx.setOffline(true);
  const off = await page.goto(BASE + "/offline-somewhere");
  check(off && off.status() === 404 && (await page.locator("h1").innerText()).includes("Dead air"), "offline: unknown path still shows Dead Air (404) from the service worker");
  check((await page.locator(".hero [data-path]").innerText()) === "/offline-somewhere", "offline: path is filled in on the device");
  const home = await page.goto(BASE + "/");
  check(home && home.status() === 200 && (await page.locator("h1").innerText()).includes("Harrow Point"), "offline: the way home still works");
  await ctx.close();
}

/* ---------- Slow connection: first paint stays light ---------- */
{
  const ctx = await browser.newContext({ bypassCSP: true, viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 400, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8 });
  let bytes = 0;
  cdp.on("Network.loadingFinished", (e) => { bytes += e.encodedDataLength; });
  const t0 = Date.now();
  await page.goto(BASE + "/slow-road", { waitUntil: "domcontentloaded" });
  const fcp = await page.evaluate(() => new Promise((r) => {
    new PerformanceObserver((l) => { const e = l.getEntriesByName("first-contentful-paint")[0]; if (e) r(e.startTime); }).observe({ type: "paint", buffered: true });
  }));
  await page.waitForLoadState("load");
  const loadMs = Date.now() - t0;
  console.log(`INFO  slow 400 kbps / 400 ms: first contentful paint ${Math.round(fcp)} ms, load ${loadMs} ms, ${Math.round(bytes / 1024)} KB before the film`);
  check(fcp < 4000, `slow connection: text paints in under 4 s (${Math.round(fcp)} ms)`);
  await ctx.close();
}

await browser.close();
console.log(failed ? `\n${failed} check(s) failed` : "\nAll browser checks passed");
process.exit(failed ? 1 : 0);
