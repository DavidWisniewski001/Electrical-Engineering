// Chapter 10 on the page: readouts, part sizes and plots.
{ const M = MODELS, PL = { ...PWR, plan: true, mag: "" }, us = un(1e6, "µs"), Te = un(1, "T"), mA = un(1e3, "mA"), C_ = un(1, "°C"), x_ = un(1, ""), n0 = (v) => String(Math.round(v));
Object.assign(SPEC, {
  magamp: { ...PL, fn: M.magamp, px: "N", cfg: { pw: "magamp", lit: "MA" }, pick: "MA", sy: "Vout", sx: "line", ids: ["MA", "T1", "D1", "D2", "D3", "L", "Co", "Load", "Ctl"], outs: { Vout: u.V, dB: Te, use: u.pc, Ic: mA, gain: x_, Pc: u.W }, size: (s) => ({ MA: 0.72 * Math.pow(s.A / 0.118e-4, 0.25), part: { MA: { n: clamp(s.N * 2, 8, 60) } }, D1: 22, D2: 22 }), heat: (k, r) => (k === "MA" ? r.Pc : null), alarm: (s, r) => (r.bad ? "MA" : ""),
    draw: (q) => ({ ...versus(q, M.magamp, "N", (r) => r.use * 2 * 0.6, { n: 28, top: 2, lim: [{ v: 1.2, t: q.L.lim }], bad: q.r.leak && 1, fmt: Te }), mode: say(q.r.leak ? q.X.leakMode : q.r.short ? q.X.shortMode : q.r.off ? q.X.offMode : q.X.okMode, q.r.bad) }) },
  mapwm: { ...PL, added: true, fn: M.mapwm, px: "dB", cfg: { pw: "mapwm", lit: "Ma" }, pick: "Ma", sy: "Vo", sx: "Vj", ids: ["Ma", "Mb", "Q1", "Q2", "T1", "D1", "D2", "L", "Co", "Load", "Cin"], outs: { ton: us, Vo: u.V, off: u.V, dBneed: Te, D: u.pc }, size: (s) => { const k = 0.5 * Math.pow(s.A / 0.4e-6, 0.25), o = { n: clamp(s.Ng * 0.6, 14, 60) }; return { Ma: k, Mb: k, part: { Ma: o, Mb: o }, Q1: 30, Q2: 30, D1: 24, D2: 24 }; }, alarm: (s, r) => (r.full ? "Ma" : ""),
    draw: (q) => ({ ...versus(q, M.mapwm, "dB", "Vo", { n: 120, lim: [{ v: 5, t: q.L.lim }], bad: q.r.bad && 1, fmt: u.V }), mode: say(q.r.full ? q.X.fullMode : q.r.off > 0.25 ? q.X.highMode : q.r.off < -0.25 ? q.X.lowMode : q.X.okMode, q.r.bad) }) },
});
Object.assign(MORE, { magamp: { tb: us, tf: us, need: n0, Irms: u.A, rise: C_ }, mapwm: { Vq: u.V, Ip: u.A, Vs: u.V } });
Object.assign(family, { magamp: "pw", mapwm: "pw" }); }
