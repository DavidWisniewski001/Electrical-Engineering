// ---------- languages ----------
// English is the source text. lang-es.js, lang-pt.js and lang-tl.js map each English text to its translation; a missing
// entry falls back to English. tx("text") or tx`text with ${values}` translates a string: {0}, {1} mark the values.
const I18N = (() => {
  const NAMES = { en: "English", es: "Español", pt: "Português", tl: "Tagalog" }, KEY = "signals-lesson-lang", cat = {}, seen = new Set(), missing = new Set(), jobs = []; let lang = "en";
  const tidy = (s) => s.trim().replace(/\s+/g, " ");
  const look = (k) => { seen.add(k); if (lang === "en") return k; const v = cat[lang]?.[k]; if (v === undefined) missing.add(lang + ": " + k); return v ?? k; };
  const tx = (s, ...v) => typeof s === "string" ? look(tidy(s)) : look(tidy(s.reduce((a, q, i) => a + `{${i - 1}}` + q))).replace(/\{(\d+)\}/g, (m, i) => +i < v.length ? v[i] : m);
  // Fixed text on the page, collected once while it is still English
  const words = (h) => /\p{L}{2,}/u.test(h.replace(/<[^>]*>/g, " ")), text = [], labels = [];
  for (const e of document.querySelectorAll("h1,h2,h3,h4,p:not(.say):not(.fb),td,th,.ctl label,.bl,button,nav a,.tries li span,.iso-face-text")) { const k = tidy(e.innerHTML); if (words(k)) text.push([e, k]); }
  for (const e of document.querySelectorAll("[aria-label]")) { const k = tidy(e.getAttribute("aria-label")); if (words(k)) labels.push([e, k]); }
  const title = document.title;
  // put(element, () => html) writes text that has to be written again when the language changes
  const live = new Map(), put = (el, f) => { live.set(el, f); el.innerHTML = f(); }, drop = (el) => { live.delete(el); el.innerHTML = ""; };
  function apply(l) { lang = l; document.documentElement.lang = l === "tl" ? "fil" : l; document.title = look(title);
    for (const [e, k] of text) e.innerHTML = look(k); for (const [e, k] of labels) e.setAttribute("aria-label", look(k));
    for (const [n, k] of [["no", "not yet"], ["yes", "right"], ["empty", "needs a number"]]) document.documentElement.style.setProperty("--t-" + n, JSON.stringify((n === "no" ? "✗ " : n === "yes" ? "✓ " : "") + look(k)));
    for (const [e, f] of live) e.isConnected ? (e.innerHTML = f()) : live.delete(e); jobs.forEach((f) => f()); for (const b of document.querySelectorAll("#langs button")) b.setAttribute("aria-pressed", b.dataset.l === l); }
  const use = (l) => { apply(l); try { localStorage.setItem(KEY, l); } catch {} };
  // ?lang=es in the address wins, then the saved choice, then the browser's language
  function wanted() { let s = new URLSearchParams(location.search).get("lang"); try { if (!NAMES[s]) s = localStorage.getItem(KEY); } catch {} if (NAMES[s]) return s; const n = (navigator.language || "en").toLowerCase(); return n.startsWith("es") ? "es" : n.startsWith("pt") ? "pt" : /^(fil|tl)\b/.test(n) ? "tl" : "en"; }
  return { tx, put, drop, add: (l, o) => { cat[l] = o; }, apply, use, wanted, on: (f) => jobs.push(f), lang: () => lang, cat, seen, missing };
})();
const { tx, put, drop } = I18N;
document.getElementById("langs").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) I18N.use(b.dataset.l); });
window.lessonI18N = I18N; // for the language test
