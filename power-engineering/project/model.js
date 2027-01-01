// All electrical values on the page come from here.
const TAU = Math.PI * 2, R2 = Math.SQRT2, R3 = Math.sqrt(3);
const S = { kv: 345, fuse: true, loads: { lights: true, kettle: true, heater: false, ac: true, ev: false } };
const LOADS = {
  lights: { name: "Lights and TV", w: 360, v: 120, leg: 1, pf: 1 },
  kettle: { name: "Kettle", w: 1500, v: 120, leg: 1, pf: 1 },
  heater: { name: "Space heater", w: 1200, v: 120, leg: 2, pf: 1 },
  ac: { name: "Air conditioner", w: 3600, v: 240, leg: 0, pf: .88 },
  ev: { name: "Car charger", w: 7200, v: 240, leg: 0, pf: 1 } };
const PLANT_W = 500e6, KM = 100, OHM_KM = .036, KVA = 25, FEEDER_W = 5e6;
function calc(live = S.fuse) { // the house on the underground supply has its own fuse, so it calls calc(true)
  let r1 = 0, r2 = 0, q = 0, w = 0;                 // in-phase and lagging current on each leg
  for (const k in LOADS) if (S.loads[k] && live) { const d = LOADS[k], a = d.w / d.v / d.pf, ph = Math.acos(d.pf); w += d.w;
    if (d.leg === 1) r1 += a; else if (d.leg === 2) r2 += a; else { r1 += a * d.pf; r2 += a * d.pf; q += a * Math.sin(ph); } }
  const i1 = Math.hypot(r1, q), i2 = Math.hypot(r2, q), va = Math.hypot(w, 240 * q);
  const line = (v) => PLANT_W / (R3 * v), iT = line(S.kv * 1e3), loss = 3 * iT * iT * OHM_KM * KM;
  return { w, va, i1, i2, p1: Math.atan2(q, r1 || 1e-9), p2: Math.atan2(q, r2 || 1e-9), n: Math.abs(r1 - r2), nS: r1 - r2, ip: va / 7200, pct: va / (KVA * 1000) * 100, pt: Math.atan2(q * 240, w || 1e-9),
    iG: line(20e3), iT, loss, lossPct: loss / PLANT_W * 100, iF: FEEDER_W / (R3 * 12470), v: live ? 120 : 0 };
}
