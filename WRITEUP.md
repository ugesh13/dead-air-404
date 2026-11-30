# Dead Air · Harrow Point Relay

**World:** Haunted, "The Last Transmission".

**The idea.** A broken link is someone lost. Harrow Point Relay was a small radio station on a
sea cliff that spent eleven years reading the weather, and the way back, to anyone lost on the
coast road. One foggy night at 03:17 the broadcast stopped in the middle of a sentence. The dial
never moved. On this site, every address that doesn't exist becomes a frequency on that dial, and
the missing page you asked for is the last frequency the night operator was answering.

**What the lost destination represents.** Your broken URL is the caller. It is hashed into its
own stable frequency and one of nine hand-written broadcasts, each kind, quiet, and carrying one
unsettling detail (a gate that "knows" nobody lives there, a bell on a bank that has no bell, tea
that has been steaming for a very long time). Every broadcast ends on the same word: home. When you
tune it in, that word becomes the link back.

**What you do.** The first screen tells you plainly what broke and where Home is. Scroll, and a
short film scrubs with your scroll: fog and a red beacon, the tower, the open door, the lamp, the
desk, the road. At the desk you take the dial: drag, tap or use the keys. Static thins as you get
close, words surface out of noise, and on lock the broadcast is clear. Then the station log
writes you in, in red ink, with the time you arrived. Come back and the operator notices. Come back
a third time and there are two cups on the desk. There is also a channel below the band that the
operator kept for herself.

**How it was built.** Plain HTML, CSS and JavaScript modules, no framework. Live on Vercel: real
pages are static files (200), and every other path is rewritten (not redirected) to a small Edge
function that renders the page and returns a real HTTP 404, including nested paths and trailing
slashes. The same code also runs on Cloudflare Workers. The film
was generated with Kling AI and re-encoded with every frame a keyframe so scroll scrubbing is
smooth; it loads only after the text has painted. Sound is synthesised with Web Audio and is off
until you ask. Five side quests are live: "did you mean", sound with a visible mute, offline support with a
service worker, a secret, and help in English, Hindi and Kannada (machine-assisted translations).
The sixth, a moderated guestbook of the lost, is built but switched off on the live site because
it needs a storage service we did not wire up on Vercel in time. It is keyboard and screen-reader friendly, respects
reduced motion (no video at all), and passes axe with zero WCAG 2.1 AA violations.

**AI disclosure.** Claude Code (Anthropic) wrote the code, copy and tests under our direction. The
background film was generated with Kling AI. Fonts: Bebas Neue (OFL) and Special Elite (Apache 2.0).
Sound is synthesised live with Web Audio (no audio files). Hosting: Vercel.

**Third-party analytics.** The live site loads Plerdy (a third-party UX analytics script from a.plerdy.com) on every page, including the 404 page, to see where visitors click and scroll. It is the only script not served from our own origin, and the CSP allows it by name.
