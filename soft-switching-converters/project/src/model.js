/* The maths. One function per chapter: inputs in SI units, everything out. No drawing here.
   Sources are equation numbers in Ruan, Soft-Switching PWM Full-Bridge Converters (Wiley, 2014). */
const { sqrt, sin, cos, asin, tan, exp, PI, min, max, abs } = Math;
const VD = 1.5, VL = 0.1;                       // diode and inductor drops used in the book's example
const cEff = (c25, V) => 4 / 3 * c25 * sqrt(25 / V);   // eq 3.55

/* A wave is a list of intervals. Each has a length d and f(tau) giving the instantaneous values. */
function wave(segs, extra = {}) {
  let t = 0; const out = [];
  for (const s of segs) if (s.d > 1e-15) { out.push({ ...s, t0: t, t1: t + s.d }); t += s.d; }
  const w = { segs: out, dur: t, ...extra };
  w.seg = (x) => out.find((s) => x < s.t1) || out[out.length - 1];
  w.at = (x) => { const s = w.seg(x); return { lead: s.lead, lag: s.lag, ...s.f(min(max(x - s.t0, 0), s.d)) }; };
  return w;
}
const FLIP = { 1: 3, 3: 1, 2: 4, 4: 2, c: "c", x: null };
/* The second half cycle repeats the first with the bridge polarity reversed. */
const mirror = (s) => ({ ...s, second: true, lead: FLIP[s.lead], lag: FLIP[s.lag], f: (t) => { const v = s.f(t), o = { ...v }; for (const k of ["vAB", "ip", "iLr", "vCb"]) if (k in v) o[k] = -v[k]; if ("i1" in v) [o.i1, o.i2] = [v.i2, v.i1]; if ("L1" in v) [o.L1, o.L2] = [v.L2, v.L1]; return o; } });
const both = (h, extra) => wave([...h, ...h.map(mirror)], extra);
const lin = (a, b, d) => (t) => a + (b - a) * (d ? t / d : 1);

/* 1. The ideal bridge ------------------------------------------------------ */
function ch1({ Vin, K, D, Io, Lf, fs }) {
  const h = 1 / fs / 2, on = D * h, vs = Vin / K, Vout = D * vs - VD - VL, rip = (vs * (1 - D)) * on / Lf;
  const lo = Io - rip / 2, hi = Io + rip / 2, ccm = lo > 0;
  const mk = (iL, act) => ({ vAB: act ? Vin : 0, vr: act ? vs : 0, iL: max(iL, 0), ip: act ? max(iL, 0) / K : 0 });
  const w = both([
    { key: "active", d: on, lead: 1, lag: 4, f: (t) => mk(lin(lo, hi, on)(t), 1) },
    { key: "off", d: h - on, lead: null, lag: null, f: (t) => mk(lin(hi, lo, h - on)(t), 0) }]);
  const K0 = K / 2;                                 // Table 1.1 is written for a forward converter of ratio K0
  const table = [["single", 2 * Vin, K0, Io / K0, 1, 1], ["dual", Vin, K0, Io / K0, 2, 1], ["pushpull", 2 * Vin, 2 * K0, Io / (2 * K0), 2, 2], ["half", Vin, K0, Io / K0, 2, 2], ["full", Vin, 2 * K0, Io / (2 * K0), 4, 2]]
    .map(([id, v, k, i, n, r]) => ({ id, v, k, i, n, r, va: v * i * n }));
  return { out: { Vo: Vout, vs, rip, ip: Io / K, Dneed: (54 + VD + VL) / vs, Vsw: Vin }, ccm, table, wave: w };
}

/* 2. The nine switching patterns ------------------------------------------- */
function ch2({ A, B, zero, D }) {
  const n = (B - 1) * 3 + A, h = 1, z = h - D, segs = [], e = .02;
  const ring = (d, a) => (t) => ({ vAB: a * exp(-t * 9) * cos(t * 70), ip: -.10 * a * exp(-t * 9) * sin(t * 70), vr: 0 });
  const reset = zero === "reset", rev = .05, tr = min(.12, z * .4);
  const act = { key: "active", d: D - rev, lead: 1, lag: 4, f: () => ({ vAB: 1, ip: 1, vr: 1 }) };
  segs.push(act);
  const lag = B === 3 ? "late" : B === 2 ? "mid" : "same";
  let verdict;
  if (B === 1) {
    segs.push({ key: "both", d: e, lead: "c", lag: "c", f: (t) => ({ vAB: 1 - 2 * t / e, ip: 1, vr: 0 }) });
    segs.push({ key: "return", d: rev, lead: 3, lag: 2, f: (t) => ({ vAB: -1, ip: 1 - t / rev, vr: 0 }) });
    segs.push({ key: "ring", d: max(z - e - rev, .001), lead: null, lag: null, f: ring(z, -1) });
    segs.push({ key: "rev", d: rev, lead: 3, lag: 2, f: (t) => ({ vAB: -1, ip: -t / rev, vr: 0 }) });
    verdict = { lead: "hard", lag: "hard" };
  } else {
    segs.push({ key: "lead", d: e, lead: "c", lag: 4, f: (t) => ({ vAB: 1 - t / e, ip: 1, vr: 1 - t / e }) });
    const avail = z - e, split = B === 2 ? avail * .55 : avail;
    if (reset) {
      segs.push({ key: "reset", d: tr, lead: 3, lag: 4, f: (t) => ({ vAB: 0, ip: 1 - t / tr, vr: 0 }) });
      segs.push({ key: "idle", d: max(avail - tr, .001), lead: null, lag: null, f: () => ({ vAB: 0, ip: 0, vr: 0 }) });
      segs.push({ key: "rev", d: rev, lead: 3, lag: 2, f: (t) => ({ vAB: -1, ip: -t / rev, vr: 0 }) });
      verdict = { lead: A === 3 ? "zvs" : "lost", lag: "zcs" };
    } else {
      segs.push({ key: "hold", d: max(split - e, .001), lead: 3, lag: 4, f: () => ({ vAB: 0, ip: 1, vr: 0 }) });
      segs.push({ key: "lagc", d: e, lead: 3, lag: "c", f: (t) => ({ vAB: -t / e, ip: 1, vr: 0 }) });
      if (B === 2) {
        segs.push({ key: "return", d: rev, lead: 3, lag: 2, f: (t) => ({ vAB: -1, ip: 1 - t / rev, vr: 0 }) });
        segs.push({ key: "ring", d: max(avail - split - rev, .001), lead: 3, lag: null, f: ring(z, -1) });
        segs.push({ key: "rev", d: rev, lead: 3, lag: 2, f: (t) => ({ vAB: -1, ip: -t / rev, vr: 0 }) });
      } else segs.push({ key: "rev", d: rev, lead: 3, lag: 2, f: (t) => ({ vAB: -1, ip: 1 - 2 * t / rev, vr: 0 }) });
      verdict = { lead: "zvs", lag: B === 3 ? "zvs" : "light" };
    }
  }
  const len = segs.reduce((a, s) => a + s.d, 0); segs.forEach((s) => { s.d /= len; const f = s.f, q = len; s.f = (t) => { const v = f(t * q); return { ...v, iL: 1 }; }; });
  const extA = A === 1 ? 0 : A === 2 ? z / 2 : z, extB = B === 1 ? 0 : B === 2 ? z * .55 : z;
  const on = (t, a, b) => { for (const q of [-2, 0, 2]) if (t >= a + q && t < b + q) return 1; return 0; };
  const gate = { Q1: (t) => on(t, -extA, D), Q3: (t) => on(t, 1 - extA, 1 + D), Q4: (t) => on(t, 0, D + extB), Q2: (t) => on(t, 1, 1 + D + extB) };
  const good = B > 1 && (reset ? (A === 3) : B === 3);
  return { out: { n, ton: D, onA: D + extA, onB: D + extB }, verdict, good, gate, wave: both(segs) };
}

/* 3. The phase-shifted ZVS bridge ------------------------------------------- */
function ch3({ Vin, Io, Lr, fs, K = 3, Lf = 75e-6, C25 = 310e-12, tdLead = 200e-9, Vo = 54 }) {
  const h = 1 / fs / 2, C = cEff(C25, Vin), I2 = Io / K, need = (Vo + VD + VL) * K / Vin;
  const Z1 = sqrt(Lr / (2 * C)), w1 = 1 / sqrt(2 * Lr * C), swing = Z1 * I2;                 // eq 3.8
  const zvsLag = swing >= Vin, minLag = K * Vin / Z1, minLead = 2 * C * Vin * K / tdLead;   // eq 3.19, 3.57
  const zvsLead = Io >= minLead, t01 = min(2 * C * Vin / I2, tdLead);                         // eq 3.4
  const t23 = zvsLag ? asin(Vin / swing) / w1 : PI / 2 / w1;                                  // eq 3.10
  const Dloss = 4 * Lr * Io * fs / (K * Vin);                                                 // eq 3.22
  const Dsec = min(need, max(0, 1 - Dloss)), Vout = Dsec * Vin / K - VD - VL, holds = need + Dloss <= 1;
  const left = zvsLag ? 0 : Vin - swing, Phard = 2 * C * left * left * fs;                    // own estimate: C dV^2 per event, two events a cycle
  const Ip3 = zvsLag ? I2 * cos(w1 * t23) : 0, rev = Lr * (Ip3 + I2) / Vin, act = Dsec * h;
  const zero = max(h - act - t01 - t23 - rev, 0), a2 = h - t01 - zero - t23 - rev;
  const vs = Vin / K, base = { iL: Io };
  const w = both([
    { key: "active", d: a2, lead: 1, lag: 4, f: () => ({ ...base, vAB: Vin, ip: I2, vr: vs }) },
    { key: "lead", d: t01, lead: "c", lag: 4, f: (t) => { const v = max(0, 1 - I2 * t / (2 * C) / Vin); return { ...base, vAB: Vin * v, ip: I2, vr: vs * v }; } },
    { key: "zero", d: zero, lead: 3, lag: 4, f: () => ({ ...base, vAB: 0, ip: I2, vr: 0 }) },
    { key: "lag", d: t23, lead: 3, lag: "c", f: (t) => ({ ...base, vAB: -swing * sin(w1 * t), ip: I2 * cos(w1 * t), vr: 0 }) },
    { key: zvsLag ? "rev" : "revhard", d: rev, lead: 3, lag: 2, hot: zvsLag ? null : 2, f: (t) => ({ ...base, vAB: -Vin, ip: Ip3 - Vin / Lr * t, vr: 0 }) }]);
  const zoom = { v: (t) => t <= t23 ? min(Vin, swing * sin(w1 * t)) : zvsLag || t > t23 + 4e-9 ? Vin : swing, span: 200e-9, t23, swing };
  return { out: { need, Dloss, sum: need + Dloss, Vo: Vout, minLag, minLead, swing, t23, t01, Phard, left, C }, zvsLag, zvsLead, holds, zoom, wave: w,
    map: { lag: (V) => K * V * sqrt(2 * cEff(C25, V) / Lr), lead: (V) => 2 * cEff(C25, V) * V * K / tdLead } };
}
const ch3design = { Lr: (K, V, Dl, I, f) => K * V * Dl / (4 * I * f), Vsec: (D) => (54 + VD + VL) / D,
  Lf: (V, K, f, dI) => 54 / (2 * f * dI) * (1 - 54 / (V / K - VL - VD)), Cf: (V, K, f, L, dV) => 54 / (8 * L * 4 * f * f * dV) * (1 - 54 / (V / K - VL - VD)) };

/* 4. The auxiliary current source ------------------------------------------- */
function ch4({ net, Vin, Io, La, Cr, td, Ca = 2.2e-9, Lr = 5e-3, Ic = 0.07, K = 5.5, fs = 30e3 }) {
  const T = 1 / fs, I0 = Io / K, Ik = min(Ic, I0), Ia = net ? Vin / sqrt(La / (2 * Ca)) : 0;   // eq 4.31
  const Le = net ? La * Lr / (La + Lr) : Lr, Z = sqrt(Le / (2 * Cr)), w = 1 / sqrt(2 * Le * Cr), sum = Ik + Ia, swing = Z * sum;
  const reach = swing >= Vin, t01 = reach ? asin(Vin / swing) / w : Infinity;                   // eq 4.14
  const ipAt = (t) => Le / Lr * sum * (cos(w * t) - 1) + Ik, laAt = (t) => net ? Le / La * sum * (cos(w * t) - 1) + Ia : 0;  // eq 4.12, 4.13
  const t12 = reach ? Lr * max(ipAt(t01) + Ic, 0) / Vin : 0, t02 = t01 + t12;                   // time for Lr to reach saturation
  const tq = PI / 2 / w, early = td < t01, late = reach && td > t02, ok = reach && !early && !late;
  const vtd = early ? swing * sin(w * min(td, tq)) : Vin, left = early ? Vin - vtd : 0;
  const Dl = reach ? t12 / (T / 2) : NaN, build = PI / 2 * sqrt(2 * La * Ca), Phard = late ? NaN : 2 * Cr * left * left * fs;   // a late turn-on is not modelled
  const pre = .3e-6, end = 3.2e-6, stop = reach && !early ? t01 : td, js = 4e-8, segs = [];
  segs.push({ key: "before", d: pre, lead: 3, lag: 4, f: () => ({ vC4: 0, ip: I0, iLa: Ia, iL: Io, vr: 0 }) });
  segs.push({ key: net ? "aux" : "alone", d: stop, lead: 3, lag: "c", f: (t) => ({ vC4: min(Vin, swing * sin(w * min(t, tq))), ip: t < js ? I0 + (ipAt(t) - I0) * t / js : ipAt(t), iLa: laAt(t), iL: Io, vr: 0 }) });
  const ipS = ipAt(stop), laS = laAt(stop), lag2 = early ? "slam" : "clamp", d2 = max(Lr * (ipS + Ic) / Vin, 1e-9);
  segs.push({ key: lag2, d: d2, lead: 3, lag: 2, hot: early ? 2 : null, f: (t) => ({ vC4: Vin, ip: ipS - Vin / Lr * t, iLa: laS - (net ? Vin / La * t : 0), iL: Io, vr: 0 }) });
  const la2 = laS - (net ? Vin / La * d2 : 0), rest = max(end - pre - stop - d2, js * 2);
  segs.push({ key: late ? "toolate" : "power", d: rest, lead: 3, lag: 2, hot: late ? 2 : null, f: (t) => { const x = min(t / js, 1); return { vC4: Vin, ip: -Ic + (-I0 + Ic) * x, iLa: net ? max(la2 - Vin / La * t, -Ia) : 0, iL: Io, vr: x * Vin / K }; } });
  return { out: { Ia, swing, t01, t12, t02, Dl, ILa: reach ? laAt(t01) : NaN, minLoad: K * Ic, left, Phard, build, Z }, reach, early, late, ok, wave: wave(segs, { zero: pre }) };
}
function ch4design({ La, Ca, Ag = .9, t = 1.75e-6, V = 537 }) {
  const r = sqrt(La / Ca), as = asin(Ag), Le = t / sqrt(2) / Ag / as * r, Cr = Ag * t / sqrt(2) / as / r, Lr = La * Le / (La - Le), Ia = V / (r / sqrt(2));
  return { Le, Cr, Lr, Ia, Ic: Le / (2 * Lr) * Ia * (1 - sqrt(1 - Ag * Ag)) };               // eq 4.41 to 4.44
}

/* 5. The zero-current lagging leg ------------------------------------------- */
function ch5({ Vin, Io, Cb, Llk, K = 5.5, fs = 25e3, Cr = 15e-9, Vo = 54, Tz = .35e-6, td = 2.4e-6 }) {
  const T = 1 / fs, h = T / 2, I0 = Io / K, need = K * (Vo + VD) / Vin;
  const Vp = I0 / (2 * Cb) * need * h;                                                         // eq 5.15
  const t12 = Llk * I0 / Vp, Dreset = t12 / h, Dloss = Llk * I0 / (Vin + Vp) / h, Dz = Tz / h; // eq 5.9, 5.11
  const sum = need + Dreset + Dloss + Dz, t01 = min(2 * Cr * Vin / I0, td), minLead = K * 2 * Cr * Vin / td;   // eq 5.4, 5.27
  const act = need * h, room = h - act - t01, zcs = sum <= 1, left = max(0, 1 - max(room, 0) / t12) * I0;
  const t2 = min(t12, max(room - Llk * I0 / (Vin + Vp), 1e-9)), iEnd = I0 * (1 - t2 / t12), rev = Llk * (I0 + iEnd) / (Vin + Vp), hold = max(h - act - t01 - t2 - rev, 0);
  const a2 = h - t01 - t2 - rev - hold;
  const w = both([
    { key: "active", d: a2, lead: 1, lag: 4, f: (t) => ({ vAB: Vin, ip: I0, iL: Io, vr: (Vin + Vp - 2 * Vp * t / a2) / K, vCb: -Vp + 2 * Vp * t / a2 }) },
    { key: "lead", d: t01, lead: "c", lag: 4, f: (t) => ({ vAB: Vin * (1 - t / t01), ip: I0, iL: Io, vr: max(0, Vin * (1 - t / t01) - Vp) / K, vCb: Vp }) },
    { key: "reset", d: t2, lead: 3, lag: 4, f: (t) => ({ vAB: 0, ip: I0 - (I0 - iEnd) * t / t2, iL: Io, vr: 0, vCb: Vp }) },
    { key: "idle", d: hold, lead: null, lag: null, f: () => ({ vAB: 0, ip: 0, iL: Io, vr: 0, vCb: Vp }) },
    { key: zcs ? "rev" : "revhard", d: rev, lead: 3, lag: 2, hot: zcs ? null : 4, f: (t) => ({ vAB: -Vin, ip: iEnd - (I0 + iEnd) * t / rev, iL: Io, vr: 0, vCb: Vp }) }]);
  return { out: { need, Vp, t12, Dreset, Dloss, Dz, sum, stress: Vin + Vp, minLead, left, share: Vp / Vin }, zcs, zvsLead: Io >= minLead, wave: w };
}
const ch5design = { K: (V, D) => V / ((54 + VD) / D), Cb: (I, K, V, D, T) => I / K / (2 * .1 * V) * D * T / 2, Cr: (I, K, V, tail) => I / K * 3 * tail / (2 * V) };

/* 6. Ringing at the output rectifier ---------------------------------------- */
function ch6({ Vin, Lr, Cdr, K, clamp, Io = 100, Q = 14 }) {
  const C = 4 * Cdr / (K * K), Zr = sqrt(Lr / C), wr = 1 / sqrt(Lr * C), Ires = Vin / Zr, vs = Vin / K, I0 = Io / K;   // eq 6.1 to 6.4
  const a = wr / (2 * Q), tq = PI / 2 / wr, pre = 5e-8, end = 1e-6;
  const segs = [{ key: "before", d: pre, lead: 1, lag: 4, f: (t) => { const i = max(I0 - Vin / Lr * (pre - t), -I0); return { vr: 0, vD: 0, iLr: i, ip: i, iL: Io, vAB: Vin }; } }];
  const free = (t) => { const e = exp(-a * t), v = vs * (1 - cos(wr * t) * e), i = I0 + Ires * sin(wr * t) * e; return { vr: v, vD: 2 * v, iLr: i, ip: i, iL: Io, vAB: Vin }; };
  if (!clamp) segs.push({ key: "ring", d: end - pre, lead: 1, lag: 4, f: free });
  else {
    segs.push({ key: "rise", d: tq, lead: 1, lag: 4, f: free });
    const pk = I0 + Ires * exp(-a * tq);
    segs.push({ key: "clamp", d: end - pre - tq, lead: 1, lag: 4, f: () => ({ vr: vs, vD: 2 * vs, iLr: pk, ip: I0, iL: Io, vAB: Vin }) });
  }
  const peak = clamp ? 2 * vs : 2 * vs * (1 + exp(-PI / (2 * Q)));
  return { out: { peak, ideal: 4 * vs, flat: 2 * vs, Ires, f: wr / (2 * PI), E: .5 * Lr * Ires * Ires, Zr, C }, wave: wave(segs, { zero: pre }) };
}

/* 7. Resetting the clamping diode current ----------------------------------- */
function ch7({ ct, n, Vin, Cdr, heavy, Lr = 9e-6, K = 3.75, Lf = 23e-6, Vo = 54, fs = 100e3, Io = 20 }) {
  const k = ct ? n / 77 : 0, C = 4 * Cdr / (K * K), Zr = sqrt(Lr / C), w1 = 1 / sqrt(Lr * C), T = 1 / fs;
  const I = heavy ? Vin / Zr : Vin / (sqrt(2) * Zr), need = (Vo + VD + VL) * K / Vin, win = heavy ? need * T / 2 : 3e-6;   // eq 7.26, 7.29
  const natural = heavy ? (Vin / K - Vo) / Lf / K : 0, slope = k * Vin / Lr, total = slope + natural;                      // eq 7.27
  const tr = total ? I / total : Infinity, done = tr < win, book = k ? 1 / (k * w1) * (heavy ? 1 : 1 / sqrt(2)) : Infinity; // eq 7.28, 7.30
  const vs = Vin / K, I0 = Io / K, stress = 2 * vs * (1 + k), kmin = 5 * sqrt(2) / (T * w1), left = done ? 0 : I - total * win;
  const f = (on) => (t) => { const d = on ? max(I - total * t, 0) : 0, ip = heavy ? I0 + natural * t : 0; return { ip, iLr: heavy ? ip + d : -d, iD: d, iL: heavy ? Io : .3, vr: heavy ? vs * (1 + (on ? k : 0)) : 0, vAB: heavy ? Vin : 0 }; };
  const st = heavy ? { lead: 1, lag: 4 } : { lead: 3, lag: null }, on = min(tr, win);
  const w = wave([{ key: heavy ? "clamp" : "clampL", d: on, ...st, f: f(1) }, { key: "clear", d: win - on, ...(heavy ? st : { lead: null, lag: null }), f: (t) => f(0)(t + on) }]);
  return { out: { k, I, tr, book, stress, extra: 2 * k * vs, kmin, slope: total, left, win, held: .5 * Lr * I * I }, done, meets: k > kmin, wave: w };
}

/* 8. The current-doubler rectifier ------------------------------------------ */
function ch8({ Vin, Io, Lf, Cb, K = 1.5, Llk = .46e-6, Vo = 54, fs = 100e3, C25 = 720e-12, td = 7 * 44e-9 }) {
  const T = 1 / fs, h = T / 2, C = cEff(C25, Vin), IG = Vo * (Vin - 2 * K * Vo) * T / (2 * Lf * Vin), ccm = Io >= IG;     // eq 8.29
  const D = ccm ? 2 * K * Vo / Vin : sqrt(8 * Vo * Io * Lf / (((Vin / K) ** 2 - 2 * Vin * Vo / K) * T));           // eq 8.18, A15
  const lo = ccm ? Io / 2 - Vo * (2 - D) * T / (4 * Lf) : -sqrt(Vin * Vo * Io * T / (8 * Lf * (Vin - 2 * K * Vo)));        // eq 8.17, 8.28
  const hi = ccm ? Io / 2 + Vo * (2 - D) * T / (4 * Lf) : (3 - 4 * K * Vo / Vin) * -lo;                                     // eq 8.16, 8.27
  const neg = lo < 0, t45 = neg ? 2 * C * Vin * K / -lo : Infinity, zvsLag = t45 <= td, t12 = 2 * C * Vin * K / hi;        // eq 8.13, 8.6
  const w = 1 / sqrt(Llk * Cb), tz = h * (1 - D), y = D * T * w * tan(min(w * tz / 2, PI / 2 - 1e-6)) - 4, commutes = w * tz / 2 >= PI / 2 || y >= 0;   // eq 8.37
  const Vcb = max((Io * D * T / (4 * K * Cb) - w * Llk * hi / K * sin(w * tz)) / (1 + cos(w * tz)), Io * D * T / (8 * K * Cb));  // eq 8.35
  const LfMax = Vo * (Vin - K * Vo) * td / (fs * (4 * K * C * Vin * Vin + td * Vin * Io));                                 // eq 8.21
  /* waveforms */
  const on = D * h, up = (Vin / K - Vo) / Lf, dn = Vo / Lf, fall = ccm ? tz : (hi - lo - dn * on) / (2 * dn);
  const L1 = (t) => t < on ? lo + up * t : hi - dn * min(t - on, fall), L2 = (t) => { const s0 = L1(h); return s0 - dn * min(t, on + fall); };
  let tc = tz, I0 = hi / K;
  const ipRes = (t) => -Vcb / (w * Llk) * sin(w * t) + I0 * cos(w * t);
  for (let i = 1; i <= 400; i++) { const t = tz * i / 400; if (ipRes(t) <= -L2(on + t) / K) { tc = t; break; } }
  const met = tc < tz;
  const vEnd = Vcb;
  const mk = (t, vAB, ip, vr) => ({ vAB, ip, L1: L1(t), L2: L2(t), vr, vCb: t < on ? -vEnd + 2 * vEnd * t / on : vEnd });
  const tail = max(tz - tc, 0), tl = min(1.2e-7, tz * .15);
  const segs = [{ key: "active", d: on, lead: 1, lag: 4, f: (t) => mk(t, Vin, L1(t) / K, Vin / K) },
    { key: "leadc", d: tl, lead: "c", lag: 4, f: (t) => mk(on + t, Vin * (1 - t / tl), ipRes(t), 0) },
    { key: "drop", d: max(tc - tl, 0), lead: 3, lag: 4, f: (t) => mk(on + tl + t, 0, ipRes(tl + t), 0) },
    { key: "push", d: max(tail - tl, 0), lead: 3, lag: 4, f: (t) => mk(on + max(tc, tl) + t, 0, -L2(on + max(tc, tl) + t) / K, 0) },
    { key: zvsLag && met ? "lagc" : "lagfail", d: tail ? tl : 0, lead: 3, lag: "c", hot: zvsLag && met ? null : 2, f: (t) => mk(h - tl + t, -Vin * t / tl, -L2(h - tl + t) / K, 0) }];
  return { out: { D, hi, lo, IG, t45, t12, td, y, LfMax, Vcb: vEnd, tc, C, ripple: hi - lo }, ccm, neg, zvsLag: zvsLag && commutes, commutes, wave: both(segs) };
}
const cbMax = (Vin, Llk = .46e-6, K = 1.5) => { let a = 1e-7, b = 2e-5; for (let i = 0; i < 60; i++) { const m = sqrt(a * b), D = 2 * K * 54 / Vin, w = 1 / sqrt(Llk * m), th = w * 1e-5 * (1 - D) / 4; (th >= PI / 2 || D * 1e-5 * w * tan(th) >= 4) ? a = m : b = m; } return a; };
