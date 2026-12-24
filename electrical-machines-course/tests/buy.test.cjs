// Checks the buying step: drawings, quote pack and texts. Run: node tests/buy.test.cjs
process.chdir(__dirname + "/.."); const fs = require("fs");
global.matchMedia = () => ({ matches: false }); global.localStorage = { getItem: () => null, setItem() {} }; global.window = {};
const { DM, A, B } = new Function("module", "document", ["model.js", "design-model.js", "design-buy.js", "design-app.js"].map((f) => fs.readFileSync(f, "utf8")).join("\n") + ";return{DM,A:DesignApp._,B:DesignBuy}")({ exports: {} }, {});
let bad = 0; const yes = (n, v) => { if (!v) bad++; console.log(v ? "ok  " : "FAIL", n); };
const cage = { ...A.JOBS[0].d, p: 2, D: 138, L: 155, Do: 215, q: 3, bt: 6.3, hs: 19.5, y: 8, zc: 34, dw: 1.45, g: 0.35, Nr: 28, bb: 4.6, hb: 18 };
const stock = { ...A.JOBS[4].d, L: 60, zc: 8, dw: 1.25, g: 0.8, hM: 3, arc: 0.71, grade: "ndfeb" };
for (const [n, d] of [["cage", cage], ["stock", stock]]) {
  const o = DM.analyse(d), w = { ...B.defaults(d), name: "A" }, drawn = (B.area(B.statorOutline(d, o.S)) - Math.PI * d.D ** 2 / 4) / o.S, model = o.area + DM.OPEN * DM.LIP + (DM.OPEN + o.w0) / 2 * DM.WEDGE;
  yes(n + ": drawn slot area matches the design model within 1%", Math.abs(drawn / model - 1) < 0.01);
  yes(n + ": tooth sides are parallel and " + d.bt + " mm apart", (() => { const p = B.statorOutline(d, o.S), off = (q) => Math.abs(q[0] * Math.sin(Math.PI / o.S) - q[1] * Math.cos(Math.PI / o.S)); return Math.abs(off(p[4]) - d.bt / 2) < 1e-6 && Math.abs(off(p[5]) - d.bt / 2) < 1e-6; })());
  const z = Buffer.from(B.pack(d, o, w, w)), end = z.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6])); yes(n + ": zip holds five files", z.readUInt16LE(end + 10) === 5);
  yes(n + ": DXF files are plain ASCII", B.drawings(d, o, w).every(([, t]) => /^[\x00-\x7f]*$/.test(t) && !/NaN/.test(t)));
  yes(n + ": texts have no gaps", !/undefined|NaN|Infinity/.test(JSON.stringify([B.email(d, o, w), B.parts(d, o, w)])));
}
const o = DM.analyse(stock), w = B.defaults(stock); yes("stock job can be met", A.results(4, stock, o).every((r) => r.ok)); yes("stock job starts unsolved", !A.results(4, A.JOBS[4].d, DM.analyse(A.JOBS[4].d)).every((r) => r.ok));
yes("unconfirmed slot is flagged on the drawing and in the email", /ESTIMATE/.test(B.drawings(stock, o, w)[0][1]) && /send the drawing for tooling item 75/.test(B.email(stock, o, w).body));
yes("every stock core suits a three-phase winding", B.STOCK.length === 5 && B.STOCK.every((t) => t.S % 6 === 0)); process.exit(bad ? 1 : 0);
