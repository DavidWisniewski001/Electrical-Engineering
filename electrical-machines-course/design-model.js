// Motor design model: dimensions in, performance out. Lengths in mm in the design record, SI inside.
// Magnetic circuit, EMF, winding and rotor-referral formulas follow Gieras; leakage permeances are the usual textbook ones.
const DM = (() => {
  const mm = 1e-3, KI = 0.96, RHO = { cu: 1 / 47e6, al: 1 / 27e6 }, DENS = { fe: 7650, cu: 8900, al: 2700, mag: 7500 };
  // non-oriented silicon steel: below 1.3 T fixed by the answers to Problems 1.1-1.4, above it typical sheet data
  const BH = [[0, 0], [0.4, 45], [0.8, 79], [1, 115], [1.23, 236], [1.273, 322], [1.4, 650], [1.5, 1300], [1.6, 2600], [1.7, 4800], [1.8, 8300], [1.9, 13500], [2, 22000], [2.1, 45000], [2.2, 100000]];
  function H(B) { B = Math.abs(B); for (let i = 1; i < BH.length; i++) if (B <= BH[i][0]) { const [a, b] = BH[i - 1], [c, d] = BH[i], t = (B - a) / (c - a); return b > 0 ? b * (d / b) ** t : d * t; } return 1e5 + (B - 2.2) / MU0; }
  const carter = (t, b, g) => { const k = b / (2 * g), y = 4 / Math.PI * (k * Math.atan(k) - Math.log(Math.sqrt(1 + k * k))); return t / (t - y * g); };
  const skin = (h, f, rho) => { const x = h * Math.sqrt(Math.PI * f * MU0 / rho); if (x < 0.05) return [1, 1]; const s = 2 * x, a = Math.sinh(s), b = Math.cosh(s); return [x * (a + Math.sin(s)) / (b - Math.cos(s)), 1.5 / x * (a - Math.sin(s)) / (b - Math.cos(s))]; };
  const cx = { add: (a, b) => [a[0] + b[0], a[1] + b[1]], mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], div: (a, b) => { const m = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / m, (a[1] * b[0] - a[0] * b[1]) / m]; }, abs: (a) => Math.hypot(...a) };
  const LIP = 1, WEDGE = 1.5, OPEN = 3, LINER = 0.3, GRADES = { ferrite: { Br: 0.4, knee: 0.05, n: "Ferrite" }, smco: { Br: 1.05, knee: 0.1, n: "SmCo" }, ndfeb: { Br: 1.15, knee: 0.25, n: "NdFeB" } };

  // conductors that physically fit: round wires on a hexagonal grid inside the lined slot
  function pack(d, geo) {
    const di = d.dw * 1.0 + 0.04 + 0.05 * Math.sqrt(d.dw), pts = [], r0 = d.D / 2 + LIP + WEDGE + LINER, r1 = d.D / 2 + d.hs - LINER; let row = 0;
    for (let r = r1 - di / 2; r > r0 + di / 2; r -= di * 0.87, row++) { const w = geo.wAt(r) - 2 * LINER, n = Math.floor((w - (row % 2 ? di / 2 : 0)) / di); for (let k = 0; k < n; k++) pts.push([r, -w / 2 + di / 2 + (row % 2 ? di / 2 : 0) + k * di]); }
    return { di, pts };
  }
  function geometry(d) {
    const S = 6 * d.p * d.q, t1 = Math.PI * d.D / S, wAt = (r) => 2 * Math.PI * r / S - d.bt, r0 = d.D / 2 + LIP + WEDGE, r1 = d.D / 2 + d.hs;
    const w0 = wAt(r0), w1 = wAt(r1), hy = (d.Do - d.D) / 2 - d.hs, area = Math.max(0, (w0 + w1) / 2 * (r1 - r0)), net = Math.max(0, area - LINER * (2 * (r1 - r0) + w1 + w0));
    return { S, t1, wAt, w0, w1, hy, area, net, tau: Math.PI * d.D / (2 * d.p) };
  }

  // stage: 1 blank, 2 punched, 3 wound, 4 rotor built. Before the winding exists the gap is assumed to run at 0.8 T.
  function analyse(d) {
    const pm = d.kind === "pm", g = geometry(d), { S, t1, hy, tau } = g, L = d.L * mm, w = M.winding(d.q, d.p, d.y), kw = w.kw;
    const N1 = d.p * d.q * d.zc, Vph = d.conn === "Y" ? d.V / Math.sqrt(3) : d.V, f = pm ? d.p * d.n / 60 : d.f, ns = 60 * f / d.p, Om = ns * TAU / 60;
    const Acu = d.str * Math.PI * d.dw ** 2 / 4, lend = (Math.PI * (d.D + d.hs) / (2 * d.p) * (d.y / (3 * d.q)) * 1.3 + 25) * mm, R1 = RHO.cu * 2 * N1 * (L + lend) / (Acu * 1e-6);
    const kC1 = carter(t1, OPEN, pm ? d.g + d.hM / 1.05 : d.g), T = d.P / (d.n * TAU / 60), Dr = d.D - 2 * d.g;
    const o = { ...g, kw, w, N1, Vph, f, ns, R1, Acu, lend: lend / mm, T, Dr, kC1, pm };
    const iron = (Bg) => { // peak densities and MMF (one pole) for a gap density
      const phi = 2 / Math.PI * tau * mm * L * Bg, Bt = Bg * t1 / (d.bt * KI), By = phi / (2 * Math.max(hy, 0.5) * mm * L * KI);
      const sat = (B, slot) => (B > 1.7 ? B - (B - 1.7) * slot : B); // some flux crowds through the slots once teeth saturate
      const r = { phi, Bt: sat(Bt, 0.25), By };
      let F = H(r.Bt) * d.hs * mm + 0.5 * 0.6 * H(By) * Math.PI * (d.Do - hy) / (2 * d.p) * mm;
      if (!pm) { const t2 = Math.PI * Dr / d.Nr, btr = Math.PI * (Dr - 2 * d.hb) / d.Nr - d.bb, Dsh = d.D * 0.34, hyr = (Dr - 2 * d.hb - Dsh) / 2 + Dsh * 0.18; r.btr = btr; r.t2 = t2; r.Btr = sat(Bg * t2 / (Math.max(btr, 0.3) * KI), 0.15); r.Byr = phi / (2 * Math.max(hyr, 0.5) * mm * L * KI); r.hyr = hyr;
        F += H(r.Btr) * d.hb * mm * 0.7 + 0.5 * 0.4 * H(r.Byr) * Math.PI * (Dsh + hyr) / (2 * d.p) * mm; }
      else { const hyr = Dr / 2 - d.hM - d.D * 0.17 + d.D * 0.06; r.Byr = phi / (2 * Math.max(hyr, 0.5) * mm * L * KI); F += 0.5 * 0.4 * H(r.Byr) * Math.PI * Dr * 0.6 / (2 * d.p) * mm; }
      r.Fg = Bg * kC1 * (pm ? d.g : d.g) * mm / MU0; r.F = r.Fg + F; r.ksat = r.F / r.Fg; return r;
    };
    o.iron = iron; o.assumed = pm ? 0.95 : 0.8; o.nominal = iron(o.assumed);
    const wound = (S * d.zc) > 0; if (!wound) return o;
    const Lam = (q) => 0.0284 * (q === 2 ? 1 : q === 1 ? 3.4 : q === 3 ? 0.5 : q === 4 ? 0.31 : 0.23);
    const hc = (d.hs - LIP - WEDGE), bs = (g.w0 + g.w1) / 2, ls = hc / (3 * bs) + WEDGE / ((OPEN + g.w0) / 2) + LIP / OPEN, le = 0.47 * d.q / d.L * Math.max(5, lend / mm - 0.64 * d.y / (3 * d.q) * tau);
    const X1at = (ge) => 4 * Math.PI * f * MU0 * N1 ** 2 * L / (d.p * d.q) * (ls + le + 3 * d.q * tau * kw * kw / (Math.PI ** 2 * ge) * Lam(d.q));
    const pack1 = pack(d, g), need = d.zc * d.str, gross = need * pack1.di ** 2 / Math.max(g.net, 0.01); Object.assign(o, { di: pack1.di, pts: pack1.pts, room: pack1.pts.length, need, gross });
    const vol = (Do, Di, l) => Math.PI / 4 * (Do ** 2 - Di ** 2) * l * 1e-9;
    const mt = S * d.bt * d.hs * d.L * 1e-9 * KI * DENS.fe, my = vol(d.Do, d.D + 2 * d.hs, d.L) * KI * DENS.fe;
    const core = (i) => { const k = 2.5 * 3.0 * (f / 50) ** 1.4; return k * ((i.Bt / 1.5) ** 2 * mt + (i.By / 1.5) ** 2 * my); };
    const mcu = 3 * 2 * N1 * (L + lend) * Acu * 1e-6 * DENS.cu, Pfw = 12 * Dr * mm * (L + 0.6 * tau * mm) * (Math.PI * Dr * mm * d.n / 60) ** 2;
    const cool = (loss, n) => loss / (Math.PI * (d.Do * mm + 0.03) * (L + 1.6 * lend * 0.5 + 0.05) * 60 * (0.45 + 0.55 * Math.min(2.2, n / 1500) ** 0.7));
    o.mass = { fe: mt + my, cu: mcu };
    if (!pm) {
      // ---- squirrel cage
      const sol = (V) => { let E = V * 0.95, r, Xm, I0; for (let k = 0; k < 30; k++) { r = iron(E / (Math.PI * Math.SQRT2 * f * N1 * kw) * Math.PI / (2 * tau * mm * L)); const kC = kC1 * carter(r.t2, 1.2, d.g); r.Fg *= kC / kC1; r.F += r.Fg * (1 - kC1 / kC); r.ksat = r.F / r.Fg; r.kC = kC; I0 = d.p * r.F / (3 * Math.SQRT2 / Math.PI * N1 * kw); Xm = E / I0; const X1 = X1at(d.g * kC * r.ksat); const En = V * Xm / (Xm + X1) * 0.985; E += (En - E) * 0.6; } return { ...r, E, Xm, I0 }; };
      const m = sol(Vph), Bg = m.Fg * MU0 / (m.kC * d.g * mm), X1 = X1at(d.g * m.kC * m.ksat), rb = RHO[d.mat], ref = 12 * (N1 * kw) ** 2 / d.Nr;
      const Ab = d.bb * d.hb * 0.95, ring = Ab * d.Nr / (2 * Math.PI * d.p) * 1.15, hr = d.hb * 1.1, tr = ring / hr, Dring = Dr - d.hb, sk = 2 * Math.sin(Math.PI * d.p / d.Nr);
      const Rb = rb * (L + 0.01) / (Ab * 1e-6), Rr = rb * Math.PI * Dring * mm / (d.Nr * ring * 1e-6), l2d = m.t2 / (12 * d.g * m.kC * Math.min(m.ksat, 2)), lring = 0.18;
      const rotor = (s) => { const [kr, kx] = skin(d.hb * mm, Math.abs(s) * f, rb); return { R2: ref * (Rb * kr + 2 * Rr / sk ** 2), X2: ref * TAU * f * MU0 * L * (d.hb / (3 * d.bb) * kx + 1.15 + l2d + lring) }; };
      const Pfe = core(m), RFe = 3 * m.E ** 2 / Pfe;
      const at = (s, V = Vph) => { if (Math.abs(s) < 1e-6) s = 1e-6; const r = rotor(s), big = Math.min(1, Math.abs(s) * 3), xs = 1 - 0.22 * big, Z2 = [r.R2 / s, r.X2 * xs], Y = cx.add(cx.add([1 / RFe, 0], cx.div([1, 0], [0, m.Xm])), cx.div([1, 0], Z2)), Zp = cx.div([1, 0], Y), Z = cx.add([R1, X1 * xs], Zp), I = cx.div([V, 0], Z), E = cx.mul(I, Zp), I2 = cx.abs(cx.div(E, Z2)), Pg = 3 * I2 ** 2 * r.R2 / s; return { s, T: Pg / Om, I1: cx.abs(I), pf: I[0] / cx.abs(I), Pin: 3 * V * I[0], P2w: 3 * I2 ** 2 * r.R2, I2, n: ns * (1 - s) }; };
      let pk = { T: 0 }; for (let s = 0.004; s <= 1; s *= 1.05) { const q = at(s); if (q.T > pk.T) pk = q; }
      const load = (Tsh) => { const str = 0.015 * d.P, Tt = Tsh + (Pfw + str) / Om; if (Tt >= pk.T) return null; let a = 0, b = pk.s; for (let k = 0; k < 40; k++) { const c = (a + b) / 2; at(c).T < Tt ? (a = c) : (b = c); } const q = at(b), Pout = Tsh * q.n * TAU / 60, P1w = 3 * q.I1 ** 2 * R1, loss = P1w + q.P2w + Pfe + Pfw + str; return { ...q, Pout, eta: Pout / (Pout + loss), loss, P1w, Pfe, Pfw, str, Iline: q.I1 * (d.conn === "Y" ? 1 : Math.sqrt(3)), J: q.I1 / Acu, Jb: q.I2 * 6 * N1 * kw / d.Nr / Ab, dT: cool(loss, q.n) }; };
      const st = at(1), r1 = rotor(0.03);
      Object.assign(o, { Bg, ...m, Bg, X1, X2: r1.X2, R2: r1.R2, RFe, at, load, peak: pk, st, rated: load(T), ring, tr, hr, Ab });
      o.mass.rotor = vol(Dr, d.D * 0.34, d.L) * KI * DENS.fe - d.Nr * Ab * d.L * 1e-9 * DENS.fe; o.mass.cage = (d.Nr * Ab * d.L + 2 * ring * Math.PI * Dring) * 1e-9 * DENS[d.mat];
    } else {
      // ---- surface magnets, inverter fed with the current held in phase with the EMF
      const G = GRADES[d.grade], fund = 4 / Math.PI * Math.sin(d.arc * Math.PI / 2); let r = iron(0.6), Bf = 0, B1 = 0;
      for (let k = 0; k < 40; k++) { const ge = d.g * kC1 + (r.F - r.Fg) * MU0 / Math.max(B1, 0.05) / mm; Bf = 0.95 * G.Br / (1 + 1.05 * ge / d.hM); B1 += (fund * Bf - B1) * 0.5; r = iron(B1); }
      const phi = r.phi, Ef = Math.PI * Math.SQRT2 * f * N1 * kw * phi, geq = d.g * kC1 + d.hM / 1.05, X1 = X1at(geq), Xa = 4 * 3 * MU0 * f * (N1 * kw) ** 2 / (Math.PI * d.p) * tau * mm * L / (geq * mm), Xs = X1 + Xa, Pfe = core(r);
      const load = (Tsh, n = d.n) => { const k = n / d.n, Om2 = n * TAU / 60, Pf = Pfw * k ** 2 + Pfe * k ** 1.5, Tt = Tsh + Pf / Math.max(Om2, 1), I = Tt * Om2 / (3 * Ef * k), V = Math.hypot(Ef * k + I * R1, I * Xs * k), Pout = Tsh * Om2, P1w = 3 * I * I * R1, str = 0.01 * Pout, loss = P1w + Pf + str; return { I1: I, Iline: d.conn === "Y" ? I : I * Math.sqrt(3), V, pf: (Ef * k + I * R1) / V, Pout, eta: Pout / (Pout + loss), loss, P1w, Pfe: Pfe * k ** 1.5, Pfw: Pfw * k ** 2, P2w: 0, str, J: I / Acu, n, dT: cool(loss, n) }; };
      const rated = load(T), Fa = 3 * 3 * Math.SQRT2 / Math.PI * N1 * kw * rated.I1 / d.p, Bmin = (G.Br * d.hM / 1.05 * mm - MU0 * Fa) / ((d.hM / 1.05 + d.g * kC1) * mm);
      Object.assign(o, { ...r, Bg: B1, Ef, Xs, X1, load, rated, Bmin, knee: G.knee, G });
      const vmax = (Tsh) => { let a = 50, b = d.n * 4; for (let k = 0; k < 40; k++) { const c = (a + b) / 2; load(Tsh, c).V < Vph ? (a = c) : (b = c); } return a; }; o.nmax = vmax;
      o.mass.rotor = vol(Dr - 2 * d.hM, d.D * 0.34, d.L) * KI * DENS.fe; o.mass.cage = vol(Dr, Dr - 2 * d.hM, d.L) * d.arc * DENS.mag;
    }
    o.total = o.mass.fe + o.mass.cu + o.mass.rotor + o.mass.cage + vol(d.D * 0.34, 0, d.L * 1.9) * 7800;
    return o;
  }

  // slot-number pairs that lock at standstill or make torque dips in an unskewed cage
  const barsOk = (S, Nr, p) => ![0, 1, 2, 2 * p].includes(Math.abs(S - Nr));

  // textbook starting values for each step
  const near = (v, a, b, s) => +Math.max(a, Math.min(b, Math.round(v / s) * s)).toFixed(3);
  const RATIO = [0, 1.92, 1.54, 1.42, 1.36], BARS = { 18: [14, 16, 22], 24: [20, 22, 28], 36: [28, 32, 26], 48: [40, 44, 38], 54: [44, 58, 42], 72: [58, 56, 60] };
  function suggest(step, d) {
    const T = d.P / (d.n * TAU / 60), o = {};
    if (step === 1) { o.p = Math.max(1, Math.min(4, Math.floor(60 * (d.kind === "pm" ? 0 : d.f) / d.n + 1e-9) || (d.kind === "pm" ? 2 : 1))); const sig = (d.kind === "pm" ? 12.5e3 : 10.5e3) * (T / 50) ** 0.12, k = Math.PI / (2 * o.p) * [0, 0.85, 1.45, 1.6, 1.7][o.p]; const D = Math.cbrt(2 * T / (Math.PI * sig * k)) * 1e3; o.D = near(D, 50, 200, 2); o.L = near(k * D, 40, 250, 5); o.Do = near(o.D * (RATIO[o.p] + (d.kind === "pm" ? 0.12 : 0)), 90, 300, 5); }
    if (step === 2) { const Bg = d.kind === "pm" ? 0.95 : 0.8, tau = Math.PI * d.D / (2 * d.p); o.q = near(tau / 3 / 11.5, 1, d.p > 2 ? 3 : 4, 1); const t1 = tau / 3 / o.q; o.bt = near(Bg * t1 / (1.6 * KI), 2, 14, 0.1); const hy = 2 / Math.PI * tau * Bg / (2 * 1.5 * KI); o.hs = near(Math.min((d.Do - d.D) / 2 - hy, d.D * 0.2), 6, 40, 0.5); }
    if (step === 3) { const g = geometry(d), Vph = d.conn === "Y" ? d.V / Math.sqrt(3) : d.V; o.y = near(3 * d.q * 5 / 6, 1, 12, 1); const kw = M.winding(d.q, d.p, o.y).kw, f = d.kind === "pm" ? d.p * d.n / 60 : d.f, phi = 2 / Math.PI * g.tau * mm * d.L * mm * (d.kind === "pm" ? 0.95 : 0.8); const N = (d.kind === "pm" ? 0.8 : 0.95) * Vph / (Math.PI * Math.SQRT2 * f * kw * phi); o.zc = near(N / (d.p * d.q), 2, 160, 2); let best = null; for (let s = 1; s <= 6; s++) for (let w = 0.4; w <= 1.605; w += 0.05) { const di = w + 0.04 + 0.05 * Math.sqrt(w), fill = o.zc * s * di * di / g.net; if (fill < 0.75 && (!best || s * w * w > best.a * (s > best.s ? 1.08 : 1))) best = { a: s * w * w, s, w }; } if (best) { o.str = best.s; o.dw = +best.w.toFixed(2); } }
    if (step === 4) { if (d.kind === "pm") { o.g = 1; o.hM = 4; o.arc = 0.8; o.grade = "ndfeb"; } else { o.g = near(0.2 + d.D * d.L ** 0.5 / 7000 + (d.p === 1 ? 0.1 : 0), 0.25, 1, 0.05); const S = 6 * d.p * d.q; o.Nr = (BARS[S] || [Math.round(S * 0.82 / 2) * 2]).find((n) => barsOk(S, n, d.p)) || Math.round(S * 0.8); const Dr = d.D - 2 * o.g, t2 = Math.PI * Dr / o.Nr, w = M.winding(d.q, d.p, d.y), N1 = d.p * d.q * d.zc, Vph = d.conn === "Y" ? d.V / Math.sqrt(3) : d.V, I2 = 0.9 * d.P / (3 * Vph * 0.87 * 0.88) * 6 * N1 * w.kw / o.Nr, A = I2 / (d.mat === "cu" ? 5 : 3.2); o.bb = near(t2 - 0.8 * t2 / (1.45 * KI) - 0.6, 1.5, 12, 0.1); o.hb = near(A / o.bb, 5, d.D * 0.2, 0.5); const btr = () => Math.PI * (Dr - 2 * o.hb) / o.Nr - o.bb; while (0.8 * t2 / (btr() * KI) > 1.72 && o.bb > 1.6) o.bb = +(o.bb - 0.1).toFixed(1); } }
    return o;
  }
  return { barsOk, analyse, geometry, pack, suggest, H, carter, skin, GRADES, LIP, WEDGE, OPEN, LINER, KI };
})();
if (typeof module !== "undefined") module.exports = { DM };
