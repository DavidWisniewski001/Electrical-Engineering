/* Commercial customer: 500 kVA pad-mount, 12.47Y/7.2 kV to 480Y/277 V, balanced loads */
const Q = { on: { hvac: true, light: true, office: true, mcc: true, icp: true, ev: false, caps: false } };
const CL = { hvac: { name: "Rooftop cooling", kw: 90, pf: .85 }, light: { name: "277 V lighting", kw: 24, pf: .95 }, office: { name: "Office outlets", kw: 45, pf: .95 }, mcc: { name: "Motor control center", kw: 60, pf: .86 }, icp: { name: "Process control panel", kw: 30, pf: .9 }, ev: { name: "Car fast charger", kw: 150, pf: .98 }, caps: { name: "Capacitors", kw: 0, kvar: -120 } };
const PADKVA = 500, PADZ = .05, HARM = .35;
function ccalc() {
  let p = 0, q = 0; const i = {};
  for (const k in CL) { const d = CL[k], kv = d.kvar ?? d.kw * Math.tan(Math.acos(d.pf)), on = Q.on[k]; i[k] = on ? Math.hypot(d.kw, kv) * 1e3 / (R3 * 480) : 0; if (on) { p += d.kw; q += kv; } }
  const s = Math.hypot(p, q), io = Q.on.office ? 45 / .95 * 1e3 / (R3 * 208) : 0;
  return { p, q, s, pf: s ? p / s : 1, a: Math.atan2(q, p || 1e-9), i, is: s * 1e3 / (R3 * 480), ip: s * 1e3 / (R3 * 12470), load: s / PADKVA * 100, fla: PADKVA * 1e3 / (R3 * 480), isc: PADKVA * 1e3 / (R3 * 480) / PADZ, io, n: 3 * HARM * io };
}
