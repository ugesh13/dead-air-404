# Dead Air · Harrow Point Relay

A 404 page that is also the last broadcast of a silent coastal radio station.
Made for the [haX.baby 404 hackathon](https://hax.baby/hack404/) (world: **Haunted, "The Last Transmission"**).

> A haunted-radio 404 page: every broken URL becomes its own frequency and last broadcast.
> Real HTTP 404, in English, हिन्दी and ಕನ್ನಡ.

- **Live:** https://dead-air-404-rho.vercel.app
- **A broken URL to try:** https://dead-air-404-rho.vercel.app/this-does-not-exist
  (or a nested one: https://dead-air-404-rho.vercel.app/deep/lost/page)
- **Hosting:** Vercel (static files + one Edge function). The same code also runs on Cloudflare
  Workers (`wrangler.jsonc`), but the live entry is on Vercel.

When you follow a broken link, the address you asked for becomes a radio frequency. It is the
frequency the night operator was answering when the station went quiet at 03:17. You scroll
through the fog to the station desk, then tune the dial yourself. The static clears, the last
broadcast comes through one word at a time, and its final word is a working link home.

![Dead air on 105.9 MHz](docs/screenshots/desktop-1-hero.jpg)

| The film (scrubbed by scroll) | The dial, locked | The way home |
|---|---|---|
| ![](docs/screenshots/desktop-2-film-3.jpg) | ![](docs/screenshots/desktop-5-tuner-locked.jpg) | ![](docs/screenshots/desktop-6-way-home.jpg) |

| Phone | Phone, tuned | हिन्दी | ಕನ್ನಡ |
|---|---|---|---|
| ![](docs/screenshots/phone-1-hero.jpg) | ![](docs/screenshots/phone-3-tuner.jpg) | ![](docs/screenshots/phone-5-hindi.jpg) | ![](docs/screenshots/phone-6-kannada.jpg) |

## What it does

- **Every broken URL is its own station.** The path is hashed into a stable FM frequency
  (88.1 to 107.9 MHz) and one of nine hand-written last broadcasts. The same link always tunes
  to the same place.
- **A scroll film.** A 10-second film (fog and a red beacon, the tower on the cliff, the
  station door, the dark room, the desk and its dial, the road through the window) is scrubbed by
  your scroll. Every word over it is real HTML, never baked into the video.
- **A tuning dial you can feel.** Drag the needle, tap the scale, or use the keyboard (arrows,
  Page Up/Down, Home, End). Static on the glass thins as you get close, words resolve out of noise,
  and on lock the last word ("home") becomes the link.
- **It remembers you, kindly.** Visit counts live only in your browser. On the second visit
  the operator says "You came back." On the third, there are two cups on the desk, and every
  earlier visit is written into the station log in red ink.
- **Helpful first.** The first screen says in plain words what broke (`/xyz doesn't exist on this
  site. That's a 404`). Home, Back and Skip are always in the top bar. "Did you mean" guesses the
  real page from typos (`/abuot` → About, `/blog/...` → the log). Works with no JavaScript, no
  history, no sound and no motion.

### Side quests (real status on the live site)

| # | Side quest | Live on Vercel? |
|---|---|---|
| 1 | **Guestbook of the lost** | **No, switched off.** The code is in the repo (`src/guestbook.js`: 140 characters, links refused, blocklist, one note per minute per hashed visitor, 200-note cap), but it needs a key-value store. Vercel has no store wired up, so the API answers `enabled: false` and the guestbook stays hidden. It works on Cloudflare with a KV namespace (steps below). We are not claiming this one on the live site. |
| 2 | **It knows the way back** | Yes. Typo-tolerant "Did you mean" (`/abuot` → About) plus a "Where were you trying to go?" box. |
| 3 | **Sound, with a mute** | Yes. Sea static and a carrier hum made live with Web Audio. Off until you press the visible Sound button. Never autoplays. |
| 4 | **Works offline** | Yes. A service worker keeps the station, the stills and the 404 page, so a dead link still answers when the network is gone. |
| 5 | **A secret for the curious** | Yes. There is a channel below the band. The log page hints at it. Finding it changes the home page. |
| 6 | **Lost in three languages** | Yes. English, हिन्दी (Hindi) and ಕನ್ನಡ (Kannada) for everything a lost visitor needs. The broadcast itself stays in the operator's English, and says so. The translations were machine-assisted and have not had a native-speaker review. |

So: **5 of 6 side quests are live**; the guestbook is built but off.

## How it's built

- **No framework.** Plain HTML, CSS and ES modules. Runs on **Vercel** (live) or **Cloudflare Workers**.
- On Vercel: `vercel.json` serves real files first, then rewrites every other path to
  `api/broadcast.js`, an Edge function that renders the 404 page and returns **HTTP 404**.
  `scripts/vercel-build.mjs` turns `src/broadcast.html` into a module the function can import.
- `public/` holds the real pages (`/`, `/about`, `/log`), CSS, JS, fonts, stills and the film.
  These are served directly with HTTP 200.
- `src/worker.js` only runs when no real file matches. It renders `src/broadcast.html` with the
  path, frequency and transcript filled in (HTML-escaped) and returns it with **HTTP 404**.
- `src/guestbook.js` is the optional `/api/guestbook` endpoint.
- `public/assets/js/freq.js` and `fragments.js` are shared by the Worker and the browser, so the
  server and the page always agree on the frequency.

```
public/            real pages and assets (served as-is, 200)
  index.html       the station (home)
  about.html       story, credits, AI disclosure
  log.html         the last pages of the log (and a hint)
  sw.js            offline support
  assets/js/       dead-air.js (404 page), freq.js, fragments.js, i18n.js, sound.js, lobby.js
  assets/video/    scrub-960.mp4 (2 MB), scrub-640.mp4 (0.9 MB), every frame a keyframe
src/
  worker.js        Cloudflare: unknown path -> Dead Air page with status 404
  broadcast.html   the 404 page template
  guestbook.js     optional guestbook API (Cloudflare KV)
api/
  broadcast.js     Vercel: unknown path -> Dead Air page with status 404
vercel.json        Vercel config (rewrite to api/broadcast, headers, CSP)
tests/
  status.mjs       proves 404 status on many nonsense URLs, 200 on real ones
  browser.mjs      Playwright + axe: console errors, a11y, keyboard, phone, reduced motion, offline...
wrangler.jsonc     Cloudflare config
```

### The 404 routing setup (why it really returns 404)

**On Vercel (live).** In `vercel.json`, real files in `public/` are served first with 200
(`cleanUrls` makes `/about` serve `about.html`). Anything else hits the catch-all rewrite
`/(.*)` → `/api/broadcast`, which always answers `status: 404`. A rewrite is not a redirect, so
the browser never sees a 3xx. We deliberately do **not** set `trailingSlash`: with
`"trailingSlash": false` Vercel answers `/lost/` with a **308 redirect** before the 404, which
would break the "no redirect" rule. (We found and fixed exactly that on 30 Nov.)

**On Cloudflare.**

In `wrangler.jsonc`:

```jsonc
"assets": {
  "directory": "./public",
  "html_handling": "auto-trailing-slash",
  "not_found_handling": "none"   // NOT "single-page-application" (that would return 200)
}
```

Requests that match a file in `public/` are served by Cloudflare with 200. Everything else falls
through to `src/worker.js`, which answers with `status: 404` for any path: top-level (`/ghost`),
nested (`/a/b/c`), trailing slashes, `/404`, odd characters, very long paths. There is no
redirect to a `/404` page, and the 404 page itself is not a file you can load with a 200.
Missing files under `/assets/` get a tiny plain-text 404 instead of the whole page.

## Verify the 404 (the hard gate)

Run these yourself. On Windows use `curl.exe` instead of `curl`. `-I` asks for headers only and
does **not** follow redirects, so a 3xx would show up here.

```bash
curl -I https://dead-air-404-rho.vercel.app/this-does-not-exist
curl -I https://dead-air-404-rho.vercel.app/deep/lost/page
curl -I https://dead-air-404-rho.vercel.app/a/b/c
curl -I https://dead-air-404-rho.vercel.app/lost-with-a-slash/
curl -I https://dead-air-404-rho.vercel.app/
curl -I https://dead-air-404-rho.vercel.app/about
curl -I https://dead-air-404-rho.vercel.app/log
curl -I https://dead-air-404-rho.vercel.app/privacy
```

Expected first line of each: `HTTP/2 404` for the first four, `HTTP/2 200` for the last four.

Or run the whole status suite (12 missing URLs including nested, trailing slash, `/404`,
encoded and 400-character paths; 6 real routes; `redirect: "manual"`, so a 3xx counts as a fail):

```bash
BASE_URL=https://dead-air-404-rho.vercel.app npm run test:status
```

<!-- VERIFY_RESULTS -->

In the browser: open a fresh tab, DevTools → Network → filter **Doc**, visit an invented URL, and
the document row shows status **404**.

## Run it locally

You need [Node.js](https://nodejs.org/) 20 or newer.

```bash
git clone https://github.com/ugesh13/dead-air-404.git
cd dead-air-404
npm install
npm run dev          # starts http://localhost:8787
```

Open http://localhost:8787/any-broken-link to see the 404 page, and http://localhost:8787/ for home.

## Test it

```bash
npm run dev                      # in one terminal
npm run test:status              # in another: 404/200 checks with curl-style requests
npx playwright install chromium  # first time only
npm run test:browser             # full browser checks (a11y, keyboard, phone, offline...)
```

Against the live site: `BASE_URL=https://dead-air-404-rho.vercel.app npm test`.

The browser tests stub the Plerdy analytics script (it is third-party and often unreachable from
CI). Set `REAL_PLERDY=1` to let it load.

Latest local results (30 Nov 2026): all status checks and 71/71 browser checks pass: no console
errors, no broken assets, zero axe WCAG 2.1 AA violations on all pages, keyboard-only tuning,
360px phone with no horizontal scroll, reduced motion (no video downloaded, stills instead),
offline. A separate pass at 360px with the real CSP switched on found no overflow on any page and
a visible 3px focus ring on every one of the 30 tab stops of the 404 page. On an emulated 400 kbps / 400 ms connection the text paints in about 1.4 s and
the page needs about 92 KB before the film starts downloading.

## Deploy to Vercel (how the live site runs)

1. Push the repo to GitHub, then at https://vercel.com/new import it.
2. Leave **Framework** as "Other". `vercel.json` already sets the build command
   (`node scripts/vercel-build.mjs`), skips install, and serves `public/`.
3. Deploy. Then run the curl checks in "Verify the 404" against your new address.

No environment variables are needed. The guestbook stays off on Vercel (no store).

## Deploy to Cloudflare (alternative)

Cloudflare Workers has a free plan that is plenty for this site.

1. **Make a free Cloudflare account** at https://dash.cloudflare.com/sign-up.
2. **Get the code and install** (skip if you already did "Run it locally"):
   ```bash
   git clone https://github.com/ugesh13/dead-air-404.git
   cd dead-air-404
   npm install
   ```
3. **Log in from your terminal:**
   ```bash
   npx wrangler login
   ```
   A browser tab opens. Click **Allow**. Come back to the terminal.
4. **Deploy:**
   ```bash
   npm run deploy
   ```
   The first time, Cloudflare may ask you to pick a `workers.dev` subdomain (any name you like).
   When it finishes it prints your live address, like
   `https://dead-air-404.your-name.workers.dev`.
5. **Check the 404** with the curl commands above. You want `404` for the broken URLs and
   `200` for `/`.
6. **Changed something?** Run `npm run deploy` again. That's it.

### Optional: turn on the guestbook

1. Create the storage once:
   ```bash
   npx wrangler kv namespace create GUESTBOOK
   ```
   It prints an `id` (a long string of letters and numbers).
2. Open `wrangler.jsonc`, find the line starting with `// "kv_namespaces"`, delete the `//` at the
   start, and replace `PASTE_THE_ID_HERE` with your id.
3. `npm run deploy` again. The guestbook appears at the bottom of the 404 page.

If you skip this, everything else works and the guestbook stays hidden.

## Accessibility and performance

- Keyboard: Skip link first, visible focus everywhere, the dial is a real `role="slider"` with
  arrow/Page/Home/End keys and spoken values (`105.9 megahertz, signal strong`), lock is announced
  in a live region, and the band switch is a radio group.
- Screen readers: the obscured broadcast is hidden until it is readable; a transcript is always
  available; every image has alt text or is decorative.
- Reduced motion: no scroll film (the video is never downloaded), the story becomes stills with
  captions, nothing animates, tuning jumps instantly.
- Contrast: text sits on solid dark panels, never straight on the video. axe reports zero
  contrast issues.
- Speed: first paint is HTML + 1 CSS file + 1 small still. Fonts are self-hosted subsets. The film
  (0.9 MB on phones, 2 MB on larger screens) loads only after the page has settled, never on
  Save-Data or 2G, and the stills tell the story until it arrives.
- Strict Content-Security-Policy. The one exception to "everything from our own origin" is the
  Plerdy analytics script (see below), which the CSP allows by name.

## Credits

- **Background film:** generated with **Kling AI** for this project (10 s, 1280x720, no audio),
  re-encoded here for scroll scrubbing.
- **Fonts:** [Bebas Neue](https://fonts.google.com/specimen/Bebas+Neue) by Dharma Type (SIL Open
  Font License 1.1) and [Special Elite](https://fonts.google.com/specimen/Special+Elite) by
  Astigmatic (Apache License 2.0), self-hosted.
- **Sound:** synthesised live with the Web Audio API. No recorded audio, no audio files.
- **Analytics:** [Plerdy](https://www.plerdy.com/) (third-party, loaded from `a.plerdy.com`).
- **Hosting:** Vercel.
- **Testing:** [Playwright](https://playwright.dev/) and [axe-core](https://github.com/dequelabs/axe-core) (MPL 2.0).
- Palette from the haX.baby Haunted brief: blackout cabinet `#12090c`, station lettering `#f1e6d6`,
  recording ink `#ff5c61`, tuning phosphor `#9dff7a`.

## AI disclosure

- **Claude Code (Anthropic)** wrote the code, the copy, the tests and this README, directed by me
  (Ugesh Kumar, solo entry) during the hackathon window.
- **Kling AI** generated the background film.
- No other AI tools were used. The Hindi and Kannada translations were written with Claude and
  should be read as machine-assisted.

**Third-party analytics (Plerdy).** Every page, including the 404 page, has the Plerdy snippet in
its `<head>`. It loads `https://a.plerdy.com/public/js/click/main.js` and sends click, scroll and
page-view data to Plerdy. Plerdy may set its own cookies or local storage. This is disclosed in
the footer of every page and on [/privacy](https://dead-air-404-rho.vercel.app/privacy). The
site itself uses no cookies: it keeps only local storage (visit count, recent lost paths for the
log, language, secret found) and a service-worker cache of pages. Blocking Plerdy does not break
anything; the tests run with it stubbed out.

## License

Code: MIT (see `LICENSE`). The film and stills are part of this entry and are not licensed for reuse.
