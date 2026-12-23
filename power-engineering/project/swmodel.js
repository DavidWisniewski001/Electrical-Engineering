/* Main - tie - gen - tie - main. Two 1,000 kVA utility transformers and a 600 kW generator, 480Y/277 V. */
const FD = { f1: { n: "Panelboards", std: "UL 67", a: 380, br: 800, bus: "A" }, f2: { n: "Motor control", std: "UL 845", a: 220, br: 400, bus: "A" }, f3: { n: "Control panel", std: "UL 508A", a: 160, br: 400, bus: "A" }, f4: { n: "Cooling", std: "HVAC", a: 150, br: 250, bus: "B" }, f5: { n: "Transformer", std: "480 to 208Y/120 V", a: 120, br: 250, bus: "B" } };
const XFA = 1000e3 / (R3 * 480), GENA = 600e3 / .9 / (R3 * 480), SHED = ["f4", "f3"];
const mkBoard = () => ({ u1: true, u2: true, gen: "off", gt: 0, auto: true, br: { m1: true, m2: true, t1: false, t2: false, g: false, f1: true, f2: true, f3: true, f4: true, f5: true }, wait: 0, gap: 0, goal: "", log: [], clock: 0, shed: false });
/* which sources reach which bus */
function trace(b) {
  const k = b.br, link = { A: ["A"], G: ["G"], B: ["B"] }, join = (p, q) => { const s = [...new Set([...link[p], ...link[q]])]; s.forEach((x) => link[x] = s); };
  if (k.t1) join("A", "G"); if (k.t2) join("G", "B");
  const src = { A: [], G: [], B: [] }; for (const x in link) { if (link[x].includes("A") && k.m1 && b.u1) src[x].push("u1"); if (link[x].includes("B") && k.m2 && b.u2) src[x].push("u2"); if (link[x].includes("G") && k.g && b.gen === "run") src[x].push("gen"); }
  const load = { u1: 0, u2: 0, gen: 0 }; for (const f in FD) { const s = src[FD[f].bus][0]; if (k[f] && s) load[s] += FD[f].a; }
  return { src, live: { A: !!src.A.length, G: !!src.G.length, B: !!src.B.length }, load, clash: Object.values(src).some((s) => s.length > 1) };
}
const BN = { m1: "Main 1", m2: "Main 2", t1: "Tie 1", t2: "Tie 2", g: "Generator breaker", f1: "Feeder 1", f2: "Feeder 2", f3: "Feeder 3", f4: "Feeder 4", f5: "Feeder 5" };
const say = (b, t, warn) => { b.log.unshift({ t: b.clock, s: t, warn }); b.log.length = Math.min(b.log.length, 7); };
/* the interlock: refuse any closing that would tie two live sources together, or back-feed a utility that is off */
function tryBreaker(b, id) {
  if (b.br[id]) { b.br[id] = false; say(b, BN[id] + " opened"); return true; }
  if (id === "g" && b.gen !== "run") { say(b, "Blocked: the generator isn’t running at full speed yet", true); return false; }
  const t = { ...b, br: { ...b.br, [id]: true } }, r = trace(t), dead = !b.u1 && t.br.m1 && r.live.A || !b.u2 && t.br.m2 && r.live.B;
  if (r.clash) { say(b, `Blocked: closing ${BN[id]} would connect two sources that are not in step`, true); return false; }
  if (dead) { say(b, `Blocked: closing ${BN[id]} would send power back into a dead utility line`, true); return false; }
  b.br[id] = true; say(b, BN[id] + " closed"); return true;
}
const GOALS = { both: { m1: 1, m2: 1, t1: 0, t2: 0, g: 0 }, one: { m1: 1, m2: 0, t1: 1, t2: 1, g: 0 }, two: { m1: 0, m2: 1, t1: 1, t2: 1, g: 0 }, gen: { m1: 0, m2: 0, t1: 1, t2: 1, g: 1 } };
function stepBoard(b, dt) {
  b.clock += dt; const none = !b.u1 && !b.u2;
  if (b.auto && none && b.gen === "off") { b.gen = "start"; b.gt = 8; say(b, "Both utilities lost. Generator starting"); }
  if (b.gen === "start" && (b.gt -= dt) <= 0) { b.gen = "run"; say(b, "Generator at full speed and voltage"); }
  if (b.auto && b.gen === "run" && !none && !b.br.g) { if (b.gt <= 0) b.gt = 10; b.gt -= dt; if (b.gt <= 0) { b.gen = "off"; say(b, "Generator cooled down and stopped"); } } else if (b.gen === "run") b.gt = 0;
  if (!b.auto) return;
  const want = b.u1 && b.u2 ? "both" : b.u1 ? "one" : b.u2 ? "two" : "gen", g = GOALS[want], ids = ["m1", "m2", "g", "t1", "t2"];
  if (want !== b.goal) { const back = want === "both" || (b.goal === "gen"); if (b.goal) say(b, want === "gen" ? "No utility left: waiting for the generator" : back ? "Utility is back. Checking that it stays steady" : (want === "one" ? "Utility 2" : "Utility 1") + " lost. Waiting to be sure"); b.wait = b.goal ? (back ? 4 : 2) : 0; b.goal = want; }
  if ((b.wait -= dt) > 0) return;
  const opens = ids.filter((i) => b.br[i] && !g[i]);
  if (opens.length) { opens.forEach((i) => { b.br[i] = false; say(b, BN[i] + " opened"); }); b.gap = 1; return; }     // break before make
  if ((b.gap -= dt) > 0) return;
  if (want === "gen" && b.gen !== "run") return;
  if (want === "gen" && !b.shed) { SHED.forEach((f) => b.br[f] = false); b.shed = true; say(b, "Cooling and the control panel shed, to fit the generator"); b.gap = .7; return; }
  const c = ids.find((i) => g[i] && !b.br[i]); if (c) { tryBreaker(b, c); b.gap = .7; return; }
  if (want !== "gen" && b.shed) { SHED.forEach((f) => b.br[f] = true); b.shed = false; say(b, "Shed loads restored"); }
}
const stopGen = (b) => { b.br.g = false; b.gen = "off"; say(b, "Generator stopped"); };
