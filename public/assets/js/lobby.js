// Small touches for the real pages: a welcome back, a lit window, offline support.
const $ = (s) => document.querySelector(s);
const read = (fn, fallback) => { try { return fn(); } catch { return fallback; } };

const cameHome = read(() => sessionStorage.getItem("da.cameHome"), null);
const welcome = $("#welcome");
if (welcome && cameHome) {
  welcome.textContent = `You made it back from ${cameHome} MHz. The lamp's still on.`;
  welcome.hidden = false;
  read(() => sessionStorage.removeItem("da.cameHome"));
}

const secret = read(() => JSON.parse(localStorage.getItem("da.secret")), false);
const lamp = $("#lamp");
if (lamp && secret) {
  lamp.textContent = "Someone left the lamp on in the window. You know who it's for.";
  lamp.hidden = false;
}

// A different dead frequency each visit, so the lobby can show off the 404.
const lost = ["/the-road-in-fog", "/lantern-bank", "/white-gate", "/quarry-road", "/the-narrows", "/forty-steps", "/old-coast-road", "/second-cup"];
const tune = $("#tune-link");
if (tune) tune.href = lost[Math.floor(Math.random() * lost.length)];

if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}
