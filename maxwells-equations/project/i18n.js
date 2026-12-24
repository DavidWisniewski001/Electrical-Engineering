// ---------- Text lookup. The English text is the key; lang/*.js holds the other languages. ----------
let LANG = "en";
const LANGS = { en: "English", es: "Español", pt: "Português", tl: "Tagalog" };
const t = (text) => (LANG !== "en" && DICT[LANG]?.[text]) || text;
const T = (text, ...v) => t(text).replace(/\{(\d)\}/g, (m, i) => v[i]);
