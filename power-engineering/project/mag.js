/* Magnetics. Every number on the three magnetics pages comes from here. SI units unless a name says otherwise. */
const MG = (() => {
  const pi = Math.PI, u0 = 4e-7 * pi, RHO = 1.72e-8, A20 = .00393, sq = Math.sqrt, G = {};
  Object.assign(G, { u0, RHO, A20 });
  G.hot = (r, T) => r * (1 + A20 * (T - 20));                                   // resistance at temperature
  G.skin = (f, rho = RHO, ur = 1) => sq(rho / (pi * f * ur * u0));
  /* core materials: typical catalogue values. Loss = Kc f^a B^b in W/m3 */
  G.MAT = [
    { id: "n87", n: "Ferrite (Mn-Zn)", ur: "2,200", mu: 2200, bs: .49, rho: 10, tc: 210, k: 16.9, a: 1.25, b: 2.35, use: "Switching supplies, 20 kHz to about 1 MHz", f: [2e4, 1e6] },
    { id: "nano", n: "Nanocrystalline", ur: "15,000", mu: 15000, bs: 1.2, rho: 1.15e-6, tc: 600, k: 2.3, a: 1.32, b: 2.1, use: "Current transformers and noise chokes, up to 150 kHz", f: [1e3, 1.5e5] },
    { id: "amor", n: "Amorphous", ur: "10,000 to 150,000", mu: 10000, bs: 1.56, rho: 1.3e-6, tc: 399, k: .053, a: 1.81, b: 1.74, use: "Low-loss distribution transformers, big inductors", f: [50, 5e4] },
    { id: "si", n: "Silicon steel", ur: "5,000 to 10,000", mu: 5000, bs: 2, rho: .48e-6, tc: 745, k: 3.388, a: 1.7, b: 1.9, use: "50 and 60 Hz transformers, motors, generators", f: [50, 1e3] },
    { id: "nife", n: "Nickel iron", ur: "20,000 to 50,000", mu: 20000, bs: .82, rho: .57e-6, tc: 460, k: .448, a: 1.56, b: 1.89, use: "Precision current transformers, audio", f: [50, 2e4] },
    { id: "pow", n: "Powdered iron", ur: "75", mu: 75, bs: 1, rho: 1, tc: 665, k: 1798, a: 1.02, b: 1.89, use: "Inductors that carry DC: the gap is built in", f: [1e3, 1e5] }];
  G.mat = (id) => G.MAT.find((m) => m.id === id);
  G.loss = (m, f, B) => m.k * f ** m.a * B ** m.b;
  /* field of a straight round wire */
  G.wireB = (I, r, ro) => r < ro ? u0 * I * r / (2 * pi * ro * ro) : u0 * I / (2 * pi * r);
  G.twoWire = (D, ro) => u0 / pi * Math.log(D / (ro * Math.exp(-.25)));
  /* gapped core. Example: 12 x 15 mm ferrite, 10.3 cm path */
  G.CORE = { a: .012, b: .015, lc: .103, ur: 2000 };
  G.gap = (g, N, B = .2, c = G.CORE) => {
    const A = c.a * c.b, Rc = c.lc / (c.ur * u0 * A), Rg = g / (u0 * A), R = Rc + Rg, Rf = Rc + g / (u0 * (c.a + g) * (c.b + g)), We = (v, m) => B * B * v / (2 * m * u0);
    return { A, Rc, Rg, R, L: N * N / R, Lf: N * N / Rf, phi: B * A, Hc: B / (c.ur * u0), Hg: B / u0, I: B * A * R / N, Wc: We(A * c.lc, c.ur), Wg: We(A * g, 1), ueff: c.lc / (g + c.lc / c.ur) };
  };
  /* mutual inductance of two rings, by elliptic integrals */
  G.KE = (k2) => { let a = 1, b = sq(1 - k2), c = sq(k2), s = c * c / 2, p = .5; for (let i = 0; i < 30 && c > 1e-15; i++) { const an = (a + b) / 2; c = (a - b) / 2; b = sq(a * b); a = an; p *= 2; s += p * c * c; } const K = pi / (2 * a); return [K, K * (1 - s)]; };
  G.ring = (a, r, z) => { const k2 = 4 * a * r / (z * z + (a + r) ** 2), k = sq(k2), [K, E] = G.KE(k2); return u0 * sq(a * r) * 2 / k * ((1 - k2 / 2) * K - E); };
  G.selfRing = (r1, r2, h) => G.ring((r1 + r2) / 2, (r1 + r2) / 2, .2235 * (h + r2 - r1));
  /* ---- design rules ---- */
  const KT = sq(10 * 40 / (RHO * 10)); G.KT = KT;                               // hc 10 W/m2C, ka 40, kw 10
  G.Jind = (dT, ku, g, Ap) => KT * sq(dT / (ku * (1 + g))) / Ap ** .125;
  G.ApInd = (LI2, B, ku, dT, Ki = 1, g = 0) => (sq(1 + g) * Ki * LI2 / (B * KT * sq(ku * dT))) ** (8 / 7);
  G.uopt = (B, lc, Ki, P, ku, Wa, mlt) => B * lc * Ki / (u0 * sq(P * ku * Wa / (RHO * mlt)));
  const ETD49 = G.ETD49 = { n: "ETD49", Ac: 2.09e-4, lc: .114, Wa: 2.69e-4, Vc: 23.8e-6, mlt: .086, Ap: 5.62e-8, Rt: 11 };
  const TOR = G.TOR = { n: "55 mm toroid", Ac: .678e-4, lc: .0898, Wa: 3.8e-4, Vc: 6.09e-6, mlt: .0527, Ap: 2.58e-8 };
  const E55 = G.E55 = { n: "E55/28/21", Ac: 3.51e-4, lc: .124, Wa: 2.77e-4, Vc: 43.5e-6, mlt: .113, Ap: 9.72e-8, Rt: 10 };
  /* a family of similar cores, for choosing a size */
  G.SIZES = [["ETD34", .97 * 1.23], ["ETD39", 1.25 * 1.78], ["ETD44", 1.73 * 2.78 / 1.0], ["ETD49", 5.62], ["E55", 9.72], ["ETD59", 3.68 * 3.66]].map(([n, a]) => ({ n, Ap: a * 1e-8 }));
  G.buck = ({ I = 20, L = 34e-6, f = 8e4, dT = 15, Vi = 12, Vo = 6 } = {}) => {
    const c = ETD49, m = G.mat("n87"), D = Vo / Vi, dI = (Vi - Vo) * D / (L * f), Ip = I + dI / 2, LI2 = L * Ip * Ip, Ap = G.ApInd(LI2, .25, .8, dT), P = dT / c.Rt, uo = G.uopt(.25, c.lc, 1, P, .8, c.Wa, c.mlt), gmax = c.lc / uo, N = Math.max(1, Math.floor(sq(L / 188e-9))), J = G.Jind(dT, .8, 0, c.Ap);
    const R = G.hot(N * c.mlt * RHO / 16e-6, 70 + dT), Pcu = R * I * I, dB = (Vi - Vo) * D / (N * c.Ac * f), Pfe = c.Vc * G.loss(m, f, dB / 2), Bpk = u0 * (c.lc / .002 + 24) * N * Ip / c.lc;
    return { D, dI, Ip, LI2, Ap, P, uo, gmax, N, J, Aw: I / J, R, Pcu, dB, Pfe, Pt: Pcu + Pfe, Bpk: L * Ip / (N * c.Ac), fits: Ap <= c.Ap, c };
  };
  G.fwdL = ({ I = 1.9, L = 1.6e-3, f = 6e4, dT = 20, Vi = 12, Vo = 9 } = {}) => {
    const c = TOR, D = Vo / Vi, dI = (Vi - Vo) * D / (L * f), Ip = I + dI / 2, LI2 = L * Ip * Ip, Ap = G.ApInd(LI2, .35, .2, dT), Rt = .06 / sq(c.Vc), P = dT / Rt, uo = G.uopt(.35, c.lc, 1, P, .2, c.Wa, c.mlt), umax = .35 ** 2 * c.Ac * c.lc / (u0 * LI2), N = Math.round(1000 * sq(L * 1e3 / 117)), H = N * I / c.lc, J = G.Jind(dT, .2, 0, c.Ap), R = G.hot(N * c.mlt * .0218, 60 + dT), Pcu = R * I * I, dB = (Vi - Vo) * D / (N * c.Ac * f), Pfe = c.Vc * 231.8 * f ** 1.41 * (dB / 2) ** 2.56;
    return { D, dI, Ip, LI2, Ap, Rt, P, uo, umax, N, H, J, R, Pcu, dB, Pfe, Pt: Pcu + Pfe, c };
  };
  G.fly = ({ P = 240, L = 700e-6, f = 7e4, dT = 30, Vi = 325.3, Vo = 24, a = 6.2 } = {}) => {
    const c = E55, m = G.mat("n87"), D = a * Vo / (Vi + a * Vo), Io = P / Vo, Ip = P / (D * Vi), dIp = Vi * D / (L * f), Ipk = Ip + dIp / 2, y = dIp / Ipk, Kp = sq(D * (1 - y + y * y / 3)), Is = P / ((1 - D) * Vo), Ispk = Is + a * dIp / 2, Ks = sq((1 - D) * (1 - y + y * y / 3)), Ipr = Kp * Ipk, Isr = Ks * Ispk, Lg = (Vi * D) ** 2 / (2 * P * f), ku = .235, kup = ku / (1 + Isr / (a * Ipr)), LI2 = L * Ipk * Ipk;
    const Ap = (sq(3) * Kp * LI2 / (.2 * KT * sq(kup / ku) * sq(kup * dT))) ** (8 / 7), J = G.Jind(dT, ku, 2, c.Ap), Np = Math.round(sq(L / 496e-9)), Ns = Math.max(1, Math.round(Np / a)), T = 60 + dT, Rp = G.hot(Np * c.mlt * .0871 / 4, T), Rs = G.hot(Ns * c.mlt * 33.86e-4, T), Pcp = Rp * Ipr ** 2, Pcs = Rs * Isr ** 2, dB = Vi * D / (Np * c.Ac * f), Pfe = c.Vc * G.loss(m, f, dB / 2);
    return { D, Io, Ip, dIp, Ipk, y, Kp, Ks, Is, dIs: a * dIp, Ispk, Ipr, Isr, Lg, kup, LI2, Ap, J, Np, Ns, Rp, Rs, Pcp, Pcs, Pcu: Pcp + Pcs, dB, Pfe, Pt: Pcp + Pcs + Pfe, Pd: dT / c.Rt, cont: L > Lg, c };
  };
  /* ---- transformers ---- */
  G.Kv = { sine: () => 2 * pi / sq(2), square: () => 4, fwd: (D) => 1 / sq(D * (1 - D)), pp: (D) => 4 / sq(D) };
  G.VA = { res: 1 + sq(2), ind: pi / (2 * sq(2)) + pi / 2, fwd: (D) => 2 / sq(1 - D), pp: (D) => sq(2) + sq((1 + D) / D) };
  const HKA = 400, KC = 5.6;                                                     // hc ka, and kc
  G.Bo = (VA, f, dT, ku, Kv, k, a, kf = 1) => (HKA * dT) ** (2 / 3) / 2 ** (2 / 3) / (RHO * 10 * ku) ** (1 / 12) / (KC * k * f ** a) ** (7 / 12) * (Kv * f * kf * ku / VA) ** (1 / 6);
  G.ApT = (VA, f, B, dT, ku, Kv, kf = 1) => (sq(2) * VA / (Kv * f * B * kf * KT * sq(ku * dT))) ** (8 / 7);
  G.rect = ({ P = 1010, B = 1.5, f = 50, dT = 55 } = {}) => {
    const m = G.mat("si"), VA = G.VA.res * P, c = { Ac: 19.5e-4, Wa: 50.2e-4, Vc: 693e-6, mlt: .28, Ap: 979e-8 }, ku = .4, kf = .95, Bo = G.Bo(VA, f, dT, ku, 4.44, m.k, m.a, kf), A1 = G.ApT(VA, f, B, dT, ku, 4.44, kf);
    const a0 = KC * G.loss(m, f, B) / (RHO * 10 * ku), a1 = HKA * dT / (RHO * 10 * ku), a2 = (VA / (4.44 * f * B * kf * ku)) ** 2, A2 = A1 - (a0 * A1 ** 2 - a1 * A1 ** 1.75 + a2) / (2 * a0 * A1 - 1.75 * a1 * A1 ** .75);
    const Np = Math.round(230 / (4.44 * B * c.Ac * f)), Ns = Math.round(Np * 101 / 230), rw = G.hot(RHO, 40 + dT), J = sq((HKA * sq(c.Ap) * dT - c.Vc * G.loss(m, f, B)) / (rw * c.mlt * c.Wa * ku)), Ip = P / 230, Is = P / 101 / 2, Rp = G.hot(c.mlt * Np * 8.5e-3, 40 + dT), Rs = G.hot(c.mlt * Ns * 6.72e-3, 40 + dT), Pp = Ip * Ip * Rp, Ps = 2 * Is * Is * Rs, Pfe = c.Vc * G.loss(m, f, B), Pt = Pp + Ps + Pfe;
    return { VA, Bo, A1, A2, Np, Ns, J, Ip, Is, Rp, Rs, Pp, Ps, Pfe, Pt, eff: P / (P + Pt), c };
  };
  G.ks = (x) => x < 1.7 ? 1 + x ** 4 / (48 + .8 * x ** 4) : .25 + .5 * x + 3 / (32 * x);                        // skin effect, x = radius / skin depth
  G.fwdT = ({ f = 25e3, dT = 35 } = {}) => {
    const D = .75, Kv = G.Kv.fwd(D), P = 75, VA = G.VA.fwd(D) * P * 1.05, k = 37.2, a = 1.13, b = 2.07, c = { Ac: 1.25e-4, Vc: 11.5e-6, mlt: .069, Ap: 2.225e-8 }, Bo = G.Bo(VA, f, dT, .4, 2 * Kv, k, a), Bm = Math.min(.4, 2 * Bo), Ap = G.ApT(VA, f, Bm, dT, .4, Kv), Ntheory = sq(3) * 12 / (Kv * Bm * c.Ac * f), N = 9, Nr = N * (1 - D) / D, J = KT * sq(dT / .8) / c.Ap ** .125, Ip = P / (.5 * sq(3) * 12), Is = sq(D) * 7.5, x = .9e-3 / G.skin(f), R = G.hot(N * c.mlt * 6.72e-3, 40 + dT), Rac = R * G.ks(x), dB = 12 * D / (N * c.Ac * f), Pfe = c.Vc * k * f ** a * (dB / 2) ** b, Pp = Ip * Ip * Rac, Ps = Is * Is * Rac, Pt = Pp + Ps + Pfe;
    return { D, Kv, VA, Bo, Bm, Ap, Ntheory, N, Nr, J, Ip, Is, x, R, Rac, dB, Pfe, Pp, Ps, Pt, eff: P / (P + Pt), c, k, a, b };
  };
  G.pp = ({ f = 5e4, dT = 35, D = .67 } = {}) => {
    const Kv = G.Kv.pp(D), P = 312.5, VA = G.VA.pp(D) * P, k = 9.12, a = 1.24, b = 2, c = { Ac: 1.73e-4, Vc: 17.7e-6, mlt: .0777, Ap: 4.81e-8 }, Bo = Math.min(.4, G.Bo(VA, f, dT, .4, Kv, k, a)), Ap = G.ApT(VA, f, Bo, dT, .4, Kv), Ntheory = sq(D) * 36 / (Kv * Bo * c.Ac * f), N = 6, J = KT * sq(dT / .8) / c.Ap ** .125, Ip = P / 2 / (sq(.5) * sq(D) * 36), Is = 12.5 / 2 * sq(1 + D), R = G.hot(N * c.mlt * 5.8e-3, 75), B = D * 36 / (4 * f * N * c.Ac), Pfe = c.Vc * k * f ** a * B ** b, Pp = R * Ip * Ip, Ps = R * Is * Is, Pt = 2 * Pp + 2 * Ps + Pfe;
    return { D, Kv, VA, Bo, Ap, Ntheory, N, J, Ip, Is, R, B, Pfe, Pp, Ps, Pt, eff: P / (P + Pt), c, k, a, b };
  };
  /* total loss against flux density for a given core: copper falls as 1/(fB)^2, core rises */
  G.trade = (f, B) => { const m = f < 1000 ? G.mat("si") : { k: 9.12, a: 1.24, b: 2 }, q = f < 1000 ? { VA: 2438, Vc: 693e-6, Vw: .28 * 50.2e-4, Ap: 979e-8, Kv: 4.44, kf: .95, bs: 1.5 } : { VA: 935, Vc: 17.7e-6, Vw: .0777 * 2.78e-4, Ap: 4.81e-8, Kv: 4.88, kf: 1, bs: .4 }; const J = q.VA / (q.Kv * f * B * q.kf * .4 * q.Ap); return { cu: 2.2e-8 * q.Vw * .4 * J * J, fe: q.Vc * G.loss(m, f, B), bs: q.bs }; };
  G.tests = ({ Vsc, Isc, Psc, Voc, Ioc, Poc, a, VA, V1 }) => { const Z = Vsc / Isc, R = Psc / Isc ** 2, X = sq(Z * Z - R * R), Zf = Voc / Ioc, Rc = Voc ** 2 / Poc, Xc = 1 / sq(1 / Zf ** 2 - 1 / Rc ** 2), k = a * a, I1 = VA / V1; return { Z, R: R * k, X: X * k, Rc: Rc * k, Xc: Xc * k, I1, Pcu: I1 * I1 * R * k, Poc, eff: (x, pf) => { const o = x * VA * pf; return o / (o + Poc + x * x * I1 * I1 * R * k); }, reg: (x, pf) => x * I1 * (R * k * pf + X * k * sq(1 - pf * pf)) / V1 }; };
  G.TX = { Vsc: 8.18, Isc: 9.1, Psc: 27.4, Voc: 110, Ioc: .53, Poc: 18.5, a: 2, VA: 1000, V1: 220 };
  /* ---- complex helpers and Bessel functions ---- */
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], div = (a, b) => { const d = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, mag = (a) => Math.hypot(...a);
  G.I = (n, z) => { const q = mul(z, z).map((v) => v / 4); let t = n ? z.map((v) => v / 2) : [1, 0], s = [...t]; for (let k = 1; k < 160; k++) { t = mul(t, q).map((v) => v / (k * (k + n))); s = [s[0] + t[0], s[1] + t[1]]; if (mag(t) < 1e-16 * mag(s)) break; } return s; };
  G.J = (x, X) => mag(G.I(0, [x * X, x * X])) / mag(G.I(0, [X, X]));             // current density at fraction x of the radius, X = radius / skin depth
  G.kskin = (X) => { const z = [X, X]; return div(mul(z, G.I(0, z)), G.I(1, z))[0] / 2; };
  G.eddy = (D) => { const z = [D, D]; return div(G.I(1, z).map((v) => 2 * v), mul(z, G.I(0, z))); };            // toroid core impedance factor: [L/L0, -loss part]
  G.J0 = (x) => { x = Math.abs(x); if (x < 8) { const y = x * x; return (57568490574 + y * (-13362590354 + y * (651619640.7 + y * (-11214424.18 + y * (77392.33017 - y * 184.9052456))))) / (57568490411 + y * (1029532985 + y * (9494680.718 + y * (59272.64853 + y * (267.8532712 + y))))); } const z = 8 / x, y = z * z, q = x - .785398164; return sq(.636619772 / x) * (Math.cos(q) * (1 + y * (-.1098628627e-2 + y * (.2734510407e-4 + y * (-.2073370639e-5 + y * .2093887211e-6)))) - z * Math.sin(q) * (-.1562499995e-1 + y * (.1430488765e-3 + y * (-.6911147651e-5 + y * (.7621095161e-6 - y * .934935152e-7))))); };
  /* ---- windings at high frequency ---- */
  const { sinh, cosh, sin, cos } = Math, big = (D) => D > 18;
  const s1 = (D) => big(D) ? 1 : (sinh(2 * D) + sin(2 * D)) / (cosh(2 * D) - cos(2 * D)), s2 = (D) => big(D) ? 1 : (sinh(D) - sin(D)) / (cosh(D) + cos(D));
  G.dowell = (D, p) => D * (s1(D) + 2 * (p * p - 1) / 3 * s2(D));
  G.leakF = (D, p) => 3 / (2 * p * p * D) * ((big(D) ? 1 : (sinh(2 * D) - sin(2 * D)) / (cosh(2 * D) - cos(2 * D))) + 2 * (p * p - 1) / 3 * (big(D) ? 1 : (sinh(D) + sin(D)) / (cosh(D) + cos(D))));
  G.psi = (p) => (5 * p * p - 1) / 15;
  /* nine common current shapes. f(x) over one period 0..1; r2 = mean square, d2 = mean square of (di/dt)/w */
  const W2 = 4 * pi * pi;
  const ramp = (x, D, t) => x < t ? x / t : x < D - t ? 1 : x < D ? (D - x) / t : 0;
  G.WAVE = [
    { id: "sine", n: "Sine", f: (x) => sin(2 * pi * x), r2: () => .5, d2: () => .5 },
    { id: "half", n: "Half-sine pulses", D: 1, f: (x, D) => x < D ? sin(pi * x / D) : 0, r2: (D) => D / 2, d2: (D) => 1 / (8 * D) },
    { id: "bip", n: "Sine bursts, both ways", D: 1, f: (x, D) => { const h = x < .5 ? x : x - .5, s = x < .5 ? 1 : -1; return h < D / 2 ? s * sin(2 * pi * h / D) : 0; }, r2: (D) => D / 2, d2: (D) => 1 / (2 * D) },
    { id: "sq", n: "Square, both ways", D: 1, f: (x, D, t) => { x = (x + t / 2) % 1; return x < t ? 2 * x / t - 1 : x < D ? 1 : x < D + t ? 1 - 2 * (x - D) / t : -1; }, r2: (D, t) => 1 - 4 * t / 3, d2: (D, t) => 8 / t / W2 },
    { id: "pulse", n: "Pulses, one way", D: 1, f: ramp, r2: (D, t) => D - 4 * t / 3, d2: (D, t) => 2 / t / W2 },
    { id: "pp", n: "Pulses, both ways", D: 1, f: (x, D, t) => x < .5 ? ramp(x, D / 2, t) : -ramp(x - .5, D / 2, t), r2: (D, t) => D - 8 * t / 3, d2: (D, t) => 4 / t / W2 },
    { id: "tri", n: "Triangle", D: 1, f: (x, D) => { x = (x + D / 2) % 1; return x < D ? 2 * x / D - 1 : 1 - 2 * (x - D) / (1 - D); }, r2: () => 1 / 3, d2: (D) => 4 / (D * (1 - D)) / W2 },
    { id: "trip", n: "Triangle pulses", D: 1, f: (x, D) => x < D / 2 ? 2 * x / D : x < D ? 2 - 2 * x / D : 0, r2: (D) => D / 3, d2: (D) => 4 / D / W2 },
    { id: "trib", n: "Triangle pulses, both ways", D: 1, f: (x, D) => { const h = x < .5 ? x : x - .5, s = x < .5 ? 1 : -1; return h < D / 4 ? s * 4 * h / D : h < D / 2 ? s * (2 - 4 * h / D) : 0; }, r2: (D) => D / 3, d2: (D) => 16 / D / W2 }];
  G.wave = (id) => G.WAVE.find((w) => w.id === id);
  G.Dopt = (w, D, t, p) => (w.r2(D, t) / w.d2(D, t) / G.psi(p)) ** .25;
  const memo = {}; G.four = (w, D, t, N = 1024, H = 40) => { const key = [w.id, D, t]; if (memo[key]) return memo[key]; const y = Array.from({ length: N }, (_, i) => w.f((i + .5) / N, D, t)), h = [y.reduce((a, b) => a + b, 0) / N]; for (let n = 1; n <= H; n++) { let a = 0, b = 0; for (let i = 0; i < N; i++) { const q = 2 * pi * n * (i + .5) / N; a += y[i] * cos(q); b += y[i] * sin(q); } h.push(sq(2) * Math.hypot(a, b) / N); } return memo[key] = h; };     // h[0] DC, h[n] rms of harmonic n
  G.Reff = (w, D, t, d, p) => { const h = G.four(w, D, t); let s = h[0] ** 2, r = s; for (let n = 1; n < h.length; n++) { s += G.dowell(d * sq(n), p) * h[n] ** 2; r += h[n] ** 2; } return s / r / d; };           // against a foil one skin depth thick
  /* ampere-turn staircase for a layer order such as PPSSS */
  G.stack = (q) => { const p = [...q].filter((c) => c === "P").length, s = q.length - p; let H = 0; const h = [0]; for (const c of q) h.push(H += c === "P" ? 1 : -p / s); let J2 = 0; for (let i = 0; i < q.length; i++) J2 += h[i] ** 2 + h[i + 1] ** 2; let W = 0; for (let i = 0; i < q.length; i++) W += (h[i] ** 2 + h[i] * h[i + 1] + h[i + 1] ** 2) / 3; return { h, J2, W }; };
  G.leak = (N, mlt, b, w) => u0 * N * N * mlt * b / (3 * w);
  /* ---- cores at high frequency ---- */
  G.lamLoss = (t, f, B, s = 2e6) => pi * pi * f * f * s * t * t * B * B / 6;
  G.ki = (k, a, b) => k / (2 ** (b - 1) * pi ** (a - 1) * (1.1044 + 6.8244 / (a + 1.354)));
  G.igse = (m, f, dB, D) => G.ki(m.k, m.a, m.b) * dB ** m.b * f ** m.a * (D ** (1 - m.a) + (1 - D) ** (1 - m.a));                       // flux up in D, down in 1-D
  G.igsePP = (m, f, B, D) => G.ki(m.k, m.a, m.b) * (2 * B) ** m.b * f ** m.a * 2 * (D / 2) * (1 / (D / 2)) ** m.a;                      // flux up in D/2, rest, down in D/2, rest
  /* ---- capacitance ---- */
  const e0 = 8.854e-12; G.plate = (A, d) => e0 * A / d.reduce((s, [t, er]) => s + t / er, 0); G.coax = (r1, r2, l, er) => 2 * pi * er * e0 * l / Math.log(r2 / r1); G.twin = (r1, r2, D, l, er = 1) => 2 * pi * er * e0 * l / Math.acosh((D * D - r1 * r1 - r2 * r2) / (2 * r1 * r2));
  /* ---- planar coils: current crowds to the inside edge, so J falls as 1/r ---- */
  const KN = 1600, KM = 4e4, ks = Float64Array.from({ length: KN }, (_, i) => KM * ((i + .5) / KN) ** 2), dk = ks.map((_, i) => KM * 2 * (i + .5) / KN / KN), SS = {};
  const S = (r) => SS[r] ??= ks.map((k) => (G.J0(k * r[0]) - G.J0(k * r[1])) / k);
  const TURN = [[1.15e-3, 1.75e-3], [2e-3, 2.6e-3]], hh = 15e-6;
  const integ = (a, b, w) => { const x = S(a), y = S(b); let s = 0; for (let i = 0; i < KN; i++) s += x[i] * y[i] * w(ks[i]) * dk[i]; return u0 * pi * s / (hh * hh * Math.log(a[1] / a[0]) * Math.log(b[1] / b[0])); };
  const Q0 = (k) => 2 / k * (hh + (Math.exp(-k * hh) - 1) / k), Qz = (k) => 2 / (k * k) * (cosh(k * hh) - 1);
  G.planM = (a, b, z) => integ(TURN[a], TURN[b], z ? (k) => Qz(k) * Math.exp(-k * z) : Q0);
  G.lam = (k, t, ur) => { const p = (ur - 1) / (ur + 1), e = Math.exp(-2 * k * t); return p * (1 - e) / (1 - p * p * e); };
  const two = (w) => integ(TURN[0], TURN[0], w) + integ(TURN[1], TURN[1], w) + 2 * integ(TURN[0], TURN[1], w);
  let l1; G.planAir = () => l1 ??= two(Q0);
  G.planSub = (ur, t) => G.planAir() + two((k) => Qz(k) * G.lam(k, t, ur) * Math.exp(-k * 15e-6));
  G.planSand = (ur, t, s) => { const d = s / 2; return G.planAir() + two((k) => { const l = G.lam(k, t, ur), e = l * l * Math.exp(-2 * k * s); return Qz(k) * (2 * l * Math.exp(-2 * k * d) + 2 * e) / (1 - e); }); };
  /* ---- inductors that change with current ---- */
  const H0 = 100, HM = 1.3e6, VI = { N: 365, lc: .084, A: 2.072e-4 };
  G.urH = (H) => HM / (H + H0); G.VI = VI;
  const seg = (i, g, A) => { const ue = VI.lc / g, b = VI.N * i / g + H0 * ue - HM, c = HM * ue, ur = (-b + sq(b * b + 4 * H0 * c)) / (2 * H0); return u0 * VI.N ** 2 * A / g / (1 + ue / ur); };
  G.GAPS = { fixed: { n: "Fixed gap, 0.5 mm", g: [.5] }, swing: { n: "Stepped gap, 0.39 and 0.69 mm", g: [.39, .69] }, slope: { n: "Sloped gap, 0.2 to 1 mm", g: Array.from({ length: 40 }, (_, k) => .2 + .8 * (k + .5) / 40) } };
  G.Lvar = (kind, i) => { const g = G.GAPS[kind].g; return g.reduce((s, x) => s + seg(Math.abs(i), x * 1e-3, VI.A / g.length), 0); };
  G.Leff = (kind, i) => { const h = 1e-3, a = Math.max(0, i - h); return (G.Lvar(kind, i + h) * (i + h) - G.Lvar(kind, a) * a) / (i + h - a); };
  G.I80 = (g) => 5 * HM * g / (4 * VI.N);
  /* rectifier with a choke in front of its capacitor. The choke's stack is 40% thicker than in GAPS, so it has 40% more inductance at the same current. Returns one half cycle and the harmonics, amps rms */
  const pm = {}; G.pfc = (kind, P, { V = 220, f = 50, C = 330e-6, R = 2.5, L = 0 } = {}) => {
    const key = [kind, P, L]; if (pm[key]) return pm[key]; const n = 1500, dt = 1 / (2 * f) / n, w = 2 * pi * f, tab = Array.from({ length: 1201 }, (_, q) => kind === "const" ? L : kind === "none" ? 2e-3 : G.Leff(kind, q / 100) * 1.4); let i = 0, v = V * 1.3, out;
    for (let h = 0; h < 40; h++) { out = []; for (let k = 0; k < n; k++) { const s = V * sq(2) * sin(w * k * dt); i = Math.max(0, i + dt * (s - v - R * i) / tab[Math.min(1200, Math.round(i * 100))]); v = Math.max(60, v + dt * (i - P / v) / C); out.push([s, i, v]); } }
    const H = []; for (let m = 1; m <= 15; m += 2) { let a = 0, b = 0; for (let k = 0; k < n; k++) { const q = m * w * k * dt; a += out[k][1] * cos(q); b += out[k][1] * sin(q); } H.push(sq(2) * Math.hypot(a, b) / n); }
    const rms = sq(out.reduce((s, q) => s + q[1] ** 2, 0) / n), pin = out.reduce((s, q) => s + q[0] * q[1], 0) / n; return pm[key] = { w: out, H, rms, pf: pin / (V * rms), pk: Math.max(...out.map((q) => q[1])), pin };
  };
  G.LIM = [[3, 3.4], [5, 1.9], [7, 1], [9, .5], [11, .35], [13, 3.85 / 13], [15, 3.85 / 15]];                  // class D, mA per W
  G.soft = (k, t) => { const c = Math.cos(t); return Math.sign(c) * (1 - sq(1 - k * Math.abs(c))); };           // current / Imax in a softening inductor
  G.softTHD = (k) => { const N = 720; let r = 0, a = 0; for (let i = 0; i < N; i++) { const t = 2 * pi * (i + .5) / N, v = G.soft(k, t); r += v * v / N; a += 2 * v * Math.cos(t) / N; } return sq(Math.max(0, r - a * a / 2)) / (a / sq(2)); };
  /* solar panel feeding an 8 ohm load through a buck converter */
  G.SUN = [[200, 41.6, 1], [400, 41.6, 2], [600, 41.4, 3.1], [800, 41.3, 4.1]];
  G.mppt = (V, I, RL = 8, f = 2e4) => { const r = V / I, D = sq(RL / r); return { r, D, Lmin: D * D * (1 - D) * V / (2 * f * I), Io: D * V / RL }; };
  const PH = [[75, 1], [75, 80], [74.9, 159], [74, 239], [73.5, 398], [72.5, 557], [71.1, 796], [68.4, 1114], [64.1, 1592], [56.1, 2387], [44, 3979], [35, 5571], [27, 7958], [18, 13000]];
  G.Lpow = (i) => { const H = 72 * i / .0423; let k = 1; while (k < PH.length - 1 && PH[k][1] < H) k++; const [u1, h1] = PH[k - 1], [u2, h2] = PH[k], u = Math.max(8, u1 + (u2 - u1) * (H - h1) / (h2 - h1)); return u * u0 * 72 ** 2 * .179e-4 / .0423; };
  const lamT = Array.from({ length: 1401 }, (_, k) => 2 * G.Lpow(k / 100) * k / 100), iOf = (l) => { if (l <= 0) return 0; let a = 0, b = 1400; while (b - a > 1) { const m = (a + b) >> 1; lamT[m] < l ? a = m : b = m; } return (a + (l - lamT[a]) / (lamT[b] - lamT[a])) / 100; };
  G.buckI = (k, varL, n = 400) => { const [, V, Ip] = G.SUN[k], q = G.mppt(V, Ip), T = 5e-5, dt = T / n, Lc = 21.9e-6, run = (vo) => { let l = 0, i = 0, o = [], s = 0; for (let c = 0; c < 60; c++) { o = []; s = 0; for (let j = 0; j < n; j++) { l = Math.max(0, l + dt * ((j < q.D * n ? V : 0) - vo - .02 * i)); i = varL ? iOf(l) : l / Lc; o.push(i); s += i / n; } } return { o, s }; }; let a = .1, b = V; for (let c = 0; c < 26; c++) { const m = (a + b) / 2; run(m).s > m / 8 ? a = m : b = m; } const r = run((a + b) / 2); return { ...r, vo: (a + b) / 2, q, dis: Math.min(...r.o) < 1e-6 }; };
  /* choke-input filter: share of the second harmonic that gets through */
  G.choke = (V, f, R, L) => { const Vdc = 2 * sq(2) * V / pi, x = 2 * pi * f * L / R; return { Vdc, Idc: Vdc / R, x, ok: x >= .4, Lmin: .4 * R / (2 * pi * f), I2: 4 * sq(2) * V / (3 * pi) / (4 * pi * f * L) }; };
  G.awg = (n) => { const d = .127e-3 * 92 ** ((36 - n) / 39); return { d, A: pi * d * d / 4, r: RHO / (pi * d * d / 4) }; };
  return G;
})();
