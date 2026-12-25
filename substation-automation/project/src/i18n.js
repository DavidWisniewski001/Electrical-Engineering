// Languages. A translation only holds words; symbols, units, option keys and answers come from the English object.
const LANG = {}, LANGS = { en: 'English', es: 'Español', pt: 'Português', tl: 'Tagalog' };
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
function lay(en, tr) {
  if (tr === undefined) return en;
  if (Array.isArray(en)) {
    if (typeof tr === 'string') return [tr, ...en.slice(1)];           // ['Bays', 'N', 'm'] with a new name
    if (Array.isArray(en[0])) return en.map((e, i) => (Array.isArray(tr[i]) ? tr[i] : [e[0], tr[i] ?? e[1]])); // symbol list
    return Array.from({ length: Math.max(en.length, tr.length) }, (_, i) => tr[i] ?? en[i]);
  }
  if (isObj(en)) { const out = { ...en }; for (const k in tr) out[k] = k in en ? lay(en[k], tr[k]) : tr[k]; return out; }
  return tr;
}
const texts = { en: EN };
function textFor(l) {
  if (!texts[l]) { const { groups, ...ui } = LANG[l].ui; const t = lay(EN, { ...LANG[l], ui }); t.ui.groups = EN.ui.groups.map((g, i) => [groups[i], g[1]]); texts[l] = t; }
  return texts[l];
}
const T_ = (s) => TXT.labels[s] || s;   // words drawn on the figures
