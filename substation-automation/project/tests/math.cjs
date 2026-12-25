// Chapter coverage, book values, and every model at the ends of its controls.
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = ['models', 'text', 'i18n', 'config'].map((f) => fs.readFileSync(path.join(__dirname, '../src', f + '.js'), 'utf8')).join('\n');
const { M, TXT, CFG, ORDER, wrap, val, D } = new Function('module', src + '\nreturn { M, TXT, CFG, ORDER, wrap, val };')({});
const near = (a, b, tol, m) => assert(Math.abs(a - b) <= tol, `${m}: ${a} vs ${b}`);

// 1. every chapter has a complete lesson
const figs = fs.readFileSync(path.join(__dirname, '../src/figures.js'), 'utf8');
for (let ch = 1; ch <= 19; ch++) {
  const ids = ORDER.filter((id) => TXT[id].ch === ch);
  assert(ids.length >= 1, `chapter ${ch} has no lesson`);
  for (const id of ids) {
    const t = TXT[id];
    for (const k of ['title', 'page', 'story', 'given', 'chosen', 'pred', 'theory', 'steps', 'check', 'recap', 'limits']) assert(t[k], `${id} lacks ${k}`);
    assert(CFG[id].ctl.length >= 2, `${id} needs at least two controls`);
    assert(figs.includes(`D.${id} = {`), `${id} has no figure`);
  }
}
// 2. the book's worked availability example, pp. 136-138
const b = M.p11a({ bc: 950, sc: 200, hmi: 100, mttr: 7, red: 'sum', path: 'book' });
near(b.seg1, 880000, 500, 'segment 1'); near(b.seg2, 923000, 500, 'segment 2'); near(b.seg3, 132596, 2, 'segment 3'); near(b.seg4, 292688, 10, 'segment 4');
near(b.sys, 219298, 600, 'system (the book has a 2,000 h addition slip)'); assert.equal(b.cls, 'A3');
// 3. Table 7.1, p. 83
for (const [v, f, p, want] of [[1, 1, 1, 1], [1, 1, 0, 0], [1, 0, 0, 0], [0, 0, 0, 0], [1, 0, 1, 0], [0, 1, 1, 0]]) assert.equal(M.p7b({ line: 'live', v: v ? 115 : 128, df: f ? 0 : 0.4, ph: p ? 0 : 40 }).ok, !!want);
// 4. contact types in Table 8.2, p. 94
for (const [x, w] of [[0, '1001'], [50, '0101'], [100, '0110']]) { const q = M.p8({ x, pair: 'two', fault: 'none', t: 0 }); assert.equal([q.c1, q.c2, q.c3, q.c4].map(Number).join(''), w); }
// 5. statements about the breaker schemes, p. 42
const y = (a) => M.p4({ scheme: 'half', fault: 'none', stick: 'none', load: 1000, ...a });
assert.equal(y({ fault: 'A' }).nLost, 0); assert.equal(y({ fault: 'c1' }).nLost, 1); assert.equal(y({ fault: 'c1', stick: 'mid' }).nLost, 2);
assert.deepEqual(y({ scheme: 'dbl', fault: 'c1', stick: 'side' }).lost, ['c1', 'c3']);
// 6. no NaN or infinity on screen anywhere at the ends of the controls
let n = 0;
for (const id of ORDER) {
  let list = [{}];
  for (const [k, ...r] of CFG[id].ctl) { const vs = Array.isArray(r[0]) ? r[0] : [r[0], r[1]]; list = list.flatMap((s) => vs.map((v) => ({ ...s, [k]: v }))); }
  for (const s of list) { const o = wrap(id, s); n++; for (const [k, f] of CFG[id].out) { const v = val(o, k); assert(v !== undefined && !(typeof v === 'number' && !isFinite(v)), `${id}.${k}`); assert(!/NaN|undefined/.test(f(v)), `${id}.${k}`); } assert(!/NaN|undefined|Infinity/.test(TXT[id].steps(s, o).join(' ')), `${id} steps`); }
}
console.log(`19 chapters, ${ORDER.length} problems, ${n} control settings checked`);
