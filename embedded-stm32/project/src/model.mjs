// Every formula in the lesson, as plain functions: inputs in, all outputs out.
// References are to chapters and sections of the book; it is an EPUB with no printed pages.

export const VDD = 3.3;

// ---------- 1. Output pin (Chapter 5, "GPIO Pin Hardware" and "LED Test Demonstration") ----------
export const MODER_RESET_A = 0x0C000000, MODER_RESET_B = 0x00000280;
export const PIN_LED = 10, V_LED = 1.8, I_PIN_MAX = 25; // V_LED and the 25 mA limit are not in the book
export const modeOf = (word, pin) => Math.floor(word / 4 ** pin) % 4;
export const setMode = (word, pin, mode) => word + (mode - modeOf(word, pin)) * 4 ** pin;
export function outputPin({ pin, mode, level, r }) {
  const word = setMode(MODER_RESET_A, pin, mode);
  const drives = modeOf(word, PIN_LED) === 1;
  const mA = drives && level ? (VDD - V_LED) / r * 1000 : 0;
  return { word, drives, mA, lit: mA > 0, over: mA > I_PIN_MAX, debug: (pin === 13 || pin === 14) && mode !== 2, mW: mA * mA * r / 1000 };
}

// ---------- 2. Input pin (Chapter 5, "GPIO Pin Hardware" and "Push-Button Test Demonstration") ----------
export function inputPin({ pull, pressed, rk, cpF }) {
  const floating = pull === 0 && !pressed;
  const v = pressed ? 0 : pull === 1 ? VDD : pull === 2 ? 0 : null;
  const uA = pressed && pull === 1 ? VDD / rk * 1000 : 0;
  // time for the pull-up to charge the wire to 0.7 VDD after release: -ln(0.3) RC
  const riseUs = pull === 1 ? -Math.log(0.3) * rk * 1e3 * cpF * 1e-12 * 1e6 : null;
  return { v, reads: floating ? null : v > VDD / 2 ? 1 : 0, uA, riseUs, floating, lamp: floating ? null : v < VDD / 2, detects: pull === 1 };
}

// ---------- 3. Timer (Chapter 7, "Update Event Calculation") ----------
export function timer({ mhz, psc, arr }) {
  const f = mhz * 1e6, tick = f / (psc + 1), stopped = arr === 0;
  const rate = stopped ? 0 : tick / (arr + 1);
  return { tick, tickUs: 1e6 / tick, rate, periodS: stopped ? null : 1 / rate, blinkS: stopped ? null : 2 / rate, stopped, clocks: (psc + 1) * (arr + 1) };
}

// ---------- 4. Interrupt (Chapter 6, "Interrupt Process", Figure 6-2) ----------
export const PUSH = 12, POP = 12;
export function interrupt({ mhz, isr, rate, loop, irq }) {
  const wait = irq ? PUSH : loop;            // worst case, in clock cycles
  const service = irq ? PUSH + isr + POP : isr;
  const load = rate * service / (mhz * 1e6) * 100;
  // polling can only take one event per pass of the loop, and the pass grows by the service time
  const maxRate = mhz * 1e6 / (irq ? service : loop + isr);
  return { wait, latencyUs: wait / mhz, service, serviceUs: service / mhz, load: Math.min(load, 100), rawLoad: load, maxRate, lost: rate > maxRate };
}

// ---------- 5. UART frame (Chapter 8, "UARTs and USARTs", "USART Configuration") ----------
export const BAUDS = [2400, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600, 2000000, 3000000];
export const PCLK1 = 32e6; // the listings set HCLK to 64 MHz and divide APB1 by 2
export function uart({ baud, byte, parity, stop, err }) {
  const data = Array.from({ length: 8 }, (_, i) => byte >> i & 1);
  const ones = data.reduce((a, b) => a + b, 0);
  const bits = [0, ...data, ...(parity ? [parity === 1 ? ones % 2 : 1 - ones % 2] : []), ...Array(stop).fill(1)];
  const n = bits.length;
  const samples = bits.map((_, i) => (i + 0.5) / (1 + err / 100));       // in sender bit times; a fast receiver samples early
  const seen = samples.map(t => t >= n ? 1 : bits[Math.floor(t)]);
  const got = seen.slice(1, 9).reduce((a, b, i) => a + b * 2 ** i, 0);
  const gotOnes = seen.slice(1, 9).reduce((a, b) => a + b, 0);
  const parityBad = parity > 0 && seen[9] !== (parity === 1 ? gotOnes % 2 : 1 - gotOnes % 2);
  const last = 9 + (parity ? 1 : 0);                                      // first stop bit, the last one checked
  const framing = seen[last] !== 1 || seen[0] !== 0;
  const brr = Math.round(PCLK1 / baud), real = PCLK1 / brr;
  return { bits, n, samples, seen, got, framing, parityBad, ok: got === byte && !framing && !parityBad, last,
    bitUs: 1e6 / baud, frameUs: n * 1e6 / baud, bytesPerS: baud / n, efficiency: 800 / n,
    drift: Math.abs(samples[last] - (last + 0.5)), brr, real, baudErr: (real / baud - 1) * 100, needs8: brr < 16,
    limitSlow: 100 * ((last + 0.5) / (last + 1) - 1), limitFast: 100 * ((last + 0.5) / last - 1) };
}

// ---------- 6. Three buses (Chapter 1, "Bit Serial Ports"; message length from Chapter 9) ----------
export function buses({ bytes, baud, i2ck, spiM, rk, cpF }) {
  const uartBits = bytes * 10, i2cBits = 2 + 9 * (bytes + 1), spiBits = bytes * 8;
  const uartUs = uartBits / baud * 1e6, i2cUs = i2cBits / i2ck * 1e3, spiUs = spiBits / spiM;
  const riseNs = Math.log(0.7 / 0.3) * rk * cpF;                          // kohm x pF = ns, 0.3 to 0.7 VDD
  const riseMax = i2ck <= 100 ? 1000 : i2ck <= 400 ? 300 : 120;
  return { uartBits, i2cBits, spiBits, uartUs, i2cUs, spiUs, riseNs, riseMax, edgesOk: riseNs <= riseMax,
    sinkMA: (VDD - 0.4) / rk, uartEff: 80, i2cEff: 800 * bytes / i2cBits, ratio: uartUs / spiUs };
}

// ---------- 7. Successive approximation (Chapter 9, "ADC Functions") ----------
export const PROC = { 12: 12, 10: 11, 8: 9, 6: 7 };                       // processing cycles stated under SamplingTime
export const SAMPLE_CYCLES = [1.5, 3, 15, 28, 56, 84, 112, 144, 480];
export function sar({ vin, vref, bits, cycles, adcMHz = 64 }) {
  const trials = []; let code = 0;
  for (let k = bits - 1; k >= 0; k--) {
    const tryCode = code + 2 ** k, vdac = tryCode * vref / 2 ** bits, keep = vin >= vdac;
    if (keep) code = tryCode;
    trials.push({ bit: k, tryCode, vdac, keep, code, held: code * vref / 2 ** bits });
  }
  const lsb = vref / 2 ** bits, back = code * lsb, proc = PROC[bits] ?? null;
  return { trials, code, lsbMV: lsb * 1000, back, errMV: (vin - back) * 1000, saturated: vin >= vref,
    totalCycles: proc === null ? null : proc + cycles, timeUs: proc === null ? null : (proc + cycles) / adcMHz,
    ksps: proc === null ? null : adcMHz * 1000 / (proc + cycles) };
}

// ---------- 8. TMP36 and averaging (Chapter 9, "ADC Demonstration", Figure 9-10) ----------
export const READINGS_F = [72.32, 74.12, 74.84, 72.50, 74.12, 71.60, 73.58, 73.94, 74.30, 73.76, 75.02, 69.98, 73.40, 74.30, 72.14];
export const fToC = f => (f - 32) * 5 / 9, cToF = c => 9 * c / 5 + 32;
export const mvToC = mv => (mv - 500) / 10, cToMv = c => 10 * c + 500;
const MEAN_C = READINGS_F.reduce((a, f) => a + fToC(f), 0) / READINGS_F.length;
export const JITTER_C = READINGS_F.map(f => fToC(f) - MEAN_C);            // the scatter the book's own sensor showed
export const SCALE_TRUE = 3300 / 4096, SCALE_BOOK = 0.452;
const sd = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); };
export const STEP_AT = 7;
export function temperature({ t, window, scale, jump }) {
  const k = scale ? SCALE_BOOK : SCALE_TRUE;
  const truth = JITTER_C.map((_, i) => t + (jump && i >= STEP_AT ? 5 : 0));
  const codes = truth.map((c, i) => Math.max(0, Math.min(4095, Math.floor(cToMv(c + JITTER_C[i]) / SCALE_TRUE))));
  const raw = codes.map(c => mvToC(c * k));
  const avg = raw.map((_, i) => { const a = raw.slice(Math.max(0, i - window + 1), i + 1); return a.reduce((x, y) => x + y, 0) / a.length; });
  const full = avg.slice(window - 1);                                     // only averages over a full window
  return { truth, codes, raw, avg, mv: cToMv(t), code: Math.floor(cToMv(t) / SCALE_TRUE), shown: mvToC(Math.floor(cToMv(t) / SCALE_TRUE) * k),
    spreadRaw: Math.max(...raw) - Math.min(...raw), spreadAvg: Math.max(...full) - Math.min(...full), sdRaw: sd(raw), sdAvg: sd(full),
    last: avg[avg.length - 1], lagS: (window - 1) / 2, k, stepC: k / 10, hot: t > 125 };
}

// ---------- 9. PWM and servo (Chapter 10, Demonstrations One and Four) ----------
export const F_TIM = 64e6;
export function pwm({ psc, arr, ccr, mode }) {
  const tickUs = (psc + 1) / F_TIM * 1e6, total = arr + 1;
  const high = mode === 1 ? Math.min(ccr, total) : Math.max(total - ccr, 0);
  const periodMs = tickUs * total / 1000, highMs = tickUs * high / 1000;
  const ask = (highMs - 1.5) * 120;                                       // Table 10-2: 1.0, 1.5, 2.0 ms give -60, 0, +60 degrees
  const servoOk = periodMs >= 15 && periodMs <= 25;
  return { tickUs, periodMs, hz: 1000 / periodMs, highMs, duty: high / total * 100, high, ask, angle: Math.max(-60, Math.min(60, ask)),
    beyond: Math.abs(ask) > 60 + 3, stepDeg: tickUs / 1000 * 120, servoOk, avgV: VDD * high / total };
}

// ---------- 10. DAC sine (Chapter 11, "DAC Principles" and Demonstration Three) ----------
export const PERIOD_MIN = 105;                                            // the lowest TIM6 period that worked for the book
export const dacOut = (value, bits, vref = VDD) => vref * value / 2 ** bits;
export function sineTable(n, bits) {
  const full = 2 ** bits;
  return Array.from({ length: n }, (_, i) => Math.min(full - 1, Math.max(0, Math.round((Math.sin(i * 2 * Math.PI / n) + 1) * full / 2))));
}
export function dacSine({ bits, n, arr, dma, body }) {
  const table = sineTable(n, bits), rate = F_TIM / (arr + 1), hz = rate / n;
  const cycles = dma ? 0 : PUSH + body + POP;
  const load = rate * cycles / F_TIM * 100;
  let jump = 0; for (let i = 0; i < n; i++) jump = Math.max(jump, Math.abs(table[i] - table[(i + 1) % n]));
  return { table, volts: table.map(v => dacOut(v, bits)), rate, hz, periodMs: 1000 / hz, stepMV: VDD * 1000 / 2 ** bits, jumpMV: jump * VDD * 1000 / 2 ** bits,
    load: Math.min(load, 100), rawLoad: load, late: load > 100, tooFast: arr < PERIOD_MIN, sampleUs: 1e6 / rate };
}
