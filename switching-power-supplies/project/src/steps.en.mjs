// Worked steps with live numbers. s = inputs (SI), r = model outputs, u = number formatters.
import { sym } from "./strings.en.mjs";
const { Vo, Io, Vdc, Vr, Ts, Ton, Tr, Lo, Co, Ro, Ip, Rl, fr } = sym;
export const STEPS = {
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
};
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
