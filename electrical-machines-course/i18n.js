// Languages. English is the source text in the code. lang-es.js, lang-pt.js and lang-tl.js hold the translations,
// keyed by the English text. tx() translates one string or template; I18N.data() translates tables in place.
const I18N = (() => {
  const NAMES = { en: "English", es: "Español", pt: "Português", tl: "Tagalog" }, KEY = "em-lang", cat = {}, roots = [], subs = [];
  const REF = { es: { Problem: "Problema", Example: "Ejemplo", Section: "Sección" }, pt: { Problem: "Problema", Example: "Exemplo", Section: "Seção" }, tl: {} };
  const SKIP = new Set(["id", "kind", "d", "init", "grade", "mat", "conn", "k", "c"]);
  let lang = "en";
  function look(k) {
    const m = cat[lang]; if (!m) return k; const q = k.trim(); if (!q) return k;
    let v = m[q]; if (v === undefined) { const r = q.match(/^(Problem|Example|Section) (?=\d)/); if (!r) return k; v = (REF[lang][r[1]] || r[1]) + q.slice(r[1].length); }
    return k.slice(0, k.indexOf(q)) + v + k.slice(k.indexOf(q) + q.length);
  }
  // tx("text") or tx`text with ${values}`; {0}, {1} mark the values, so a translation can reorder them
  const tx = (s, ...v) => (typeof s === "string" ? look(s) : v.length ? look(s.reduce((a, q, i) => a + `{${i - 1}}` + q)).replace(/\{(\d+)\}/g, (m, i) => (+i < v.length ? v[i] : m)) : look(s[0]));
  function data(root) { const list = []; (function walk(o) { for (const k of Object.keys(o)) { const x = o[k]; if (!Array.isArray(o) && SKIP.has(k)) continue; if (typeof x === "string") list.push([o, k, x]); else if (x && typeof x === "object") walk(x); } })(root); roots.push(list); return root; }
  const add = (l, o) => { cat[l] = o; };
  const fetchLang = (l) => (l === "en" || cat[l] ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = `lang-${l}.js`; s.onload = () => (cat[l] ? ok() : no()); s.onerror = no; document.head.append(s); }));
  function apply(l) { lang = l; for (const r of roots) for (const [o, k, x] of r) o[k] = look(x); if (typeof document !== "undefined") document.documentElement.lang = l; }
  async function use(l) { await fetchLang(l); apply(l); try { localStorage.setItem(KEY, l); } catch {} subs.forEach((f) => f(l)); }
  // ?lang=es in the address wins, then the saved choice, then the browser's language
  function wanted() { let s = null; try { s = new URLSearchParams(location.search).get("lang") || localStorage.getItem(KEY); } catch {} if (NAMES[s]) return s; const n = (navigator.language || "en").slice(0, 3).toLowerCase(); return n.startsWith("es") ? "es" : n.startsWith("pt") ? "pt" : n === "fil" || n.startsWith("tl") ? "tl" : "en"; }
  async function start(go) { const l = wanted(); if (l !== "en") { try { await Promise.race([fetchLang(l), new Promise((_, no) => setTimeout(no, 6000))]); apply(l); } catch {} } go(); }
  const en = (f) => { const l = lang; lang = "en"; try { return f(); } finally { lang = l; } }; // run f with English text
  const num = (v, d) => { const s = v.toLocaleString("en-US", d === undefined ? {} : { maximumFractionDigits: d }); return lang === "en" ? s : s.replace(/,/g, " "); };
  return { tx, en, data, add, use, start, apply, num, on: (f) => subs.push(f), lang: () => lang, locale: () => ({ en: undefined, es: "es-419", pt: "pt-BR", tl: "fil" })[lang], NAMES, cat };
})();
const tx = I18N.tx;
if (typeof module !== "undefined") module.exports = { I18N };
