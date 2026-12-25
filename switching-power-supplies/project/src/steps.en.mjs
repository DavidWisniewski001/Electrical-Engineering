// Worked steps with live numbers. s = inputs (SI), r = model outputs, u = number formatters.
import { sym } from "./strings.en.mjs";
const { Vo, Io, Vdc, Vr, Ts, Ton, Tr, Lo, Co, Ro, Ip, Rl, fr } = sym;
export const STEPS = {
  mains: (s, r, u) => [
    ["Peak of the line", `1.41 · ${u.n(s.Vac)} = <b>${u.V(1.41 * s.Vac)}</b>`],
    ["DC voltage without load", r.dbl ? `2 · (${u.n(1.41 * s.Vac)} − 1) = <b>${u.V(r.Vpk)}</b>` : `${u.n(1.41 * s.Vac)} − 2 = <b>${u.V(r.Vpk)}</b>`],
    ["Off transistor at a 15% high line", `1.15 · ${u.n(r.Vpk)} = <b>${u.V(r.Vst)}</b>`],
    ["Power the converter draws", `${fr(u.n(s.Po), "0.8")} = <b>${u.W(s.Po / 0.8)}</b>`],
    ["Lowest point of the ripple", `<b>${u.V(r.Vlo)}</b>, from stepping through the line cycle`],
  ],
  block: (s, r, u) => [
    ["Primary voltage", `${fr(u.n(s.Vdc), "2")} = <b>±${u.V(r.half)}</b>`],
    ["Primary current, Eq. 3.1", `3.13 · ${fr(u.n(s.Po), u.n(s.Vdc))} = <b>${u.A(r.Ip)}</b>`],
    ["On-time", `0.8 · T/2 = <b>${u.us(r.Ton)}</b>`],
    ["Voltage lost during the pulse, Eq. 3.4", s.fit === "yes" ? `${fr(`${u.n(r.Ip)} · ${u.n(r.Ton * 1e6)} µs`, `${u.n(s.Cb * 1e6)} µF`)} = <b>${u.V(r.dV)}</b>, ${u.pc(r.droop)} of the pulse` : "None. A wire takes the capacitor's place"],
    ["Midpoint offset", !s.off ? "None" : s.fit === "yes" ? `The capacitor holds it: ${u.n(s.off)} · ${u.n(r.half)} = <b>${u.V(r.Vcb)}</b>` : `Nothing holds it, so each cycle leaves <b>${u.pc(r.gain)}</b> of the swing in the core`],
  ],
  shoot: (s, r, u) => [
    ["Half a cycle", `1/(2f) = <b>${u.us(r.h)}</b>`],
    ["Gap between drive pulses", `(1 − ${u.n(s.share)}) · ${u.n(r.h * 1e6)} µs = <b>${u.us(r.gap)}</b>`],
    ["Left after the storage time", `${u.n(r.gap * 1e6)} − ${u.n(s.ts * 1e6)} = <b>${u.us(r.dead)}</b>`],
    ["Current from the overlap", r.ov ? `${fr(`336 V · ${u.n(r.ov * 1e6)} µs`, `${u.n(s.Lw * 1e9)} nH`)} = <b>${u.A(r.Ish)}</b>` : "None. The transistors never conduct together"],
    ["Longest safe on-time", `1 − ${fr(u.n(s.ts * 1e6), u.n(r.h * 1e6))} = <b>${u.pc(r.safe)}</b> of the half cycle`],
  ],
  bridge: (s, r, u) => [
    ["Highest supply voltage", `2 · 1.41 · ${u.n(s.Vac)} · 1.1 · ${u.n(1 + s.trans)} = <b>${u.V(r.Vhi)}</b>`],
    ["Lowest supply voltage", `2 · 1.41 · ${u.n(s.Vac)} ÷ 1.1 ÷ ${u.n(1 + s.trans)} = <b>${u.V(r.Vlo)}</b>`],
    ["Current per transistor", `${s.kind === "full" ? "1.56" : "3.13"} · ${fr(u.n(s.Po), u.n(r.Vlo))} = <b>${u.A(r.Ip)}</b>`],
    ["Primary RMS current", `${u.n(r.Ip)} · √${s.kind === "double" ? "0.4" : "0.8"} = <b>${u.A(r.Irms)}</b>`],
    ["Primary wire at 500 circular mils per amp", `500 · ${u.n(r.Irms)} = <b>${u.n(r.cmil)} circular mils</b>`],
  ],
  master: (s, r, u) => [
    ["Master pulse after the rectifier", `(${u.n(s.Vdc)} − 1) · 3/16 − 0.5 = <b>${u.V(r.V)}</b>`],
    ["Master choke runs dry below", `<b>${u.A(r.dry)}</b>. The load draws ${u.n(s.Im)} A, so it ${r.isDry ? "<b>has run dry</b>" : "carries current all the time"}`],
    ["On-time that holds 5 V", r.isDry ? `<b>${u.us(r.Ton)}</b>. With continuous current it would be ${u.us((5.0 + s.Im * 5e-3) / r.V * r.h)}` : `${fr(`5 + ${u.n(s.Im * 5e-3)}`, u.n(r.V))} · 10 µs = <b>${u.us(r.Ton)}</b>`],
    ["Slave pulse after its rectifier", `(${u.n(s.Vdc)} − 1) · ${s.Ns}/16 − 1 = <b>${u.V(r.W)}</b>`],
    ["Slave voltage", r.sdry ? `Its choke runs dry, so the capacitor charges higher: <b>${u.V(r.Vs)}</b>` : `${u.n(r.W)} · ${u.n(r.duty)} − ${u.n(s.Is)} A · 0.15 Ω = <b>${u.V(r.Vs)}</b>`],
  ],
  walk: (s, r, u) => [
    ["Load current in the primary, Eq. 2.9", `1.56 · ${fr(u.n(s.Po), "38")} = <b>${u.A(r.If)}</b>`],
    ["Magnetizing current when balanced", `37 V · 8 µs ÷ ${u.n(r.Lm * 1e6)} µH = ${u.n(2 * r.Ims)} A from peak to peak, so <b>±${u.A(r.Ims)}</b>`],
    ["Flux gained in the first cycle", `${fr(`37 V · ${u.n(s.dt * 1e9)} ns`, "5 · 1.81 cm²")} = <b>${u.n(r.step * 1e4)} G</b>`],
    ["Where it settles", `The flux peaks at <b>${u.n(r.Bpk * 1e4)} G</b>, from stepping through the cycles`],
    ["Peak currents", `Q1 <b>${u.A(r.I1)}</b>, Q2 <b>${u.A(r.I2)}</b>. The book's limit is a difference of 20%`],
  ],
  pheat: (s, r, u) => [
    ["Primary current, Eq. 2.9", `1.56 · ${fr(u.n(s.Po), "38")} = <b>${u.A(r.Ip)}</b>`],
    ["Voltage to block, Eq. 2.15", `1.3 · 2 · ${u.n(s.Vhi)} = <b>${u.V(r.Vp)}</b>`],
    ["Switching loss, Eq. 2.16", `2 · ${u.n(r.Ip)} · ${u.n(s.Vhi)} · ${fr(`${u.n(s.Ts * 1e6)} µs`, `${u.n(r.T * 1e6)} µs`)} = <b>${u.W(r.Pac)}</b>`],
    ["Conduction loss, Eq. 2.17", `0.4 · ${u.n(r.Ip)} A · 1 V = <b>${u.W(r.Pdc)}</b>`],
    ["Heat in each transistor", `${u.n(r.Pac)} + ${u.n(r.Pdc)} = <b>${u.W(r.P)}</b>`],
  ],
  reset: (s, r, u) => [
    ["Longest on-time, Eq. 2.32", `${fr("0.8", `1 + ${u.n(s.n)}`)} = <b>${u.n(r.Dmax)}</b> of a cycle. You use ${u.n(s.D)}`],
    ["Time to reset", `${u.n(s.n)} · ${u.n(r.Ton * 1e6)} µs = <b>${u.us(r.Tset)}</b>, and Q1 is off for ${u.us(r.T - r.Ton)}`],
    ["Primary current", `${fr(u.n(s.Po), `0.8 · ${u.n(s.Vlo)} · ${u.n(s.D)}`)} = <b>${u.A(r.Ip)}</b>`],
    ["Voltage on Q1, Eq. 2.34 with the spike", `1.3 · ${u.n(s.Vhi)} · (1 + ${fr("1", u.n(s.n))}) = <b>${u.V(r.Vms)}</b>`],
  ],
  ends: (s, r, u) => [
    ["Highest input", `1.41 · ${u.n(s.Vac)} · 1.1 · ${u.n(1 + s.trans)} = <b>${u.V(r.Vhi)}</b>`],
    ["Lowest input", `1.41 · ${u.n(s.Vac)} ÷ 1.1 ÷ ${u.n(1 + s.trans)} = <b>${u.V(r.Vlo)}</b>`],
    ["Current per transistor, Eq. 2.28", `3.13 · ${fr(u.n(s.Po), s.kind === "pair" ? `2 · ${u.n(r.Vlo)}` : u.n(r.Vlo))} = <b>${u.A(r.Ip)}</b>`],
    ["Voltage per transistor", s.kind === "double" ? `clamped at the input, <b>${u.V(r.Vq)}</b>` : `2.6 · ${u.n(r.Vhi)} = <b>${u.V(r.Vq)}</b>`],
    ["Reverse voltage on the free-wheeling diode", `${fr(u.n(s.Vo), s.kind === "pair" ? "0.8" : "0.4")} = <b>${u.V(r.Vfw)}</b> at the lowest input, ${u.V(r.Vfwh)} at the highest`],
  ],
  linear: (s, r, u) => [
    ["DC input when the line is low", `${Vo} + headroom + ${Vr}/2 = ${u.n(s.Vo)} + ${u.n(s.head)} + ${u.n(s.Vr / 2)} = <b>${u.V(r.Vlow)}</b>`],
    ["DC input when the line is high", `${fr(u.n(1 + s.T / 100), u.n(1 - s.T / 100))} · ${u.n(r.Vlow)} = <b>${u.V(r.Vhigh)}</b>`],
    ["Heat in Q1", `(${u.n(r.Vhigh)} − ${u.n(s.Vo)}) · ${u.n(s.Io)} = <b>${u.W(r.Pq)}</b>`],
    ["Efficiency", `${fr(u.n(s.Vo), u.n(r.Vhigh))} = <b>${u.pc(r.eff)}</b>`],
  ],
  loss: (s, r, u) => [
    ["Switching period", `T = 1/f = <b>${u.us(r.T)}</b>`],
    ["Conduction loss", `${u.n(s.Vd)} V · ${u.n(s.Io)} A = <b>${u.W(r.Pdc)}</b>`],
    ["Switching loss", s.worst ? `2 · ${u.n(s.Vdc)} · ${u.n(s.Io)} · ${fr(u.n(s.Ts * 1e6), u.n(r.T * 1e6))} = <b>${u.W(r.Pac)}</b>` : `${fr(`${u.n(s.Vdc)} · ${u.n(s.Io)} · ${u.n(s.Ts * 1e6)}`, `3 · ${u.n(r.T * 1e6)}`)} = <b>${u.W(r.Pac)}</b>`],
    ["Efficiency", `${fr(u.n(r.Po), `${u.n(r.Po)} + ${u.n(r.Pdc)} + ${u.n(r.Pac)}`)} = <b>${u.pc(r.eff)}</b>`],
    ["Linear regulator doing the same job", `${fr(u.n(s.Vo), u.n(s.Vdc))} = <b>${u.pc(r.effLinear)}</b>`],
  ],
  choke: (s, r, u) => {
    const ton = (s.Vo / s.Vdc) * r.T, dI = 2 * r.Icrit;
    const a = [
      ["On-time while continuous", `${u.n(r.T * 1e6)} · ${fr(u.n(s.Vo), u.n(s.Vdc))} = <b>${u.us(ton)}</b>`],
      ["Ripple while continuous", `${fr(`(${u.n(s.Vdc)} − ${u.n(s.Vo)}) · ${u.n(ton * 1e6)}`, u.n(s.L * 1e6))} = <b>${u.A(dI)}</b>`],
      ["Load at which it runs dry", `${fr(u.n(dI), 2)} = <b>${u.A(r.Icrit)}</b>. The load is ${u.A(s.Io)}, so the current is <b>${r.cont ? "continuous" : "discontinuous"}</b>`],
    ];
    if (!r.cont) a.push(["Shorter on-time in discontinuous mode", `The loop cuts ${Ton} to <b>${u.us(r.Ton)}</b> to hold ${u.V(s.Vo)}`]);
    a.push(["Inductance for a 10% minimum load, taking this load as nominal", `${fr(`5 · (${u.n(s.Vdc)} − ${u.n(s.Vo)}) · ${u.n(s.Vo)} · ${u.n(r.T * 1e6)}`, `${u.n(s.Vdc)} · ${u.n(s.Io)}`)} = <b>${u.uH(r.Lneed)}</b>`]);
    return a;
  },
  cap: (s, r, u) => [
    ["ESR of this capacitor", `${fr(`${u.n(s.RC * 1e6)} Ω·µF`, `${u.n(s.C * 1e6)} µF`)} = <b>${u.mR(r.Ro)}</b>`],
    ["Ripple from the ESR", `${u.n(s.dI)} · ${u.mR(r.Ro)} = <b>${u.mV(r.Vesr)}</b>`],
    ["Ripple from the capacitance", `${fr(`${u.n(s.dI / 4)} A · ${u.n(r.T * 5e5)} µs`, `${u.n(s.C * 1e6)} µF`)} = <b>${u.mV(r.Vcap)}</b>`],
    ["Together, with their real timing", `<b>${u.mV(r.total)}</b> peak to peak. ${r.esrRules ? `${Ro}${Co} is large enough that the ESR alone sets this figure` : `${Ro}${Co} is too small for the ESR shortcut, so both parts count`}`],
  ],
  boost: (s, r, u) => [
    r.cont ? ["On-time in continuous mode", `T · (1 − ${fr(u.n(s.Vdc), u.n(s.Vo))}) = <b>${u.us(r.Ton)}</b>`]
      : ["On-time the loop settles at", `${fr(`√(2 · T · L1 · ${Io} · (${Vo} − ${Vdc}))`, Vdc)} = <b>${u.us(r.Ton)}</b>`],
    [r.cont ? "Off-time" : "Time to empty the choke", r.cont ? `T − ${Ton} = <b>${u.us(r.Tr)}</b>` : `${fr(`${u.n(s.Vdc)} · ${u.n(r.Ton * 1e6)}`, `${u.n(s.Vo)} − ${u.n(s.Vdc)}`)} = <b>${u.us(r.Tr)}</b>`],
    ["Dead time", `${u.n(r.T * 1e6)} − ${u.n(r.Ton * 1e6)} − ${u.n(r.Tr * 1e6)} = <b>${u.us(r.Tdead)}</b>, ${u.pc(r.Tdead / r.T)} of the period`],
    ["Peak current in Q1", r.cont ? `average input current plus half the ripple = <b>${u.A(r.Ipk)}</b>` : `${fr(`${u.n(s.Vdc)} · ${u.n(r.Ton * 1e6)}`, u.n(s.L * 1e6))} = <b>${u.A(r.Ipk)}</b>`],
    ["Output power", `${u.n(r.Pstored)} W stored first + ${u.n(r.Pdirect)} W straight through = <b>${u.W(r.Po)}</b>`],
  ],
  invert: (s, r, u) => [
    ["Energy needed every cycle", `${fr(`${u.n(r.Po)} W`, `${u.n(s.f / 1e3)} kHz`)} = <b>${u.uJ(r.Po * r.T)}</b>`],
    ["Peak choke current", r.cont ? `the choke no longer empties, so its average current plus half the ripple = <b>${u.A(r.Ipk)}</b>` : `√${fr(`2 · ${u.n(r.Po * r.T * 1e6)} µJ`, `${u.n(s.L * 1e6)} µH`)} = <b>${u.A(r.Ipk)}</b>`],
    ["On-time", r.cont ? `T · ${fr(u.n(s.Vo), `${u.n(s.Vdc)} + ${u.n(s.Vo)}`)} = <b>${u.us(r.Ton)}</b>` : `${fr(`${u.n(s.L * 1e6)} · ${u.n(r.Ipk)}`, u.n(s.Vdc))} = <b>${u.us(r.Ton)}</b>`],
    ["Dead time", `${u.n(r.T * 1e6)} − ${u.n(r.Ton * 1e6)} − ${u.n(r.Tr * 1e6)} = <b>${u.us(r.Tdead)}</b>`],
    ["Voltage Q1 must block", `${u.n(s.Vdc)} + ${u.n(s.Vo)} = <b>${u.V(r.Vq)}</b>, before spikes`],
  ],
  stress: (s, r, u) => [
    ["Output reflected to the primary", `${u.n(s.n)} · (${u.n(s.Vo)} + 1) = <b>${u.V(r.Vref)}</b>`],
    ["Stress on Q1", `${u.n(s.Vdc)} + ${u.n(r.Vref)} = <b>${u.V(r.Vms)}</b>`],
    ["With the leakage spike", `${u.n(r.Vms)} · ${u.n(1 + s.spike / 100)} = <b>${u.V(r.peak)}</b>, leaving <b>${u.V(r.margin)}</b> to the rating`],
    ["Longest on-time, at the lowest input", `${fr(`${u.n(r.Vref)} · 0.8 · 20`, `(${u.n(r.Vmin)} − 1) + ${u.n(r.Vref)}`)} = <b>${u.us(r.TonMax)}</b>`],
    ["Primary inductance for 50 W", `${fr(`(${u.n(r.Vmin)} · ${u.n(r.TonMax * 1e6)})²`, "2.5 · 20 · 50")} = <b>${u.uH(r.L)}</b>`],
    ["Peak primary current", `${fr(`${u.n(r.Vmin)} · ${u.n(r.TonMax * 1e6)}`, u.n(r.L * 1e6))} = <b>${u.A(r.Ipk)}</b>`],
  ],
  dcm: (s, r, u) => flySteps(s, r, u),
  ccm: (s, r, u) => flySteps(s, r, u).concat([["Inductance to stay continuous at a tenth of this load", `Eq. 4.22 gives <b>${u.uH(r.Lcont)}</b>`]]),
  fcap: (s, r, u) => [
    ["Time without current from T1", `${u.n(r.T * 1e6)} − ${u.n(r.Tr * 1e6)} = <b>${u.us(r.T - r.Tr)}</b>`],
    ["Droop", `${fr(`${u.n(s.Io)} A · ${u.n((r.T - r.Tr) * 1e6)} µs`, `${u.n(s.C * 1e6)} µF`)} = <b>${u.mV(r.droop)}</b>`],
    ["ESR", `${fr(`${u.n(s.RC * 1e6)} Ω·µF`, `${u.n(s.C * 1e6)} µF`)} = <b>${u.mR(r.Ro)}</b>`],
    ["Spike", `${u.n(r.Is)} A · ${u.mR(r.Ro)} = <b>${u.V(r.spike)}</b>`],
    ["RMS ripple current", `<b>${u.A(r.ripRms)}</b> from the whole waveform. Eq. 4.15 gives ${u.A(r.ripBook)}`],
  ],
  core: (s, r, u) => [
    ["Ampere-turns", `${u.n(s.N)} · ${u.n(s.Ip)} = <b>${u.n(r.NI)}</b>, against a limit of <b>${u.n(r.lim)}</b>`],
    ["Magnetizing force", `${fr(`0.4π · ${u.n(r.NI)}`, "6.35 cm")} = <b>${u.n(r.H)} Oe</b>`],
    ["Most turns at this current", `${fr(u.n(r.lim), u.n(s.Ip))} = <b>${u.n(r.Nmax)} turns</b>`],
    ["Inductance at zero current", `${u.n(r.L0 / (s.N / 1000) ** 2 * 1e3)} mH · ${fr(`${u.n(s.N)}²`, "1000²")} = <b>${u.uH(r.L0)}</b>`],
    ["Inductance at the peak", r.use <= 1 ? `down ${u.pc(r.fall)}, to <b>${u.uH(r.Lnow)}</b> (estimate)` : `past the limit, so it cannot be read from the table`],
  ],
  xcore: (s, r, u) => [
    ["Power the core can pass, half bridge", `${fr(`0.0014 · ${u.n(s.B)} · ${u.n(s.f)} · Ae · Ab`, u.n(s.Dc))} = <b>${u.W(r.Po)}</b>`],
    ["Loss in each cubic centimeter", `material 3C85 at ${u.n(s.B)} G and ${u.n(s.f / 1e3)} kHz: <b>${u.n(r.Pv)} mW/cm³</b>`],
    ["Core loss", `${u.n(r.Pv)} · ${u.n(r.vol)} cm³ = <b>${u.W(r.Pc)}</b>`],
    ["Temperature rise", `80 · A<sup>−0.7</sup> · ${u.n(r.Pc)}<sup>0.85</sup> = <b>${u.n(r.rise)} °C</b>, from the core alone`],
  ],
  layers: (s, r, u) => [
    ["Skin depth", `${fr("2837", `√${u.n(s.f)}`)} = <b>${u.n(r.d)} mil</b>`],
    ["Foil thickness in skin depths", `${fr(u.n(s.h), u.n(r.d))} = <b>${u.n(r.X)}</b>`],
    ["AC over DC resistance, Dowell", `for ${s.p} layer${s.p > 1 ? "s" : ""} per portion: <b>${u.n(r.Fr)}</b>`],
    ["AC resistance of one square of the winding", `${u.n(r.Rdc * 1e6)} µΩ · ${u.n(r.Fr)} = <b>${u.n(r.Rac * 1e6)} µΩ</b>`],
    ["Best foil for this frequency and layer count", `about <b>${u.n(r.best)} mil</b>, where the AC resistance is ${u.n(1 / r.over)} of yours`],
  ],
  gap: (s, r, u) => [
    ["Off-time, with a 0.6 V diode", `<b>${u.us(r.Tfall)}</b>`],
    ["Inductance for the ripple", `${fr(`5.6 · ${u.n(r.Tfall * 1e6)}`, u.n(r.dI))} = <b>${u.uH(r.L)}</b>`],
    ["Peak flux density", `${fr(`${u.n(r.L * 1e6)} µH · ${u.n(r.Ipk)} A`, `${s.N} · 106 mm²`)} = <b>${u.n(r.Bpk * 1e3)} mT</b>`],
    ["Total air gap", `${fr(`μ<sub>0</sub> · ${s.N}² · 106 mm²`, `${u.n(r.L * 1e6)} µH`)} = <b>${u.n(r.gap * 1e3)} mm</b>`],
    ["Wire and copper loss", `${r.awg} AWG, ${u.mR(r.R)} hot. ${u.n(s.Io)}² · ${u.mR(r.R)} = <b>${u.W(r.P)}</b>, about ${u.n(r.rise)} °C of rise`],
  ],
  kool: (s, r, u) => [
    ["Magnetizing force", `${fr(`0.4π · ${s.N} · ${u.n(s.Io)}`, "20 cm")} = <b>${u.n(r.H)} Oe</b>`],
    ["Permeability left", `<b>${u.pc(r.pct)}</b> of its starting value`],
    ["Inductance", `${s.N}² · 30 nH · ${u.n(r.pct)} = <b>${u.n(r.L * 1e3)} mH</b>. The design needs 1.2 mH`],
    ["Copper", `7.2 cm² ÷ ${s.N} = ${u.n(r.area * 100)} mm² each turn, <b>${u.mR(r.R)}</b> in all`],
    ["Copper loss", `${u.n(s.Io)}² · ${u.mR(r.R)} = <b>${u.W(r.P)}</b>, about ${u.n(r.rise)} °C of rise`],
  ],
  powder: (s, r, u) => [
    ["Flux swing", `${fr("100 V · 10 µs", `${s.N} · core area`)} = <b>${u.n(r.G)} G</b>`],
    ["Core loss", `half the chart value at that swing, times the volume = <b>${u.W(r.Pc)}</b>`],
    ["Copper loss", `${r.awg} AWG. ${u.n(s.Idc)}² · R = <b>${u.W(r.Pw)}</b>`],
    ["Total and temperature rise", `${u.n(r.Pc)} + ${u.n(r.Pw)} = <b>${u.W(r.total)}</b>, about ${u.n(r.rise)} °C`],
    ["Inductance and ripple", `<b>${u.n(r.L * 1e3)} mH</b>, so ${u.A(r.dI)} peak to peak`],
  ],
  swing: (s, r, u) => [
    ["Magnetizing force", `${fr(`0.4π · ${s.N} · ${u.n(s.Io)}`, "12.3 cm")} = <b>${u.n(r.H)} Oe</b>`],
    ["Permeability left", `<b>${u.pc(r.pct)}</b>`],
    ["Inductance here", `${s.N}² · 261 nH · ${u.n(r.pct)} = <b>${u.n(r.L * 1e3)} mH</b>`],
    ["Load where it runs dry", `<b>${u.mA(r.dry)}</b>. A choke fixed at its 10 A inductance would run dry at ${u.mA(r.dryFixed)}`],
    ["Copper loss", `${r.awg} AWG: <b>${u.W(r.P)}</b>, about ${u.n(r.rise)} °C of rise`],
  ],
  off: (s, r, u) => [
    ["Peak primary current, Eq. 2.28", `${fr(`3.13 · ${u.n(s.Po)}`, "136 V")} = <b>${u.A(r.Ip)}</b>`],
    ["Voltage Q1 jumps to", `2 · ${u.n(s.Vdc)} = <b>${u.V(r.V)}</b>`],
    ["Energy lost in one edge", `${u.n(r.V)} · ${u.n(r.Ip)} · (${fr(u.n(s.tf * 1e6), "2")}${s.hang ? ` + ${u.n(s.hang * 1e6)}` : ""}) µs = <b>${u.n(r.E * 1e6)} µJ</b>`],
    ["Average over the cycle", `${u.n(r.E * 1e6)} µJ · ${u.n(s.f / 1e3)} kHz = <b>${u.W(r.P)}</b>`],
  ],
  rcd: (s, r, u) => [
    ["Capacitor by Eq. 11.3", `${fr(`(${u.n(r.Ip)} ÷ 2) · ${u.n(s.tf * 1e6)} µs`, `2 · ${u.n(s.Vdc)}`)} = <b>${u.n(r.Cdes * 1e9)} nF</b>. You have ${u.n(s.C * 1e9)} nF`],
    ["Resistor by Eq. 11.1", `${fr(`${u.n(r.Ton * 1e6)} µs`, `3 · ${u.n(s.C * 1e9)} nF`)} = <b>${u.n(r.Ton / (3 * s.C))} Ω</b> or less. You have ${u.n(s.R)} Ω`],
    ["Heat in R1, worst case", `½ · ${u.n(s.C * 1e9)} nF · ${u.n(2 * s.Vdc)}² · 100 kHz = <b>${u.W(r.Pr)}</b>`],
    ["Heat in Q1", `<b>${u.W(r.Pq)}</b>, from the waveforms. Without the snubber it is ${u.W(r.Pq0)}`],
    ["Voltage left on C1 at turn-off", `<b>${u.V(r.v0)}</b>. Q1's voltage jumps by this much before C1 can help`],
  ],
  spike: (s, r, u) => [
    ["Characteristic impedance", `√(${u.n(s.L * 1e6)} µH ÷ ${u.n(s.C * 1e9)} nF) = <b>${u.n(r.Zo)} Ω</b>`],
    ["Peak voltage, the book's estimate", `368 + ${fr(u.n(s.Ip), "2")} · ${u.n(r.Zo)} = <b>${u.V(r.book)}</b>`],
    ["Peak voltage, from the waveforms", `<b>${u.V(r.peak)}</b>`],
    ["Closest approach to the limit", `at ${u.V(r.at[1])} and ${u.A(r.at[2])}: <b>${r.margin < 0 ? `${u.V(-r.margin)} past it` : `${u.V(r.margin)} to spare`}</b>`],
    ["What C1 costs in R1", `½ · ${u.n(s.C * 1e9)} nF · 368² · 100 kHz = <b>${u.W(r.Pr)}</b>`],
  ],
  lossless: (s, r, u) => [
    ["Time to turn C1 around", `π · √(${u.n(s.L1 * 1e6)} µH · ${u.n(s.C * 1e9)} nF) = <b>${u.us(r.half)}</b>`],
    ["Time available", `Q1 is on for <b>${u.us(r.Ton)}</b>, so ${r.done ? "C1 finishes" : "C1 does <b>not</b> finish"}`],
    ["Peak current in L1", `${u.n(s.Vdc)} · √(${u.n(s.C * 1e9)} nF ÷ ${u.n(s.L1 * 1e6)} µH) = <b>${u.A(r.I1)}</b>, and Q1 carries it too`],
    ["Heat in Q1 at turn-off", `<b>${u.W(r.Pq)}</b>`],
    ["Heat an RCD snubber with this C1 would make", `½ · ${u.n(s.C * 1e9)} nF · ${u.n(2 * s.Vdc)}² · 100 kHz = <b>${u.W(r.saved)}</b>`],
  ],
  clamp: (s, r, u) => [
    ["Peak voltage on Q1", `<b>${u.V(r.peak)}</b>, which is ${u.V(r.over)} above 2V<sub>dc</sub>`],
    ["Heat in Q1", `<b>${u.W(r.Pq)}</b>`],
    ["Heat in R1, worst case", `½ · ${u.n(s.C * 1e9)} nF · 368² · 100 kHz = <b>${u.W(r.Pr)}</b>`],
    ["Leakage energy", `½ · ${u.n(s.L * 1e6)} µH · 3.45² = ${u.n(0.5 * s.L * 3.45 ** 2 * 1e6)} µJ each cycle`],
    ["Sent back to the supply", s.on === "yes" ? `<b>${u.W(r.Pret)}</b> of the ${u.W(0.5 * s.L * 3.45 ** 2 * 1e5)} that the leakage holds` : "none, because the clamp is not fitted"],
  ],
  lcf: (s, r, u) => [
    ["Corner of the filter", `${fr("1", `2π · √(${u.n(s.L * 1e6)} µH · ${u.n(s.C * 1e6)} µF)`)} = <b>${hz(r.Fo, u)}</b>`],
    ["ESR zero", r.rc ? `${fr("1", `2π · ${u.n(s.RC * 1e6)} Ω·µF`)} = <b>${hz(r.Fe, u)}</b>` : "none, because the ESR is taken as zero"],
    ["Filter gain, straight lines", `<b>${u.n(r.gBook)} dB</b>. The full formula gives ${u.n(r.g)} dB`],
    ["Add PWM and divider", `${u.n(r.g)} + 4.4 − 6 = <b>${u.n(r.gt)} dB</b>`],
    ["Phase lag by Eq. 12.8", r.rc ? `180° − tan⁻¹(${u.n(s.f / 1e3)} ÷ ${u.n(r.Fe / 1e3)}) = <b>${u.n(r.lagBook)}°</b>. The full formula gives ${u.n(r.lag)}°` : `<b>180°</b>. The full formula gives ${u.n(r.lag)}°`],
  ],
  type2: (s, r, u) => [
    ["Loss to make up at the crossover", `<b>${u.n(r.need)} dB</b>, a factor of ${u.n(r.a.R2 / r.a.R1)}, for the book's filter`],
    ["R2, with R1 = 1 kΩ", `${u.n(r.a.R2 / r.a.R1)} · 1 kΩ = <b>${u.n(r.a.R2 / 1e3)} kΩ</b>`],
    ["C1 for the zero", `${u.n(s.F / 1e3)} ÷ ${u.n(s.K)} = ${u.n(r.Fz / 1e3)} kHz, so C1 = <b>${u.n(r.a.C1 * 1e12)} pF</b>`],
    ["C2 for the pole", `${u.n(s.F / 1e3)} · ${u.n(s.K)} = ${u.n(r.Fp / 1e3)} kHz, so C2 = <b>${u.n(r.a.C2 * 1e12)} pF</b>`],
    ["Margin by the book's tables", `360° − ${u.n(r.eaLag)}° (amplifier) − ${u.n(360 - r.eaLag - r.pmBook)}° (filter) = <b>${u.n(r.pmBook)}°</b>`],
    ["Margin with the parts as they are", `<b>${u.n(r.pm)}°</b> at ${hz(r.Fc, u)}`],
  ],
  type3: (s, r, u) => [
    ["Loss to make up at the crossover", `<b>${u.n(r.need)} dB</b>, for the book's filter`],
    ["R2, with R1 = 1 kΩ", `The gain at the zeros is lower by K, so R2 = ${u.n((r.a.R2 / 1e3) * s.K)} ÷ ${u.n(s.K)} = <b>${u.n(r.a.R2 / 1e3)} kΩ</b>`],
    ["C1 and C3 for the zeros", `${u.n(r.Fz / 1e3)} kHz, so C1 = <b>${u.n(r.a.C1 * 1e9)} nF</b> and C3 = <b>${u.n(r.a.C3 * 1e9)} nF</b>`],
    ["C2 and R3 for the poles", `${u.n(r.Fp / 1e3)} kHz, so C2 = <b>${u.n(r.a.C2 * 1e12)} pF</b> and R3 = <b>${u.n(r.a.R3)} Ω</b>`],
    ["Margin by the book's table", `360° − ${u.n(r.eaLag)}° − 180° = <b>${u.n(r.pmBook)}°</b>`],
    ["Margin with the parts as they are", `<b>${u.n(r.pm)}°</b> at ${hz(r.Fc, u)}`],
  ],
  cond: (s, r, u) => [
    ["Zeros of the amplifier", `10 kHz ÷ ${u.n(s.K)} = <b>${hz(r.Fz, u)}</b>, and the filter's corner is at ${hz(r.Fo, u)}`],
    ["Margin at full gain", `<b>${u.n(r.pmFull)}°</b> at ${hz(r.FcFull, u)}`],
    ["Where the phase passes 360° below that", r.cond ? `<b>${hz(r.Fw, u)}</b>, with ${u.n(r.slack)} dB of gain left there` : "nowhere, so no loss of gain can start an oscillation"],
    ["After losing " + u.n(s.drop) + " dB", `the crossover is at ${hz(r.Fc, u)}, with <b>${u.n(r.pm)}°</b> of margin`],
    ["Output swing just before the gain returns", `<b>${u.V(r.swing)}</b> peak to peak`],
  ],
  flyloop: (s, r, u) => [
    ["Load resistance", `5 V ÷ ${u.n(s.Io)} A = <b>${u.n(r.Ro)} Ω</b>`],
    ["Low-frequency gain, Eq. 12.19", `${fr(u.n(s.Vdc), "3")} · √${fr(`0.4 · ${u.n(r.Ro)} · 20 µs`, "56.6 µH")} = <b>${u.n(r.Gdc)}</b>, or ${u.n(20 * Math.log10(r.Gdc))} dB`],
    ["Output pole, Eq. 12.20", `${fr("1", `2π · ${u.n(r.Ro)} · ${u.n(s.C * 1e6)} µF`)} = <b>${hz(r.F1, u)}</b>. Counting fixed power it is ${hz(r.F1true, u)}`],
    ["Amplifier", `R1 = 1 kΩ, R2 = <b>${u.n(r.a.R2 / 1e3)} kΩ</b>, C1 = <b>${u.n(r.a.C1 * 1e9)} nF</b>, C2 = <b>${u.n(r.a.C2 * 1e9)} nF</b>`],
    ["Crossover and margin", `<b>${hz(r.Fc, u)}</b>, with <b>${u.n(r.pm)}°</b> to spare`],
  ],
};
const hz = (f, u) => (f >= 1000 ? `${u.n(f / 1e3)} kHz` : `${u.n(f)} Hz`);
const flySteps = (s, r, u) => [
  r.cont ? ["On-time in continuous mode", `T · ${fr(`${u.n(s.n)} · ${u.n(s.Vo + 1)}`, `${u.n(s.Vdc - 1)} + ${u.n(s.n)} · ${u.n(s.Vo + 1)}`)} = <b>${u.us(r.Ton)}</b>`]
    : ["Peak primary current", `√${fr(`2.5 · ${u.n(r.Po)} W · ${u.n(r.T * 1e6)} µs`, `${u.n(s.L * 1e6)} µH`)} = <b>${u.A(r.Ipk)}</b>`],
  r.cont ? ["Middle of the primary ramp", `${fr(`1.25 · ${u.n(r.Po)}`, `${u.n(s.Vdc)} · ${u.n(r.D)}`)} = <b>${u.A(r.mid)}</b>, and half the ripple more at the peak: <b>${u.A(r.Ipk)}</b>`]
    : ["On-time", `${fr(`${u.n(s.L * 1e6)} · ${u.n(r.Ipk)}`, u.n(s.Vdc))} = <b>${u.us(r.Ton)}</b>`],
  r.cont ? ["Middle of the secondary ramp", `${fr(u.n(s.Io), `1 − ${u.n(r.D)}`)} = <b>${u.A(r.midS)}</b>, peaking at <b>${u.A(r.Is)}</b>`]
    : ["Peak secondary current", `${u.n(s.n)} · ${u.n(r.Ipk)} = <b>${u.A(r.Is)}</b>`],
  r.cont ? ["Dead time", "none, so the core never empties"] : ["Time to empty the core", `${fr(`${u.n(s.Vdc - 1)} · ${u.n(r.Ton * 1e6)}`, `${u.n(s.n)} · ${u.n(s.Vo + 1)}`)} = <b>${u.us(r.Tr)}</b>, leaving <b>${u.us(r.Tdead)}</b> of dead time`],
  ["RMS currents", `primary <b>${u.A(r.Irms)}</b>, secondary <b>${u.A(r.Isrms)}</b>`],
];
