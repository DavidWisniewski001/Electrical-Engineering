// The page: controls, readouts, plots and text for each problem. Formulas are in model.mjs, words in strings.js.
import * as M from './model.mjs';
import { STR } from './strings.js';
import { createBench } from './figures.js';

const U = STR.ui;
const pf = 90 - 64.158; // acos 0.9 in degrees, 25.84 as the book rounds it
const link = x => ({ v: x });
const mains = { id: 'mains', kind: 'mains', letter: 'A' };

// inputs: [min, max, step, digits, unit]. out: [digits, unit]. bench: the state handed to the drawing.
export const PROBLEMS = [
  {
    id: 'volts', model: M.voltsPerHertz,
    inputs: { speed: [90, 1770, 5, 0, 'rpm'], torque: [10, 120, 0.1, 1, '%'], vhz: [70, 120, 1, 0, '%'] },
    presets: { book: { speed: 1355, torque: 78.4, vhz: 100 }, full: { speed: 1770, torque: 100, vhz: 100 } },
    out: { f: [2, 'Hz'], V: [1, 'V'], slip: [1, 'rpm'], flux: [0, '%'], Pout: [2, 'kW'], Imag: [1, 'A'], Ip: [1, 'A'], I: [1, 'A'] },
    extra: { sync: [1, 'rpm'] },
    spec: { modules: [mains, { id: 'src', kind: 'source', letter: 'B' }], motor: 'cage', letters: ['C', 'D'], load: 'mass', loadMeter: false },
    bench: (i, o) => ({ meters: { src: link(o.f / 75), motor: link(o.flux / 125) }, spin: 0.12 + 0.4 * o.f / 60, lag: 0.02 + 0.05 * o.slip / 30, showField: true, flow: both(o.Pout / 20), over: o.limits.some(l => l !== 'resistanceDrop') ? ['motor'] : [] }),
    plots(i, o) {
      const line = (f, flux) => { const s = f * 30, d = 130 * 30 / 100 / flux ** 2; return [[s - d, 130], [s, 0]]; };
      const w = STR.volts.plot;
      return [{ title: w.torque, x: [0, 2000, w.x], y: [0, 130, w.y], series: [
        ...[15, 30, 45, 60].map((f, n) => ({ pts: line(f, 1), tone: 'ref', name: n ? '' : w.others })),
        { pts: line(o.f, o.flux / 100), tone: 'live', name: fill(w.series, { f: num(o.f, 1) + ' Hz' }) }], dots: [[i.speed, i.torque]] }];
    },
  },
  {
    id: 'field', model: M.fieldWeakening,
    inputs: { speed: [100, 2000, 10, 0, 'rpm'], vmax: [150, 415, 5, 0, 'V'], load: [0, 100, 1, 0, '%'] },
    presets: { book: { speed: 1400, vmax: 415, load: 70 }, low: { speed: 480, vmax: 200, load: 70 } },
    out: { f: [1, 'Hz'], V: [0, 'V'], ratio: [2, 'V/Hz'], flux: [1, '%'], base: [0, 'rpm'], Tmax: [0, 'N·m'], Pmax: [1, 'kW'], I: [0, '% of rated'] },
    spec: { modules: [mains, { id: 'src', kind: 'source', letter: 'B' }], motor: 'sync', letters: ['C', 'D'], load: 'mass', loadMeter: false },
    bench: (i, o) => ({ meters: { src: link(o.V / 450), motor: link(o.flux / 110) }, spin: 0.1 + 0.3 * o.f / 50, lag: 0, flow: both(i.load / 100 * i.speed / 1000), over: o.limits.includes('overCurrent') ? ['motor'] : [] }),
    plots(i, o) {
      const w = STR.field.plot, a = [], b = [];
      for (let n = 20; n <= 2000; n += 20) { const q = M.fieldWeakening({ ...i, speed: n }); a.push([n, q.flux]); b.push([n, q.Pmax]); }
      return [{ title: w.title, x: [0, 2000, w.x], y: [0, 120, w.y], series: [{ pts: b, tone: 'ink', name: w.power }, { pts: a, tone: 'live', name: w.flux }], dots: [[i.speed, o.flux]] }];
    },
  },
  {
    id: 'sixstep', model: M.sixStep,
    inputs: { speed: [1000, 17640, 10, 0, 'rpm'], torque: [10, 120, 1, 0, '%'], trim: [85, 115, 0.1, 1, '%'] },
    presets: { book: { speed: 17640, torque: 100, trim: 100 }, high: { speed: 17640, torque: 100, trim: 110.1 }, slow: { speed: 5000, torque: 50, trim: 100 } },
    out: { f: [1, 'Hz'], Vc: [1, 'V'], Vm: [1, 'V'], Idc: [1, 'A'], Is: [1, 'A'], alpha: [1, '°'], flux: [1, '%'], Imag: [1, 'A'], Im: [1, 'A'], pf: [2, ''] },
    extra: { Pout: [0, 'W'], Pdc: [0, 'W'] },
    spec: { modules: [mains, { id: 'rect', kind: 'thyristor', letter: 'B' }, { id: 'reactor', kind: 'reactor', letter: 'C' }, { id: 'cap', kind: 'cap', letter: 'D' }, { id: 'inv', kind: 'transistor', letter: 'E' }], motor: 'cage', letters: ['F', 'G'], load: 'mass', loadMeter: false },
    bench: (i, o) => ({ meters: { rect: link(o.Is / 55), reactor: link(o.Idc / 65), cap: link(o.Vc / 405), inv: link(o.Im / 55), motor: link(o.flux / 125) }, spin: 0.05 + 0.22 * o.f / 300, lag: 0.006, seq: { rect: { kind: 'six120', rate: 1.7 }, inv: { kind: 'six180' } }, flow: chain(partIds(2), 0.2 + 0.8 * o.Pdc / 14000), over: o.limits.some(l => l === 'saturates' || l === 'overCurrent') ? ['motor'] : [] }),
    plots(i, o) {
      const w = STR.sixstep.plot, T = 1000 / o.f, a = [], b = [];
      for (let n = 0; n <= 480; n++) { const x = n / 480; a.push([x * T, M.quasiSquare(x) * (o.Vc - M.M3.drop)]); b.push([x * T, o.Vm * Math.SQRT2 * Math.sin(2 * Math.PI * x)]); }
      return [{ title: w.title, x: [0, T, w.x], y: [-500, 500, w.y], series: [{ pts: a, tone: 'ink', name: w.wave }, { pts: b, tone: 'live', name: w.fund }] }];
    },
  },
  {
    id: 'pwm', model: M.pwm,
    inputs: { f: [10, 80, 0.1, 1, 'Hz'], fmax: [400, 1000, 50, 0, 'Hz'], volts: [60, 130, 1, 0, '%'] },
    presets: { book: { f: 71.4, fmax: 500, volts: 100 }, low: { f: 14.3, fmax: 500, volts: 100 }, mid: { f: 44, fmax: 500, volts: 100 } },
    out: { N: [0, ''], fs: [0, 'Hz'], pulses: [0, 'per second'], gap: [0, 'µs'], depth: [0, '%'], fTop: [1, 'Hz'], fLow: [1, 'Hz'], changes: [0, ''] },
    text: o => ({ list: o.list.join(', ') }),
    spec: { modules: [mains, { id: 'rect', kind: 'diode', letter: 'B' }, { id: 'cap', kind: 'cap', letter: 'C' }, { id: 'inv', kind: 'transistor', letter: 'D' }], motor: 'cage', letters: ['E', 'F'], load: 'mass', loadMeter: false },
    bench: (i, o) => ({ meters: { rect: link(0.95), cap: link(0.84), inv: link(o.fs / 1100), motor: link(o.depth / 110) }, spin: 0.05 + 0.12 * i.f / 71, lag: 0.004, seq: { rect: { kind: 'six120', rate: 2 }, inv: { kind: 'pwm', n: o.N, depth: o.depth / 100 } }, flow: chain(partIds(3), 0.5), over: o.limits.includes('tooFast') ? ['inv'] : [] }),
    plots(i, o) {
      const w = STR.pwm.plot, path = [], a = [], b = [], T = 1000 / i.f, d = i.f / o.fTop * i.volts / 100;
      const top = Math.min(80, o.fTop);
      let last = 0;
      for (let f = 10; f <= top + 0.01; f += 0.1) { const q = M.pwm({ ...i, f }); if (last && q.N !== last) path.push([f, last * f]); path.push([f, q.fs]); last = q.N; }
      for (let n = 0; n <= 1600; n++) { const x = n / 1600; a.push([x * T, 100 * M.pwmLine(x, o.N, d)]); b.push([x * T, 100 * d * Math.sqrt(3) / 2 * Math.sin(2 * Math.PI * x)]); }
      return [{ title: w.wave, x: [0, T, w.x], y: [-125, 125, w.y], series: [{ pts: a, tone: 'ink', name: w.line }, { pts: b, tone: 'live', name: w.ref }] },
        { title: w.gear, x: [0, 80, w.gx], y: [0, i.fmax * 1.2, w.gy], series: [{ pts: path, tone: 'live', name: w.path }], lines: [300, i.fmax], dots: [[i.f, o.fs]] }];
    },
  },
  {
    id: 'csi', model: M.csi,
    inputs: { freq: [15, 100, 0.1, 1, '%'], torque: [55, 110, 1, 0, '%'], trim: [85, 115, 0.1, 1, '%'] },
    presets: { book: { freq: 100, torque: 100, trim: 100 }, low: { freq: 100, torque: 100, trim: 94.1 }, third: { freq: 33.3, torque: 60, trim: 100 } },
    out: { Vdc: [0, 'V'], Idc: [1, 'A'], Irms: [1, 'A'], I1: [1, 'A'], V: [0, 'V'], pf: [2, ''], Imag: [1, 'A'], It: [1, 'A'], flux: [0, '%'], cosAlpha: [2, ''] },
    extra: { Pout: [1, 'kW'], Pin: [2, 'kW'], Pdc: [2, 'kW'] },
    spec: { modules: [mains, { id: 'rect', kind: 'thyristor', letter: 'B' }, { id: 'reactor', kind: 'reactor', letter: 'C' }, { id: 'inv', kind: 'thyristor', letter: 'D' }], motor: 'cage', letters: ['E', 'F'], load: 'fan', loadMeter: true },
    bench: (i, o) => { const lost = o.limits.includes('fluxLost'); return { meters: { rect: link(o.Irms / 80), reactor: link(o.Idc / 100), inv: link(o.Irms / 80), motor: link(o.flux / 125), load: link(lost ? 0 : o.Pout / 60) }, spin: 0.06 + 0.2 * i.freq / 100, lag: lost ? 0.06 + 0.2 * i.freq / 100 : 0.005, seq: { rect: { kind: 'six120', rate: 1.6 }, inv: { kind: 'six120' } }, flow: chain(partIds(4), lost ? 0.05 : 0.2 + 0.8 * o.Pout / 50), over: o.limits.some(l => l !== 'steps') ? ['motor'] : [] }; },
    plots(i, o) {
      const w = STR.csi.plot, a = [], b = [], base = M.csi({ ...i, trim: 100 });
      for (let t = 85; t <= 115; t += 0.25) { const q = M.csi({ ...i, trim: t }); b.push([t, 100 * q.I1 / base.I1]); if (!q.limits.includes('fluxLost')) a.push([t, 100 * q.V / base.V]); }
      const lost = o.limits.includes('fluxLost');
      return [{ title: w.title, x: [85, 115, w.x], y: [60, 140, w.y], series: [{ pts: b, tone: 'ink', name: w.i }, { pts: a, tone: 'live', name: w.v }], dots: lost ? [] : [[i.trim, 100 * o.V / base.V]] }];
    },
  },
  {
    id: 'pulse', model: M.pulsation,
    inputs: { wave: ['square', 'sine'], freq: [1, 50, 0.5, 1, 'Hz'], torque: [0, 110, 1, 0, '%'], inertia: [0.5, 10, 0.1, 1, 'kg·m²'] },
    presets: { book: { freq: 5, torque: 100, wave: 'square', inertia: 2 }, slow: { freq: 2, torque: 100, wave: 'square', inertia: 2 }, idle: { freq: 5, torque: 0, wave: 'square', inertia: 2 } },
    out: { mean: [0, 'N·m'], pp: [0, 'N·m'], ppPct: [0, '%'], hi: [0, 'N·m'], lo: [0, 'N·m'], fr: [0, 'Hz'], n: [0, 'rpm'], ripple: [2, '%'] },
    extra: { I1: [1, 'A'], phi: [1, '°'] },
    spec: { modules: [mains, { id: 'rect', kind: 'thyristor', letter: 'B' }, { id: 'reactor', kind: 'reactor', letter: 'C' }, { id: 'inv', kind: 'thyristor', letter: 'D' }], motor: 'cage', letters: ['E', 'F'], load: 'mass', loadMeter: true },
    bench: (i, o) => ({ meters: { rect: link(0.75), reactor: link(o.I1 / 75), inv: link(o.I1 / 75), motor: link(o.meanPct / 120), load: link(o.ripple / 10) }, spin: 0.05 + 0.16 * i.freq / 50, lag: 0.003, cog: Math.min(0.075, o.ripple / 100 * 0.55), seq: { rect: { kind: 'six120', rate: 1.6 }, inv: { kind: 'six120' } }, flow: chain(partIds(5), 0.1 + 0.7 * o.meanPct / 100 * i.freq / 50), over: o.limits.length ? ['load'] : [] }),
    plots(i, o) {
      const w = STR.pulse.plot, a = [];
      for (let n = 0; n <= 720; n++) a.push([n / 2, M.torqueAt((n + 0.01) / 720, i)]);
      return [{ title: w.torque, x: [0, 360, w.x], y: [-150, 450, w.y], series: [{ pts: [[0, o.mean], [360, o.mean]], tone: 'ref', name: w.mean }, { pts: a, tone: 'live', name: w.wave }] },
        { title: w.spec, x: [0, 26, w.sx], y: [0, 100, w.sy], bars: Array.from({ length: 25 }, (_, h) => [h + 1, 100 * (i.wave === 'sine' ? (h ? 0 : 1) : M.harmonic(h + 1))]).filter(q => q[1]), barName: w.bars }];
    },
  },
  {
    id: 'brake', model: M.braking,
    inputs: { route: ['none', 'resistor', 'feedback'], inertia: [0.2, 5, 0.1, 1, 'kg·m²'], speed: [300, 1750, 1, 0, 'rpm'], stop: [0.5, 20, 0.1, 1, 's'], C: [500, 10000, 100, 0, 'µF'] },
    presets: { book: { route: 'none', inertia: 1, speed: 888, stop: 3, C: 3000 }, gentle: { route: 'none', inertia: 1, speed: 888, stop: 20, C: 3000 }, heavy: { route: 'resistor', inertia: 5, speed: 1750, stop: 6, C: 3000 } },
    out: { E: [2, 'kJ'], back: [2, 'kJ'], T: [1, 'N·m'], Tpct: [0, '%'], Ppeak: [2, 'kW'], Vlink: [0, 'V'], tTrip: [2, 's'], Rmax: [0, 'Ω'], VsMin: [0, 'V'], tBleed: [0, 's'] },
    extra: { Vend: [0, 'V'] },
    spec: { modules: [mains, { id: 'rect', kind: 'diode', letter: 'B' }, { id: 'cap', kind: 'cap', letter: 'C' }, { id: 'res', kind: 'resistor', letter: 'D' }, { id: 'ret', kind: 'thyristor', letter: 'E' }, { id: 'inv', kind: 'transistor', letter: 'F' }], motor: 'cage', letters: ['G', 'H'], load: 'mass', loadMeter: false },
    bench: (i, o) => {
      const p = Math.min(1, 0.25 + o.Ppeak / 12), r = i.route, trip = o.limits.includes('trips');
      return { meters: { rect: link(0), cap: link(o.Vlink / 800), res: link(r === 'resistor' ? o.Ppeak / 12 : 0), ret: link(r === 'feedback' ? o.back / 10 : 0), inv: link(o.Ppeak / 12), motor: link(o.Tpct / 150) }, spin: 0.1 + 0.2 * i.speed / 1750, lag: -0.01, seq: { rect: { kind: 'none' }, inv: { kind: 'pwm', n: 9, depth: 0.5 }, ret: { kind: r === 'feedback' ? 'six120' : 'none', rate: 1.7 } }, heat: r === 'resistor' ? Math.min(1, 0.25 + o.Ppeak / 10) : 0,
        flow: { 'mains-rect': r === 'feedback' ? -p : 0, 'rect-cap': r === 'feedback' ? -p : 0, 'cap-res': r === 'resistor' ? 0 : -p, 'res-ret': -p, 'ret-inv': -p, 'inv-motor': -p }, over: trip ? ['cap'] : o.limits.length ? ['motor'] : [] };
    },
    plots(i, o) {
      const w = STR.brake.plot, a = [], C = i.C * 1e-6, V0 = M.pwmDrive().Vdc;
      for (let n = 0; n <= 200; n++) {
        const x = n / 200, v = Math.sqrt(V0 ** 2 + 2 * o.back * 1000 * (1 - (1 - x) ** 2) / C);
        if (i.route === 'none' && v > 800) { a.push([o.tTrip, 800]); break; }
        a.push([x * i.stop, i.route === 'feedback' ? V0 : i.route === 'resistor' ? Math.min(780, v) : v]);
      }
      return [{ title: w.title, x: [0, i.stop, w.x], y: [600, 850, w.y], lines: [800], series: [{ pts: a, tone: 'live', name: w.v }], lineName: w.trip, dots: o.limits.includes('trips') ? [[o.tTrip, 800]] : [] }];
    },
  },
  {
    id: 'synchro', model: M.synchro,
    inputs: { speed: [50, 1000, 10, 0, 'rpm'], torque: [50, 1050, 1, 0, 'N·m'], angle: [10, 50, 0.1, 1, '°'] },
    presets: { book: { speed: 1000, torque: 955, angle: 25.8 }, slow: { speed: 600, torque: 500, angle: 25.8 } },
    out: { I1: [1, 'A'], Irms: [1, 'A'], Idc: [1, 'A'], Vdc: [1, 'V'], V: [0, 'V'], cosAlpha: [3, ''], pfs: [3, ''], pf: [2, ''], field: [0, ''], gamma: [1, '°'] },
    extra: { Pout: [1, 'kW'], Pin: [1, 'kW'], Pdc: [1, 'kW'], Ps: [1, 'kW'], kVA: [1, 'kVA'], arm: [0, ''] },
    spec: { modules: [mains, { id: 'rect', kind: 'thyristor', letter: 'B' }, { id: 'reactor', kind: 'reactor', letter: 'C' }, { id: 'inv', kind: 'thyristor', letter: 'D' }], motor: 'sync', letters: ['E', 'F'], load: 'mass', loadMeter: false },
    bench: (i, o) => ({ meters: { rect: link(o.pfs), reactor: link(o.Idc / 290), inv: link(o.Irms / 240), motor: link(o.field / 260) }, spin: 0.05 + 0.2 * i.speed / 1000, lag: 0, seq: { rect: { kind: 'six120', rate: 1.6 }, inv: { kind: 'six120' } }, flow: chain(partIds(7), 0.1 + 0.9 * o.Pout / 100), over: [...(o.limits.includes('commutation') || o.limits.includes('starting') ? ['inv'] : []), ...(o.limits.includes('overCurrent') ? ['motor'] : [])] }),
    plots(i, o) {
      const w = STR.synchro.plot, a = [], lead = M.rad(i.angle + 4), x = o.arm * Math.cos(lead), y = 100 + o.arm * Math.sin(lead);
      for (let n = 50; n <= 1000; n += 25) a.push([n, M.synchro({ ...i, speed: n }).pfs]);
      return [{ title: w.tri, equal: true, x: [-60, 260, w.tx], y: [0, 220, w.ty], arrows: [{ from: [0, 0], to: [0, 100], tone: 'dash', name: w.res }, { from: [0, 100], to: [x, y], tone: 'ink', name: w.arm }, { from: [0, 0], to: [x, y], tone: 'live', name: w.field }] },
        { title: w.title, x: [0, 1000, w.x], y: [0, 1, w.y], series: [{ pts: a, tone: 'live', name: w.pf }], dots: [[i.speed, o.pfs]] }];
    },
  },
  {
    id: 'cyclo', model: M.cyclo,
    inputs: { f: [0.5, 22, 0.1, 1, 'Hz'], V: [100, 1500, 10, 0, 'V'], angle: [0, 60, 0.1, 1, '°'], load: [10, 120, 1, 0, '%'] },
    presets: { book: { f: 5, V: 1500, angle: 0, load: 100 }, slow: { f: 2.2, V: 700, angle: 25.8, load: 100 }, fast: { f: 20, V: 1500, angle: 0, load: 100 } },
    out: { n: [1, 'rpm'], I: [0, 'A'], It: [0, 'A'], VtSpec: [0, 'V'], kVA: [0, 'kVA'], Pin: [0, 'kW'], pfs: [3, ''], conv: [3, ''], cut: [0, ''], flux: [0, '%'] },
    extra: { Vt: [0, 'V'], pf: [2, ''] },
    spec: { modules: [mains, { id: 'u', kind: 'cyclo', letter: 'B' }, { id: 'v', kind: 'cyclo', letter: 'C' }, { id: 'w', kind: 'cyclo', letter: 'D' }], motor: 'sync', letters: ['E', 'F'], load: 'mill', loadMeter: true },
    bench: (i, o) => ({ meters: { u: link(i.V / 1650), v: link(i.V / 1650), w: link(i.V / 1650), motor: link(o.flux / 125), load: link(o.Pin / 5200) }, spin: 0.03 + 0.05 * Math.min(1, i.f / 10), lag: 0, seq: { u: { kind: 'cyclo', shift: 0, lag: i.angle }, v: { kind: 'cyclo', shift: 1 / 3, lag: i.angle }, w: { kind: 'cyclo', shift: 2 / 3, lag: i.angle } }, flow: chain(partIds(8), 0.15 + 0.85 * o.Pin / 4300), over: o.limits.includes('tooFast') ? ['u', 'v', 'w'] : o.limits.includes('saturates') ? ['motor'] : [] }),
    plots(i, o) {
      const w = STR.cyclo.plot, a = [], b = [], c = [], T = 1 / i.f, depth = i.V * Math.SQRT2 / (o.Vt * Math.SQRT2 * 3 / Math.PI / 1.05), n = Math.min(4800, Math.max(1200, Math.round(o.cut * 14)));
      for (let q = 0; q <= n; q++) { const t = q / n * T; a.push([t * 1000, 100 * M.cycloWave(t, i.f, depth)]); }
      for (let q = 0; q <= 200; q++) { const t = q / 200 * T; b.push([t * 1000, 100 * depth * 3 / Math.PI * Math.sin(2 * Math.PI * i.f * t)]); }
      for (let v = 0; v <= 1500; v += 50) c.push([v, M.cyclo({ ...i, V: Math.max(1, v) }).pfs]);
      return [{ title: w.wave, x: [0, T * 1000, w.x], y: [-125, 125, w.y], series: [{ pts: a, tone: 'ink', name: w.out, thin: true }, { pts: b, tone: 'live', name: w.ref }] },
        { title: w.title, x: [0, 1500, w.px], y: [0, 1, w.py], series: [{ pts: c, tone: 'live', name: w.pf }], dots: [[i.V, o.pfs]] }];
    },
  },
  {
    id: 'slip', model: M.slipRecovery,
    inputs: { speed: [50, 99, 0.1, 1, '%'], low: [50, 90, 1, 0, '%'], iLow: [50, 450, 5, 0, 'A'] },
    presets: { book: { speed: 70, low: 70, iLow: 100 }, peak: { speed: 80.7, low: 70, iLow: 100 }, full: { speed: 98, low: 70, iLow: 100 } },
    out: { s: [1, '%'], Er: [0, 'V'], fr: [1, 'Hz'], Vdc: [0, 'V'], I: [0, 'A'], Idc: [1, 'A'], back: [1, 'kW'], mech: [0, 'kW'], rating: [1, 'kW'], share: [0, '%'] },
    extra: { Vmax: [0, 'V'] },
    spec: { modules: [mains, { id: 'tx', kind: 'transformer', letter: 'B' }, { id: 'inv', kind: 'thyristor', letter: 'C' }, { id: 'reactor', kind: 'reactor', letter: 'D' }, { id: 'rect', kind: 'diode', letter: 'E' }], motor: 'wound', letters: ['F', 'G'], load: 'pump', loadMeter: false, tapped: true },
    bench: (i, o) => { const over = o.limits.includes('overVolts'), p = over ? 0 : 0.12 + 0.88 * o.back / 90; return { meters: { tx: link(over ? 0 : o.back / 100), inv: link(over ? 0 : o.back / 100), reactor: link(over ? 0 : o.Idc / 620), rect: link(o.Vdc / 700), motor: link(o.s / 50) }, spin: 0.25 * i.speed / 100, lag: 0, seq: { rect: { kind: over ? 'none' : 'six120', rate: 0.3 + o.s / 60 }, inv: { kind: over ? 'none' : 'six120', rate: 1.7 } }, flow: { 'tx-inv': -p, 'inv-reactor': -p, 'reactor-rect': -p, 'rect-motor': -p, stator: 0.5 + 0.5 * o.gap / 700 }, over: over ? ['rect', 'inv'] : [] }; },
    plots(i, o) {
      const w = STR.slip.plot, a = [];
      for (let n = i.low; n <= 99.7; n += 0.3) a.push([n, M.slipRecovery({ ...i, speed: n }).back]);
      const top = Math.max(250, o.rating * 1.1);
      return [{ title: w.title, x: [50, 100, w.x], y: [0, top, w.y], series: [{ pts: [[50, o.rating], [100, o.rating]], tone: 'ref', name: w.rate }, { pts: a, tone: 'live', name: w.back }], dots: o.limits.includes('overVolts') ? [] : [[i.speed, o.back]] }];
    },
  },
];

const INFO = new Set(['weakened', 'resistanceDrop']); // worth knowing, but nothing is wrong
function partIds(n) { return PROBLEMS[n].spec.modules.map(m => m.id); }
function chain(ids, v) { const all = [...ids, 'motor'], o = {}; for (let i = 0; i < all.length - 1; i++) o[`${all[i]}-${all[i + 1]}`] = v; return o; }
function both(v) { return chain(['mains', 'src'], 0.2 + 0.8 * v); }

// ---- small helpers -------------------------------------------------------------------------------
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function num(v, d) {
  if (v === Infinity) return STR.brake.never;
  const s = Math.abs(v).toFixed(d), [a, b] = s.split('.');
  const t = (+a >= 10000 ? a.replace(/\B(?=(\d{3})+$)/g, ',') : a) + (b ? '.' + b : '');
  return (v < 0 && +s !== 0 ? '−' : '') + t;
}
const unit = u => (!u ? '' : u[0] === '%' || u === '°' ? u : '\u00a0' + u);
const val = (v, [d, u]) => (v === Infinity ? num(v) : num(v, d) + unit(u));
function fill(t, vals) { return t.replace(/\{(\w+)\}/g, (_, k) => vals[k] ?? `{${k}}`); }
const plain = html => html.replace(/<[^>]+>/g, '');
const lower = t => (/^(DC|RMS|cos)/.test(t) ? t : t[0].toLowerCase() + t.slice(1));
const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ' + U.and + ' ' + a.at(-1));
const paras = a => a.map(t => (t[0] === '=' ? `<p class="eq">${t.slice(1)}</p>` : `<p>${t}</p>`)).join('');

export function valuesOf(p, i, o) {
  const all = {};
  for (const [k, r] of Object.entries(p.inputs)) if (typeof r[0] === 'number') all[k] = num(i[k], r[3]) + unit(r[4]);
  for (const [k, f] of Object.entries({ ...p.out, ...p.extra })) all[k] = val(o[k], f);
  return { ...all, ...(p.text ? p.text(o) : {}) };
}

// ---- plots ------------------------------------------------------------------------------------------
function ticks(a, b, n) {
  const raw = (b - a) / n, p = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].map(q => q * p).find(q => q >= raw * 0.999), out = [];
  for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + s * 1e-6; v += s) out.push(+v.toFixed(8));
  return out;
}
let clipId = 0;
function plotSvg(c, width) {
  const w = Math.max(260, Math.floor(width)), left = 48, right = 22, top = 10, bottom = 42;
  const small = w < 480;
  const h = c.equal ? Math.round(Math.min(330, (w - left - right) * (c.y[1] - c.y[0]) / (c.x[1] - c.x[0]) + top + bottom)) : small ? 220 : 250;
  let [x0, x1] = c.x;
  const [y0, y1] = c.y;
  if (c.equal) { const span = (w - left - right) * (y1 - y0) / (h - top - bottom); x0 = -span * 0.22; x1 = x0 + span; }
  const X = v => left + (v - x0) / (x1 - x0) * (w - left - right), Y = v => h - bottom - (v - y0) / (y1 - y0) * (h - top - bottom);
  const n = v => (Math.round(v * 100) / 100), id = `clip${++clipId}`;
  const d = pts => pts.map((p, i) => `${i ? 'L' : 'M'}${n(X(p[0]))} ${n(Y(p[1]))}`).join('');
  const tx = ticks(x0, x1, small ? 4 : 8), ty = ticks(y0, y1, 4);
  const lab = (v, all) => { const s = all.length > 1 ? all[1] - all[0] : 1; return num(v, s >= 1 ? (Number.isInteger(s) ? 0 : 1) : s >= 0.1 ? (s * 10 % 1 ? 2 : 1) : 2); };
  let g = '';
  for (const v of ty) g += `<line class="grid" x1="${left}" x2="${w - right}" y1="${n(Y(v))}" y2="${n(Y(v))}"/><text class="tick" x="${left - 6}" y="${n(Y(v) + 4)}" text-anchor="end">${lab(v, ty)}</text>`;
  for (const v of tx) g += `<line class="mark" x1="${n(X(v))}" x2="${n(X(v))}" y1="${h - bottom}" y2="${h - bottom + 4}"/><text class="tick" x="${n(X(v))}" y="${h - bottom + 17}" text-anchor="middle">${lab(v, tx)}</text>`;
  g += `<line class="axis" x1="${left}" x2="${w - right}" y1="${h - bottom}" y2="${h - bottom}"/>`;
  if (y0 < 0) g += `<line class="axis" x1="${left}" x2="${w - right}" y1="${n(Y(0))}" y2="${n(Y(0))}"/>`;
  g += `<text class="label" x="${(left + w - right) / 2}" y="${h - 6}" text-anchor="middle">${esc(c.x[2])}</text>`;
  let body = '';
  for (const v of c.lines ?? []) body += `<line class="limit" x1="${left}" x2="${w - right}" y1="${n(Y(v))}" y2="${n(Y(v))}"/>`;
  for (const s of c.series ?? []) body += `<path class="line ${s.tone}${s.thin ? ' thin' : ''}" d="${d(s.pts)}"/>`;
  for (const [q, v] of c.bars ?? []) { const bw = Math.min(14, (w - left - right) / (x1 - x0) * 0.6); body += `<rect class="bar" x="${n(X(q) - bw / 2)}" width="${n(bw)}" y="${n(Y(v))}" height="${n(Y(0) - Y(v))}"/>`; }
  for (const a of c.arrows ?? []) {
    const p = [X(a.from[0]), Y(a.from[1])], q = [X(a.to[0]), Y(a.to[1])], t = Math.atan2(q[1] - p[1], q[0] - p[0]), e = s => `${n(q[0] - 10 * Math.cos(t + s))} ${n(q[1] - 10 * Math.sin(t + s))}`;
    body += `<path class="line ${a.tone}" d="M${n(p[0])} ${n(p[1])}L${n(q[0])} ${n(q[1])}M${e(0.42)}L${n(q[0])} ${n(q[1])}L${e(-0.42)}"/>`;
  }
  for (const p of c.dots ?? []) body += `<circle class="dot" cx="${n(X(p[0]))}" cy="${n(Y(p[1]))}" r="5"/>`;
  const names = [...(c.series ?? []), ...(c.arrows ?? [])].filter(s => s.name).map(s => `<span class="key"><i class="${s.tone}"></i>${esc(s.name)}</span>`);
  if (c.lineName) names.push(`<span class="key"><i class="limit"></i>${esc(c.lineName)}</span>`);
  return `<figcaption>${esc(c.title)}</figcaption><div class="ylab">${esc(c.y[2])}</div><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(`${c.title}. ${c.x[2]}, ${c.y[2]}.`)}"><clipPath id="${id}"><rect x="${left}" y="${top - 6}" width="${w - left - right + 6}" height="${h - top - bottom + 6}"/></clipPath>${g}<g clip-path="url(#${id})">${body}</g></svg>${names.length > 1 ? `<div class="keys">${names.join('')}</div>` : ''}`;
}

// ---- page -------------------------------------------------------------------------------------------
if (typeof document !== 'undefined') start();
function start() {
  const root = document.getElementById('app');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const theme = () => { document.body.className = 'iso'; document.body.dataset.theme = dark.matches ? 'dark' : 'light'; };
  theme(); dark.addEventListener('change', theme);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !calm.matches, bench = null, watch = null;

  root.innerHTML = `
    <header class="top"><div class="wrap"><h1>${U.title}</h1><p class="lead">${U.lead}</p>
      <p class="warn"><span>${U.safetyShort}</span> <a href="#warnings">${U.safetyLink}</a></p></div></header>
    <div class="wrap cols">
      <nav aria-label="${U.nav}"><ol>${PROBLEMS.map(p => `<li><a href="#${p.id}">${STR[p.id].short}</a></li>`).join('')}</ol>
        <label class="pick"><span>${U.choose}</span><select>${PROBLEMS.map((p, n) => `<option value="${p.id}">${n + 1}. ${STR[p.id].short}</option>`).join('')}</select></label></nav>
      <main id="lesson"></main>
    </div>
    <footer class="wrap"><section id="warnings" tabindex="-1"><h2>${U.safetyTitle}</h2><ul>${U.safety.map(s => `<li>${s}</li>`).join('')}</ul></section><p class="source">${U.source}</p></footer>`;
  const main = root.querySelector('main'), pick = root.querySelector('select');
  pick.addEventListener('change', () => { location.hash = pick.value; });

  function quiz(host, name, q, options, answer, why) {
    host.innerHTML = `<fieldset><legend>${q}</legend>${options.map((t, n) => `<label><input type="radio" name="${name}" value="${n}"><span>${t}</span></label>`).join('')}</fieldset><p class="answer" role="status"></p>`;
    host.addEventListener('change', e => {
      const n = +e.target.value, ok = n === answer, a = host.querySelector('.answer');
      a.className = `answer ${ok ? 'ok' : 'no'}`;
      a.innerHTML = `<b>${ok ? U.right : U.wrong}</b> ${Array.isArray(why) ? why[n] : why}`;
    });
  }

  function show(id, focus) {
    const n = Math.max(0, PROBLEMS.findIndex(p => p.id === id)), p = PROBLEMS[n], s = STR[p.id];
    bench?.destroy(); watch?.disconnect();
    pick.value = p.id;
    root.querySelectorAll('nav a').forEach((a, i) => (i === n ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    const ids = Object.keys(p.inputs), start = p.presets.book, ref = p.model(start);
    const input = { ...start };
    const control = k => {
      const r = p.inputs[k], [sym, name, u] = s.controls[k];
      if (typeof r[0] === 'string') return `<fieldset class="switch"><legend>${name}</legend><div>${r.map(v => `<label><input type="radio" name="in-${k}" value="${v}"${v === input[k] ? ' checked' : ''}><span>${s.choices[k][v]}</span></label>`).join('')}</div></fieldset>`;
      return `<label class="slider"><span class="name"><i class="sym">${sym}</i> ${name}</span><output data-in="${k}"></output><input type="range" data-key="${k}" min="${r[0]}" max="${r[1]}" step="${r[2]}" value="${input[k]}" aria-label="${esc(name)}"></label>`;
    };
    const letters = Object.fromEntries([...p.spec.modules.map(m => [m.id, m.letter]), ['motor', p.spec.letters[0]], ['load', p.spec.letters[1]]]);
    const next = PROBLEMS[n + 1], prev = PROBLEMS[n - 1];
    main.innerHTML = `
      <article>
        <h2 tabindex="-1">${s.title}</h2>
        <p class="ref">${s.added ? `<b>${U.added}.</b> ` : `${U.from} `}${s.ref}.</p>
        <section class="text">${paras(s.problem)}</section>
        <section class="text"><h3>${U.predict}</h3><div class="quiz" data-q="predict"></div></section>
        <section class="try"><h3>${U.interact}</h3>
          <figure class="bench"><div class="stage" tabindex="0" role="group" aria-label="${U.figure}"></div>
            <div class="barrow"><span class="runs"><button type="button" data-do="play"></button><button type="button" data-do="step">${U.step}</button></span></div>
            <ul class="parts" aria-label="${U.parts}">${Object.entries(s.parts).map(([k, t]) => `<li><button type="button" data-part-name="${k}" aria-pressed="false"><b>${letters[k]}</b> ${t}</button></li>`).join('')}</ul>
            <p class="hint"><span class="swipe">${U.swipe} </span>${U.scaleNote} ${s.motion ?? U.motion}</p></figure>
          <div class="panel">
            <div class="controls"><div class="presets" role="group" aria-label="${U.presets}">${Object.keys(p.presets).map(k => `<button type="button" data-preset="${k}">${s.presets[k]}</button>`).join('')}</div>${ids.map(control).join('')}
              <p class="cause" role="status" aria-live="polite"></p><div class="limits"></div></div>
            <div class="results">
              <table><thead><tr><th scope="col">${U.quantity}</th><th scope="col">${U.now}</th><th scope="col">${s.added ? U.compareAdded : U.compare}</th></tr></thead><tbody>${Object.keys(p.out).map(k => `<tr data-row="${k}"><th scope="row">${s.outputs[k]}</th><td></td><td>${val(ref[k], p.out[k])}</td></tr>`).join('')}</tbody></table></div>
          </div>
          <div class="plots"></div>
        </section>
        <section class="text"><h3>${U.theory}</h3>${paras(s.theory)}<dl>${s.symbols.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
        <section class="text"><h3>${U.work}</h3><p>${U.workLead}</p><ol class="steps">${s.steps.map(() => '<li></li>').join('')}</ol></section>
        <section class="text"><h3>${U.check}</h3><div class="quiz" data-q="check"></div></section>
        ${s.note ? `<section class="text"><h3>${U.book}</h3><p>${s.note}</p></section>` : ''}
        <section class="text"><h3>${U.recap}</h3><p>${s.recap}</p><p>${next ? s.nextWhy : STR.done}</p></section>
        <p class="turn">${prev ? `<a href="#${prev.id}">${U.prev}: ${STR[prev.id].short}</a>` : '<span></span>'}${next ? `<a href="#${next.id}">${U.next}: ${STR[next.id].short}</a>` : ''}</p>
      </article>`;
    const $ = q => main.querySelector(q), $$ = q => [...main.querySelectorAll(q)];
    quiz($('[data-q="predict"]'), 'predict', s.predict.q, s.predict.options, s.predict.answer, s.predict.why);
    quiz($('[data-q="check"]'), 'check', s.check.q, s.check.options, s.check.answer, s.check.why);

    bench = createBench($('.stage'), { ...p.spec, modules: p.spec.modules.map(m => ({ ...m })) }, `${U.figure}: ${Object.entries(s.parts).map(([k, t]) => `${letters[k]}, ${plain(t)}`).join('; ')}.`);
    const refState = p.bench(start, ref);
    const playBtn = $('[data-do="play"]'), stepBtn = $('[data-do="step"]');
    const setPlay = on => { playing = on; bench.play(on); playBtn.textContent = on ? U.pause : U.play; stepBtn.hidden = on; };
    playBtn.addEventListener('click', () => setPlay(!playing));
    stepBtn.addEventListener('click', () => bench.step(1 / 12));

    const names = Object.fromEntries(Object.entries(s.outputs).map(([k, t]) => [k, lower(t).replace(/, (.+)$/, ' ($1)')])); // brackets, so a name never looks like two items in a list
    let plots = [];
    const drawPlots = () => { const host = $('.plots'); if (!host.children.length) host.innerHTML = plots.map(() => '<figure></figure>').join(''); plots.forEach((c, i) => { const f = host.children[i]; f.innerHTML = plotSvg(c, f.clientWidth); }); };
    let baseline = { input: { ...input }, out: ref };
    function update(changed) {
      const o = p.model(input), v = valuesOf(p, input, o);
      for (const k of ids) { const el = $(`[data-in="${k}"]`); if (el) { el.textContent = v[k]; const r = $(`[data-key="${k}"]`); r.value = input[k]; r.setAttribute('aria-valuetext', plain(v[k])); r.style.setProperty('--at', `${100 * (input[k] - p.inputs[k][0]) / (p.inputs[k][1] - p.inputs[k][0])}%`); } else $$(`[name="in-${k}"]`).forEach(r => { r.checked = r.value === input[k]; }); }
      for (const [k, f] of Object.entries(p.out)) {
        const row = $(`[data-row="${k}"]`), a = o[k], b = ref[k], text = val(a, f);
        row.children[1].textContent = text; row.classList.toggle('moved', text !== val(b, f));
        row.dataset.dir = text === val(b, f) ? '' : a > b ? 'up' : 'down';
      }
      if (changed) $('.cause').innerHTML = cause(changed, baseline, o);
      else $('.cause').innerHTML = same(input, start) ? '' : cause(null, { out: ref }, o);
      $('.limits').innerHTML = o.limits.map(c => `<p class="limit-note${INFO.has(c) ? ' info' : ''}">${fill(s.limits[c], v)}</p>`).join('');
      $$('.steps li').forEach((li, i) => { li.innerHTML = fill(s.steps[i], v); });
      $$('[data-preset]').forEach(b => b.setAttribute('aria-pressed', same(input, p.presets[b.dataset.preset])));
      const st = p.bench(input, o);
      for (const k of Object.keys(st.meters)) st.meters[k].ref = refState.meters[k].v;
      bench.set({ cog: 0, heat: 0, showField: false, ...st });
      plots = p.plots(input, o); drawPlots();
    }
    function cause(k, from, o) {
      const name = k && lower(s.controls[k][1]), r = p.inputs[k];
      const up = [], down = [], flat = [];
      for (const [q, f] of Object.entries(p.out)) { const a = val(from.out[q], f), b = val(o[q], f); (a === b ? flat : o[q] > from.out[q] ? up : down).push(names[q]); }
      const head = !k ? (s.added ? U.versusAdded : U.versus) : typeof r[0] === 'string' ? `${s.controls[k][1]}: ${lower(s.choices[k][input[k]])}` : input[k] === from.input[k] ? '' : `${name[0].toUpperCase()}${name.slice(1)} ${input[k] > from.input[k] ? U.up : U.down}`;
      if (!head) return '';
      const bits = [up.length ? `${list(up)} ${U.up}` : '', down.length ? `${list(down)} ${U.down}` : ''].filter(Boolean).join('; ');
      return `<b>${head}</b>${bits ? `${k ? U.so : ':'} ${bits}.` : '.'}${flat.length ? ` ${U.same}: ${list(flat)}.` : ''}`;
    }
    const same = (a, b) => ids.every(k => a[k] === b[k]);
    // Each drag is compared with the state it started from.
    let active = null;
    main.oninput = e => {
      const k = e.target.dataset.key ?? (e.target.name?.startsWith('in-') ? e.target.name.slice(3) : null);
      if (!k) return;
      if (active !== k) { baseline = { input: { ...input }, out: p.model(input) }; active = k; }
      input[k] = typeof p.inputs[k][0] === 'number' ? +e.target.value : e.target.value;
      update(k);
    };
    main.onchange = e => { if (e.target.dataset.key || e.target.name?.startsWith('in-')) active = null; };
    main.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.preset) { Object.assign(input, p.presets[b.dataset.preset]); active = null; update(); }
      if (b.dataset.partName) { const on = b.getAttribute('aria-pressed') !== 'true'; $$('[data-part-name]').forEach(q => q.setAttribute('aria-pressed', q === b && on)); bench.highlight(on ? b.dataset.partName : null);
        const stage = $('.stage'), part = on && $('.stage .picked');
        if (part && stage.scrollWidth > stage.clientWidth) { const r = part.getBoundingClientRect(), s = stage.getBoundingClientRect(); stage.scrollBy({ left: r.x + r.width / 2 - s.x - s.width / 2, behavior: calm.matches ? 'auto' : 'smooth' }); } }
    };
    watch = new ResizeObserver(() => drawPlots()); 
    update();
    watch.observe($('.plots'));
    setPlay(playing);
    if (focus) { scrollTo(0, main.getBoundingClientRect().top + scrollY - 12); $('h2').focus({ preventScroll: true }); }
    document.title = `${s.short} | ${U.title}`;
  }
  const go = focus => { const id = location.hash.slice(1); if (id === 'warnings') { const w = document.getElementById('warnings'); w.scrollIntoView(); w.focus({ preventScroll: true }); return; } show(id, focus); };
  addEventListener('hashchange', () => go(true));
  if (location.hash === '#warnings') show('');
  go(false);
}
