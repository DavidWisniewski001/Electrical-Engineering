// Compares the model with the values printed in the book, then sweeps every input.
import * as m from '../src/model.mjs';
let pass = 0, fail = 0; const diffs = [];
const near = (name, got, want, tol) => { const ok = Math.abs(got - want) <= tol; ok ? pass++ : fail++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: model ${+(+got).toPrecision(7)}, book ${want}`); };
const is = (name, ok) => { ok ? pass++ : fail++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}`); };
// The book's number is known to differ. The test confirms the model's own value and records the gap.
const differs = (name, got, exact, book) => { const ok = Math.abs(got - exact) <= Math.abs(exact) * 1e-6 && Math.abs(got - book) > Math.abs(book) * 0.0005; ok ? pass++ : fail++; diffs.push(`${name}: model ${+(+got).toPrecision(6)}, book ${book}`); if (!ok) console.log('FAIL ' + name, got); };

console.log('Chapter 5');
is('port A reset word 0x0C000000 has every pin at 00 except PA13', [...Array(16).keys()].every(p => m.modeOf(m.MODER_RESET_A, p) === (p === 13 ? 3 : 0)));
is('port B reset word 0x00000280 puts PB3 and PB4 at 10', [...Array(16).keys()].every(p => m.modeOf(m.MODER_RESET_B, p) === (p === 3 || p === 4 ? 2 : 0)));
is('PA10 as output gives 0x0C100000 (exact)', m.outputPin({ pin: 10, mode: 1, level: 1, r: 330 }).word === 0x0C100000);
is('PA10 high lights the LED, low does not', m.outputPin({ pin: 10, mode: 1, level: 1, r: 330 }).lit && !m.outputPin({ pin: 10, mode: 1, level: 0, r: 330 }).lit);
{ const up = m.inputPin({ pull: 1, pressed: 0, rk: 40, cpF: 100 }), dn = m.inputPin({ pull: 1, pressed: 1, rk: 40, cpF: 100 });
  is('button reads high released and low pressed; LED on only while pressed', up.reads === 1 && dn.reads === 0 && !up.lamp && dn.lamp);
  near('rise to 0.7 VDD by numerical integration (exact formula)', (() => { let v = 0, t = 0; const RC = 4e4 * 1e-10; while (v < 0.7 * 3.3) { v += (3.3 - v) / RC * 1e-11; t += 1e-11; } return t * 1e6; })(), up.riseUs, 1e-4); }
console.log('Chapter 6');
is('12 cycles to enter and 12 to leave (Figure 6-2)', m.PUSH === 12 && m.POP === 12);
differs('Chapter 6 latency of 12 cycles at 80 MHz, us', m.interrupt({ mhz: 80, isr: 100, rate: 1e4, loop: 2000, irq: 1 }).latencyUs, 12 / 80, 1.5);
console.log('Chapter 7');
near('prescaler 40,000 on 80 MHz, kHz', m.timer({ mhz: 80, psc: 39999, arr: 1999 }).tick / 1000, 2, 1e-12);
near('sample update event, s', m.timer({ mhz: 80, psc: 39999, arr: 1999 }).periodS, 1.0, 1e-12);
near('demonstration tick, kHz', m.timer({ mhz: 64, psc: 63999, arr: 500 }).tick / 1000, 1, 1e-12);
differs('Chapter 7 polled demonstration period, s', m.timer({ mhz: 64, psc: 63999, arr: 500 }).periodS, 0.501, 0.5);
differs('Chapter 7 interrupt demonstration blink, s', m.timer({ mhz: 64, psc: 63999, arr: 250 }).blinkS, 0.502, 0.5);
near('LED on from count 150 to 399, s (book rounds to 0.25)', (399 - 150) / 1000, 0.25, 0.0011);
console.log('Chapter 8');
{ const u = m.uart({ baud: 9600, byte: 0x69, parity: 0, stop: 1, err: 0 });
  is('Figure 8-1 pattern 1 0 0 1 0 1 1 0 is byte 0x69, low bit first', u.bits.slice(1, 9).join('') === '10010110' && u.got === 0x69);
  is('frame is one start, eight data and one stop bit', u.n === 10);
  differs('Chapter 8 frame length in bit times (Figure 8-1 draws 1.5 + 8 + 1.5)', u.n, 10, 11);
  near('9600 baud frame, us (exact 10/9600)', u.frameUs, 10 / 9600 * 1e6, 1e-9);
  for (const parity of [0, 1, 2]) for (let byte = 0; byte < 256; byte++) for (const stop of [1, 2]) { const x = m.uart({ baud: 9600, byte, parity, stop, err: 0 }); if (!x.ok) fail++; }
  is('0x55 survives just inside both limits', m.uart({ baud: 9600, byte: 0x55, parity: 0, stop: 1, err: u.limitSlow + 0.01 }).ok && m.uart({ baud: 9600, byte: 0x55, parity: 0, stop: 1, err: u.limitFast - 0.01 }).ok);
  is('0x55 fails just outside both limits', !m.uart({ baud: 9600, byte: 0x55, parity: 0, stop: 1, err: u.limitFast + 0.01 }).ok); }
console.log('Chapter 1 bus rates (exact bit counts)');
{ const b = m.buses({ bytes: 20, baud: 9600, i2ck: 100, spiM: 25, rk: 4.7, cpF: 100 });
  near('20 bytes on UART, ms', b.uartUs / 1000, 200 / 9.6, 1e-9); near('I2C bits', b.i2cBits, 191, 0); near('SPI us at 25 Mbit/s', b.spiUs, 6.4, 1e-12); }
console.log('Chapter 9');
{ const s = m.sar({ vin: 5.4 / 16 * 3.3, vref: 3.3, bits: 4, cycles: 1.5 });
  near('four-bit example result', s.code, 5, 0);
  is('decisions are 0 1 0 1 (text, code 0101)', s.trials.map(t => +t.keep).join('') === '0101');
  is('trial levels are 1/2, 1/4, 3/8, 5/16 of VREF', s.trials.map(t => t.tryCode).join() === '8,4,6,5');
  for (const [b, c] of [[12, 12], [10, 11], [8, 9], [6, 7]]) near(`${b}-bit processing cycles`, m.sar({ vin: 1, vref: 3.3, bits: b, cycles: 3 }).totalCycles - 3, c, 0);
  near('12-bit maximum count', m.sar({ vin: 3.3, vref: 3.3, bits: 12, cycles: 3 }).code, 4095, 0);
  near('2.5 V reference gain in resolution, "a third"', 3.3 / 2.5 - 1, 1 / 3, 0.02);
  for (let v = 0; v <= 3.3; v += 0.0137) for (const b of [4, 6, 8, 10, 12]) if (m.sar({ vin: v, vref: 3.3, bits: b, cycles: 3 }).code !== Math.min(2 ** b - 1, Math.floor(v / 3.3 * 2 ** b + 1e-9))) { fail++; console.log('FAIL sar', v, b); }
  near('TMP36 at 0.1 V, C', m.mvToC(100), -40, 1e-12); near('TMP36 at 2.0 V, C', m.mvToC(2000), 150, 1e-12);
  near('-40 C in F', m.cToF(-40), -40, 1e-12); near('150 C in F', m.cToF(150), 302, 1e-12);
  differs('Chapter 9 mV per count for a 3.3 V reference', m.SCALE_TRUE, 3300 / 4096, 0.452);
  is('every reading in Figure 9-10 is a whole number of millivolts', m.READINGS_F.every(f => { const mv = m.cToMv(m.fToC(f)); return Math.abs(mv - Math.round(mv)) < 1e-6; }));
  is('0.452 x count cannot give those whole millivolts exactly', m.READINGS_F.every(f => { const mv = Math.round(m.cToMv(m.fToC(f))), c = Math.round(mv / 0.452); return Math.abs(c * 0.452 - mv) > 1e-6 || c % 125 === 0; })); }
console.log('Chapter 10');
{ const p = c => m.pwm({ psc: 655, arr: 1960, ccr: c, mode: 1 });
  near('timer tick, us (book 10.23 divides by 655, not 656)', p(148).tickUs, 10.23, 0.021);
  differs('Chapter 10 timer clock after the prescaler, kHz', 1000 / p(148).tickUs, 64000 / 656, 977);
  differs('Chapter 10 PWM period, ms', p(148).periodMs, 656 * 1961 / 64000, 20.0508);
  for (const [c, d, t] of [[98, 5, 1], [148, 7.5, 1.5], [196, 10, 2], [392, 20, 4], [588, 30, 6], [784, 40, 8], [980, 50, 10], [1176, 60, 12], [1372, 70, 14], [1568, 80, 16], [1764, 90, 18], [1960, 100, 20]]) {
    near(`Table 10-1 CCR ${c} duty %`, p(c).duty, d, 0.06); near(`Table 10-1 CCR ${c} high ms`, p(c).highMs, t, t * 0.012); }
  for (const [c, a] of [[98, -60], [148, 0], [196, 60]]) differs(`Chapter 10 servo angle at CCR ${c}, degrees`, p(c).ask, (c * 0.01025 - 1.5) * 120, a);
  near('Figure 10-2 duty for CCR 52428 of 65535, mode 2', m.pwm({ psc: 0, arr: 65535, ccr: 52428, mode: 2 }).duty, 20, 0.01);
  near('CCR2 for 60 %, mode 2', m.pwm({ psc: 0, arr: 65535, ccr: 26214, mode: 2 }).duty, 60, 0.01); }
console.log('Chapter 11');
[0, .4125, .825, 1.2375, 1.65, 2.0625, 2.475, 2.8875].forEach((v, i) => near(`Table 11-1 input ${i}, V`, m.dacOut(i, 3), v, 1e-9));
near('12-bit step, V', m.dacOut(1, 12), 0.00080566, 1e-8);
{ const d = m.dacSine({ bits: 12, n: 200, arr: 4799, dma: 1, body: 40 });
  near('sine frequency, Hz', d.hz, 66.67, 0.004); near('sine period, ms', d.periodMs, 15, 1e-9); near('conversion rate, per s', d.rate, 13334, 1);
  near('largest table entry (clipped as in the listing)', Math.max(...d.table), 4095, 0); near('smallest', Math.min(...d.table), 0, 0);
  const fast = m.dacSine({ bits: 12, n: 200, arr: 105, dma: 1, body: 40 }).hz; is(`period 105 gives slightly over 3 kHz: ${fast.toFixed(1)} Hz`, fast > 3000 && fast < 3050);
  near('triangle low level, V', m.dacOut(2000, 12), 1.6, 0.02); differs('Chapter 11 triangle high level, V', m.dacOut(4000, 12), 3.3 * 4000 / 4096, 3.3);
  differs('Chapter 11 triangle period if each of its 1000 steps really waited 1 ms, ms', 2 * (4000 - 2000) / 4 * 1, 1000, 1.626); }

// ---- sweeps ----
let runs = 0;
const finite = (o, where) => { for (const [k, v] of Object.entries(o)) { const a = Array.isArray(v) ? v : [v]; for (const x of a) { if (typeof x === 'number' && !Number.isFinite(x)) { fail++; console.log('FAIL not finite', where, k); return; } if (x && typeof x === 'object') finite(x, where + '.' + k); } } };
const sweep = (name, f, grid, check) => { const keys = Object.keys(grid); const go = (i, inp) => { if (i === keys.length) { const o = f(inp); runs++; finite(o, name + JSON.stringify(inp)); if (check && !check(o, inp)) { fail++; console.log('FAIL state', name, JSON.stringify(inp)); } return; } for (const v of grid[keys[i]]) go(i + 1, { ...inp, [keys[i]]: v }); }; go(0, {}); };
const lin = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1)), int = (a, b, n) => [...new Set(lin(a, b, n).map(Math.round))];
sweep('output', m.outputPin, { pin: int(0, 15, 16), mode: [0, 1, 2, 3], level: [0, 1], r: lin(47, 1000, 12) }, o => o.word >= 0 && o.word < 2 ** 32 && o.mA >= 0);
sweep('input', m.inputPin, { pull: [0, 1, 2], pressed: [0, 1], rk: lin(10, 100, 8), cpF: lin(10, 500, 8) }, o => o.v === null || o.v >= 0 && o.v <= 3.3);
sweep('timer', m.timer, { mhz: int(8, 80, 10), psc: int(0, 65535, 30), arr: int(0, 65535, 30) }, (o, i) => o.rate >= 0 && (i.arr > 0) === (o.rate > 0));
sweep('interrupt', m.interrupt, { mhz: int(8, 80, 10), isr: int(10, 400, 10), rate: [100, 1000, 1e4, 1e5, 1e6], loop: int(50, 2000, 10), irq: [0, 1] }, o => o.load >= 0 && o.load <= 100 && o.latencyUs > 0);
sweep('uart', m.uart, { baud: m.BAUDS, byte: int(0, 255, 40), parity: [0, 1, 2], stop: [1, 2], err: lin(-8, 8, 33) }, o => o.got >= 0 && o.got < 256 && o.samples.every(t => t > 0));
sweep('buses', m.buses, { bytes: int(1, 100, 12), baud: [9600, 115200], i2ck: [100, 400, 1000], spiM: lin(1, 25, 6), rk: lin(1, 10, 6), cpF: lin(20, 400, 6) }, o => o.i2cEff > 0 && o.i2cEff < 100);
sweep('sar', m.sar, { vin: lin(0, 3.6, 60), vref: lin(2, 3.3, 6), bits: [4, 6, 8, 10, 12], cycles: m.SAMPLE_CYCLES }, (o, i) => o.code >= 0 && o.code < 2 ** i.bits && o.errMV >= -1e-9 && (o.saturated || o.errMV <= o.lsbMV + 1e-9));
sweep('temperature', m.temperature, { t: int(-40, 150, 40), window: int(1, 8, 8), scale: [0, 1], jump: [0, 1] }, o => o.codes.every(c => c >= 0 && c < 4096));
sweep('pwm', m.pwm, { psc: int(0, 2000, 15), arr: int(1, 4000, 15), ccr: int(0, 4000, 25), mode: [1, 2] }, o => o.duty >= 0 && o.duty <= 100 && o.angle >= -60 && o.angle <= 60);
sweep('dac', m.dacSine, { bits: int(3, 12, 10), n: int(8, 200, 12), arr: int(20, 9999, 20), dma: [0, 1], body: int(10, 200, 5) }, (o, i) => o.table.every(v => v >= 0 && v < 2 ** i.bits) && o.load <= 100 && (!i.dma || o.load === 0));
console.log(`\nSwept ${runs} input combinations.`);
console.log('Book values that differ from the model:'); diffs.forEach(d => console.log('  ' + d));
console.log(`\n${pass} checks passed, ${fail} failed`); process.exit(fail ? 1 : 0);
