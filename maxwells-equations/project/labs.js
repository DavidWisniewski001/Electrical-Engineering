// ---------- Lessons. Words, sliders, outputs, plots and tasks for each machine. ----------
const PRE = [[1e12, "T"], [1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "\u00b5"], [1e-9, "n"], [1e-12, "p"], [1e-15, "f"], [1e-18, "a"]];
const sig = (v, n = 3) => { if (!isFinite(v)) return "\u221e"; const s = Number(v.toPrecision(n)); return (Math.abs(s) >= 1e5 || (s && Math.abs(s) < 1e-4) ? s.toExponential(n - 1) : String(s)).replace("-", "\u2212"); };
const si = (v, unit = "", n = 3) => {
  if (!isFinite(v)) return "\u221e";
  if (Math.abs(v) < 1e-21) return "0 " + unit;
  const m = Math.abs(Number(v.toPrecision(n))), p = PRE.find(([k]) => m >= k * 0.99999) || PRE[PRE.length - 1];
  return (sig(v / p[0], n) + "\u202f" + p[1] + unit).trim();
};
const cm = (v) => sig(v * 100) + "\u202fcm", mm = (v) => sig(v * 1000) + "\u202fmm";
const near = (a, b, tol = 0.03) => Math.abs(a - b) <= tol * Math.abs(b);
// For formulas: numbers wear the colour of what they measure.
const tE = (t) => `\\E{\\text{${t}}}`, tB = (t) => `\\B{\\text{${t}}}`, tS = (t) => `\\S{\\text{${t}}}`, tx = (t) => `\\text{${t}}`;

const LABS = [
{
  id: "gauss", rig: "gauss", nav: "Gauss, electric", title: "Gauss\u2019 law for the electric field",
  eq: "\\oint_S \\E{\\v{E}} \\cdot d\\v{S} = \\frac{\\S{Q_{\\text{enc}}}}{\\epsilon_0}", dif: "\\nabla \\cdot \\E{\\v{E}} = \\frac{\\S{\\rho}}{\\epsilon_0}",
  plain: "Electric field lines start on positive charge and end on negative charge. Count the field leaving any closed surface and you know the charge inside it.",
  src: "3.1", ask: "A charge Q is spread evenly through a ball of radius a. Use symmetry and Gauss\u2019 law to find the electric field and the potential, inside the ball and outside it.",
  vars: [
    { id: "Q", sym: "Q", name: "Charge on the ball", min: -10e-9, max: 10e-9, step: 0.5e-9, init: 5e-9, show: (v) => si(v, "C") },
    { id: "a", sym: "a", name: "Radius of the ball", min: 0.02, max: 0.1, step: 0.001, init: 0.06, show: cm },
    { id: "r", sym: "r", name: "Radius of the dome", min: 0.01, max: 0.17, step: 0.001, init: 0.11, show: cm },
  ],
  outs: [
    { name: "Charge inside the dome", tone: "S", f: gauss.enclosed, unit: "C" },
    { name: "Flux through the full sphere", tone: "E", f: gauss.flux, unit: "V\u00b7m" },
    { name: "Field at the probe, E", tone: "E", f: gauss.E, unit: "V/m" },
    { name: "Potential at the probe", tone: "K", f: gauss.V, unit: "V" },
  ],
  note: (s) => s.r < s.a ? "The dome is inside the ball, so it holds only part of the charge." : "The dome is outside the ball, so it holds all of the charge. The ball now acts like a point charge at its center.",
  plots: [
    { title: "Field against distance from the center", x: { id: "r", min: 0.002, max: 0.17, label: "r (cm)", k: 100 }, unit: "V/m", curves: [{ tone: "E", f: (s, r) => gauss.E({ ...s, r }) }], band: (s) => [0.002, s.a, "inside the ball"], drag: "r" },
    { title: "Potential against distance", x: { id: "r", min: 0.002, max: 0.17, label: "r (cm)", k: 100 }, unit: "V", curves: [{ tone: "K", f: (s, r) => gauss.V({ ...s, r }) }], band: (s) => [0.002, s.a, "inside the ball"], drag: "r", zero: true },
  ],
  steps: [
    { h: "Pick a surface that matches the symmetry", p: "The ball looks the same from every direction, so the field must point straight out and depend only on r. On a sphere centered on the ball the field is the same size everywhere and meets the surface head-on. The flux is then just field times area.", eq: () => "\\oint \\E{\\v{E}}\\cdot d\\v{S} = \\E{E}(r)\\, 4\\pi r^2" },
    { h: "Count the charge inside", p: "Outside the ball the sphere holds all of Q. Inside, it holds the share of the volume it covers, which is the cube of r over a.", eq: (s) => s.r < s.a ? `\\S{Q_{\\text{enc}}} = \\S{Q}\\,\\frac{r^3}{a^3} = ${tS(si(gauss.enclosed(s), "C"))}` : `\\S{Q_{\\text{enc}}} = \\S{Q} = ${tS(si(s.Q, "C"))}` },
    { h: "Solve for the field", p: "Divide the flux by the area. Inside, the field grows in step with r. Outside, it falls as one over r squared. The two answers agree at the surface.", eq: (s) => s.r < s.a ? `\\E{E} = \\frac{\\S{Q}\\, r}{4\\pi\\epsilon_0 a^3} = ${tE(si(gauss.E(s), "V/m"))}` : `\\E{E} = \\frac{\\S{Q}}{4\\pi\\epsilon_0 r^2} = ${tE(si(gauss.E(s), "V/m"))}` },
    { h: "Integrate to get the potential", p: "Add up the field from far away down to r, with zero potential at infinity. Inside the ball the curve flattens, because there is less and less charge pushing outward.", eq: (s) => s.r < s.a ? `\\phi = \\frac{\\S{Q}\\,(3a^2 - r^2)}{8\\pi\\epsilon_0 a^3} = ${tx(si(gauss.V(s), "V"))}` : `\\phi = \\frac{\\S{Q}}{4\\pi\\epsilon_0 r} = ${tx(si(gauss.V(s), "V"))}` },
  ],
  tasks: [
    { t: "Shrink the dome until it holds one eighth of the charge.", ok: (s) => s.Q !== 0 && near(gauss.enclosed(s) / s.Q, 0.125, 0.06), why: "That happens at half the ball\u2019s radius, since one half cubed is one eighth." },
    { t: "Put the probe where the field is strongest.", ok: (s) => s.Q !== 0 && Math.abs(s.r - s.a) < 0.0012, why: "The peak is at the surface. Inside there is less charge, outside there is more distance." },
    { t: "Keep the dome outside and change a. Find a reading that changes.", ok: (s, u) => u.last === "a" && s.r > s.a && u.moved, why: "None of them does. From outside, only the total charge matters, not how tightly it is packed." },
  ],
},
{
  id: "no-monopoles", rig: "coils", nav: "Gauss, magnetic", title: "Gauss\u2019 law for the magnetic field",
  eq: "\\oint_S \\B{\\v{B}} \\cdot d\\v{S} = 0", dif: "\\nabla \\cdot \\B{\\v{B}} = 0",
  plain: "Magnetic field lines never start or stop. Whatever enters a closed surface has to leave it, however strong the field is and wherever you put the surface.",
  src: "3.17 and 3.18", ask: "Two identical single-turn coils of radius a carry the same current and sit a distance d apart on one axis. Find the field along the axis, and show that it is most even near the middle when d equals a.",
  vars: [
    { id: "I", sym: "I", name: "Current in each coil", min: -50, max: 50, step: 1, init: 30, show: (v) => si(v, "A") },
    { id: "a", sym: "a", name: "Radius of the coils", min: 0.06, max: 0.15, step: 0.001, init: 0.1, show: cm },
    { id: "d", sym: "d", name: "Distance between the coils", min: 0.05, max: 0.3, step: 0.001, init: 0.13, show: cm },
    { id: "x", sym: "x", name: "Position of the drum", min: -0.2, max: 0.2, step: 0.001, init: 0.06, show: cm, lin: true },
  ],
  outs: [
    { name: "Flux in or out, left end", tone: "B", f: coils.capL, unit: "Wb" },
    { name: "Flux in or out, right end", tone: "B", f: coils.capR, unit: "Wb" },
    { name: "Flux through the curved wall", tone: "B", f: coils.side, unit: "Wb" },
    { name: "Total out of the drum", tone: "B", strong: true, f: (s) => { const t = coils.capL(s) + coils.capR(s) + coils.side(s); return Math.abs(t) < 1e-6 * Math.abs(coils.capL(s)) ? 0 : t; }, unit: "Wb" },
    { name: "Field at the drum, B", tone: "B", f: coils.B, unit: "T" },
    { name: "Unevenness near the middle", tone: "K", f: coils.ripple, unit: "%", plain: true },
  ],
  note: (s) => {
    if (!s.I) return "No current, no field, and the flux is zero everywhere.";
    const side = coils.side(s), big = Math.abs(coils.capL(s));
    if (Math.abs(side) < 0.01 * big) return "The field is even here. Nearly all the flux that enters one end leaves by the other.";
    return side > 0 ? "The field lines are spreading. Some of what enters an end leaks out through the curved wall." : "The field lines are bunching together, so extra flux comes in through the curved wall.";
  },
  plots: [
    { title: "Field along the axis, with each coil on its own", x: { id: "x", min: -0.25, max: 0.25, label: "x (cm)", k: 100 }, unit: "T", curves: [{ tone: "K", thin: true, f: (s, x) => coils.axis(s, x)[0] }, { tone: "K", thin: true, f: (s, x) => coils.axis(s, x)[1] }, { tone: "B", f: (s, x) => coils.B({ ...s, x }) }], drag: "x", zero: true, marks: (s) => [[-s.d / 2, "coil"], [s.d / 2, "coil"]] },
    { bars: true, title: "Flux out of each face of the drum", list: (s) => [["Left end", coils.capL(s)], ["Right end", coils.capR(s)], ["Curved wall", coils.side(s)], ["Total", coils.capL(s) + coils.capR(s) + coils.side(s)]], unit: "Wb" },
  ],
  steps: [
    { h: "Start with one coil", p: "Every short piece of a loop is the same distance from a point on its axis. The sideways parts of the field cancel round the loop, which leaves only the part along the axis.", eq: () => "\\B{B_x} = \\frac{\\mu_0 \\S{I}}{2}\\,\\frac{a^2}{(a^2 + x^2)^{3/2}}" },
    { h: "Add the second coil", p: "Fields add. Shift one coil by half of d to the left and the other to the right, then sum the two.", eq: (s) => `\\B{B}(x) = \\B{B_1}(x + \\frac{d}{2}) + \\B{B_1}(x - \\frac{d}{2}) = ${tB(si(coils.B(s), "T"))}` },
    { h: "Flatten the middle", p: "By symmetry the slope is zero at the midpoint. The curvature there is proportional to d squared minus a squared, so it vanishes when the spacing equals the radius. This pair is called a Helmholtz coil.", eq: (s) => `d = a \\;\\Rightarrow\\; \\B{B_{\\text{mid}}} = \\frac{8\\,\\mu_0 \\S{I}}{5\\sqrt{5}\\,a}, \\quad \\frac{d}{a} = ${sig(s.d / s.a)}` },
    { h: "Check the drum", p: "The three fluxes are worked out separately from the Biot-Savart law. Nothing in the calculation forces them to cancel, but they do for every setting of the sliders. No magnetic charge has ever been found that would break the balance.", eq: (s) => `${tB(si(coils.capL(s) * 1e9, "", 3) + " nWb")} + ${tB(si(coils.capR(s) * 1e9, "", 3) + " nWb")} + ${tB(si(coils.side(s) * 1e9, "", 3) + " nWb")} = 0` },
  ],
  tasks: [
    { t: "Set the spacing that makes the field most even in the middle.", ok: (s) => near(s.d, s.a, 0.012), why: "At d = a the two curves bend by equal and opposite amounts at the midpoint." },
    { t: "Pull the coils apart until the field dips in the middle.", ok: (s) => s.d > 1.4 * s.a && s.I !== 0, why: "Beyond d = a each coil makes its own peak, with a dip between them." },
    { t: "Reverse the current. See which flux readings keep their sign.", ok: (s) => s.I < 0, why: "Every flux flips sign together, and the total is still zero." },
  ],
},
{
  id: "faraday", rig: "generator", nav: "Faraday", title: "Faraday\u2019s law of induction",
  eq: "\\oint_C \\E{\\v{E}} \\cdot d\\v{l} = -\\frac{d}{dt}\\int_S \\B{\\v{B}} \\cdot d\\v{S}", dif: "\\nabla \\times \\E{\\v{E}} = -\\frac{\\partial \\B{\\v{B}}}{\\partial t}",
  plain: "Change the magnetic flux through a loop and a voltage appears around it. The minus sign says that the current it drives always works against the change.",
  src: "7.1", ask: "A flat wire loop of area A and resistance R spins steadily in a uniform magnetic field B. Find the voltage, the current and the torque, then show that the work done turning it equals the heat made in the wire.",
  vars: [
    { id: "B", sym: "B", name: "Magnetic field in the gap", min: 0.05, max: 1.5, step: 0.01, init: 0.6, show: (v) => si(v, "T") },
    { id: "A", sym: "A", name: "Area of the loop", min: 0.002, max: 0.02, step: 0.0001, init: 0.012, show: (v) => sig(v * 1e4) + "\u202fcm\u00b2" },
    { id: "n", sym: "n", name: "Turning speed", min: 0, max: 60, step: 0.5, init: 25, show: (v) => sig(v) + "\u202frev/s" },
    { id: "R", sym: "R", name: "Resistance of the loop", min: 0.05, max: 5, step: 0.01, log: true, init: 0.5, show: (v) => si(v, "\u03a9") },
  ],
  outs: [
    { name: "Peak flux through the loop", tone: "B", f: generator.fluxPk, unit: "Wb" },
    { name: "Peak voltage", tone: "E", f: generator.emfPk, unit: "V" },
    { name: "Peak current", tone: "S", f: generator.iPk, unit: "A" },
    { name: "Peak torque on the shaft", tone: "K", f: generator.torquePk, unit: "N\u00b7m" },
    { name: "Mean power to turn it", tone: "K", f: generator.pMech, unit: "W" },
    { name: "Mean heat in the wire", tone: "K", f: generator.pHeat, unit: "W" },
  ],
  note: (s) => s.n === 0 ? "The loop is standing still. There is plenty of flux through it, but the flux is not changing, so there is no voltage." : "Shown slowed down. The arrow from the loop\u2019s center is its normal. The voltage peaks when the loop lies edge-on to the field, where the flux is zero but changing fastest.",
  plots: [
    { title: "Flux through the loop, one turn", x: { min: 0, max: 360, label: "angle (degrees)", k: 1 }, unit: "Wb", curves: [{ tone: "B", f: (s, q) => generator.fluxPk(s) * Math.cos((q * Math.PI) / 180) }], cursor: (s, u) => ((u.angle * 180) / Math.PI) % 360, zero: true, fixed: (s) => 0.03 },
    { title: "Voltage, one turn", x: { min: 0, max: 360, label: "angle (degrees)", k: 1 }, unit: "V", curves: [{ tone: "E", f: (s, q) => generator.emfPk(s) * Math.sin((q * Math.PI) / 180) }], cursor: (s, u) => ((u.angle * 180) / Math.PI) % 360, zero: true },
  ],
  steps: [
    { h: "Write the flux", p: "Only the part of the field along the loop\u2019s normal counts. As the loop turns through the angle \u03b8 = \u03c9t, that part follows a cosine.", eq: (s) => `\\B{\\Phi} = \\B{B} A \\cos \\omega t, \\quad \\B{B}A = ${tB(si(generator.fluxPk(s), "Wb"))}` },
    { h: "Take the rate of change", p: "Faraday\u2019s law turns the cosine into a sine and brings out a factor of \u03c9. Spin faster and the voltage rises, though the flux is no bigger.", eq: (s) => `\\E{V} = -\\frac{d\\B{\\Phi}}{dt} = \\B{B} A \\omega \\sin \\omega t, \\quad \\B{B}A\\omega = ${tE(si(generator.emfPk(s), "V"))}` },
    { h: "Find the current and the torque", p: "Ohm\u2019s law gives the current. The current makes the loop a magnetic dipole, and the field twists it back against the motion. You feel this as drag on the crank.", eq: (s) => `\\tau = \\frac{\\B{B}^2 A^2 \\omega}{R} \\sin^2 \\omega t, \\quad \\tau_{\\text{max}} = ${tx(si(generator.torquePk(s), "N\u00b7m"))}` },
    { h: "Balance the energy", p: "Average the torque times the speed over a turn. Average the current squared times the resistance over the same turn. They match, so all the work you put in comes out as heat.", eq: (s) => `\\frac{(\\B{B} A \\omega)^2}{2R} = ${tx(si(generator.pMech(s), "W"))} \\text{${t(" in")}} = ${tx(si(generator.pHeat(s), "W"))} \\text{${t(" out")}}` },
  ],
  tasks: [
    { t: "Stop the crank.", ok: (s) => s.n === 0, why: "Flux alone does nothing. Only a change in flux makes a voltage." },
    { t: "Get more than 5 V from the loop.", ok: (s) => generator.emfPk(s) > 5, why: "Field, area and speed all count equally. Doubling any one doubles the voltage." },
    { t: "Make the loop harder to turn using R alone.", ok: (s, u) => u.last === "R" && s.R <= 0.2 && s.n > 0, why: "Lower resistance lets more current flow, and it is the current that fights back." },
  ],
},
{
  id: "ampere", rig: "wire", nav: "Amp\u00e8re", title: "Amp\u00e8re\u2019s circuital law",
  eq: "\\oint_C \\B{\\v{B}} \\cdot d\\v{l} = \\mu_0 \\S{I_{\\text{enc}}}", dif: "\\nabla \\times \\B{\\v{B}} = \\mu_0 \\S{\\v{j}}",
  plain: "Current makes a magnetic field that circles around it. Walk any closed path, add up the field along your steps, and you get the current that passes through the path.",
  src: "3.12", ask: "A long straight wire of radius a carries a current I spread evenly over its cross-section. Find the magnetic field inside the wire and outside it.",
  vars: [
    { id: "I", sym: "I", name: "Current in the conductor", min: -400, max: 400, step: 5, init: 200, show: (v) => si(v, "A") },
    { id: "a", sym: "a", name: "Radius of the conductor", min: 0.003, max: 0.03, step: 0.0005, init: 0.012, show: mm },
    { id: "r", sym: "r", name: "Radius of the loop", min: 0.002, max: 0.05, step: 0.0005, init: 0.03, show: mm },
  ],
  outs: [
    { name: "Current inside the loop", tone: "S", f: wire.enclosed, unit: "A" },
    { name: "Sum of B along the loop", tone: "B", f: wire.circ, unit: "T\u00b7m" },
    { name: "Field on the loop, B", tone: "B", f: wire.B, unit: "T" },
    { name: "Field at the surface", tone: "B", f: wire.surface, unit: "T" },
  ],
  note: (s) => s.r < s.a ? "The loop is inside the metal. Current outside the loop adds nothing to the field on it." : "The loop is outside the metal and holds the whole current. The conductor\u2019s thickness no longer matters.",
  plots: [
    { title: "Field against distance from the center", x: { id: "r", min: 0.0005, max: 0.05, label: "r (mm)", k: 1000 }, unit: "T", curves: [{ tone: "B", f: (s, r) => wire.B({ ...s, r }) }], band: (s) => [0.0005, s.a, "inside the wire"], drag: "r" },
    { title: "Current inside the loop", x: { id: "r", min: 0.0005, max: 0.05, label: "r (mm)", k: 1000 }, unit: "A", curves: [{ tone: "S", f: (s, r) => wire.enclosed({ ...s, r }) }], band: (s) => [0.0005, s.a, "inside the wire"], drag: "r", zero: true },
  ],
  steps: [
    { h: "Pick a loop that matches the symmetry", p: "The wire looks the same from every side, so the field runs in circles round it with one strength per circle. On a circular path the sum is just field times circumference.", eq: () => "\\oint \\B{\\v{B}}\\cdot d\\v{l} = \\B{B}(r)\\, 2\\pi r" },
    { h: "Count the current inside", p: "This is the same step as the charged ball, with area in place of volume. Inside the wire the share goes as the square of r over a.", eq: (s) => s.r < s.a ? `\\S{I_{\\text{enc}}} = \\S{I}\\,\\frac{r^2}{a^2} = ${tS(si(wire.enclosed(s), "A"))}` : `\\S{I_{\\text{enc}}} = \\S{I} = ${tS(si(s.I, "A"))}` },
    { h: "Solve for the field", p: "Inside, the field climbs in step with r. Outside, it falls as one over r, which is slower than the electric field of the ball.", eq: (s) => s.r < s.a ? `\\B{B} = \\frac{\\mu_0 \\S{I}\\, r}{2\\pi a^2} = ${tB(si(wire.B(s), "T"))}` : `\\B{B} = \\frac{\\mu_0 \\S{I}}{2\\pi r} = ${tB(si(wire.B(s), "T"))}` },
  ],
  tasks: [
    { t: "Put the loop where the field is strongest.", ok: (s) => s.I !== 0 && Math.abs(s.r - s.a) < 0.0006, why: "It peaks at the surface of the conductor." },
    { t: "Halve the surface field without touching the current.", ok: (s, u) => u.last === "a" && s.a >= 0.0239, why: "The field at the surface goes as one over a, so twice the radius gives half the field." },
    { t: "Send the current downward and watch the compasses.", ok: (s) => s.I < 0, why: "Point your right thumb along the current. Your fingers curl the way the field runs." },
  ],
},
{
  id: "displacement", rig: "coax", nav: "Maxwell\u2019s term", title: "The displacement current",
  eq: "\\oint_C \\B{\\v{B}} \\cdot d\\v{l} = \\mu_0 \\S{I_{\\text{enc}}} + \\mu_0\\epsilon_0 \\frac{d}{dt}\\int_S \\E{\\v{E}} \\cdot d\\v{S}", dif: "\\nabla \\times \\B{\\v{B}} = \\mu_0 \\S{\\v{j}} + \\mu_0\\epsilon_0 \\frac{\\partial \\E{\\v{E}}}{\\partial t}",
  plain: "Amp\u00e8re\u2019s law breaks when charge piles up. Maxwell repaired it by letting a changing electric field make a magnetic field too, just as a real current does.",
  src: "4.7", ask: "An alternating current runs down a thin wire and back along a coaxial shell of radius R. Find the direction and size of the induced electric field, then the total displacement current. For a shell 2 mm across, what frequency makes it 1% of the real current?",
  vars: [
    { id: "f", sym: "f", name: "Frequency", min: 1e8, max: 2e10, step: 1e7, log: true, init: 4e9, show: (v) => si(v, "Hz") },
    { id: "R", sym: "R", name: "Radius of the shell", min: 0.001, max: 0.005, step: 0.0001, init: 0.004, show: mm },
    { id: "I0", sym: "I", name: "Peak current in the wire", min: 0.1, max: 5, step: 0.1, init: 1, show: (v) => si(v, "A") },
    { id: "q", sym: "r", name: "Probe distance from the wire", min: 0.05, max: 0.98, step: 0.01, init: 0.4, show: (v, s) => mm(v * s.R) },
  ],
  outs: [
    { name: "Peak electric field at the probe", tone: "E", f: coax.ePk, unit: "V/m" },
    { name: "Peak displacement current density", tone: "S", f: coax.jPk, unit: "A/m\u00b2" },
    { name: "Total displacement current", tone: "S", f: coax.idPk, unit: "A" },
    { name: "Share of the real current", tone: "K", strong: true, f: (s) => coax.ratio(s) * 100, unit: "%", plain: true },
    { name: "Frequency for a 1% share", tone: "K", f: coax.f1, unit: "Hz" },
  ],
  note: (s) => coax.ratio(s) > 0.05 ? "Above about 5% this solution stops being accurate. The displacement current now adds noticeably to the magnetic field, and the answer needs a further correction." : "The electric field runs along the wire. Its red arrows and the ochre displacement current are a quarter cycle apart.",
  plots: [
    { title: "Displacement current as a share of the real current", x: { id: "f", min: 1e8, max: 2e10, label: "frequency (GHz)", k: 1e-9, log: true }, logY: [1e-4, 1000], unit: "%", curves: [{ tone: "S", f: (s, f) => coax.ratio({ ...s, f }) * 100 }], drag: "f", rule: [1, "1%"] },
    { title: "Peak electric field across the gap", x: { id: "q", min: 0.02, max: 1, label: "distance from the wire (r/R)", k: 1 }, unit: "V/m", curves: [{ tone: "E", f: (s, q) => coax.ePk({ ...s, q }) }], drag: "q", zero: true },
  ],
  steps: [
    { h: "Find the direction of E", p: "The magnetic field circles the wire and changes in time. By Faraday\u2019s law the induced electric field must loop around those circles, so it runs along the wire. The problem calls this longitudinal.", eq: () => "\\B{B} = \\frac{\\mu_0 \\S{I}}{2\\pi r}, \\quad \\frac{\\partial \\E{E}}{\\partial r} = \\frac{\\partial \\B{B}}{\\partial t}" },
    { h: "Integrate in from the shell", p: "Outside the shell the two currents cancel and both fields are zero, so start there and work inward. The logarithm makes the field strongest beside the wire.", eq: (s) => `\\E{E} = \\frac{\\mu_0 \\S{I_0}\\, \\omega}{2\\pi} \\ln\\frac{R}{r}\\, \\sin \\omega t, \\quad \\E{E_{\\text{max}}} = ${tE(si(coax.ePk(s), "V/m"))}` },
    { h: "Turn it into a current density", p: "The displacement current density is \u03b5\u2080 times the rate of change of E. Each time derivative brings out a factor of \u03c9, so it goes as frequency squared.", eq: (s) => `\\S{j_d} = \\epsilon_0 \\frac{\\partial \\E{E}}{\\partial t} = \\frac{\\omega^2 \\S{I}}{2\\pi c^2} \\ln\\frac{R}{r}` },
    { h: "Add it up over the gap", p: "Integrate over the cross-section. What is left is a pure number that compares the size of the shell with the wavelength. At power-line frequency it is so small that Amp\u00e8re\u2019s law works without it.", eq: (s) => `\\frac{\\S{I_d}}{\\S{I}} = (\\frac{\\omega R}{2c})^2 = ${tS(sig(coax.ratio(s) * 100) + "%")}` },
  ],
  tasks: [
    { t: "Set the shell to 2 mm across and find the frequency for a 1% share.", ok: (s) => near(s.R, 0.001, 0.01) && near(coax.ratio(s), 0.01, 0.05), why: "About 9.5 GHz, a microwave frequency. At ordinary frequencies the share is far too small to notice." },
    { t: "Slide the probe to where the electric field vanishes.", ok: (s) => s.q >= 0.96, why: "It goes to zero at the shell, since there is no field outside it." },
    { t: "Change the current. Check whether the share changes.", ok: (s, u) => u.last === "I0" && u.moved, why: "It does not. Both currents scale together, so only frequency and size count." },
  ],
},
{
  id: "waves", rig: "wave", nav: "Waves", title: "Light, from the last two laws together",
  eq: "\\nabla^2 \\E{\\v{E}} = \\mu_0\\epsilon_0 \\frac{\\partial^2 \\E{\\v{E}}}{\\partial t^2}", dif: "c = \\frac{1}{\\sqrt{\\mu_0\\epsilon_0}} = \\text{2.998} \\times 10^8 \\text{ m/s}",
  plain: "A changing B makes E, and a changing E makes B. In empty space the two keep each other going and travel at a speed fixed by two constants measured on a bench.",
  src: "4.11 and 9.3", ask: "A wave moves along z with two crossed electric parts of equal size, one lagging the other by a phase \u03c6. Show that the tip of the electric field traces an ellipse, and find its two radii. Then let the wave pass through a material with dielectric constant \u03b5.",
  vars: [
    { id: "E", sym: "E", name: "Electric field amplitude, |E|", min: 5, max: 100, step: 1, init: 80, show: (v) => si(v, "V/m") },
    { id: "f", sym: "f", name: "Frequency", min: 5e8, max: 3e9, step: 1e7, init: 1.2e9, show: (v) => si(v, "Hz") },
    { id: "phi", sym: "\u03c6", name: "Phase between the two parts", min: 0, max: TAU, step: TAU / 72, init: TAU / 4, show: (v) => Math.round((v * 360) / TAU) + "\u00b0", lin: true },
    { id: "k", sym: "\u03b5", name: "Dielectric constant", min: 1, max: 4, step: 0.05, init: 1, show: (v) => sig(v) },
  ],
  outs: [
    { name: "Wave speed", tone: "K", f: wave.u, unit: "m/s", fmt: (v) => sig(v / 1e8, 4) + " \u00d7 10\u2078\u202fm/s" },
    { name: "Wavelength", tone: "K", f: wave.lambda, unit: "m", fmt: cm },
    { name: "Magnetic field amplitude", tone: "B", f: wave.bPk, unit: "T" },
    { name: "Ellipse radius on the +45\u00b0 axis", tone: "E", f: wave.major, unit: "V/m" },
    { name: "Ellipse radius on the \u221245\u00b0 axis", tone: "E", f: wave.minor, unit: "V/m" },
    { name: "Power carried per area, S", tone: "K", f: wave.S, unit: "W/m\u00b2" },
  ],
  note: (s) => {
    const d = Math.round((s.phi * 360) / TAU) % 360;
    if (d === 0 || d === 180) return "Linear polarization. The two parts rise and fall together, so the field swings along one line.";
    if (d === 90) return "Left-hand circular polarization, in the book\u2019s naming. The field keeps its size and only turns.";
    if (d === 270) return "Right-hand circular polarization, in the book\u2019s naming. The field keeps its size and only turns.";
    return d < 180 ? "Left-hand elliptical polarization, in the book\u2019s naming." : "Right-hand elliptical polarization, in the book\u2019s naming.";
  },
  plots: [
    { ellipse: true, title: "Path of the electric field, seen along z" },
    { title: "The two electric parts along the bench", x: { min: 0, max: 0.6, label: "z (cm)", k: 100 }, unit: "V/m", curves: [{ tone: "E", f: (s, z, u) => wave.at(s, (TAU * z) / wave.lambda(s) - u.angle)[0] }, { tone: "K", f: (s, z, u) => wave.at(s, (TAU * z) / wave.lambda(s) - u.angle)[1] }], zero: true, live: true, fixed: () => 75, key: [["E", "x part"], ["K", "y part"]] },
  ],
  steps: [
    { h: "Combine Faraday and Maxwell", p: "Take the curl of Faraday\u2019s law and put Maxwell\u2019s term into it, with no charge or current present. The result is a wave equation, and its speed is built from \u03bc\u2080 and \u03b5\u2080 alone.", eq: () => "\\nabla \\times (\\nabla \\times \\E{\\v{E}}) = -\\frac{\\partial}{\\partial t}(\\nabla \\times \\B{\\v{B}}) = -\\mu_0\\epsilon_0\\frac{\\partial^2 \\E{\\v{E}}}{\\partial t^2}" },
    { h: "Read off the magnetic field", p: "Faraday\u2019s law then ties B to E at every point. The two are at right angles, in step, and in a fixed ratio equal to the wave speed.", eq: (s) => `\\B{B_0} = \\frac{\\E{E_0}}{u} = ${tB(si(wave.bPk(s), "T"))}` },
    { h: "Turn the axes by 45\u00b0", p: "Add and subtract the two electric parts. Along the tilted axes one combination follows a cosine and the other a sine, which together draw an ellipse.", eq: (s) => `|\\E{E}|\\,|\\cos\\frac{\\phi}{2}| = ${tE(si(wave.major(s), "V/m"))}, \\quad |\\E{E}|\\,|\\sin\\frac{\\phi}{2}| = ${tE(si(wave.minor(s), "V/m"))}` },
    { h: "Fill the space with a material", p: "In a simple dielectric the same argument gives a slower wave. The frequency stays put, so the wavelength shrinks and the magnetic field grows.", eq: (s) => `u = \\frac{c}{\\sqrt{\\epsilon}} = ${tx(sig(wave.u(s) / 1e8, 4))} \\times 10^8 \\text{ m/s}, \\quad \\lambda = \\frac{u}{f} = ${tx(cm(wave.lambda(s)))}` },
  ],
  tasks: [
    { t: "Make the field swing along a straight line.", ok: (s) => [0, 180, 360].includes(Math.round((s.phi * 360) / TAU)), why: "At 0\u00b0 or 180\u00b0 one radius of the ellipse is zero." },
    { t: "Halve the wave speed.", ok: (s) => near(wave.u(s), C0 / 2, 0.02), why: "Speed goes as one over the square root of \u03b5, so \u03b5 has to be 4." },
    { t: "Turn \u03c6. Check whether the power changes.", ok: (s, u) => u.last === "phi" && u.moved, why: "It does not. Phase changes the shape of the path, not the energy carried." },
  ],
},
{
  id: "rogowski", rig: "rogowski", nav: "On the job", title: "Amp\u00e8re and Faraday in one sensor",
  eq: "\\E{V} = \\frac{\\mu_0 N A}{2\\pi a}\\,\\frac{d\\S{I}}{dt}", dif: "\\text{the Rogowski coil}",
  plain: "Wind a coil on a ring, clip it round a busbar, and it reads the current without touching the metal. It needs two of Maxwell\u2019s equations, one after the other.",
  src: "4.5", ask: "A thin wire is wound evenly, N turns in all, on a non-magnetic ring of radius a and cross-section A. Show that a changing current passing anywhere through the ring gives the same voltage.",
  vars: [
    { id: "I", sym: "I", name: "Peak current in the busbar", min: 100, max: 100000, step: 100, log: true, init: 5000, show: (v) => si(v, "A") },
    { id: "f", sym: "f", name: "Frequency", min: 10, max: 1000, step: 1, log: true, init: 60, show: (v) => si(v, "Hz") },
    { id: "N", sym: "N", name: "Turns of wire", min: 100, max: 2000, step: 10, init: 1000, show: (v) => sig(v, 4) },
    { id: "A", sym: "A", name: "Cross-section of the ring", min: 2e-5, max: 5e-4, step: 1e-5, init: 1.5e-4, show: (v) => sig(v * 1e4) + "\u202fcm\u00b2" },
    { id: "a", sym: "a", name: "Radius of the ring", min: 0.05, max: 0.13, step: 0.001, init: 0.11, show: cm },
    { id: "e", sym: "e", name: "Busbar off center by", min: 0, max: 0.8, step: 0.01, init: 0.45, show: (v, s) => cm(v * s.a), lin: true },
  ],
  outs: [
    { name: "Peak rate of change of current", tone: "S", f: rogowski.slope, unit: "A/s" },
    { name: "Mutual inductance", tone: "K", f: rogowski.M, unit: "H" },
    { name: "Peak voltage, from the formula", tone: "E", f: rogowski.vPk, unit: "V" },
    { name: "Peak voltage, added turn by turn", tone: "E", f: rogowski.vSum, unit: "V" },
    { name: "Nearest turn, against the average", tone: "K", f: rogowski.best, unit: "\u00d7", plain: true },
    { name: "Farthest turn, against the average", tone: "K", f: rogowski.worst, unit: "\u00d7", plain: true },
  ],
  note: (s) => s.e < 0.02 ? "The busbar is centered, so every turn does the same share of the work." : "Turns near the busbar pick up more and far ones less. The extra and the shortfall cancel, so the total does not move.",
  plots: [
    { title: "Share picked up by each turn round the ring", x: { min: 0, max: 360, label: "position round the ring (degrees)", k: 1 }, unit: "\u00d7", curves: [{ tone: "E", f: (s, q) => rogowski.local(s, (q * Math.PI) / 180) }], zero: true, rule: [1, "average"], fixed: (s) => Math.max(2, rogowski.best(s)) },
    { title: "Current and voltage over one cycle, each scaled to its peak", x: { min: 0, max: 360, label: "phase (degrees)", k: 1 }, unit: "", curves: [{ tone: "S", f: (s, q) => Math.cos((q * Math.PI) / 180) }, { tone: "E", f: (s, q) => -Math.sin((q * Math.PI) / 180) }], cursor: (s, u) => ((u.angle * 180) / Math.PI) % 360, zero: true, key: [["S", "current"], ["E", "voltage"]] },
  ],
  steps: [
    { h: "Use Amp\u00e8re\u2019s law on the ring", p: "Add up the field along the ring\u2019s own circle. The total is fixed by the current through it, wherever the busbar sits, and any busbar outside the ring adds nothing.", eq: () => "\\oint \\B{\\v{B}}\\cdot d\\v{l} = \\mu_0 \\S{I}" },
    { h: "Turn the sum into flux", p: "The turns are spread evenly, so there are N over 2\u03c0a of them per meter. Each catches flux B times A. Adding the turns is therefore the same sum again.", eq: () => "\\B{\\Phi} = \\frac{N}{2\\pi a} A \\oint \\B{\\v{B}}\\cdot d\\v{l} = \\frac{\\mu_0 N A}{2\\pi a}\\S{I}" },
    { h: "Apply Faraday\u2019s law", p: "The voltage is the rate of change of that flux. The sign depends on which way the coil is wound.", eq: (s) => `\\E{V_{\\text{max}}} = \\frac{\\mu_0 N A}{2\\pi a}\\,\\omega \\S{I_0} = ${tE(si(rogowski.vPk(s), "V"))}` },
    { h: "Mind what it measures", p: "The output follows the slope of the current, a quarter cycle ahead of it. An integrator is needed to recover the current itself. Steady direct current gives nothing at all.", eq: (s) => `M = ${tx(si(rogowski.M(s), "H"))}` },
  ],
  tasks: [
    { t: "Push the busbar against one side and watch the voltage.", ok: (s) => s.e >= 0.7, why: "It holds steady. A sensor like this does not need careful centering." },
    { t: "Get 1 V at 60 Hz from 5 kA or less.", ok: (s) => near(s.f, 60, 0.04) && s.I <= 5050 && rogowski.vPk(s) >= 1, why: "Turns and cross-section raise the output. A wider ring lowers it." },
    { t: "Keep the current and raise the frequency tenfold.", ok: (s, u) => u.last === "f" && s.f >= 600, why: "Ten times the voltage for the same current, so harmonics look bigger than they are until the signal is integrated." },
  ],
},
];

const QUIZ = [
  { q: "You double the radius of a charged ball but keep its total charge. What happens to the field at a point well outside it?", a: ["It drops to a quarter", "It stays the same", "It doubles"], c: 1, lab: "gauss", why: "A sphere through that point still holds the same charge, so the flux and the field are unchanged." },
  { q: "A bar magnet sits wholly inside a sealed box. What is the total magnetic flux out through the walls?", a: ["Zero", "Positive, from the north pole", "It depends on the magnet\u2019s strength"], c: 0, lab: "no-monopoles", why: "Every line that leaves the north end comes back to the south end, so whatever crosses the walls going out crosses them again coming in." },
  { q: "A loop is held still, face-on to a strong steady field. What voltage is induced in it?", a: ["The largest possible", "Half the largest", "None"], c: 2, lab: "faraday", why: "The flux is as big as it gets, but it is not changing." },
  { q: "You spin a generator twice as fast into the same resistance. How much more power does it take?", a: ["Twice as much", "Four times as much", "The same"], c: 1, lab: "faraday", why: "The voltage doubles and so does the current. Power is their product." },
  { q: "Halfway from the center to the surface of a solid round wire, how strong is the field compared with the surface?", a: ["Half", "A quarter", "Twice"], c: 0, lab: "ampere", why: "A quarter of the current is enclosed, but the loop is half as long. A quarter divided by a half is a half." },
  { q: "Why can you ignore the displacement current in a 60 Hz switchboard?", a: ["Copper blocks it", "It only exists in a vacuum", "It scales with the square of size over wavelength, and the wavelength is about 5,000 km"], c: 2, lab: "displacement", why: "The ratio is \u03c9R/2c squared. At 60 Hz, for a gap a meter wide, it comes to less than one part in a trillion." },
  { q: "Light passes from air into a plastic with dielectric constant 4. What stays the same?", a: ["Its speed", "Its wavelength", "Its frequency"], c: 2, lab: "waves", why: "Speed and wavelength both halve. The frequency is set by the source." },
  { q: "A Rogowski coil is clipped round one busbar. A second busbar runs just outside the ring. What does it add to the reading?", a: ["Nothing, in an evenly wound ring", "About half its own current", "Its full current"], c: 0, lab: "rogowski", why: "The sum of B round a loop counts only the current that passes through it." },
];
