/* Transformer connections. Each can is wired from its terminals to named bars; every voltage below is solved from that wiring. */
const cx = (m, deg) => [m * Math.cos(deg * Math.PI / 180), m * Math.sin(deg * Math.PI / 180)], cSub = (a, b) => [a[0] - b[0], a[1] - b[1]], cAdd = (a, b) => [a[0] + b[0], a[1] + b[1]], cMul = (a, s) => [a[0] * s, a[1] * s], cAbs = (a) => Math.hypot(a[0], a[1]), cArg = (a) => Math.atan2(a[1], a[0]) * 180 / Math.PI;
const PRI = { A: cx(7200, 0), B: cx(7200, -120), C: cx(7200, 120), N: [0, 0] };
/* units: [H1, H2, X1, X3, X2 (centre tap)], w = winding voltage X1 to X3, gnd = grounded bar */
const CONN = [
{ id: "sp", name: "Single-phase, 120/240 V", tag: "One can, split in the middle", w: 240, gnd: "n", units: [["A", "N", "a", "b", "n"]], cap: 25, bars: { a: "L1", b: "L2" },
  sum: "One transformer on one phase. The middle of its secondary is grounded, which gives a home two 120 V legs.",
  why: ["Used for almost every house in the US, on a pole or a pad.", "L1 and L2 are the two ends of one winding, so they are opposite, not 120° apart.", "120 V loads go from a leg to neutral. Dryers and car chargers go across both legs.", "Three-phase motors can't run from it directly."] },
{ id: "yy", name: "Wye to wye, grounded", tag: "The usual three-phase pad-mount", w: 277.128, gnd: "n", units: [["A", "N", "a", "n"], ["B", "N", "b", "n"], ["C", "N", "c", "n"]], cap: 75,
  sum: "Every winding sits between a phase and neutral, on both sides. The output lines up exactly with the input.",
  why: ["The common choice for US pad-mounts, giving 480Y/277 V or 208Y/120 V.", "Each winding sees only phase-to-neutral voltage, so insulation is simpler and switching an underground cable causes less overvoltage trouble.", "No delta means nothing stops third-harmonic current or ground-fault current passing between the two sides.", "Both neutrals must be solidly grounded. Pad-mounts usually have a five-legged core, so stray flux doesn't heat the tank."] },
{ id: "dy", name: "Delta to wye", tag: "The usual transformer inside buildings", w: 277.128, gnd: "n", units: [["A", "C", "a", "n"], ["B", "A", "b", "n"], ["C", "B", "c", "n"]], cap: 75,
  sum: "The primary is wired phase to phase, and the secondary makes a brand-new neutral that can be grounded on its own.",
  why: ["The standard for dry-type transformers in buildings (480 V to 208Y/120 V) and for many substations.", "Each output winding copies a phase-to-phase voltage, so the output lags the input by 30°. Never parallel it with a wye–wye unit.", "Third-harmonic current from electronics circulates in the delta instead of flowing back up the supply.", "A ground fault on the output looks like a phase-to-phase load to the input, so the utility's ground relays don't see it."] },
{ id: "yd", name: "Wye to delta", tag: "Three-wire power, no neutral", w: 480, gnd: null, units: [["A", "N", "a", "b"], ["B", "N", "b", "c"], ["C", "N", "c", "a"]], cap: 75, float: true, bars: { N: "star" },
  sum: "Phase-to-neutral windings feed a closed triangle. There is no neutral on the output.",
  why: ["Found on older industrial services, and used to step transmission voltage down.", "The output is shifted 30° from the input.", "The primary star point is normally left floating. Ground it and the bank feeds current into every ground fault on the utility's line, and can burn out.", "With no neutral it can't serve 120 V or 277 V loads."] },
{ id: "dd", name: "Delta to delta", tag: "Keeps running with one can gone", w: 480, gnd: null, units: [["A", "B", "a", "b"], ["B", "C", "b", "c"], ["C", "A", "c", "a"]], cap: 75,
  sum: "Triangles on both sides. No phase shift, and no neutral.",
  why: ["Common in older factories, where staying on line mattered most.", "Lose one transformer and the other two still make three-phase power. That is the open delta.", "Ungrounded: a first ground fault doesn't trip anything. It just pushes the other two phases up to full line voltage to ground.", "It needs ground detectors, and breakers with a straight 480 V rating, not a slash 480Y/277 V one."] },
{ id: "cg", name: "Corner-grounded delta", tag: "One phase tied to earth on purpose", w: 480, gnd: "b", units: [["A", "B", "a", "b"], ["B", "C", "b", "c"], ["C", "A", "c", "a"]], cap: 75,
  sum: "The same delta with one corner grounded, so faults trip and nothing floats.",
  why: ["A cheap way to give an ungrounded delta a fixed reference to earth.", "The grounded phase reads 0 V to ground. The other two read the full 480 V.", "The grounded phase is still a current-carrying conductor. It is marked white or gray and is not a neutral for 277 V loads.", "Slash-rated breakers (480Y/277 V) are not allowed here. Each pole may have to clear 480 V to ground."] },
{ id: "hl", name: "High-leg delta, 120/240 V", tag: "Three-phase and 120 V from one bank", w: 240, gnd: "n", units: [["A", "B", "a", "b"], ["B", "C", "b", "c"], ["C", "A", "c", "a", "n"]], cap: 75,
  sum: "A 240 V delta with one winding tapped at its middle. Two phases give 120 V. The third gives 208 V.",
  why: ["Found on small shops with one or two three-phase motors and mostly 120 V loads.", "The high leg is √3 × 120 = 208 V from neutral. Put a 120 V load on it and you destroy the load.", "US rules call for the high leg to be marked orange and, in panels, usually to be phase B.", "The tapped can carries the 120 V loads as well, so it is often larger than the others."] },
{ id: "od", name: "Open delta", tag: "Two cans doing the work of three", w: 480, gnd: null, units: [["A", "B", "a", "b"], ["B", "C", "b", "c"]], cap: 25 * Math.sqrt(3),
  sum: "Take one can out of a delta. The gap still has the right voltage across it, because the other two add up to it.",
  why: ["Used as an emergency fix, or where load will grow and a third can will come later.", "Two 25 kVA cans give 43.3 kVA, not 50. That is 57.7% of the full three-can bank.", "The cans run at different power factors, so voltages drift apart under heavy load.", "Potential transformers for metering are often wired this way, because two are cheaper than three."] },
{ id: "oo", name: "Open wye to open delta", tag: "Three-phase from two phases and neutral", w: 240, gnd: "n", units: [["A", "N", "a", "c", "n"], ["B", "N", "b", "a"]], cap: 25 * Math.sqrt(3),
  sum: "Two cans, fed from only two phases and the neutral, still make three-phase 240 V with 120 V taps.",
  why: ["A rural favorite: a small shop at the end of a line that has only two phases.", "The missing third side of the triangle is made by adding the other two.", "It has a high leg too, 208 V to neutral on phase b.", "The primary neutral carries as much current as the phases, so this suits small loads only."] }
];
function solveConn(c) {
  const V = {}, w = c.units.map((u) => { const h = cSub(PRI[u[0]], PRI[u[1]]); return cMul(h, c.w / cAbs(h)); });
  V[c.units[0][3]] = [0, 0];                                    // start anywhere, then walk the windings
  for (let pass = 0; pass < 4; pass++) c.units.forEach((u, i) => { const [, , p, q, m] = u; if (V[q] && !V[p]) V[p] = cAdd(V[q], w[i]); if (V[p] && !V[q]) V[q] = cSub(V[p], w[i]); if (m && V[p] && V[q]) V[m] = cMul(cAdd(V[p], V[q]), .5); });
  const ph = ["a", "b", "c"].filter((x) => V[x]), z = c.gnd ? V[c.gnd] : cMul(ph.reduce((s, x) => cAdd(s, V[x]), [0, 0]), 1 / ph.length);
  for (const x in V) V[x] = cSub(V[x], z);
  const ctr = cMul(ph.reduce((s, x) => cAdd(s, V[x]), [0, 0]), 1 / ph.length), norm = (d) => ((d + 540) % 360) - 180;
  return { V, w, ph, ll: ph.length > 2 ? [["a", "b"], ["b", "c"], ["c", "a"]].map(([p, q]) => [p + q, cAbs(cSub(V[p], V[q]))]) : [["ab", cAbs(cSub(V.a, V.b))]], lg: ph.map((x) => [x, cAbs(V[x])]), shift: ph.length > 2 ? norm(cArg(cSub(V.a, ctr))) : null };
}
