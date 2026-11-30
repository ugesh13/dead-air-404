// Dead Air: the 404 page of Harrow Point Relay.
// Everything here is progressive enhancement. Without JavaScript the page
// still explains the 404, tells the story in text and stills, and links home.

import {
  FM_MIN, FM_MAX, AM_MIN, AM_MAX, SECRET_AM,
  frequencyFor, formatFreq, displayPath, fragmentIndexFor, guessRoute, searchRoutes,
} from "./freq.js";
import { FRAGMENTS, SECRET, fullBroadcast, visitPreamble } from "./fragments.js";
import { mountSwitchers, onLangChange, t } from "./i18n.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const motionOK = () => !reduceMotion.matches;

const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: fine */ }
  },
};

/* ---------- Who is lost, and where ---------- */
const path = location.pathname;
const target = frequencyFor(path);
const freqLabel = formatFreq(target);
const visits = store.get("da.visits", 0) + 1;
store.set("da.visits", visits);
const fragment = FRAGMENTS[fragmentIndexFor(path, FRAGMENTS.length)];

$$("[data-path]").forEach((el) => (el.textContent = displayPath(path)));
$$("[data-freq]").forEach((el) => (el.textContent = freqLabel));
document.title = `404 · Dead air on ${freqLabel} MHz · Harrow Point Relay`;
$("#transcript").textContent = fullBroadcast(fragment, visits);
$$("[data-js-only]").forEach((el) => (el.hidden = false));

if (visits > 1) $("#rec-note").textContent = `Off air since 03:17 · your visit no. ${visits}`;
$$("[data-visit-2]").forEach((el) => {
  if (visits >= 3) el.textContent = el.getAttribute("data-visit-3");
  else if (visits === 2) el.textContent = el.getAttribute("data-visit-2");
});

/* ---------- Did you mean ---------- */
const guess = guessRoute(path);
const guessEl = $("#guess");
if (guess) {
  const link = $("#guess-link");
  link.href = guess.path;
  link.textContent = `${guess.title} `;
  const p = document.createElement("span");
  p.className = "path";
  p.textContent = `(${guess.path})`;
  link.append(p);
  guessEl.hidden = false;
} else {
  guessEl.hidden = true;
}

/* ---------- Back: real history if there is any, else the station ---------- */
$("#back-link").addEventListener("click", (e) => {
  if (history.length > 1 && document.referrer) {
    e.preventDefault();
    history.back();
  }
});

/* ---------- Coming home is remembered by the lobby ---------- */
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href='/']");
  if (a) try { sessionStorage.setItem("da.cameHome", freqLabel); } catch { /* fine */ }
});

/* ---------- The log writes you in ---------- */
const WEATHER = ["Fog.", "Fog, thicker.", "Rain on the glass.", "Wind from the west.", "Very quiet.", "Fog again."];
const hhmm = (d) => d.toTimeString().slice(0, 5);
const history_ = store.get("da.log", []);
history_.push({ p: displayPath(path), f: freqLabel, t: Date.now() });
store.set("da.log", history_.slice(-12));
const logList = $("#log-entries");
const recent = history_.slice(-5);
let currentEntry;
recent.forEach((entry, i) => {
  const li = document.createElement("li");
  li.className = "you";
  const time = document.createElement("time");
  time.textContent = hhmm(new Date(entry.t));
  li.append(time, `Caller on ${entry.f} asking for ${entry.p}. ${WEATHER[(history_.length - recent.length + i) % WEATHER.length]}`);
  if (i === recent.length - 1) { li.classList.add("is-new"); currentEntry = li; }
  logList.append(li);
});
if (visits >= 3) {
  const li = document.createElement("li");
  li.className = "you";
  li.textContent = "(Same caller. Left the door unlocked.)";
  logList.append(li);
}

/* ---------- Scroll film ---------- */
function setupFilm() {
  const film = $("#film");
  const stage = $(".film__stage");
  const video = $(".film__video");
  const stills = $$(".film__still");
  const beats = $$(".beat");

  // Fade each caption in as it arrives.
  const io = new IntersectionObserver(
    (entries) => entries.forEach((en) => en.target.classList.toggle("is-visible", en.isIntersecting)),
    { threshold: 0.35 }
  );
  beats.forEach((b) => io.observe(b));

  // Stills first (tiny), real film after the page has settled.
  const loadStills = () => stills.forEach((img) => { if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; } });
  const conn = navigator.connection || {};
  const slow = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "");
  let videoReady = false;

  // The film is fetched whole (1-2 MB) and played from memory, so scrubbing
  // can seek anywhere even if a server or proxy ignores Range requests.
  const loadVideo = async () => {
    if (slow) return;
    try {
      const src = window.innerWidth <= 700 ? "/assets/video/scrub-640.mp4" : "/assets/video/scrub-960.mp4";
      const res = await fetch(src);
      if (!res.ok) throw new Error(res.status);
      video.src = URL.createObjectURL(await res.blob());
      video.preload = "auto";
      video.addEventListener("loadeddata", () => {
        videoReady = true;
        video.classList.add("is-ready");
        video.play().then(() => video.pause()).catch(() => {}); // wakes up frames on iOS
      }, { once: true });
      video.load();
    } catch {
      video.remove(); // the stills carry the story on their own
    }
  };
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 900));
  const afterLoad = (fn) => (document.readyState === "complete" ? fn() : window.addEventListener("load", fn, { once: true }));
  // Visitors who prefer reduced motion never download the film at all.
  let filmRequested = false;
  const requestFilm = () => {
    if (filmRequested || !motionOK()) return;
    filmRequested = true;
    loadStills();
    loadVideo();
  };
  afterLoad(() => idle(requestFilm));
  reduceMotion.addEventListener?.("change", () => { requestFilm(); start(); });

  let current = 0, running = false, visible = false, activeStill = 0;
  const progress = () => {
    const r = film.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    return total > 0 ? clamp(-r.top / total, 0, 1) : 0;
  };
  const frame = () => {
    if (!visible || !motionOK()) { running = false; return; }
    const p = progress();
    const idx = Math.min(stills.length - 1, Math.floor(p * stills.length));
    if (idx !== activeStill) {
      stills[activeStill].classList.remove("is-active");
      stills[idx].classList.add("is-active");
      activeStill = idx;
    }
    if (videoReady && video.duration) {
      const goal = p * (video.duration - 0.05);
      current += (goal - current) * 0.16;
      if (Math.abs(video.currentTime - current) > 0.02 && !video.seeking) video.currentTime = current;
    }
    requestAnimationFrame(frame);
  };
  const start = () => { if (!running && visible && motionOK()) { running = true; requestAnimationFrame(frame); } };
  new IntersectionObserver((en) => { visible = en[0].isIntersecting; start(); }).observe(stage.parentElement);
}

function applyMotionMode() {
  document.documentElement.classList.toggle("motion", motionOK());
}
applyMotionMode();
reduceMotion.addEventListener?.("change", applyMotionMode);
setupFilm();

/* ---------- Signal strip: scrolling is tuning ---------- */
// A thin dial under the bar. As you read down the page the needle drifts
// from the bottom of the band toward your frequency, so progress is shown
// in the page's own language. It hands over to the real dial at the tuner.
function setupSignal() {
  const strip = $("#signal");
  const sNeedle = $("#signal-needle");
  const sNum = $("#signal-num");
  const jump = $("#jump-dial");
  const film = $("#film");
  const tuner = $("#tuner");
  strip.hidden = false;
  let queued = false;
  const update = () => {
    queued = false;
    const tunerTop = tuner.offsetTop - window.innerHeight * 0.4;
    const y = window.scrollY;
    const p = tunerTop > 0 ? clamp(y / tunerTop, 0, 1) : 1;
    const f = FM_MIN + (target - FM_MIN) * p;
    sNeedle.style.left = `${((f - FM_MIN) / (FM_MAX - FM_MIN)) * 100}%`;
    sNum.textContent = f.toFixed(1);
    const filmTop = film.offsetTop, filmEnd = filmTop + film.offsetHeight - window.innerHeight;
    strip.classList.toggle("is-on", y > window.innerHeight * 0.35 && p < 1);
    jump.classList.toggle("is-on", y > filmTop + window.innerHeight * 0.3 && y < filmEnd);
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
}
setupSignal();

/* ---------- Sound (off until asked) ---------- */
let sound = null;
const soundBtn = $("#sound-toggle");
soundBtn.hidden = false;
soundBtn.addEventListener("click", async () => {
  if (!sound) sound = (await import("./sound.js")).createRadioSound();
  const on = await sound.toggle();
  soundBtn.setAttribute("aria-pressed", String(on));
  soundBtn.textContent = on ? t("sound.on") : t("sound.off");
  sound.setClarity(lastClarity);
});

/* ---------- The tuner ---------- */
const dial = $("#dial");
const needle = $("#needle");
const scale = $("#dial-scale");
const readout = $("#readout");
const unit = $("#readout-unit");
const lockLabel = $("#lock-label");
const meter = $$("#meter i");
const broadcast = $("#broadcast");
const status = $("#tuner-status");
const canvas = $(".tuner__static");
const tunerEl = $("#tuner");
const lockHome = $("#lock-home");
const autoBtn = $("#auto-tune");

const BANDS = {
  fm: { min: FM_MIN, max: FM_MAX, step: 0.1, big: 1, unit: "MHz", spoken: "megahertz", target: target, fmt: (v) => v.toFixed(1) },
  am: { min: AM_MIN, max: AM_MAX, step: 1, big: 10, unit: "kHz", spoken: "kilohertz", target: SECRET_AM, fmt: (v) => String(Math.round(v)) },
};
let band = "fm";
let value = target < 98 ? target + 6.4 : target - 6.4;
let lastClarity = 0.15;
let locked = false;
let bucket = -1;
let words = [];

// Stable pseudo-random order in which words come through the static.
function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9 >>> 0) / 4294967296);
}

function buildBroadcast() {
  const isSecret = band === "am";
  const text = isSecret ? SECRET : fragment;
  const pre = isSecret ? "" : visitPreamble(visits);
  const preWords = pre ? pre.split(/\s+/) : [];
  const all = [...preWords, ...text.split(/\s+/)];
  const rand = seeded(Math.round(BANDS[band].target * 10) + visits);
  broadcast.textContent = "";
  broadcast.classList.toggle("is-secret", isSecret);
  words = all.map((w, i) => {
    const span = document.createElement("span");
    span.className = "w" + (i < preWords.length ? " pre" : "");
    const isFinal = i === all.length - 1;
    const threshold = isFinal ? 2 : 0.18 + rand() * 0.78;
    broadcast.append(span, " ");
    return { span, text: w, threshold, isFinal, clear: null };
  });
  render(true);
}

const GLYPHS = "░▒▓·:;/\\|-~=+";
const noiseWord = (n) => Array.from({ length: n }, () => GLYPHS[(Math.random() * GLYPHS.length) | 0]).join("");

function renderWords(c, isLocked, reshuffle) {
  for (const w of words) {
    const clear = isLocked || c >= w.threshold;
    if (w.isFinal) {
      if (isLocked && w.clear !== true) {
        const m = w.text.match(/^(.*?)([.,!?]*)$/);
        const a = document.createElement("a");
        a.href = "/";
        a.className = "final";
        a.textContent = m[1];
        w.span.className = "w";
        w.span.replaceChildren(a, m[2]);
      } else if (!isLocked && (w.clear !== false || reshuffle)) {
        w.span.className = "w noise";
        w.span.textContent = noiseWord(w.text.length);
      }
      w.clear = isLocked;
      continue;
    }
    if (clear && w.clear !== true) {
      w.span.textContent = w.text;
      w.span.classList.remove("noise");
    } else if (!clear && (w.clear !== false || reshuffle)) {
      w.span.textContent = noiseWord(w.text.length);
      w.span.classList.add("noise");
    }
    w.clear = clear;
  }
}

function buildScale() {
  const b = BANDS[band];
  scale.textContent = "";
  const span = b.max - b.min;
  const minor = band === "fm" ? 0.5 : 50;
  const major = band === "fm" ? 2 : 100;
  for (let v = b.min; v <= b.max + 1e-9; v += minor) {
    const pct = ((v - b.min) / span) * 100;
    const isMajor = Math.abs(v / major - Math.round(v / major)) < 1e-6;
    const tick = document.createElement("i");
    if (isMajor) tick.className = "major";
    tick.style.left = pct + "%";
    scale.append(tick);
    if (isMajor) {
      const label = document.createElement("b");
      label.textContent = band === "fm" ? String(Math.round(v)) : String(Math.round(v));
      label.style.left = pct + "%";
      if (Math.round((v - b.min) / major) % 2) label.className = "alt";
      scale.append(label);
    }
  }
}

function clarityFor(v) {
  const b = BANDS[band];
  const d = Math.abs(v - b.target);
  return band === "fm" ? clamp(1 - d / 3, 0, 1) : clamp(1 - d / 70, 0, 1);
}

const BUCKETS = ["no signal", "signal faint", "signal clearer", "signal strong", "locked on"];

function render(reshuffle = false) {
  const b = BANDS[band];
  const c = clarityFor(value);
  const isLocked = Math.abs(value - b.target) < b.step / 2;
  const pct = (value - b.min) / (b.max - b.min);
  needle.style.left = `calc(1rem + (100% - 2rem) * ${pct})`;
  readout.textContent = b.fmt(value);
  unit.textContent = b.unit;
  dial.setAttribute("aria-valuemin", String(b.min));
  dial.setAttribute("aria-valuemax", String(b.max));
  dial.setAttribute("aria-valuenow", b.fmt(value));
  const nb = isLocked ? 4 : c < 0.2 ? 0 : c < 0.5 ? 1 : c < 0.85 ? 2 : 3;
  dial.setAttribute("aria-valuetext", `${b.fmt(value)} ${b.spoken}, ${BUCKETS[nb]}`);
  meter.forEach((m, i) => m.classList.toggle("on", c > i / 5 + 0.02));
  lockLabel.textContent = isLocked ? (band === "am" ? "operator's channel" : "locked") : c > 0.2 ? "signal" : "searching";
  dial.classList.toggle("is-locked", isLocked);
  tunerEl.classList.toggle("is-locked-ui", isLocked);
  renderWords(c, isLocked, reshuffle);
  lastClarity = c;
  sound?.setClarity(c);

  if (nb !== bucket) {
    bucket = nb;
    clearTimeout(render.t);
    if (!isLocked) render.t = setTimeout(() => { if (!locked) status.textContent = `${BUCKETS[nb]}.`; }, 350);
  }
  if (isLocked !== locked) {
    locked = isLocked;
    if (locked) onLock(); else { broadcast.setAttribute("aria-hidden", "true"); lockHome.hidden = true; }
  }
}

function onLock() {
  broadcast.removeAttribute("aria-hidden");
  lockHome.hidden = false;
  autoBtn.classList.remove("is-nudging");
  tunerEl.classList.remove("just-locked");
  void tunerEl.offsetWidth; // restart the sweep
  tunerEl.classList.add("just-locked");
  sound?.chime();
  if (band === "am") {
    store.set("da.secret", true);
    status.textContent = "You found the operator's own channel, 404 kilohertz. Her last message is readable below. It ends with a link home.";
  } else {
    status.textContent = `Locked on ${freqLabel} megahertz. The broadcast is clear and readable below. Its last word is a link home.`;
    if (currentEntry && !currentEntry.dataset.advised) {
      currentEntry.dataset.advised = "1";
      currentEntry.append(" Advised: home.");
    }
  }
}

function setValue(v, { snap = true } = {}) {
  const b = BANDS[band];
  v = clamp(v, b.min, b.max);
  if (snap) v = Math.round(v / b.step) * b.step;
  value = +v.toFixed(2);
  render();
}

function setBand(next) {
  if (next === band) return;
  band = next;
  $$(".band [role=radio]").forEach((r) => {
    const on = r.dataset.band === band;
    r.setAttribute("aria-checked", String(on));
    r.tabIndex = on ? 0 : -1;
  });
  value = band === "fm" ? (target < 98 ? target + 6.4 : target - 6.4) : 1180;
  locked = false;
  bucket = -1;
  buildScale();
  buildBroadcast();
}

// Pointer: drag or tap anywhere on the scale.
function valueFromPointer(e) {
  const r = dial.getBoundingClientRect();
  const pad = 16;
  const b = BANDS[band];
  return b.min + clamp((e.clientX - r.left - pad) / (r.width - pad * 2), 0, 1) * (b.max - b.min);
}
dial.addEventListener("pointerdown", (e) => {
  dial.setPointerCapture(e.pointerId);
  dial.focus({ preventScroll: true });
  setValue(valueFromPointer(e));
});
dial.addEventListener("pointermove", (e) => { if (dial.hasPointerCapture(e.pointerId)) setValue(valueFromPointer(e)); });

// On a phone one tenth of a megahertz is under two pixels wide, so a finger
// can't land it exactly. When you let go close enough, the signal pulls the
// needle the rest of the way in.
const CAPTURE = { fm: 0.35, am: 6 };
function glideTo(to, dur = 420) {
  if (!motionOK()) { setValue(to); return; }
  const from = value, start = performance.now();
  const step = (now) => {
    const k = clamp((now - start) / dur, 0, 1);
    const eased = 1 - Math.pow(1 - k, 3);
    setValue(from + (to - from) * eased, { snap: k === 1 });
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const release = () => {
  const b = BANDS[band];
  if (!locked && Math.abs(value - b.target) <= CAPTURE[band]) glideTo(b.target);
};
dial.addEventListener("pointerup", release);
dial.addEventListener("pointercancel", release);

// Fine tuning for thumbs: one step per tap, repeating while held.
function holdToRepeat(btn, dir) {
  let timer = null;
  const stop = () => { clearTimeout(timer); timer = null; };
  const tick = (delay) => { setValue(value + dir * BANDS[band].step); timer = setTimeout(() => tick(70), delay); };
  btn.addEventListener("pointerdown", (e) => { e.preventDefault(); stop(); tick(380); });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => btn.addEventListener(ev, stop));
  btn.addEventListener("click", (e) => { if (e.detail === 0) setValue(value + dir * BANDS[band].step); }); // keyboard
}
holdToRepeat($("#tune-down"), -1);
holdToRepeat($("#tune-up"), 1);

dial.addEventListener("keydown", (e) => {
  const b = BANDS[band];
  const moves = {
    ArrowRight: b.step, ArrowUp: b.step, ArrowLeft: -b.step, ArrowDown: -b.step,
    PageUp: b.big, PageDown: -b.big,
  };
  if (e.key in moves) setValue(value + moves[e.key]);
  else if (e.key === "Home") setValue(b.min);
  else if (e.key === "End") setValue(b.max);
  else return;
  e.preventDefault();
});

// Band switch: radio group with arrow keys.
$$(".band [role=radio]").forEach((r) => {
  r.addEventListener("click", () => setBand(r.dataset.band));
  r.addEventListener("keydown", (e) => {
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      const next = band === "fm" ? "am" : "fm";
      setBand(next);
      $(`.band [data-band=${next}]`).focus();
    }
  });
});

// For anyone who'd rather not drag a needle.
autoBtn.addEventListener("click", () => {
  if (band !== "fm") setBand("fm");
  const from = value, to = target, start = performance.now(), dur = 1800;
  if (!motionOK()) { setValue(to); return; }
  const step = (now) => {
    const t = clamp((now - start) / dur, 0, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    setValue(from + (to - from) * eased, { snap: t === 1 });
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
});

// Static on the glass. Animated only when motion is allowed and in view.
const g = canvas.getContext("2d");
const img = g.createImageData(canvas.width, canvas.height);
let staticVisible = false, staticRunning = false, lastShuffle = 0;
function drawStatic() {
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = (Math.random() * 255) | 0;
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  canvas.style.opacity = String(0.04 + 0.5 * Math.pow(1 - lastClarity, 1.3));
}
function staticLoop(now) {
  if (!staticVisible || !motionOK()) { staticRunning = false; return; }
  drawStatic();
  if (!locked && now - lastShuffle > 140) { renderWords(lastClarity, false, true); lastShuffle = now; }
  setTimeout(() => requestAnimationFrame(staticLoop), 50);
}
new IntersectionObserver((en) => {
  staticVisible = en[0].isIntersecting;
  if (staticVisible && motionOK() && !staticRunning) { staticRunning = true; requestAnimationFrame(staticLoop); }
  else if (!motionOK()) drawStatic();
}).observe(tunerEl);

buildScale();
buildBroadcast();

let nudgeTimer = null;
new IntersectionObserver((en) => {
  clearTimeout(nudgeTimer);
  if (en[0].isIntersecting && !locked) nudgeTimer = setTimeout(() => { if (!locked) autoBtn.classList.add("is-nudging"); }, 14000);
}, { threshold: 0.5 }).observe($(".radio"));

/* ---------- Where were you going? ---------- */
const routesList = $("#routes");
const searchInput = $("#search-input");
const searchCount = $("#search-count");
function renderRoutes(list) {
  routesList.textContent = "";
  list.forEach((r) => {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = r.path;
    a.textContent = t(`route.${r.path}`);
    const note = document.createElement("span");
    note.textContent = t(`note.${r.path}`);
    li.append(a, " ", note);
    routesList.append(li);
  });
  if (!list.length) {
    const li = document.createElement("li");
    li.textContent = "Nothing by that name on this coast. The station is always open: ";
    const a = document.createElement("a");
    a.href = "/";
    a.textContent = "go home";
    li.append(a, ".");
    routesList.append(li);
  }
}
searchInput.addEventListener("input", () => {
  const list = searchRoutes(searchInput.value);
  renderRoutes(list);
  searchCount.textContent = list.length === 1 ? "1 page matches." : `${list.length} pages match.`;
});
$("#search").addEventListener("submit", (e) => {
  e.preventDefault();
  const first = searchRoutes(searchInput.value)[0];
  location.href = first ? first.path : "/";
});

/* ---------- Three languages ---------- */
onLangChange(() => {
  renderRoutes(searchRoutes(searchInput.value));
  soundBtn.textContent = sound?.on ? t("sound.on") : t("sound.off");
  if (guess) $("#guess-link").firstChild.textContent = `${t(`route.${guess.path}`)} `;
});
mountSwitchers({ path: displayPath(path), freq: freqLabel });

/* ---------- Guestbook of the lost ---------- */
const SEED_NOTES = [
  { text: "Left at the fallen sign worked for me. Don't wave at the house.", f: "", seed: true },
  { text: "If you hear counting, it's only the last person who got lost. Count with them. It helps.", f: "", seed: true },
];
function setupGuestbook() {
  const box = $("#guestbook");
  const list = $("#gb-notes");
  const form = $("#gb-form");
  const field = $("#gb-text");
  const count = $("#gb-count");
  const status = $("#gb-status");
  const show = (notes) => {
    const mine = notes.filter((n) => n.f === freqLabel);
    const rest = notes.filter((n) => n.f !== freqLabel).reverse();
    const pick = [...mine.reverse(), ...rest].slice(0, 6);
    list.textContent = "";
    (pick.length ? pick : SEED_NOTES).forEach((n) => {
      const li = document.createElement("li");
      const where = document.createElement("span");
      where.className = "guestbook__where";
      where.textContent = n.seed ? "pinned by the station" : n.f ? `heard on ${n.f}` : "heard on the old road";
      li.append(where, " ", n.text);
      list.append(li);
    });
  };
  fetch("/api/guestbook", { headers: { Accept: "application/json" } })
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((data) => {
      if (!data.enabled) return; // no storage: the guestbook simply stays hidden
      show(data.notes || []);
      box.hidden = false;
    })
    .catch(() => {});
  field.addEventListener("input", () => { count.textContent = `${field.value.length} / 140`; });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const button = form.querySelector("button");
    button.disabled = true;
    status.textContent = "";
    try {
      const res = await fetch("/api/guestbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: field.value, f: freqLabel }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "The line is busy. Try again in a minute.");
      field.value = "";
      count.textContent = "0 / 140";
      const again = await fetch("/api/guestbook").then((r) => r.json()).catch(() => null);
      if (again && again.notes) show(again.notes);
      status.textContent = t("gb.sent");
    } catch (err) {
      status.textContent = err.message || "The line is busy. Try again in a minute.";
    } finally {
      button.disabled = false;
    }
  });
}
new IntersectionObserver((entries, obs) => {
  if (entries[0].isIntersecting) { obs.disconnect(); setupGuestbook(); }
}, { rootMargin: "800px 0px" }).observe($("#way-home"));

/* ---------- Offline support ---------- */
if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}
