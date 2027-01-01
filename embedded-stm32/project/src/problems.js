// Controls, starting values, drawing inputs and plots for each problem. Wording lives in strings.js.
import * as M from './model.mjs';
import { logLen } from './figures.js';
import { fmt } from './strings.js';
const { n, time, freq, hex, bin } = fmt;
const R = (min, max, step, unit = '', dp) => ({ type: 'range', min, max, step, unit, dp }), O = values => ({ type: 'pick', values });
const curve = (f, a, b, c = 80) => Array.from({ length: c + 1 }, (_, i) => { const x = a + (b - a) * i / c; return [x, f(x)]; });
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const PERIOD = (us) => us >= 1e6 ? [1e6, 's'] : us >= 1e3 ? [1e3, 'ms'] : [1, 'µs'];

export const PROBLEMS = [
{ id: 'output-pin', model: M.outputPin, start: { pin: 10, mode: 1, level: 1, r: 330 },
  controls: { pin: R(0, 15, 1), mode: O([0, 1, 2, 3]), level: O([0, 1]), r: R(47, 1000, 1, 'Ω') },
  out: { word: o => hex(o.word), drives: o => o.drives ? 'yes' : 'no', mA: o => n(o.mA) + ' mA', mW: o => n(o.mW) + ' mW' }, num: { drives: o => +o.drives },
  tween: ['bits', 'glow', 'rlen'], view: (i, o) => ({ pin: i.pin, bits: Array.from({ length: 32 }, (_, b) => Math.floor(o.word / 2 ** b) % 2), glow: o.lit ? clamp(o.mA / 12, .3, 1) : 0, rlen: 8 * Math.log10(i.r / 47), over: +o.over }),
  plot: (i, o) => ({ x: [0, 1000], y: [0, 35], lines: [curve(r => 1500 / r, 47, 1000)], marks: [25], dots: [[i.r, o.mA]] }) },
{ id: 'input-pin', model: M.inputPin, start: { pressed: 0, pull: 1, rk: 40, cpF: 100 },
  controls: { pressed: O([0, 1]), pull: O([0, 1, 2]), rk: R(10, 100, 1, 'kΩ'), cpF: R(10, 500, 10, 'pF') },
  out: { v: o => o.v === null ? 'unknown' : n(o.v) + ' V', reads: o => o.reads === null ? '0 or 1' : String(o.reads), lamp: o => o.lamp === null ? 'unknown' : o.lamp ? 'on' : 'off', uA: o => n(o.uA) + ' µA', riseUs: o => time(o.riseUs) }, num: { lamp: o => o.lamp === null ? null : +o.lamp },
  tween: ['press', 'vn', 'lamp'], view: (i, o) => ({ pull: i.pull, press: i.pressed, vn: o.v ?? 0, read: o.reads === null ? '?' : String(o.reads), lamp: o.lamp ? 1 : 0, floating: o.floating }),
  plot: i => { const rc = i.rk * i.cpF / 1000; return { x: [0, 20], y: [0, 3.5], lines: i.pull === 1 ? [curve(t => 3.3 * (1 - Math.exp(-t / rc)), 0, 20)] : i.pull === 2 ? [[[0, 0], [20, 0]]] : [], marks: [2.31], dots: i.pull === 1 && 1.204 * rc <= 20 ? [[1.204 * rc, 2.31]] : [] }; } },
{ id: 'timer', model: M.timer, start: { mhz: 80, psc: 39999, arr: 1999 }, live: true,
  presets: [{ mhz: 80, psc: 39999, arr: 1999 }, { mhz: 64, psc: 63999, arr: 500 }, { mhz: 64, psc: 63999, arr: 250 }],
  controls: { mhz: R(8, 80, 1, 'MHz'), psc: R(0, 65535, 1), arr: R(0, 65535, 1) },
  out: { tick: o => freq(o.tick), tickUs: o => time(o.tickUs), periodS: o => o.periodS === null ? 'never' : time(o.periodS * 1e6), rate: o => n(o.rate), blinkS: o => o.blinkS === null ? 'never' : time(o.blinkS * 1e6) },
  tween: ['gear'], view: (i, o) => ({ psc: String(i.psc), arr: i.arr, mhz: i.mhz + 'M', gear: 9 + 17 * Math.log10(i.psc + 1) / 4.816, frac: .3, on: 1 }),
  plot: (i, o) => { if (o.stopped) return { x: [0, 1], y: [0, 1], lines: [[[0, 0], [1, 0]]] }; const T = o.periodS * 1e6, [d, u] = PERIOD(T), t = T / d, top = i.arr; return { x: [0, 3 * t], y: [0, top * 1.1], xUnit: u, lines: [[0, 1, 2].flatMap(k => [[k * t, 0], [(k + 1) * t, top], [(k + 1) * t, 0]])], marks: [top] }; } },
{ id: 'interrupt', model: M.interrupt, start: { irq: 1, mhz: 80, isr: 100, loop: 2000, rate: 10000 },
  controls: { irq: O([0, 1]), mhz: R(8, 80, 1, 'MHz'), isr: R(10, 400, 10, 'cycles'), loop: R(50, 2000, 50, 'cycles'), rate: R(1000, 500000, 1000, 'per s') },
  out: { latencyUs: o => time(o.latencyUs), serviceUs: o => time(o.serviceUs), load: o => n(o.load, 3) + '%', maxRate: o => n(o.maxRate, 4) + ' per s' },
  tween: ['wWait', 'wPush', 'wIsr', 'wPop', 'stack', 'irq'], view: (i, o) => { const s = 165 / (i.irq ? 24 + i.isr : i.loop + i.isr); return { irq: i.irq, stack: i.irq, wWait: i.irq ? 0 : i.loop * s, wPush: i.irq ? 12 * s : 0, wIsr: i.isr * s, wPop: i.irq ? 12 * s : 0 }; },
  plot: (i, o) => { const X = 5e5, a = (24 + i.isr) / i.mhz / 1e4, b = i.isr / i.mhz / 1e4; return { x: [0, X], y: [0, 105], lines: [curve(r => Math.min(100, a * r), 0, X, 200), curve(r => Math.min(100, b * r), 0, X, 200)], dots: [[i.rate, o.load]] }; } },
{ id: 'uart', model: M.uart, start: { byte: 0x69, err: 0, baud: 9600, parity: 0, stop: 1 },
  controls: { byte: R(0, 255, 1), err: R(-8, 8, .1, '%', 1), baud: O(M.BAUDS), parity: O([0, 1, 2]), stop: O([1, 2]) },
  out: { got: o => `0x${o.got.toString(16).toUpperCase().padStart(2, '0')} (${bin(o.got, 8)})`, frameUs: o => time(o.frameUs), drift: o => n(o.drift, 3) + ' bit', bytesPerS: o => n(o.bytesPerS, 6), real: o => n(o.real, 6) },
  tween: ['samples'], view: (i, o) => ({ bits: o.bits, samples: o.samples, dataEnd: 9, names: o.bits.map((_, k) => k === 0 ? 'start' : k < 9 ? 'D' + (k - 1) : i.parity && k === 9 ? 'par' : 'stop'), wrong: o.seen.map((s, k) => s !== o.bits[k]), hex: '0x' + o.got.toString(16).toUpperCase().padStart(2, '0'), status: o.ok ? 'byte good' : o.framing ? 'framing error' : o.parityBad ? 'parity error' : 'wrong byte', ok: o.ok }),
  plot: (i, o) => { const p = [[-.8, 1], [0, 1]]; o.bits.forEach((b, k) => p.push([k, b], [k + 1, b])); p.push([o.n + 1.2, 1]); return { x: [-.8, 13.2], y: [-.25, 1.25], yTicks: [0, 1], xTicks: [0, 2, 4, 6, 8, 10, 12], lines: [p], dots: o.samples.map((t, k) => [t, o.seen[k], o.seen[k] !== o.bits[k]]) }; } },
{ id: 'buses', model: M.buses, start: { bytes: 20, baud: 9600, i2ck: 100, spiM: 25, rk: 4.7, cpF: 100 },
  controls: { bytes: R(1, 100, 1, 'bytes'), baud: O([9600, 115200]), i2ck: O([100, 400, 1000]), spiM: R(1, 25, 1, 'MHz'), rk: R(1, 10, .1, 'kΩ', 1), cpF: R(20, 400, 10, 'pF') },
  out: { uartUs: o => time(o.uartUs), i2cUs: o => time(o.i2cUs), spiUs: o => time(o.spiUs), riseNs: o => n(o.riseNs, 3) + ' ns', sinkMA: o => n(o.sinkMA, 3) + ' mA' },
  tween: ['len', 'rk'], view: (i, o) => { const t = [o.uartUs, o.i2cUs, o.spiUs]; return { len: t.map(logLen), rk: i.rk, bad: !o.edgesOk, focus: t.indexOf(Math.max(...t)) }; },
  plot: (i, o) => { const rc = i.rk * i.cpF, X = 1500; return { x: [0, X], y: [0, 3.5], lines: [curve(t => 3.3 * (1 - Math.exp(-t / rc)), 0, X)], marks: [.99, 2.31], dots: [[-Math.log(.7) * rc, .99], [-Math.log(.3) * rc, 2.31]].filter(d => d[0] <= X) }; } },
{ id: 'adc', model: M.sar, start: { vin: 1.1, bits: 4, step: 4, vref: 3.3, cycles: 1.5 },
  controls: { vin: R(0, 3.6, .01, 'V', 2), bits: O([4, 6, 8, 10, 12]), step: R(1, 12, 1), vref: R(2, 3.3, .1, 'V', 1), cycles: O(M.SAMPLE_CYCLES) },
  fix: i => ({ ...i, step: Math.min(i.step, i.bits) }), changed: (k, i) => k === 'bits' ? { ...i, step: i.bits } : i,
  out: { trial: (o, i) => { const t = o.trials[i.step - 1]; return n(t.vdac) + ' V, ' + (t.keep ? 'kept' : 'rejected'); }, code: (o, i) => `${bin(o.code, i.bits)} (${o.code})`, lsbMV: o => n(o.lsbMV) + ' mV', errMV: o => n(o.errMV, 3) + ' mV', timeUs: o => o.timeUs === null ? 'example only' : time(o.timeUs), ksps: o => o.ksps === null ? 'example only' : n(o.ksps * 1000, 3) },
  tween: ['vin', 'vdac', 'vref', 'keep'], view: (i, o) => { const s = i.step, t = o.trials[s - 1]; return { vin: i.vin, vdac: t.vdac, vref: i.vref, keep: +t.keep, n: i.bits, state: o.trials.map((q, k) => k < s ? q.keep ? 2 : 0 : k === s ? 3 : 1), codeText: o.trials.map((q, k) => k < s ? +q.keep : '·').join('') }; },
  plot: (i, o) => { const p = []; o.trials.slice(0, i.step).forEach((t, k) => p.push([k, t.vdac], [k + 1, t.vdac])); return { x: [0, i.bits], y: [0, 3.7], xTicks: Array.from({ length: i.bits + 1 }, (_, k) => k).filter(k => i.bits <= 6 || k % 2 === 0), lines: [p], marks: [i.vin] }; } },
{ id: 'temperature', model: M.temperature, start: { window: 1, jump: 0, t: 23, scale: 0 },
  controls: { window: R(1, 8, 1), jump: O([0, 1]), t: R(-40, 150, 1, '°C'), scale: O([0, 1]) },
  out: { mv: o => n(o.mv) + ' mV', code: o => n(o.code), shown: o => n(o.shown, 4) + ' °C', spreadRaw: o => n(o.spreadRaw, 3) + ' °C', spreadAvg: o => n(o.spreadAvg, 3) + ' °C', lagS: o => n(o.lagS) + ' s' },
  tween: ['raw', 'avg'], view: (i, o) => { const m = o.raw.slice(0, 7).reduce((a, b) => a + b, 0) / 7, h = x => clamp(16 + (x - m) * 5, 1, 48); return { raw: o.raw.map(h), avg: o.avg.map(h) }; },
  plot: (i, o) => { const a = [...o.raw, ...o.truth], lo = Math.floor(Math.min(...a) - 1), hi = Math.ceil(Math.max(...a) + 1), xs = v => v.map((y, k) => [k + 1, y]); return { x: [1, 15], y: [lo, hi], xTicks: [1, 5, 10, 15], lines: [xs(o.raw), xs(o.avg), xs(o.truth)] }; } },
{ id: 'pwm', model: M.pwm, start: { ccr: 148, psc: 655, arr: 1960, mode: 1 },
  controls: { ccr: R(0, 1960, 1), psc: R(0, 2000, 1), arr: R(100, 4000, 1), mode: O([1, 2]) },
  out: { highMs: o => n(o.highMs) + ' ms', periodMs: o => n(o.periodMs) + ' ms', duty: o => n(o.duty) + '%', angle: o => n(o.angle, 3) + '°', stepDeg: o => n(o.stepDeg, 3) + '°' },
  tween: ['angle', 'duty'], view: (i, o) => ({ angle: o.angle, duty: o.duty, mode: i.mode }),
  plot: (i, o) => { const f = c => M.pwm({ ...i, ccr: c }).angle; return { x: [0, 300], y: [-75, 75], yTicks: [-60, -30, 0, 30, 60], lines: [curve(f, 0, 300, 300)], dots: i.ccr <= 300 ? [[i.ccr, o.angle]] : [] }; } },
{ id: 'dac', model: M.dacSine, start: { dma: 1, arr: 4799, n: 200, bits: 12, body: 40 },
  controls: { dma: O([0, 1]), arr: R(20, 9999, 1), n: R(8, 200, 1), bits: R(3, 12, 1), body: R(10, 200, 5, 'cycles') },
  out: { hz: o => freq(o.hz), rate: o => n(o.rate, 6), load: o => n(o.load, 3) + '%', stepMV: o => n(o.stepMV) + ' mV', jumpMV: o => n(o.jumpMV) + ' mV' },
  tween: ['load', 'h'], view: (i, o) => { const m = Math.min(60, i.n); return { dma: i.dma, load: o.load, late: o.late, h: Array.from({ length: m }, (_, k) => o.volts[Math.floor(k * i.n / m)] / 3.3) }; },
  plot: (i, o) => { const T = o.periodMs, d = T / i.n, p = []; o.volts.forEach((v, k) => p.push([k * d, v], [(k + 1) * d, v])); return { x: [0, T], y: [0, 3.5], lines: [p, curve(t => 1.65 * (1 + Math.sin(2 * Math.PI * t / T)), 0, T)] }; } },
];
