// Pure models: inputs in, every output out. No drawing code here.
const par = (...m) => 1 / m.reduce((t, x) => t + 1 / x, 0);
const PAIR = { '1': ['CB', 'open'] };
const M = {};

M.p1 = (s) => {
  const fibre = s.tech === 'fibre';
  const perBay = fibre ? 1 : Math.ceil((2 * s.sig) / 24);
  const cables = perBay * s.bays;
  const cores = fibre ? 2 * s.bays : 2 * s.sig * s.bays;
  const dia = fibre ? 0.010 : 0.025;
  const area = cables * Math.PI * dia * dia / 4;
  return { cores, cables, perBay, km: cores * s.dist / 1000, cableKm: cables * s.dist / 1000, fill: 100 * area / 0.5 };
};

M.p2 = (s) => {
  const yardLocal = s.yard === 'L', bayLocal = s.bay === 'L';
  const allowed = yardLocal ? ['yard'] : bayLocal ? ['bay'] : ['station', 'ncc'];
  const relay = s.from === 'relay';
  const ok = relay || allowed.includes(s.from);
  let stop = null;
  if (!ok) {
    if (s.from === 'yard') stop = 'yard';
    else if (yardLocal) stop = 'yard';
    else stop = 'bay';
  }
  return { ok, stop, allowed, relay, breaker: ok ? 'open' : 'closed', symbol: !ok ? 'steady, filled' : relay ? 'flashing, empty' : 'steady, empty' };
};

M.p3 = (s) => {
  const right = { interlock: 'goose', event: 'mms', sample: 'sv' }[s.msg];
  const pubsub = s.svc !== 'mms';
  const frames = pubsub ? 1 : 2 * s.n;
  return { right, fit: right === s.svc, pubsub, frames, bus: s.msg === 'sample' ? 'Process bus' : 'Station bus' };
};

// Switchyard as a graph. Circuits c1..c4; buses A and B; breakers join two nodes.
const YARD = {
  half: { cb: { Q1: ['A', 'c1'], Q2: ['c1', 'c2'], Q3: ['c2', 'B'], Q4: ['A', 'c3'], Q5: ['c3', 'c4'], Q6: ['c4', 'B'] }, side: 'Q1', mid: 'Q2' },
  dbl: { cb: { Q1: ['A', 'c1'], Q2: ['B', 'c2'], Q3: ['A', 'c3'], Q4: ['B', 'c4'], Q5: ['A', 'B'] }, side: 'Q1', mid: 'Q5' },
};
M.p4 = (s) => {
  const y = YARD[s.scheme], cb = y.cb, open = {}, stuck = s.stick === 'none' ? null : y[s.stick];
  let asked = false;
  const zone = new Set();
  if (s.fault !== 'none') {
    zone.add(s.fault);
    for (let go = true; go;) {
      go = false;
      for (const [q, [a, b]] of Object.entries(cb)) {
        const ina = zone.has(a), inb = zone.has(b);
        if (ina === inb) continue;
        if (q === stuck) { asked = true; zone.add(a); zone.add(b); go = true; } else open[q] = true;
      }
    }
    for (const [q, [a, b]] of Object.entries(cb)) if (zone.has(a) && zone.has(b) && q !== stuck) open[q] = true;
  }
  const nodes = ['A', 'B', 'c1', 'c2', 'c3', 'c4'];
  const near = (n) => Object.entries(cb).filter(([q, e]) => !open[q] && e.includes(n)).map(([, e]) => (e[0] === n ? e[1] : e[0]));
  const live = {};
  for (const n of nodes) live[n] = !zone.has(n);
  const lost = ['c1', 'c2', 'c3', 'c4'].filter((c) => {
    if (zone.has(c)) return true;
    const seen = new Set([c]), q = [c];
    while (q.length) for (const m of near(q.pop())) if (!seen.has(m)) { seen.add(m); q.push(m); }
    return !['c1', 'c2', 'c3', 'c4'].some((o) => o !== c && seen.has(o));
  });
  const trips = Object.keys(open);
  return { open, trips, lost, nLost: lost.length, live, zone: [...zone], stuck, asked, rating: (s.scheme === 'half' ? 2 : 1) * s.load, breakers: Object.keys(cb).length };
};

const MU0 = 4e-7 * Math.PI;
M.p5 = (s) => {
  const fibre = s.wire === 'fibre';
  const area = s.wire === 'one' ? 0.25 : 10;
  const m = fibre ? 0 : MU0 * area / (2 * Math.PI * s.d);
  const screen = s.screen === 'both' ? 0.1 : 1;
  const v = 2 * Math.PI * s.f * 1e3 * m * s.i * screen;
  return { area: fibre ? 0 : area, m: m * 1e9, v, pct: 100 * v / 4000, ok: v < 4000, screen };
};

M.p6 = (s) => {
  const err = s.gps === 'on' ? 0.001 : s.ppm * s.min * 0.06;
  const t2 = s.gap - err;
  const r1 = 0, r2 = Math.round(t2);
  const order = r2 > r1 ? 'right' : r2 < r1 ? 'wrong' : 'same';
  return { err, t2, r2: r2 === 0 ? 0 : r2, order };
};

M.p7a = (s) => {
  const no = (reason, kind, page) => ({ ok: false, reason, kind, page });
  const yes = { ok: true, reason: 'No interlock or blocking condition stands in the way', kind: 'None', page: 84 };
  if (s.di !== 'open' && s.es === 'closed') return no('The disconnector and earthing switch are mechanically interlocked, so they are never both closed', 'Impossible state', 34);
  if (s.cmd === 'openCB' || s.cmd === 'closeCB') {
    if (s.gas === 'low') return no('SF6 pressure is too low to put out the arc safely', 'Blocking', 84);
  }
  if (s.cmd === 'closeCB') {
    if (s.cb === 'closed') return no('The breaker is already closed', 'No action', 84);
    if (s.di === 'transit') return no('An associated disconnector is still moving', 'Interlocking', 84);
    if (s.es === 'closed') return no('The circuit is connected to earth', 'Interlocking', 84);
  }
  if (s.cmd === 'openCB' && s.cb === 'open') return no('The breaker is already open', 'No action', 84);
  if (s.cmd === 'openDI' || s.cmd === 'closeDI') {
    if (s.cmd === 'openDI' && s.di === 'open') return no('The disconnector is already open', 'No action', 84);
    if (s.cmd === 'closeDI' && s.di === 'closed') return no('The disconnector is already closed', 'No action', 84);
    if (s.cb === 'closed') return no('The breaker is closed, and a disconnector cannot break or make load current', 'Interlocking', 84);
    if (s.es === 'closed') return no('The feeder earthing switch is closed', 'Interlocking', 117);
  }
  if (s.cmd === 'closeES') {
    if (s.es === 'closed') return no('The earthing switch is already closed', 'No action', 84);
    if (s.di !== 'open') return no('The associated disconnector is not open', 'Interlocking', 117);
    if (s.volt === 'yes') return no('Voltage is present on the line', 'Interlocking', 84);
  }
  return yes;
};

M.p7b = (s) => {
  const vb = 115, live = s.line === 'live';
  const dv = live ? 100 * Math.abs(s.v - vb) / vb : 0;
  const a = s.ph * Math.PI / 180;
  const across = live ? Math.sqrt(vb * vb + s.v * s.v - 2 * vb * s.v * Math.cos(a)) : vb;
  const okV = dv <= 5, okF = Math.abs(s.df) <= 0.1, okP = Math.abs(s.ph) <= 10;
  return { dv, across, okV, okF, okP, slip: 360 * s.df, dead: !live, ok: live ? okV && okF && okP : true, passed: live ? okV + okF + okP : null };
};

const tapStep = 0.0125, dropFull = 0.06;
M.p7c = (s) => {
  const at = (t) => 115 * (s.vp / 230) * (1 + tapStep * t) - 115 * dropFull * s.load / 100;
  let tap = s.tap;
  if (s.mode === 'auto') {
    let best = 1e9;
    for (let t = -8; t <= 8; t++) { const e = Math.abs(at(t) - 115); if (e < best - 1e-9) { best = e; tap = t; } }
  }
  const v = at(tap), dev = 100 * (v - 115) / 115;
  return { tap, v, dev, ok: Math.abs(dev) <= 5, end: Math.abs(tap) === 8, moves: Math.abs(tap - s.tap) };
};

M.p8 = (s) => {
  const x = s.fault === 'stuck' ? Math.min(s.x, 60) : s.x;
  const c1 = x <= 5, c3 = x >= 95, c2 = x > 5, c4 = x < 95;
  let bits, shown;
  if (s.pair === 'two') {
    const o = c1 ? 1 : 0, c = c3 && s.fault !== 'wire' ? 1 : 0;
    bits = `${o}${c}`;
    shown = { '10': 'Open', '01': 'Closed', '00': 'In transit', '11': 'Invalid' }[bits];
  } else {
    bits = c4 ? '1' : '0';
    shown = c4 ? 'Open' : 'Closed';
  }
  const truth = c1 ? 'Open' : c3 ? 'Closed' : 'In transit';
  const alarm = s.pair === 'two' && bits === '00' && s.t > 10;
  return { x, c1, c2, c3, c4, bits, shown, truth, honest: shown === truth, alarm };
};

M.p9 = (s) => {
  const poles = s.drive === 'pole' ? 3 : 1;
  const cbIn = 2 * poles + 2 + 12, diIn = 5 * s.di, esIn = 2;
  const inputs = (cbIn + diIn + esIn) * s.bays, outputs = (3 + 2 * s.di) * s.bays;
  const k = 1 + s.spare / 100;
  const inCards = Math.ceil(inputs * k / s.ch - 1e-9), outCards = Math.ceil(outputs * k / 8 - 1e-9);
  const cards = inCards + outCards;
  return { cbIn, diIn: diIn, esIn, inputs, outputs, inCards, outCards, cards, slots: 8, free: 8 - cards, fits: cards <= 8, spareIn: inCards * s.ch - inputs };
};

const dnpBytes = (app) => { let left = app, t = 0, n = 0; while (left > 0) { const a = Math.min(249, left); const u = a + 1; t += 10 + u + 2 * Math.ceil(u / 16); left -= a; n++; } return { t, n }; };
M.p10 = (s) => {
  const req = dnpBytes(12).t, rep = dnpBytes(s.b), one = dnpBytes(20).t;
  const each = (req + rep.t) * 10 / s.baud + 0.05;
  const cycle = each * s.n;
  const own = one * 10 / s.baud + 0.05;
  return { req, rep: rep.t, frames: rep.n, each, cycle, age: s.mode === 'poll' ? cycle : own, own };
};

M.p11a = (s) => {
  const link = 12e6, coupler = 1e6, conv = 3e5;
  const seg1 = par(s.bc * 1e3, link), seg2 = par(coupler, link), arm = par(s.sc * 1e3, link, s.hmi * 1e3), seg4 = par(conv, link);
  const seg3 = s.red === 'single' ? arm : s.red === 'sum' ? 2 * arm : 1.5 * arm;
  const top = s.path === 'book' ? seg3 + seg4 : par(seg3, seg4);
  const sys = par(seg1, seg2, top);
  const a = sys / (sys + s.mttr);
  return { seg1, seg2, arm, seg3, seg4, top, sys, a: 100 * a, down: (1 - a) * 8766 * 60, cls: a >= 0.9995 ? 'A3' : a >= 0.9975 ? 'A2' : a >= 0.99 ? 'A1' : 'below A1' };
};

const NET = {
  single: { nodes: ['S1'], links: [['HMI', 'S1'], ...[1, 2, 3, 4, 5, 6].map((i) => ['S1', 'E' + i])], trunk: ['HMI', 'S1'], rate: ['low', 'high', 'high'] },
  double: { nodes: ['S1', 'S2'], links: [['HMI', 'S1'], ['HMI', 'S2'], ...[1, 2, 3, 4, 5, 6].flatMap((i) => [['S1', 'E' + i], ['S2', 'E' + i]])], trunk: ['HMI', 'S1'], rate: ['high', 'high', 'high'] },
  ring: { nodes: ['S0', 'S1', 'S2', 'S3'], links: [['HMI', 'S0'], ['S0', 'S1'], ['S1', 'S2'], ['S2', 'S3'], ['S3', 'S0'], ['S1', 'E1'], ['S1', 'E2'], ['S2', 'E3'], ['S2', 'E4'], ['S3', 'E5'], ['S3', 'E6']], trunk: ['S0', 'S1'], rate: ['high', 'medium', 'low'] },
  cross: { nodes: ['T1', 'T2', 'S1', 'S2'], links: [['HMI', 'T1'], ['HMI', 'T2'], ['T1', 'S1'], ['T1', 'S2'], ['T2', 'S1'], ['T2', 'S2'], ['S1', 'E1'], ['S1', 'E2'], ['S1', 'E3'], ['S2', 'E4'], ['S2', 'E5'], ['S2', 'E6']], trunk: ['T1', 'S1'], rate: ['medium', 'high', 'high'] },
};
M.p11b = (s) => {
  const net = NET[s.top], dead = s.fail === 'node' ? 'S1' : null;
  const same = (a, b) => (a[0] === b[0] && a[1] === b[1]);
  const cut = s.fail === 'trunk' ? net.trunk : s.fail === 'leaf' ? ['S1', 'E1'] : null;
  const up = net.links.filter((l) => !(cut && same(l, cut)) && !l.includes(dead));
  const dist = { HMI: 0 }, q = ['HMI'];
  while (q.length) { const n = q.shift(); for (const [a, b] of up) { const m = a === n ? b : b === n ? a : null; if (m && !(m in dist)) { if (/^E/.test(n)) continue; dist[m] = dist[n] + 1; q.push(m); } } }
  const ied = [1, 2, 3, 4, 5, 6].map((i) => 'E' + i), ok = ied.filter((e) => e in dist);
  return { net, dead, cut, ok, reach: ok.length, links: net.links.length, hops: ok.length ? Math.max(...ok.map((e) => dist[e])) : 0, rate: net.rate, dist };
};

const VMIN = 70;
M.p12 = (s) => {
  const v0 = s.v * (1 - s.rip / 100);
  const c = s.c * 1e-6;
  const hold = v0 <= VMIN ? 0 : 1000 * c * (v0 * v0 - VMIN * VMIN) / (2 * s.p);
  const e = v0 * v0 - 2 * s.p * (s.t / 1000) / c;
  const vEnd = Math.sqrt(Math.max(0, e));
  return { v0, hold, vEnd, ok: s.t <= hold, margin: hold - s.t };
};

M.p13 = (s) => {
  const peak = Math.max(0, (s.r - s.c) * s.T), stored = Math.min(peak, s.B), lost = Math.max(0, peak - s.B);
  return { total: s.r * s.T, peak, stored, lost, fill: 100 * stored / s.B, drain: stored / s.c, full: s.r > s.c ? s.B / (s.r - s.c) : Infinity };
};

M.p14 = (s) => {
  const rExp = 0.0175 * 2 * s.len / s.a;
  const r = s.fault === 'ok' ? rExp : s.fault === 'loose' ? rExp + 30 : Infinity;
  const coil = 22, vCoil = r === Infinity ? 0 : 110 * coil / (coil + r);
  return { rExp, r, vCoil, pct: 100 * vCoil / 110, trips: vCoil >= 77, cross: s.fault === 'cross' };
};

const TASKS = [['station'], ['bay', 'station'], ['bay'], ['relay'], ['aux'], ['process', 'iec'], ['iec', 'tools'], ['general', 'iec']];
M.p15 = (s) => {
  const open = TASKS.map((t) => t.every((k) => s[k] === 'on'));
  const n = open.filter(Boolean).length, mods = ['station', 'bay', 'relay', 'aux', 'process', 'general', 'iec', 'tools'].filter((k) => s[k] === 'on').length;
  return { open, n, mods, tasks: TASKS };
};

const WEEKS = [6, 10, 4, 16, 8, 3, 10, 6];
M.p16 = (s) => {
  let redo = 0;
  for (let i = s.in - 1; i < s.at - 1; i++) redo += WEEKS[i];
  const add = redo * s.share / 100, base = WEEKS.reduce((a, b) => a + b, 0);
  return { redo, add, base, total: base + add, pct: 100 * add / base, passed: Math.max(0, s.at - s.in), start: WEEKS.slice(0, s.at - 1).reduce((a, b) => a + b, 0) };
};

M.p17 = (s) => {
  let left = s.n; const c = [];
  for (const e of [s.e1, s.e2, s.e3, s.e4]) { const x = left * e / 100; c.push(x); left -= x; }
  return { c1: c[0], c2: c[1], c3: c[2], c4: c[3], left, ok: left <= 2 };
};

M.p18 = (s) => {
  const ssd = s.sld === 'yes' ? 1 : 0, icd = s.icd === 'yes' ? s.n : s.n - 1;
  const scd = ssd && icd === s.n ? 1 : 0, cid = scd ? s.n : 0;
  const iid = scd && s.chg === 'back' ? 1 : 0;
  const match = !scd ? 0 : s.chg === 'lone' ? s.n - 1 : s.n;
  const redo = !scd ? 0 : s.chg === 'none' ? 0 : s.chg === 'lone' ? 1 : 1 + s.n;
  return { ssd, icd, scd, cid, iid, files: ssd + icd + scd + cid + iid, match, redo, stop: !ssd ? 'SST' : icd < s.n ? 'SCT' : '' };
};

M.p19 = (s) => {
  const e = 360 * s.f * s.dt * 1e-6, pmax = 230 * 230 / 60;
  const p = pmax * Math.sin(s.d * Math.PI / 180), q = pmax * Math.sin((s.d + e) * Math.PI / 180);
  return { e, meas: s.d + e, p, q, err: q - p, tve: 200 * Math.sin(e * Math.PI / 360) };
};
if (typeof module !== 'undefined') module.exports = { M, WEEKS, TASKS, NET, YARD };
