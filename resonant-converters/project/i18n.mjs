// Finds every piece of text in the English wording files and swaps in its translation.
// Formulas, numbers and code are left alone. Keys are the English text, with {0}, {1} for values.
import { createRequire } from "node:module"; import { readFileSync } from "node:fs";
const acorn = createRequire(import.meta.url)("acorn");
const SKIP = new Set(["ids", "at"]);
const words = (t) => /[A-Za-zÀ-ÿ]{2,}/.test(t.replace(/\$[^$]*\$/g, " ").replace(/<[^>]+>/g, " ").replace(/\{\d+\}/g, " ").replace(/\b(mV|pF|kHz|nF|µH|kΩ)\b/g, " "));
export const units = (txt) => txt.split(/(\$\$[\s\S]+?\$\$|<\/?(?:p|ul|li|h1|h3|cite)>)/).map((x) => ({ x, t: words(x) && !x.startsWith("$$") && !/^</.test(x.trim().replace(/^<(strong|em)>[\s\S]*/, "")) }));
export function walk(src, tr) {
  const ast = acorn.parse(src, { ecmaVersion: 2022, sourceType: "script" });
  const one = (txt) => units(txt).map(({ x, t }) => t ? x.match(/^\s*/)[0] + tr(x.trim()) + x.match(/\s*$/)[0] : tr.math ? tr.math(x) : x).join("");
  const gen = (n, a, b) => { // source text of [a,b) with the text nodes inside n replaced
    const hits = []; const visit = (m, key, par) => { if (!m || typeof m !== "object") return; if (Array.isArray(m)) return m.forEach((q) => visit(q, key, par)); if (typeof m.type !== "string") return;
      if (m.type === "Property") { const k = m.key.name ?? m.key.value; if (SKIP.has(k)) return; return visit(m.value, k, m); }
      if (m.type === "BinaryExpression" && /==/.test(m.operator)) return;
      if (m.type === "Literal" && typeof m.value === "string") { const o = one(m.value); if (o !== m.value) hits.push([m.start, m.end, JSON.stringify(o)]); return; }
      if (m.type === "TemplateLiteral") { let t = ""; m.quasis.forEach((q, i) => { t += q.value.cooked; if (i < m.expressions.length) t += `{${i}}`; });
        const esc = (z) => z.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${"); const o = one(t);
        const ex = m.expressions.map((e) => gen(e, e.start, e.end)); hits.push([m.start, m.end, "`" + esc(o).replace(/\{(\d+)\}/g, (w, i) => +i < ex.length && t.includes(w) ? "${" + ex[i] + "}" : w) + "`"]); return; }
      for (const k in m) if (k !== "type" && k !== "start" && k !== "end") visit(m[k], k, m); };
    visit(n); hits.sort((p, q) => p[0] - q[0]); let out = "", at = a; for (const [s, e, t] of hits) { out += src.slice(at, s) + t; at = e; } return out + src.slice(at, b); };
  return gen(ast, 0, src.length);
}
const REF = {
  es: { Example: "Ejemplo", Examples: "Ejemplos", Problem: "Problema", Problems: "Problemas", Section: "Sección", Sections: "Secciones", Table: "Tabla", Tables: "Tablas", Chapter: "Capítulo", Chapters: "Capítulos", to: "a", and: "y", pp: "págs", p: "pág" },
  pt: { Example: "Exemplo", Examples: "Exemplos", Problem: "Problema", Problems: "Problemas", Section: "Seção", Sections: "Seções", Table: "Tabela", Tables: "Tabelas", Chapter: "Capítulo", Chapters: "Capítulos", to: "a", and: "e", pp: "págs", p: "pág" },
  tl: { Example: "Halimbawa", Examples: "Halimbawa", Problem: "Problema", Problems: "Problema", Section: "Seksiyon", Sections: "Seksiyon", Table: "Table", Tables: "Table", Chapter: "Kabanata", Chapters: "Kabanata", to: "hanggang", and: "at", pp: "p", p: "p" } };
const isRef = (x) => /^(Example|Problem|Section|Table|Chapter)s? [\d.]+(,? (and|to|pp?\.|Chapter|[\d.]+))*[,.]?.*$/.test(x) && !/[a-z]{4,}/.test(x.replace(/^(Example|Problem|Section|Table|Chapter)s?/, ""));
export function translate(src, dict, lang, missing) {
  const tr = (x) => { if (isRef(x)) return x.replace(/[A-Za-z]+/g, (w) => REF[lang][w] ?? w); if (!(x in dict)) { missing.push(`${lang}: ${x}`); return x; } return dict[x]; };
  tr.math = (x) => x.replace(/\\t\{(sin|at) ?\}/g, (m, w) => w === "sin" ? (lang === "tl" ? m : "\\t{sen}") : `\\t{${{ es: "con", pt: "com", tl: "sa" }[lang]}}`);
  return walk(src, tr);
}
