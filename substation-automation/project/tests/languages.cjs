// Every language: same shape as English, no text left out, and working solutions at every control setting tried.
const fs = require('fs'), path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8');
const src = ['models', 'text', 'i18n', 'lang/es', 'lang/pt', 'lang/tl', 'config'].map(read).join('\n');
const X = new Function('module', src + '\nreturn { M, EN, LANG, CFG, ORDER, wrap, val, textFor, use: (l) => { TXT = textFor(l); }, get T() { return TXT; } };')({});
// Words that are the same in both languages, or symbols and names.
const same = JSON.parse(fs.readFileSync(path.join(__dirname, 'same.json'), 'utf8'));
const flat = (v, p = '', out = {}) => { if (typeof v === 'string') out[p] = v; else if (v && typeof v === 'object') for (const k in v) flat(v[k], p ? p + '.' + k : k, out); return out; };
let bad = 0; const fail = (...a) => { bad++; console.log('FAIL', ...a); };
const figs = read('figures'), en = flat(X.EN);
for (const l of ['es', 'pt', 'tl']) {
  const t = X.textFor(l), f = flat(t), left = new Set();
  for (const k in en) { if (!(k in f)) fail(l, 'missing', k); else if (f[k] === en[k] && /[a-z]{3}/i.test(en[k]) && !/^ui\.(html|loc)|\.page$/.test(k)) left.add(k + ' = ' + en[k].slice(0, 90)); }
  for (const k in f) if (!(k in en) && !/^labels\.|\.w\.|\.sym\.|\.nav$/.test(k)) fail(l, 'extra', k);
  const ok = new Set(same[l] || []); for (const x of left) if (!ok.has(x)) fail(l, 'still English:', x);
  for (const id of X.ORDER) { const a = X.EN[id], b = t[id]; for (const k of ['given', 'chosen']) if (a[k].length !== b[k].length) fail(l, id, k, 'length'); if (a.theory.sym.length !== b.theory.sym.length) fail(l, id, 'symbols'); for (const q of ['pred', 'check']) if (a[q].a.length !== b[q].a.length || a[q].i !== b[q].i) fail(l, id, q); if (a.steps === b.steps) fail(l, id, 'steps not translated');
    // page references and numbers survive translation
    const nums = (o) => JSON.stringify([o.given, o.check.why, o.limits, o.theory.text]).match(/pp?\. \d[\d–, ]*\d|p\. \d/g) || []; if (nums(a).join() !== nums(b).join()) fail(l, id, 'page references', nums(a).join(), '|', nums(b).join()); }
  for (const m of figs.matchAll(/T_\('([^']+)'\)|sc\.lab\('[^']*', (?:\[[^\]]*\]|[^,]*), '([^']+)'/g)) { const w = m[1] || m[2]; if (!t.labels[w] && !(same.labels[l] || []).includes(w)) fail(l, 'figure label', w); }
  X.use(l);
  for (const id of X.ORDER) {
    let list = [{}]; for (const [k, ...r] of X.CFG[id].ctl) { const vs = Array.isArray(r[0]) ? r[0] : [r[0], r[1]]; list = list.flatMap((s) => vs.map((v) => ({ ...s, [k]: v }))); }
    for (const s of list) { const o = X.wrap(id, s); const all = t[id].steps(s, o); if (/NaN|undefined|Infinity|\[object/.test(all.join(' '))) { fail(l, id, JSON.stringify(s), all.find((x) => /NaN|undefined|Infinity/.test(x))); break; } for (const [k, f2] of X.CFG[id].out) if (/undefined|NaN/.test(String(f2(X.val(o, k))))) { fail(l, id, k); break; } if (id === 'p7a' && l !== 'en' && !t.p7a.w.reason[X.M.p7a(s).reason]) { fail(l, 'reason', X.M.p7a(s).reason); break; } }
  }
}
console.log(bad ? bad + ' problems' : 'es, pt and tl pass'); process.exit(bad ? 1 : 0);
