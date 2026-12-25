/* ---------- models behind the small figures, kept apart from the drawing so test.mjs can check them ---------- */
const MD = {
  /* 2.3  4–20 mA output for 0–100 mm, with a zero error z and a gain error g, both in % of span */
  mA: (p, z, g) => 4 + 16 * ((p / 100) * (1 + g / 100) + z / 100),
  /* 2.11  first-order step response after a pure lag, ms */
  step: (t, lag, tau) => (t <= lag ? 0 : 1 - Math.exp(-(t - lag) / tau)),
  /* 2.12  what the receiver reads. Two-wire transmitter needs NEED volts to run. */
  NEED: 12,
  loop(p, vs, rc, rin) { const want = 4 + 0.16 * p, max = ((vs - MD.NEED) / (rc + rin)) * 1000, i = Math.max(0, Math.min(want, max)); return { want, i, v: (i * rin) / 1000, left: vs - (i * (rc + rin)) / 1000, short: max < want - 1e-9 }; },
  volt: (p, rc, rin) => ((p / 10) * rin) / (rin + rc),
  /* 2.13  motion of the sensor divided by motion of its mount */
  shake: (f, f0, z) => { const r = f / f0, c = (2 * z * r) ** 2; return Math.sqrt((1 + c) / ((1 - r * r) ** 2 + c)); },
  /* 2.16  zener barrier with example values */
  BAR: { vz: 28, r1: 20, r2: 50, r3: 300, fuse: 0.1 },
  barrier(vin, d1, gnd) { const B = MD.BAR; if (!gnd) return { v: vin, i: (vin / (B.r1 + B.r2 + B.r3)) * 1000, blow: false, held: false }; const rs = d1 ? B.r1 : B.r1 + B.r2, iz = Math.max(0, (vin - B.vz) / rs), v = Math.min(vin, B.vz); return { v, i: (v / (vin > B.vz ? B.r3 : B.r1 + B.r2 + B.r3)) * 1000, blow: iz > B.fuse, held: vin > B.vz }; },
  /* 2.17 */
  rel: (hours, mtbf, n) => Math.exp((-n * hours) / mtbf), avail: (mtbf, mttr) => mtbf / (mtbf + mttr),
  /* 3.5, 3.8  reading at 60% of travel, 10 kΩ element, in % of full scale */
  TC: { wire: 75, carbon: 200, plastic: 400, metal: 75, cermet: 75 },
  elem(mat, wired, t, load, buf) { const re = 10 * (1 + MD.TC[mat] * 1e-6 * (t - 20)), r = 0.6; if (wired === "two") return r * (re / 10) * 100; const L = buf === "yes" ? Infinity : load, low = L === Infinity ? r * re : (r * re * L) / (r * re + L); return (100 * low) / (low + (1 - r) * re); },
  /* 4.2, 4.6  30 × 60 mm plates, pF */
  capOf(how, x) { return how === "gap" ? (8.854 * 1.0006 * 30 * 60) / 1000 / x : how === "area" ? (8.854 * 1.0006 * 30 * x) / 1000 : (8.854 * 30 * (3 * x + 1.0006 * (60 - x))) / 1000; },
  capRead(c, circuit) { return circuit === "shot" ? 0.693 * c : circuit === "osc" ? 1e3 / (1.386 * c) : (5 * 10) / (10 + c); }, /* µs with 1 MΩ; kHz with 1 MΩ; V with 10 pF reference */
  /* 6.5  departure from a straight line, % of range, u from −1 to 1, len = % of the best core length */
  coreErr: (u, len) => 0.22 * (100 - len) * (1 - u * u) + 0.12 * Math.sin(Math.PI * u),
  /* 6.8 */
  lvOut: (drive, ratio) => { const a = 1.8 * drive, b = 0.7 * drive; return ratio ? (a - b) / (a + b) : a - b; },
  /* 6.6  five-register filter */
  five(d, how) { const mid = (w) => { const s = [...w].sort((a, b) => a - b); return (s[1] + s[2] + s[3]) / 3; }; let held = d[0]; return d.map((v, i) => { if (how === "none") return v; if (how === "slide") return i < 4 ? v : mid(d.slice(i - 4, i + 1)); if (i % 5 === 4) held = mid(d.slice(i - 4, i + 1)); return held; }); },
  /* 8.2  response in % for a field h from −1 to 1; curve shapes are illustrative, sizes are from the book */
  mr: (kind, h) => (kind === "hall" ? 100 * h : kind === "amr" ? 3 * Math.min(1, h * h) : kind === "barber" ? 1.5 * Math.sin((Math.PI / 2) * h) : kind === "gmr" ? 12 * Math.min(1, h * h * 1.2) : 70 * h * h),
  /* 9.9  highest pulse rate for a stroke in m: one echo must finish before the next pulse. Book ceiling 5 kHz. */
  rate: (m) => Math.min(5000, 1 / ((m + 0.05) / 3000)),
  /* 10.9  Schmitt trigger */
  schmitt(sig, hys) { let on = sig[0] > 2.5, n = 0; const out = sig.map((v) => { if (!on && v > 2.5 + hys / 2) { on = true; n++; } else if (on && v < 2.5 - hys / 2) { on = false; n++; } return on; }); return { out, n }; },
};
/* 2.4, 2.6, 2.8  ten returns to the same 50 mm mark */
const NOISE = [0.3, -0.9, 0.7, 1.1, -0.4, -1.2, 0.5, 0.1, -0.8, 0.6, -0.2, 1.3, -0.6, 0.9, -1.1, 0.2, 0.8, -0.5, -0.1, 0.1];
MD.returns = (scat, gap, drift, both) => NOISE.slice(0, 10).map((n, i) => 50 + (n * scat) / 0.77 + (both && i % 2 ? gap : 0) + drift * i / 9);
MD.sd = (a) => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
