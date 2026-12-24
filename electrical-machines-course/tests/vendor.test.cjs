// The practice vendor: answers fit the design, and the drawn slot matches the design model.
process.chdir(__dirname + "/.."); const fs = require("fs");
global.matchMedia = () => ({ matches: false }); global.localStorage = { getItem: () => null, setItem() {} }; global.window = {};
const { DM, A, B } = new Function("module", "document", ["i18n.js", "model.js", "design-model.js", "design-buy.js", "design-app.js"].map((f) => fs.readFileSync(f, "utf8")).join("\n") + ";return{DM,A:DesignApp._,B:DesignBuy}")({ exports: {} }, undefined);
let bad = 0; const yes = (n, v) => { if (!v) bad++; console.log(v ? "ok  " : "FAIL", n); };
const cage = { ...A.JOBS[0].d, p: 2, D: 138, L: 155, Do: 215, q: 3, bt: 6.3, hs: 19.5, y: 8, zc: 34, dw: 1.45, g: 0.35, Nr: 28, bb: 4.6, hb: 18 };
const stock = { ...A.JOBS[4].d, L: 60, zc: 8, dw: 1.25, g: 0.8, hM: 3, arc: 0.71, grade: "ndfeb" };
for (const [n, d] of [["cage", cage], ["stock", stock]]) {
  const o = DM.analyse(d), drawn = (B.area(B.statorOutline(d, o.S)) - Math.PI * d.D ** 2 / 4) / o.S, model = o.area + DM.OPEN * DM.LIP + (DM.OPEN + o.w0) / 2 * DM.WEDGE;
  yes(n + ": drawn slot area matches the design model within 1%", Math.abs(drawn / model - 1) < 0.01);
  const ord = B.defaults(); yes(n + ": starts unanswered", !B.complete(d, o, ord));
  for (const q of B.answers(d, o, ord)) { const good = q.opts.filter((x) => x[2]); yes(`${n}: "${q.k}" has a good answer`, good.length > 0); ord.a[q.k] = good[0][0]; yes(`${n}: "${q.k}" texts are complete`, q.opts.every((x) => x[1] && x[3] && !/undefined|NaN|Infinity/.test(x.join()))); }
  yes(n + ": good answers complete it", B.complete(d, o, ord)); yes(n + ": request sheet has no gaps", !/undefined|NaN/.test(JSON.stringify(B.sheet(d, o, ord))));
  ord.a.turns = d.zc; yes(n + ": wrong turns are caught", !B.complete(d, o, ord));
}
yes("stock job can be met", A.results(4, stock, DM.analyse(stock)).every((r) => r.ok)); process.exit(bad ? 1 : 0);
