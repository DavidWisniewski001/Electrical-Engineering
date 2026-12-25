// Structure only: control ranges, output formats, plots. All wording lives in text.js.
const nf = (v, d = 6) => (+v.toFixed(d)).toLocaleString(TXT.ui.loc, { maximumFractionDigits: d }), nx = (v, d) => v.toLocaleString(TXT.ui.loc, { minimumFractionDigits: d, maximumFractionDigits: d });
const n0 = (v) => nf(v, 0), n1 = (v) => nf(v, 1), n2 = (v) => nx(v, 2), n3 = (v) => nx(v, 3);
const big = (v) => v >= 100 ? n0(v) : v >= 10 ? n1(v) : n2(v);
const ohm = (v) => v === Infinity ? '∞' : n1(v);
const sweep = (id, key, a, b, f, n = 60) => (s) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, f(M[id]({ ...s, [key]: x }))]; });
// ctl: [key, min, max, step, start] or [key, [options], start]; out: [key, format, figure label]
const CFG = {
  p1: { ctl: [['tech', ['copper', 'fibre'], 'copper'], ['bays', 1, 12, 1, 6], ['sig', 20, 200, 10, 80], ['dist', 50, 600, 10, 250]], out: [['cores', n0], ['cables', n0, 'cables'], ['cableKm', n1], ['km', n1], ['fill', n1, 'fill']],
    plot: { x: 'sig', y: 'cableKm', lines: (s) => [['copper', sweep('p1', 'sig', 20, 200, (o) => o.cableKm)({ ...s, tech: 'copper' })], ['fibre', sweep('p1', 'sig', 20, 200, (o) => o.cableKm)({ ...s, tech: 'fibre' })]], at: (s, o) => [s.sig, o.cableKm] } },
  p2: { ctl: [['from', ['yard', 'bay', 'station', 'ncc', 'relay'], 'station'], ['yard', ['L', 'R'], 'R'], ['bay', ['L', 'R'], 'R']], out: [['result', String], ['stopAt', String], ['who', String], ['breaker', String, 'yard'], ['symbol', String]] },
  p3: { ctl: [['msg', ['interlock', 'event', 'sample'], 'interlock'], ['svc', ['goose', 'mms', 'sv'], 'mms'], ['n', 1, 8, 1, 4]], out: [['fitT', String], ['frames', n0, 'frames'], ['style', String], ['bus', String]],
    plot: { x: 'n', y: 'frames', lines: (s) => [['mms', sweep('p3', 'n', 1, 8, (o) => o.frames, 7)({ ...s, svc: 'mms' })], ['goose', sweep('p3', 'n', 1, 8, (o) => o.frames, 7)({ ...s, svc: 'goose' })]], at: (s, o) => [s.n, o.frames] } },
  p4: { ctl: [['scheme', ['half', 'dbl'], 'half'], ['fault', ['none', 'c1', 'A'], 'none'], ['stick', ['none', 'side', 'mid'], 'none'], ['load', 200, 1500, 50, 1000]], out: [['tripT', String], ['nLost', n0], ['lostT', String], ['rating', n0], ['breakers', n0]] },
  p5: { ctl: [['wire', ['two', 'one', 'fibre'], 'two'], ['screen', ['none', 'single', 'both'], 'none'], ['d', 2, 30, 1, 10], ['i', 100, 2000, 100, 500], ['f', 50, 1000, 50, 500]], out: [['m', n1, 'm'], ['v', n0, 'v'], ['pct', n1], ['area', n2, 'loop']],
    plot: { x: 'd', y: 'v', lines: (s) => [['', sweep('p5', 'd', 2, 30, (o) => o.v)(s)]], at: (s, o) => [s.d, o.v], limit: [['ef', 4000]] } },
  p6: { ctl: [['gps', ['on', 'off'], 'off'], ['gap', 1, 50, 1, 5], ['ppm', 1, 50, 1, 10], ['min', 0, 120, 1, 10]], out: [['err', n2, 'bc2'], ['t2', n1], ['orderT', String, 'list']],
    plot: { x: 'min', y: 'err', lines: (s) => [['off', sweep('p6', 'min', 0, 120, (o) => o.err)({ ...s, gps: 'off' })], ['on', sweep('p6', 'min', 0, 120, (o) => o.err)({ ...s, gps: 'on' })]], at: (s, o) => [s.min, o.err], limit: (s) => [['gap', s.gap]] } },
  p7a: { ctl: [['cmd', ['openCB', 'closeCB', 'openDI', 'closeDI', 'closeES'], 'openDI'], ['cb', ['open', 'closed'], 'closed'], ['di', ['open', 'transit', 'closed'], 'closed'], ['es', ['open', 'closed'], 'open'], ['volt', ['no', 'yes'], 'no'], ['gas', ['ok', 'low'], 'ok']], out: [['res', String, 'bc'], ['kind', String], ['reason', String]] },
  p7b: { ctl: [['line', ['live', 'dead'], 'live'], ['v', 95, 130, 0.5, 112], ['ph', -60, 60, 1, 30], ['df', -0.5, 0.5, 0.01, 0.05]], out: [['dv', n1, 'dv'], ['across', n1], ['slip', n1], ['tests', String], ['res', String, 'cb']],
    plot: { x: 'ph', y: 'across', lines: (s) => [['', sweep('p7b', 'ph', -60, 60, (o) => o.across)(s)]], at: (s, o) => [s.ph, o.across] } },
  p7c: { ctl: [['mode', ['manual', 'auto'], 'manual'], ['vp', 200, 260, 1, 218], ['load', 0, 100, 5, 60], ['tap', -8, 8, 1, 0]], out: [['v', n1, 'v'], ['dev', n1], ['tap', n0, 'tap'], ['okT', String]],
    plot: { x: 'vp', y: 'v', lines: (s) => [['manual', sweep('p7c', 'vp', 200, 260, (o) => o.v)({ ...s, mode: 'manual' })], ['auto', sweep('p7c', 'vp', 200, 260, (o) => o.v, 120)({ ...s, mode: 'auto' })]], at: (s, o) => [s.vp, o.v], limit: [['hi', 120.75], ['lo', 109.25]] } },
  p8: { ctl: [['pair', ['two', 'one'], 'two'], ['fault', ['none', 'wire', 'stuck'], 'none'], ['x', 0, 100, 1, 40], ['t', 0, 20, 1, 4]], out: [['truth', String, 'blade'], ['contacts', String, 'cont'], ['bits', String], ['shown', String, 'shown'], ['alarmT', String]] },
  p9: { ctl: [['bays', 1, 3, 1, 1], ['drive', ['common', 'pole'], 'pole'], ['di', 1, 4, 1, 2], ['ch', [16, 32], 16], ['spare', 0, 40, 5, 20]], out: [['inputs', n0], ['outputs', n0], ['inCards', n0], ['outCards', n0], ['cards', n0, 'cards'], ['fitT', String]],
    plot: { x: 'di', y: 'inputs', lines: (s) => [['pole', sweep('p9', 'di', 1, 4, (o) => o.inputs, 3)({ ...s, drive: 'pole' })], ['common', sweep('p9', 'di', 1, 4, (o) => o.inputs, 3)({ ...s, drive: 'common' })]], at: (s, o) => [s.di, o.inputs] } },
  p10: { ctl: [['mode', ['poll', 'unsol'], 'poll'], ['n', 1, 40, 1, 12], ['b', 20, 1000, 20, 200], ['baud', [1200, 2400, 9600, 19200], 9600]], out: [['frames', n0], ['rep', n0], ['each', n3], ['cycle', n2], ['age', n2, 'hot']],
    plot: { x: 'n', y: 'age', lines: (s) => [['poll', sweep('p10', 'n', 1, 40, (o) => o.age)({ ...s, mode: 'poll' })], ['unsol', sweep('p10', 'n', 1, 40, (o) => o.age)({ ...s, mode: 'unsol' })]], at: (s, o) => [s.n, o.age] } },
  p11a: { ctl: [['red', ['sum', 'active', 'single'], 'sum'], ['path', ['book', 'series'], 'book'], ['bc', 100, 2000, 10, 950], ['sc', 50, 500, 10, 200], ['hmi', 20, 400, 5, 100], ['mttr', 1, 72, 1, 7]], out: [['seg1', n0, 'bc'], ['seg2', n0, 'cp'], ['seg3', n0, 'st'], ['seg4', n0, 'pc'], ['sys', n0], ['a', (v) => nx(v, 4)], ['down', n1], ['cls', String]],
    plot: { x: 'mttr', y: 'down', lines: (s) => [['', sweep('p11a', 'mttr', 1, 72, (o) => o.down)(s)]], at: (s, o) => [s.mttr, o.down], limit: [['a3', 0.0005 * 8766 * 60]] } },
  p11b: { ctl: [['top', ['single', 'double', 'ring', 'cross'], 'single'], ['fail', ['none', 'node', 'trunk', 'leaf'], 'none']], out: [['reach', n0, 'e'], ['links', n0], ['hops', n0], ['r0', String], ['r1', String], ['r2', String]] },
  p12: { ctl: [['t', 0, 200, 5, 50], ['rip', 0, 20, 1, 0], ['c', 100, 2200, 10, 470], ['p', 5, 40, 1, 20], ['v', 88, 140, 1, 110]], out: [['v0', n1], ['hold', n1, 'cap'], ['vEnd', n1], ['margin', n1], ['okT', String, 'dut']],
    plot: { x: 't', y: 'vEnd', lines: (s) => [['', sweep('p12', 't', 0, 200, (o) => o.vEnd, 100)(s)]], at: (s, o) => [s.t, o.vEnd], limit: [['min', 70]] } },
  p13: { ctl: [['r', 10, 1000, 10, 300], ['T', 1, 60, 1, 20], ['c', 20, 500, 10, 100], ['B', 500, 15000, 100, 2000]], out: [['total', n0, 'sim'], ['peak', n0], ['fill', n0, 'buf'], ['lost', n0, 'lost'], ['drain', n1]],
    plot: { x: 'T', y: 'peak', lines: (s) => [['', sweep('p13', 'T', 1, 60, (o) => o.peak)(s)]], at: (s, o) => [s.T, o.peak], limit: (s) => [['cap', s.B]] } },
  p14: { ctl: [['test', ['cont', 'ins'], 'cont'], ['fault', ['ok', 'loose', 'open', 'cross'], 'ok'], ['len', 50, 800, 10, 300], ['a', [1.5, 2.5, 4], 2.5]], out: [['rExp', n1], ['reading', String, 'r'], ['vCoil', n0], ['pct', n0], ['tripT', String, 'cb']],
    plot: { x: 'len', y: 'vCoil', lines: (s) => [['1.5', sweep('p14', 'len', 50, 800, (o) => o.vCoil)({ ...s, a: 1.5 })], ['4', sweep('p14', 'len', 50, 800, (o) => o.vCoil)({ ...s, a: 4 })]], at: (s, o) => [s.len, o.vCoil], limit: [['pick', 77]] } },
  p15: { ctl: ['station', 'bay', 'relay', 'aux', 'process', 'general', 'iec', 'tools'].map((k, i) => [k, ['off', 'on'], i < 2 ? 'on' : 'off']), toggles: true, out: [['mods', n0, 'mods'], ['n', n0, 'tasks'], ['open', String], ['shut', String]] },
  p16: { ctl: [['in', 1, 4, 1, 1], ['at', 1, 8, 1, 6], ['share', 10, 100, 5, 30]], out: [['passed', n0], ['redo', n0], ['add', n1, 'redo'], ['total', n1], ['pct', n0]],
    plot: { x: 'at', y: 'add', lines: (s) => [['', sweep('p16', 'at', 1, 8, (o) => o.add, 7)(s)]], at: (s, o) => [s.at, o.add] } },
  p17: { ctl: [['n', 10, 200, 5, 60], ['e1', 0, 90, 5, 0], ['e2', 0, 90, 5, 30], ['e3', 0, 90, 5, 70], ['e4', 0, 90, 5, 70]], out: [['c1', n1, 'e1'], ['c2', n1, 'e2'], ['c3', n1, 'e3'], ['c4', n1, 'e4'], ['left', n1, 'left'], ['okT', String]],
    plot: { x: 'e1', y: 'left', lines: (s) => [['', sweep('p17', 'e1', 0, 90, (o) => o.left)(s)]], at: (s, o) => [s.e1, o.left], limit: [['goal', 2]] } },
  p18: { ctl: [['sld', ['yes', 'no'], 'yes'], ['icd', ['yes', 'no'], 'yes'], ['n', 2, 8, 1, 4], ['chg', ['none', 'sct', 'lone', 'back'], 'none']], out: [['ssd', n0], ['icd', n0, 'icd'], ['scd', n0], ['cid', n0], ['files', n0], ['match', n0, 'ied'], ['redo', n0]] },
  p19: { ctl: [['d', 0, 60, 1, 20], ['dt', 0, 500, 5, 50], ['f', [50, 60], 60]], out: [['e', n2], ['meas', n2, 'b'], ['p', n0], ['q', n0, 'pdc'], ['err', n1], ['tve', n2]],
    plot: { x: 'dt', y: 'err', lines: (s) => [['', sweep('p19', 'dt', 0, 500, (o) => o.err)(s)]], at: (s, o) => [s.dt, o.err] } },
};
// Turn model results into words, using the strings object.
const wrap = (id, s) => {
  const o = M[id](s), t = TXT[id].w || {};
  if (id === 'p2') Object.assign(o, { result: o.ok ? t.done : t.refused, stopAt: o.ok ? t.nowhere : t.at[o.stop], who: o.allowed.map((k) => t.lv[k]).join(', '), breaker: t[o.breaker], symbol: t.sym[o.symbol] });
  if (id === 'p3') Object.assign(o, { fitT: o.fit ? t.fit : t.nofit, style: o.pubsub ? t.ps : t.cs, bus: T_(o.bus) });
  if (id === 'p4') Object.assign(o, { tripT: o.trips.length ? o.trips.sort().join(', ') : t.none, lostT: o.lost.length ? o.lost.map((c) => c[1]).join(', ') : t.none });
  if (id === 'p6') o.orderT = t[o.order];
  if (id === 'p7a') { o.res = o.ok ? t.yes : t.no; o.kind = t.kind[o.kind]; o.reason = t.reason[o.reason] || o.reason; }
  if (id === 'p7b') Object.assign(o, { tests: o.dead ? t.na : `${o.passed} / 3`, res: o.ok ? t.yes : t.no });
  if (id === 'p7c') o.okT = o.ok ? t.yes : t.no;
  if (id === 'p8') Object.assign(o, { contacts: [o.c1, o.c2, o.c3, o.c4].map((c, i) => (c ? i + 1 : null)).filter(Boolean).join(', '), alarmT: o.bits === '11' ? t.inv : o.alarm ? t.long : t.none, shown: T_(o.shown), truth: T_(o.truth) });
  if (id === 'p9') o.fitT = o.fits ? t.yes(o.free) : t.no(-o.free);
  if (id === 'p11a') o.cls = t[o.cls] || o.cls;
  if (id === 'p11b') { o.r0 = t[o.rate[0]]; o.r1 = t[o.rate[1]]; o.r2 = t[o.rate[2]]; }
  if (id === 'p12') o.okT = o.ok ? t.yes : t.no;
  if (id === 'p14') { o.reading = s.test === 'ins' ? (o.cross ? t.insX : t.ins) : o.r === Infinity ? '∞' : n1(o.r) + ' Ω'; o.tripT = o.trips ? t.yes : t.no; }
  if (id === 'p15') { const L = 'ABCDEFGH'; o.isOpen = o.open; const a = [], b = []; o.open.forEach((q, i) => (q ? a : b).push(L[i])); o.openT = a.join(', ') || t.none; o.shut = b.join(', ') || t.none; }
  if (id === 'p17') o.okT = o.ok ? t.yes : t.no;
  return o;
};
const val = (o, k) => (k === 'open' && o.openT !== undefined ? o.openT : o[k]);
