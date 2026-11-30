// Lost in three languages: English, Hindi, Kannada.
// Translates what a lost visitor needs (what broke, how to leave, the controls).
// The broadcast itself stays in the operator's English, and says so.
// Strings below are ours (never user input), so they may hold simple markup;
// the visitor's path is always inserted with textContent.

export const LANGS = [
  { code: "en", name: "English" },
  { code: "hi", name: "हिन्दी" },
  { code: "kn", name: "ಕನ್ನಡ" },
];

const PATH = '<code class="path" data-path></code>';

const STRINGS = {
  hi: {
    "skip": "सीधे घर के रास्ते पर जाएँ",
    "nav.home": "होम",
    "nav.back": "वापस",
    "nav.skip": "छोड़ें",
    "sound.off": "आवाज़: बंद",
    "sound.on": "आवाज़: चालू",
    "rec": "त्रुटि 404",
    "hero.plain": `${PATH} इस साइट पर मौजूद नहीं है। यह <strong>404</strong> है: लिंक टूटा हुआ है या पता गलत लिखा गया है। आपके डिवाइस में कोई खराबी नहीं है।`,
    "hero.more": 'यहाँ हर खोया हुआ पता एक रेडियो फ़्रीक्वेंसी बन जाता है। स्टेशन जब खामोश हुआ, रात की ऑपरेटर आपके ही पते का जवाब दे रही थीं। ट्यून करने के लिए नीचे स्क्रॉल करें, या कभी भी <a href="/">होम पर लौटें</a>।',
    "tuner.title": "ट्यून करें",
    "tuner.hint": "डायल को आपकी फ़्रीक्वेंसी याद है: <strong>{freq}&nbsp;MHz</strong>। सुई खींचें, स्केल पर टैप करें, या उस पर फ़ोकस करके एरो कुंजियाँ दबाएँ। पास पहुँचते ही शोर साफ़ होता जाता है। (प्रसारण अंग्रेज़ी में है।)",
    "tuner.auto": "मेरे लिए ट्यून करें",
    "hero.start": 'सुनिए क्या हुआ <span aria-hidden="true">&darr;</span>',
    "hero.dial": "सीधे डायल पर जाएँ",
    "lock.home": "सिग्नल साफ़ है। मुझे होम ले चलें",
    "foot.privacy": 'यह साइट Plerdy एनालिटिक्स और आपके ब्राउज़र के लोकल स्टोरेज का उपयोग करती है। <a href="/privacy">गोपनीयता सूचना</a> (अंग्रेज़ी में)।',
    "transcript": "इसके बजाय लिखित पाठ पढ़ें",
    "home.title": "घर का रास्ता",
    "home.intro": `कहानी पूरी करना ज़रूरी नहीं। आपने जो पेज माँगा था, ${PATH}, वह यहाँ नहीं है, लेकिन ये पेज हैं।`,
    "home.cta": 'मुझे होम ले चलें <span aria-hidden="true">&rarr;</span>',
    "guess": "क्या आपका मतलब था:",
    "search.label": "आप कहाँ जाना चाहते थे?",
    "route./": "स्टेशन", "note./": "होम, प्रसारण बंद",
    "route./about": "स्टेशन के बारे में", "note./about": "कहानी और श्रेय",
    "route./log": "स्टेशन लॉग", "note./log": "आख़िरी पन्ने",
    "gb.title": "खोए हुए लोगों की आगंतुक पुस्तिका",
    "gb.intro": "अगले भटके हुए व्यक्ति के लिए एक छोटा, दयालु संदेश छोड़ें।",
    "gb.label": "आपका संदेश (140 अक्षर तक)",
    "gb.send": "मेज़ पर छोड़ दें",
    "gb.sent": "आपका संदेश मेज़ पर रख दिया गया है।",
  },
  kn: {
    "skip": "ನೇರವಾಗಿ ಮನೆಯ ದಾರಿಗೆ ಹೋಗಿ",
    "nav.home": "ಮುಖಪುಟ",
    "nav.back": "ಹಿಂದೆ",
    "nav.skip": "ಬಿಟ್ಟುಬಿಡಿ",
    "sound.off": "ಧ್ವನಿ: ಆಫ್",
    "sound.on": "ಧ್ವನಿ: ಆನ್",
    "rec": "ದೋಷ 404",
    "hero.plain": `${PATH} ಈ ಸೈಟ್‌ನಲ್ಲಿ ಇಲ್ಲ. ಇದು <strong>404</strong>: ಲಿಂಕ್ ಮುರಿದಿದೆ ಅಥವಾ ವಿಳಾಸ ತಪ್ಪಾಗಿ ಟೈಪ್ ಆಗಿದೆ. ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಯಾವುದೇ ತೊಂದರೆ ಇಲ್ಲ.`,
    "hero.more": 'ಇಲ್ಲಿ ಕಳೆದುಹೋದ ಪ್ರತಿಯೊಂದು ವಿಳಾಸವೂ ಒಂದು ರೇಡಿಯೋ ಫ್ರೀಕ್ವೆನ್ಸಿ ಆಗುತ್ತದೆ. ನಿಲ್ದಾಣ ಮೌನವಾದಾಗ ರಾತ್ರಿ ಆಪರೇಟರ್ ಉತ್ತರಿಸುತ್ತಿದ್ದದ್ದು ನಿಮ್ಮ ವಿಳಾಸಕ್ಕೇ. ಟ್ಯೂನ್ ಮಾಡಲು ಕೆಳಗೆ ಸ್ಕ್ರಾಲ್ ಮಾಡಿ, ಅಥವಾ ಯಾವಾಗ ಬೇಕಾದರೂ <a href="/">ಮುಖಪುಟಕ್ಕೆ ಹಿಂತಿರುಗಿ</a>.',
    "tuner.title": "ಟ್ಯೂನ್ ಮಾಡಿ",
    "tuner.hint": "ಡಯಲ್‌ಗೆ ನಿಮ್ಮ ಫ್ರೀಕ್ವೆನ್ಸಿ ನೆನಪಿದೆ: <strong>{freq}&nbsp;MHz</strong>. ಸೂಜಿಯನ್ನು ಎಳೆಯಿರಿ, ಸ್ಕೇಲ್ ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ, ಅಥವಾ ಬಾಣದ ಕೀಲಿಗಳನ್ನು ಬಳಸಿ. ಹತ್ತಿರ ಬಂದಂತೆ ಗದ್ದಲ ಕಡಿಮೆಯಾಗುತ್ತದೆ. (ಪ್ರಸಾರ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿದೆ.)",
    "tuner.auto": "ನನಗಾಗಿ ಟ್ಯೂನ್ ಮಾಡಿ",
    "hero.start": 'ಏನಾಯಿತು ಕೇಳಿ <span aria-hidden="true">&darr;</span>',
    "hero.dial": "ನೇರವಾಗಿ ಡಯಲ್‌ಗೆ ಹೋಗಿ",
    "lock.home": "ಸಿಗ್ನಲ್ ಸ್ಪಷ್ಟವಾಗಿದೆ. ನನ್ನನ್ನು ಮುಖಪುಟಕ್ಕೆ ಕರೆದೊಯ್ಯಿರಿ",
    "foot.privacy": 'ಈ ಸೈಟ್ Plerdy ಅನಾಲಿಟಿಕ್ಸ್ ಮತ್ತು ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನ ಲೋಕಲ್ ಸ್ಟೋರೇಜ್ ಬಳಸುತ್ತದೆ. <a href="/privacy">ಗೌಪ್ಯತಾ ಸೂಚನೆ</a> (ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ).',
    "transcript": "ಬದಲಿಗೆ ಲಿಖಿತ ಪಠ್ಯ ಓದಿ",
    "home.title": "ಮನೆಗೆ ದಾರಿ",
    "home.intro": `ಕಥೆಯನ್ನು ಮುಗಿಸಬೇಕಾಗಿಲ್ಲ. ನೀವು ಕೇಳಿದ ಪುಟ ${PATH} ಇಲ್ಲಿ ಇಲ್ಲ, ಆದರೆ ಈ ಪುಟಗಳು ಇವೆ.`,
    "home.cta": 'ನನ್ನನ್ನು ಮುಖಪುಟಕ್ಕೆ ಕರೆದೊಯ್ಯಿರಿ <span aria-hidden="true">&rarr;</span>',
    "guess": "ನೀವು ಹುಡುಕುತ್ತಿದ್ದದ್ದು ಇದೇನಾ:",
    "search.label": "ನೀವು ಎಲ್ಲಿಗೆ ಹೋಗಲು ಪ್ರಯತ್ನಿಸುತ್ತಿದ್ದಿರಿ?",
    "route./": "ನಿಲ್ದಾಣ", "note./": "ಮುಖಪುಟ, ಪ್ರಸಾರ ನಿಂತಿದೆ",
    "route./about": "ನಿಲ್ದಾಣದ ಬಗ್ಗೆ", "note./about": "ಕಥೆ ಮತ್ತು ಕೃತಜ್ಞತೆಗಳು",
    "route./log": "ನಿಲ್ದಾಣದ ದಾಖಲೆ ಪುಸ್ತಕ", "note./log": "ಕೊನೆಯ ಪುಟಗಳು",
    "gb.title": "ದಾರಿ ತಪ್ಪಿದವರ ಅತಿಥಿ ಪುಸ್ತಕ",
    "gb.intro": "ಮುಂದೆ ದಾರಿ ತಪ್ಪುವವರಿಗಾಗಿ ಒಂದು ಚಿಕ್ಕ, ಕರುಣೆಯ ಸಂದೇಶ ಬಿಡಿ.",
    "gb.label": "ನಿಮ್ಮ ಸಂದೇಶ (140 ಅಕ್ಷರಗಳವರೆಗೆ)",
    "gb.send": "ಮೇಜಿನ ಮೇಲೆ ಬಿಡಿ",
    "gb.sent": "ನಿಮ್ಮ ಸಂದೇಶವನ್ನು ಮೇಜಿನ ಮೇಲೆ ಇಡಲಾಗಿದೆ.",
  },
};

const EN_FALLBACK = {
  "sound.off": "Sound: off",
  "sound.on": "Sound: on",
  "route./": "The station", "note./": "home, off air",
  "route./about": "About the station", "note./about": "the story and the credits",
  "route./log": "The station log", "note./log": "the last pages",
  "gb.sent": "Your note is on the desk now.",
};

const originals = new WeakMap();
let current = "en";
const listeners = [];

export function pickInitialLang() {
  try {
    const saved = localStorage.getItem("da.lang");
    if (saved && LANGS.some((l) => l.code === saved)) return saved;
  } catch { /* private mode */ }
  const nav = (navigator.languages || [navigator.language || "en"]).map((l) => String(l).slice(0, 2).toLowerCase());
  return nav.find((l) => l === "hi" || l === "kn") || "en";
}

/** Look up a short string (used for labels the page builds in JS). */
export function t(key) {
  return (STRINGS[current] && STRINGS[current][key]) || EN_FALLBACK[key] || key;
}
export const lang = () => current;
export const onLangChange = (fn) => listeners.push(fn);

export function applyLang(code, { path, freq }) {
  current = LANGS.some((l) => l.code === code) ? code : "en";
  try { localStorage.setItem("da.lang", current); } catch { /* fine */ }
  const dict = STRINGS[current];
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    if (!originals.has(el)) originals.set(el, el.innerHTML);
    const key = el.dataset.i18n;
    if (dict && dict[key]) {
      el.innerHTML = dict[key].replace("{freq}", freq);
      el.setAttribute("lang", current);
    } else {
      el.innerHTML = originals.get(el);
      el.removeAttribute("lang");
    }
  });
  document.querySelectorAll("[data-path]").forEach((el) => (el.textContent = path));
  document.querySelectorAll("[data-freq]").forEach((el) => (el.textContent = freq));
  document.querySelectorAll(".lang-switch button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === current)));
  listeners.forEach((fn) => fn(current));
}

export function mountSwitchers(ctx) {
  document.querySelectorAll("[data-lang-switch]").forEach((box) => {
    box.classList.add("lang-switch");
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Language / भाषा / ಭಾಷೆ");
    LANGS.forEach((l) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.lang = l.code;
      b.lang = l.code;
      b.textContent = l.name;
      b.addEventListener("click", () => applyLang(l.code, ctx));
      box.append(b);
    });
    box.hidden = false;
  });
  applyLang(pickInitialLang(), ctx);
}
