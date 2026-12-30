// Checks every number and every generated drawing. Exits 1 on any failure. Run: node test.mjs
import { readFileSync } from "node:fs";
import { isoScript } from "./isoscript.mjs";
import { magTests } from "./magtest.mjs";
import { emTests } from "./emtest.mjs";
import { pins as pA } from "./magA.mjs";
import { pins as pB } from "./magB.mjs";
import { pins as pC } from "./magC.mjs";
const r = (f) => readFileSync(new URL(f, import.meta.url), "utf8"); let bad = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { bad++; console.log("FAIL  " + m); } }, near = (a, b, tol, m) => ok(Math.abs(a - b) <= tol, `${m}: got ${a}, expected ${b}`);
const lib = new Function(isoScript() + r("model.js") + r("conn.js") + r("cmodel.js") + r("swmodel.js") + ";let kwh=1;const YPICS={};" + r("parts.js") + r("cparts.js") + ["mag.js", "mlib.js", "mparts1.js", "mparts2.js", "mparts3.js", "deeper.js", "figkit.js", "figs1.js", "figs2.js", "figs3.js", "yard.js"].map(r).join("\n") + ";return {YARDOF,partPic,YARD,YPHOTO,YQUIZ,FIGS,figBuild,MG,MP1,MP2,MP3,DEEP,F,S,calc,LOADS,CONN,solveConn,Q,ccalc,PARTS,CPARTS,FD,XFA,GENA,mkBoard,trace,tryBreaker,stepBoard,stopGen,cAbs,cSub}")();
const { S, calc, CONN, solveConn, Q, ccalc, PARTS, CPARTS, YARD, YPHOTO, YQUIZ, YARDOF, partPic } = lib;
// house path
let c = calc(); near(c.iG, 14434, 1, "generator amps"); near(c.iT, 836.7, .2, "amps at 345 kV"); near(c.lossPct, 1.5, .05, "loss at 345 kV, %"); S.kv = 69; near(calc().lossPct, 37.8, .1, "loss at 69 kV, %"); S.kv = 345;
// transformer connections: phase to phase, a b c to ground, shift
const want = { sp: [240, [120, 120], null], yy: [480, [277, 277, 277], 0], dy: [480, [277, 277, 277], -30], yd: [480, [277, 277, 277], -30], dd: [480, [277, 277, 277], 0], cg: [480, [480, 0, 480], 0], hl: [240, [120, 208, 120], 0], od: [480, [277, 277, 277], 0], oo: [240, [120, 208, 120], 30] };
for (const k of CONN) { const s = solveConn(k), w = want[k.id]; if (!w) { ok(false, `${k.id}: add its textbook values to "want" in test.mjs`); continue; } s.ll.forEach((x) => near(x[1], w[0], 1, `${k.id} ${x[0]}`)); s.lg.forEach((x, i) => near(x[1], w[1][i], 1, `${k.id} ${x[0]} to ground`)); if (w[2] !== null) near(s.shift, w[2], .1, `${k.id} shift`); k.units.forEach((u, i) => ok(lib.cAbs(lib.cSub(lib.cSub(s.V[u[2]], s.V[u[3]]), s.w[i])) < 1e-6, `${k.id}: loop closes at unit ${i + 1}`)); }
near(CONN.find((x) => x.id === "od").cap / 75, .577, .001, "open delta capacity");
// every part, every load setting: no broken drawings, no clipped waves
const part = (P, c, tag) => { for (const p of P) { for (const t of [0, 1, 4, 9, 12.4]) ok(!/NaN|undefined/.test(p.m(t, c)), `${tag} ${p.id}: drawing`); ok(!/NaN|undefined/.test(JSON.stringify(p.nums(c))), `${tag} ${p.id}: numbers`); for (const q of [p.v(c), p.i(c)]) for (const g of q.t) { let m = 0; for (let a = 0; a < 12.6; a += .05) m = Math.max(m, Math.abs(g.f(a))); ok(m <= q.max, `${tag} ${p.id}: "${g.n}" reaches ${m.toFixed(1)}, graph stops at ${q.max}`); } } };
for (const f of [true, false]) for (let b = 0; b < 32; b++) { S.fuse = f; Object.keys(S.loads).forEach((k, i) => S.loads[k] = !!(b >> i & 1)); part(PARTS, calc(), "house"); }
const ks = Object.keys(Q.on); for (let b = 0; b < 1 << ks.length; b++) { ks.forEach((k, i) => Q.on[k] = !!(b >> i & 1)); part(CPARTS, ccalc(), "commercial"); ok(ccalc().load <= 100, "pad-mount overloaded with " + ks.filter((k) => Q.on[k])); }
// switchboard: random failures and random operators
const { mkBoard, trace, tryBreaker, stepBoard, stopGen, XFA, GENA } = lib; let bd = mkBoard();
const run = (s) => { for (let i = 0; i < s * 20; i++) { stepBoard(bd, .05); const t = trace(bd); if (t.clash) return ok(false, "two sources joined in automatic"); if (t.load.u1 > XFA || t.load.u2 > XFA || t.load.gen > GENA) return ok(false, "source overloaded in automatic"); } };
for (let i = 0; i < 2000 && !bad; i++) { if (Math.random() < .4) bd.u1 = !bd.u1; if (Math.random() < .4) bd.u2 = !bd.u2; run(Math.random() * 12); } bd.u1 = bd.u2 = true; run(40);
ok(bd.br.m1 && bd.br.m2 && !bd.br.t1 && !bd.br.t2 && !bd.br.g && bd.gen === "off", "board returns to normal");
bd = mkBoard(); bd.auto = false; for (let i = 0; i < 20000; i++) { const k = Object.keys(bd.br); if (Math.random() < .05) bd.gen === "run" ? stopGen(bd) : bd.gen = "run"; const was = trace(bd).clash; tryBreaker(bd, k[Math.random() * k.length | 0]); if (!was && trace(bd).clash) { ok(false, "manual interlock let two sources join"); break; } }
// magnetics: the model against worked examples, then every part with every slider at both ends
const { MG, MP1, MP2, MP3, DEEP } = lib, broken = /NaN|undefined|Infinity/; magTests(MG, near, ok);
const PAGES = { magnetics: [MP1, pA], design: [MP2, pB], highfreq: [MP3, pC] };
const inside = (g, tag) => { if (!g.xy) return; let lo = 1e99, hi = -1e99; for (const c of g.c) for (let i = 0; i <= 200; i++) { const x = g.x.log ? g.x.min * (g.x.max / g.x.min) ** (i / 200) : g.x.min + (g.x.max - g.x.min) * i / 200, y = c.p ? c.p.length ? c.p[Math.min(i, c.p.length - 1)][1] : null : c.f ? c.f(x) : null; if (y === null) continue; if (!isFinite(y)) return ok(false, `${tag}: "${c.n}" breaks at ${x}`); lo = Math.min(lo, y); hi = Math.max(hi, y); } ok(g.clip || (hi <= g.y.max * 1.001 && lo >= g.y.min - Math.abs(g.y.min) * .001 - 1e-12), `${tag}: "${g.title}" runs ${lo} to ${hi}, axis ${g.y.min} to ${g.y.max}`); };
for (const [page, [P, pins]] of Object.entries(PAGES)) { ok(Object.keys(pins).length === P.length, `${page}: ${P.length} parts but ${Object.keys(pins).length} pins`); for (const p of P) { ok(pins[p.id], `${page} ${p.id}: no pin in the scene`); ok(!broken.test(JSON.stringify(p.ex.r())), `${p.id}: worked example`);
  const s = Object.fromEntries(p.ctl.map((c) => [c.k, c.v])), sets = [s]; for (const c of p.ctl) for (const v of c.o ? c.o.map((o) => o[0]) : [c.min, c.max]) sets.push({ ...s, [c.k]: v });
  for (const q of sets) { const tag = `${page} ${p.id} ${JSON.stringify(q)}`; for (const t of [0, .4, 1.3, 2.9, 4.4, 9]) ok(!broken.test(p.m(t, q)), `${tag}: drawing`); ok(!broken.test(JSON.stringify(p.nums(q))), `${tag}: numbers`); for (const g of [p.g1, p.g2]) if (g) inside(g({ ...q }), tag); } } }
// isometric figures: every part has one, and it draws at every slider end and every moment
const { FIGS, figBuild } = lib; for (const [page, [P]] of Object.entries(PAGES)) for (const p of P) { const f = FIGS[p.id]; if (!f) { ok(false, `${page} ${p.id}: no figure in figs*.js`); continue; } let sets = [{}]; for (const c of p.ctl) sets = sets.flatMap((q) => (c.o ? c.o.map((o) => o[0]) : [c.min, c.v, c.max]).map((v) => ({ ...q, [c.k]: v })));
  for (const s of sets) { const g = figBuild(f, s), tag = `figure ${p.id} ${JSON.stringify(s)}`; ok(!broken.test(g.svg), `${tag}: still parts`); for (const t of [0, 1.3, 2.9, 4.7, 11]) { ok(g.live.every((fn) => !broken.test(fn(t))), `${tag}: moving parts at ${t}`); ok(!broken.test(f.r(s, t)), `${tag}: readout`); } } }
// electrical machines, and every link between its chapters and the other pages
const CH = ["energy", "transformers", "srm", "dc", "windings", "induction", "synchronous", "brushless"], LISTS = { system: PARTS, commercial: CPARTS, connections: [], switchboard: [], magnetics: MP1, design: MP2, highfreq: MP3, yard: YARD, machines: CH.map((id) => ({ id })) };
const known = (h) => { const [pg, id] = h.split("-"); return !!LISTS[pg] && (!id || LISTS[pg].some((p) => p.id === id)); }, { COURSE } = emTests(new Function(isoScript() + ";return ISO")(), near, ok, known); ok(COURSE.map((c) => c.id).join() === CH.join(), "chapter names");
// deeper notes: each belongs to a real part and links to a real part
const owners = { house: PARTS, shop: CPARTS, conn: CONN, board: [{ id: "bus" }] }; for (const k in DEEP) for (const id in DEEP[k]) { const d = DEEP[k][id], [pg, to] = d.to[0].split("-"); ok(owners[k].some((p) => p.id === id), `deeper ${k}.${id}: no such part`); ok(PAGES[pg]?.[0].some((p) => p.id === to), `deeper ${k}.${id}: link to ${d.to[0]} goes nowhere`); if (d.more) ok(known(d.more[0]), `deeper ${k}.${id}: link to ${d.more[0]} goes nowhere`); ok(!broken.test(typeof d.p === "function" ? d.p(k === "house" ? calc() : k === "shop" ? ccalc() : null) : d.p), `deeper ${k}.${id}: text`); }
// substation page: pins and close-ups stay on their picture, and every item is explained and links somewhere real
for (const p of [...YARD, ...YPHOTO]) { const nm = "yard " + (p.id || p.n), [x, y] = p.at, [cx, cy, w] = p.box, h = w * 9 / 16; ok(x > 0 && x < 2000 && y > 0 && y < 1125, nm + ": pin off the picture"); ok(Math.abs(x - cx) < w / 2 && Math.abs(y - cy) < h / 2, nm + ": pin outside its close-up"); }
for (const p of YARD) { ok(p.sum && p.how.length > 2 && p.nums.length === 3, `yard ${p.id}: text missing`); ok(p.pic || p.draw || PARTS.some((q) => q.id === p.mech), `yard ${p.id}: no second view`); if (p.pic) ok(p.pic[1] >= 0 && p.pic[2] >= 0 && p.pic[1] + p.pic[3] <= 2000 && p.pic[2] + p.pic[4] <= 1125, `yard ${p.id}: view off the picture`); if (p.more) ok(known(p.more[0]), `yard ${p.id}: link goes nowhere`); if (p.draw) for (let t = 0; t < 13; t += .5) ok(!/NaN|undefined/.test(p.draw(t)), `yard ${p.id}: drawing`); }
for (const id in YARDOF) ok(PARTS.some((p) => p.id === id) && /viewBox="[\d. ]+"/.test(partPic(id)), `picture for part ${id}`);
for (const [q, o, a, why] of YQUIZ) ok(o.length === 4 && o[a] && why, "yard quiz: " + q);
console.log(bad ? `${bad} of ${n} checks failed` : `all ${n} checks passed`); process.exit(bad ? 1 : 0);
