// Picks the language, starts the page, and restarts it in another language without losing settings.
const LANGS = { en: "English", es: "Español", pt: "Português", tl: "Tagalog" }, pick = document.querySelector("#lang");
let page = null, now = "en";
const finite = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, s]) => s && Object.values(s).every(Number.isFinite)));
const start = (lang, keep) => { const y = scrollY; page?.stop(); now = lang; document.documentElement.lang = lang; pick.value = lang; document.querySelector("main").replaceChildren(); document.querySelector("nav .cur-").replaceChildren(); page = boot(lang, finite(keep)); scrollTo(0, y); };
pick.innerHTML = Object.entries(LANGS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
pick.addEventListener("change", () => { try { localStorage.setItem("rcb-lang", pick.value); } catch {} start(pick.value, page.state()); });
let first = null; try { first = localStorage.getItem("rcb-lang"); } catch {}
if (!LANGS[first]) { const n = navigator.language.slice(0, 3).replace("-", ""); first = n === "fil" ? "tl" : LANGS[n] ? n : "en"; }
start(first, {});
// keep the learner's settings when a hosted copy of the page is updated
window.claude?.hot?.snapshot?.(() => ({ lang: now, s: page.state() }));
window.claude?.hot?.ready?.((d) => { if (d?.s) start(LANGS[d.lang] ? d.lang : now, d.s); });
