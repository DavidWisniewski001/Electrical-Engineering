// Page logic: builds each problem from STRINGS, keeps its state, and redraws numbers, figure and plot from the model.
(() => {
  const T = STRINGS, U = T.ui, $ = (s, el = document) => el.querySelector(s), plain = (s) => s.replace(/<[^>]+>/g, "");
  FIG.setWords(T.words);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const u = (unit, d = 3) => (v) => `${f(v, d)}${!unit ? "" : unit === "°" || unit === "%" || unit === "×" ? unit : ` ${unit}`}`, share = (v) => `${f(v * 100)}%`;
  const time = (s) => (!Number.isFinite(s) ? U.never : s < 1 ? `${f(s * 1000)} ms` : `${f(s)} s`);
  const nm = (v) => `${f(v)} oz-in <small>${f(M.toNm(v))} N·m</small>`, jj = (v) => `${f(v * 1000)} × 10<sup>−3</sup> oz-in-s² <small>${f(M.toGcm2(v))} g·cm²</small>`;
  const range = (min, max, step, show, more = {}) => ({ min, max, step, show, ...more }), pick = (...values) => ({ values });

  /* inputs: controls and book values. outs: read-outs. still: figure time used when motion is off. */
  const P = {
    line: { group: "motor", book: { V: 30, T: 135, R: 1 }, calc: M.speedTorque,
      controls: { V: range(0, 40, 1, u("V")), T: range(0, 600, 5, nm), R: range(0.5, 3, 0.1, u("Ω")) }, symbols: { V: "<i>V</i>", T: sub("T", "g"), R: "<i>R</i>" }, added: ["T"],
      outs: { n: [(o) => o.n * 1000, u("rpm")], I: [(o) => o.I, u("A")], heat: [(o) => o.heat, u("W")], Pout: [(o) => o.Pout, u("W")], stall: [(o) => o.stall, nm] },
      plot: (q, o, S) => { const line = (V, R) => { const e = M.speedTorque({ V, T: 0, R }); return [[0, e.n0 * 1000], [e.stall, 0]]; };
        return { x: [0, 600], y: [0, 4000], series: [...[10, 20, 30].map((V) => ({ pts: line(V, 1), cls: "ghost", end: `${V} ${S.lines}` })), { pts: line(q.V, q.R), cls: "main" }], dots: [{ at: [Math.min(q.T, o.stall), o.n * 1000], text: S.now }] }; } },
    time: { group: "motor", book: { motor: "A", JL: 0.3e-3, f: 125 }, calc: M.timeConstant, still: 0.65,
      controls: { motor: pick("A", "B"), JL: range(0, 5e-3, 0.1e-3, jj), f: range(1, 500, 1, u("Hz")) }, symbols: { motor: "", JL, f: "<i>f</i>" },
      outs: { tau: [(o) => o.tau, time], fb: [(o) => o.fb, u("Hz")], ratio: [(o) => o.ratio, share], lag: [(o) => -o.phase, u("°")] },
      plot: (q, o, S) => { const other = q.motor === "A" ? "B" : "A", curve = (motor) => Array.from({ length: 81 }, (_, i) => { const x = 10 ** (i * 3 / 80); return [x, M.timeConstant({ motor, JL: q.JL, f: x }).ratio * 100]; });
        return { x: [1, 1000], logx: true, y: [0, 100], series: [{ pts: curve(other), cls: "ghost", tag: [`${S.other} ${other}`, 67] }, { pts: curve(q.motor), cls: "main", tag: [`${S.other} ${q.motor}`, 62] }], dots: [{ at: [q.f, o.ratio * 100] }], vlines: [{ x: o.fb, text: S.brk }] }; } },
    heat: { group: "motor", book: { P: 150, on: 5, period: 15 }, calc: M.pulsedHeat, still: 0.9,
      controls: { P: range(0, 300, 5, u("W")), on: range(1, 60, 1, u("s")), period: range(5, 180, 5, u("s")) }, symbols: { P: sub("P", "D"), on: "<i>t</i>₁", period: "<i>t</i><sub>c</sub>" },
      outs: { peak: [(o) => o.peak, u("°C")], rise1: [(o) => o.rise1, u("°C")], rise2: [(o) => o.rise2, u("°C")], Pav: [(o) => o.Pav, u("W")], low: [(o) => o.low, u("°C")] },
      plot: (q, o, S) => { const span = q.period * 3, top = Math.max(200, Math.ceil((o.peak * 1.05) / 100) * 100), pts = []; for (let k = 0; k < 3; k++) for (let i = 0; i <= 60; i++) { const t = i < 20 ? (o.t1 * i) / 20 : o.t1 + ((q.period - o.t1) * (i - 20)) / 40; pts.push([k * q.period + t, M.heatAt(q, t)]); }
        return { x: [0, span], y: [0, top], series: [{ pts: [[0, o.steady], [span, o.steady]], cls: "ghost", end: S.avg }, { pts: [[0, 155], [span, 155]], cls: "limitline", end: S.limit }, { pts, cls: "main" }] }; } },
    move: { group: "load", book: { rpm: 3000, t1: 0.05, J: 0.02, TL: 50 }, calc: M.moveLosses, still: 1.2,
      controls: { rpm: range(500, 4000, 100, u("rpm", 4)), t1: range(0.02, 0.15, 0.005, (v) => u("ms")(v * 1000)), J: range(0.005, 0.04, 0.001, jj), TL: range(0, 100, 2, nm) }, symbols: { rpm: sub("ω", "m"), t1: "<i>t</i>₁", J: "<i>J</i>", TL },
      outs: { total: [(o) => o.total, u("W")], P1: [(o) => o.P1, u("W")], P23: [(o) => o.P2 + o.P3, u("W")], P45: [(o) => o.P4 + o.P5, u("W")], Iup: [(o) => o.Iup, u("A")] },
      plot: (q, o, S) => { const e = 1e-6, ts = [0, q.t1 - e, q.t1 + e, q.t1 + 0.2 - e, q.t1 + 0.2 + e, q.t1 + 0.24 - e, q.t1 + 0.24 + e, 0.5].filter((t) => t <= 0.5), lo = Math.floor(Math.min(0, o.Idown) / 10) * 10, hi = Math.ceil(o.Iup / 10) * 10, w = M.toRadS(q.rpm / 1000);
        return { x: [0, 500], y: [lo, hi], series: [{ pts: ts.map((t) => [t * 1000, (M.moveAt(q, t).w / w) * hi * 0.7]), cls: "ghost", tag: [S.speed, 3] }, { pts: ts.map((t) => [t * 1000, M.moveAt(q, t).I]), cls: "main", tag: [S.current, 1] }], zero: true }; } },
    gear: { group: "load", book: { motor: "book", N: 13.4, JL: 0.08, TL: 12 }, calc: M.gearRatio, still: 1,
      controls: { motor: pick("book", "m1030", "m1438"), N: range(2, 50, 0.1, (v) => `${f(v)} : 1`), JL: range(0.01, 0.2, 0.005, jj), TL: range(0, 50, 1, nm) }, symbols: { motor: "", N: "<i>N</i>", JL, TL },
      outs: { W: [(o) => o.W * 1000, u("mJ")], ratio: [(o) => o.ratio, u("×")], N0: [(o) => o.N0, (v) => `${f(v)} : 1`], reflected: [(o) => o.reflected, jj], peakRpm: [(o) => o.peakRpm, u("rpm")] },
      plot: (q, o, S) => { const top = Math.max(o.Wbest * 5000, 1), pts = Array.from({ length: 193 }, (_, i) => 2 + i * 0.25).map((n) => [n, o.energy(n) * 1000]); return { x: [0, 50], y: [0, nice(top)], series: [{ pts, cls: "main" }], dots: [{ at: [o.N0, o.Wbest * 1000], text: S.best, hollow: true, below: true }, { at: [q.N, o.W * 1000], text: Math.abs(q.N - o.N0) > 3 ? S.now : "" }] }; } },
    amp: { group: "loops", book: { kind: "linear", T: 6, rpm: 2000, freq: 1000, angle: 90 }, calc: M.amplifier,
      controls: { kind: pick("linear", "pwm", "scr"), T: range(0.5, 12, 0.5, nm), rpm: range(0, 4000, 100, u("rpm", 4)), freq: range(500, 20000, 100, u("Hz", 5), { log: true, when: (q) => q.kind === "pwm" }), angle: range(30, 180, 5, u("°"), { when: (q) => q.kind === "scr" }) }, symbols: { kind: "", T: sub("T", "g"), rpm: "<i>n</i>", freq: "<i>f</i>", angle: "θ" }, added: ["freq", "angle"],
      outs: { amp: [(o) => o.amp, u("W")], motor: [(o) => o.motor, u("W")], k: [(o) => o.k, u("", 4)], Irms: [(o) => o.Irms, u("A")], total: [(o) => o.total, u("W")] },
      plot: (q, o, S) => { let pts, span; if (q.kind === "pwm") { span = 3000 / q.freq; pts = Array.from({ length: 241 }, (_, i) => [(span * i) / 240, M.chopperAt(o.wave, (span * i) / 240000)]); } else if (q.kind === "scr") { span = 25; const a = (q.angle * Math.PI) / 180, peak = (o.I * Math.PI) / (1 - Math.cos(a)); pts = Array.from({ length: 301 }, (_, i) => { const x = ((i / 300) * 3 * Math.PI) % Math.PI; return [(span * i) / 300, x > Math.PI - a ? peak * Math.sin(x) : 0]; }); } else { span = 3; pts = [[0, o.I], [3, o.I]]; }
        const top = nice(Math.max(...pts.map((p) => p[1]), o.Irms) * 1.12); return { x: [0, span], y: [0, top], series: [{ pts, cls: "main" }, { pts: [[0, o.I], [span, o.I]], cls: "ghost", end: q.kind === "linear" ? `${S.avg} = ${S.rms}` : o.k > 1.12 ? S.avg : "" }, ...(q.kind === "linear" ? [] : [{ pts: [[0, o.Irms], [span, o.Irms]], cls: "limitline", end: S.rms }])] }; } },
    loop: { group: "loops", book: { T: 6, A: 1000, drift: 0 }, calc: M.velocityLoop,
      controls: { T: range(0, 20, 0.5, nm), A: range(1, 3000, 1, u("", 4), { log: true }), drift: range(-2, 2, 0.1, u("%")) }, symbols: { T: TL, A: "<i>A</i>", drift: "" }, added: ["drift"],
      outs: { rpm: [(o) => o.rpm, (v) => `${v.toFixed(1)} rpm`], change: [(o) => (Math.abs(o.change) < 1e-6 ? 0 : o.change), (v) => `${f(v)} rpm`], e: [(o) => o.e * 1000, u("mV")], V: [(o) => o.V, u("V")], open: [(o) => o.open, (v) => `${v.toFixed(0)} rpm`] },
      plot: (q, o, S) => { const xs = Array.from({ length: 41 }, (_, i) => i / 2), closed = xs.map((x) => [x, M.velocityLoop({ ...q, T: x }).rpm]), open = xs.map((x) => [x, M.velocityLoop({ ...q, T: x }).open]), lo = Math.min(...closed.map((p) => p[1])), b = lo < 1000 ? 0 : 1000; return { x: [0, 20], y: [b, 2500], series: [{ pts: open, cls: "ghost", tag: [S.open, 34] }, { pts: closed, cls: "main", tag: [S.closed, 34] }], dots: [{ at: [q.T, o.rpm] }] }; } },
    servo: { group: "loops", book: { K: 10, Td: 0.5 }, calc: (q) => { const sim = M.servoSteps(q); return { ...M.positionServo(q), sim }; }, still: 19.9, once: 20,
      controls: { K: range(1, 60, 0.5, u("")), Td: range(0, 1, 0.05, u("s")) }, symbols: { K: "", Td: "<i>T</i><sub>d</sub>" }, added: ["K"],
      outs: { limitK: [(o) => o.limit.K, u("")], over: [(o) => (o.stable ? M.overshoot(o.sim.values) : Infinity), (v) => (Number.isFinite(v) ? share(v) : T.words.unstable)], settle: [(o) => (o.stable ? M.settleTime(o.sim) : Infinity), (v, o) => (Number.isFinite(v) ? time(v) : o.stable ? o20 : U.never)], worst: [(o) => o.worst[0], (v, o) => `${f(v)}${Math.abs(o.worst[1]) > 1e-6 ? ` ± j${f(Math.abs(o.worst[1]))}` : ""}`] },
      plot: (q, o, S, b) => { const c = (s) => s.values.map((v, i) => [i * s.dt, v]).filter((_, i) => i % 3 === 0); return { x: [0, 20], y: [-1, 3], series: [{ pts: [[0, 1], [20, 1]], cls: "limitline", end: S.target }, { pts: c(b.sim), cls: "ghost" }, { pts: c(o.sim), cls: "main" }], zero: true, key: b.sim.values.every((v, i) => v === o.sim.values[i]) ? [] : [[S.now, "main"], [S.book, "ghost"]] }; } },
    lock: { group: "loops", book: { Kp: 0.03, n: 500, lead: "false" }, calc: (q) => { const p = { ...q, lead: q.lead === "true" }, sim = M.lockSteps(p); return { ...M.phaseLock(p), sim }; }, still: 3.9,
      controls: { Kp: range(0.005, 0.3, 0.001, u("V/rad")), n: range(100, 2000, 50, u("", 4)), lead: pick("false", "true") }, symbols: { Kp: sub("K", "p"), n: "<i>n</i>", lead: "" }, added: ["Kp"],
      outs: { Kmax: [(o) => o.Kmax, u("V/rad")], margin: [(o) => o.margin, u("×")], settle: [(o) => (o.stable ? M.settleTime({ values: o.sim.values.map((v) => 1 - v), dt: o.sim.dt }) : Infinity), (v, o) => (Number.isFinite(v) ? time(v) : o.stable ? l100 : U.never)], over: [(o) => (o.stable ? Math.max(0, -Math.min(...o.sim.values)) : Infinity), (v) => (Number.isFinite(v) ? share(v) : T.words.unstable)] },
      plot: (q, o, S, b) => { const c = (s) => s.values.map((v, i) => [i * s.dt * 1000, v]); return { x: [0, 100], y: [-2, 2], series: [{ pts: c(b.sim), cls: "ghost" }, { pts: c(o.sim).map(([x, y]) => [x, Math.max(-2, Math.min(2, y))]), cls: "main" }], zero: true, key: b.sim.values.every((v, i) => v === o.sim.values[i]) ? [] : [[S.now, "main"], [S.book, "ghost"]] }; } },
    brushless: { group: "brushless", book: { scheme: "trap", theta: 30, I: 8, offset: 0 }, calc: (q) => { const o = M.brushless(q), t = M.brushlessTurn(q), s = o.sector === null ? null : M.SECTORS[o.sector]; return { ...o, ...t, on: s && s.on, path: s && (s.sign > 0 ? `${s.pair[0]} → ${s.pair[1]}` : `${s.pair[1]} → ${s.pair[0]}`) }; },
      controls: { scheme: pick("trap", "sine"), theta: range(0, 360, 1, u("°")), I: range(0, 12, 0.5, u("A")), offset: range(-60, 60, 5, u("°")) }, symbols: { scheme: "", theta: "θ", I: "<i>I</i>", offset: "" }, added: ["theta", "I"],
      outs: { torque: [(o) => o.torque, nm], avg: [(o) => o.avg, nm], ripple: [(o) => (o.ripple < 1e-9 ? 0 : o.ripple), share], path: [(o) => o.sector ?? -1, (v, o) => o.path ?? `${f(o.currents.one)} A, ${f(o.currents.two)} A`] },
      plot: (q, o, S) => { const pts = Array.from({ length: 361 }, (_, i) => [i, M.brushless({ ...q, theta: i }).torque]); return { x: [0, 360], y: [0, 120], xt: [0, 60, 120, 180, 240, 300, 360], series: [{ pts, cls: "main" }], dots: [{ at: [q.theta, o.torque], text: S.now }] }; } },
  };
  const o20 = "> 20 s", l100 = "> 100 ms";
  const ids = Object.keys(P);
  function nice(v) { const p = 10 ** Math.floor(Math.log10(v)); return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((m) => m * p >= v * 0.999) * p; }

  /* ---- plot ---- */
  function plotSvg(d, S, W) {
    const H = 250, L = 52, R = 14, Tp = 14, B = 44, lg = (v) => (d.logx ? Math.log10(v) : v), [x0, x1] = d.x.map(lg), [y0, y1] = d.y;
    const X = (v) => L + ((lg(v) - x0) / (x1 - x0)) * (W - L - R), Y = (v) => H - B - ((v - y0) / (y1 - y0)) * (H - B - Tp);
    const ticks = (a, b, n) => { const raw = (b - a) / n, p = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].find((m) => m * p >= raw * 0.999) * p, out = []; for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + s * 1e-6; v += s) out.push(Math.abs(v) < s * 1e-6 ? 0 : v); return out; };
    const xt = d.xt ?? (d.logx ? [1, 10, 100, 1000] : ticks(d.x[0], d.x[1], W < 480 ? 4 : 6)), yt = ticks(y0, y1, 4), id = `c${Math.random().toString(36).slice(2, 8)}`;
    const path = (pts) => pts.map(([a, b], i) => `${i ? "L" : "M"}${X(a).toFixed(1)} ${Math.max(-400, Math.min(700, Y(b))).toFixed(1)}`).join("");
    const text = (x, y, t, c = "", a = "start") => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${c}" text-anchor="${a}">${plain(t)}</text>`;
    const over = [];
    for (const s of d.series) {
      if (s.end) { const p = s.cls === "ghost" && s.pts[1][1] === 0 && s.pts.length === 2 ? null : s.pts.at(-1); if (p) over.push(text(X(p[0]) - 4, Y(p[1]) - 5, s.end, "tag", "end")); else over.push(text(X(s.pts[0][0]) + 6, Y(s.pts[0][1]) - 4, s.end, "tag")); }
      if (s.tag) { const p = s.pts[s.tag[1]]; if (p && p[1] <= y1 && p[1] >= y0) over.push(text(X(p[0]) + 6, Math.max(Tp + 10, Y(p[1]) - 7), s.tag[0], `tag ${s.cls}`)); }
    }
    for (const v of d.vlines ?? []) if (v.x < d.x[1]) over.unshift(`<path d="M${X(v.x).toFixed(1)} ${Tp}V${H - B}" class="vline"/>` + (X(v.x) > W - 125 ? text(X(v.x) - 4, H - B - 6, v.text, "tag", "end") : text(X(v.x) + 4, H - B - 6, v.text, "tag")));
    for (const p of d.dots ?? []) { const inside = p.at[1] <= y1, cy = Math.max(Tp, Y(p.at[1])), right = X(p.at[0]) > W - 70; over.push(`<circle cx="${X(p.at[0]).toFixed(1)}" cy="${cy.toFixed(1)}" r="5" class="${p.hollow ? "hollow" : "dot"}"/>`); const t = inside ? p.text : `${S.now} ${U.offscale}`; if (t) over.push(text(X(p.at[0]) + (right ? -9 : 9), p.below ? cy + 18 : Math.max(Tp + 10, cy - 7), t, "tag main", right ? "end" : "start")); }
    const key = (d.key ?? []).map(([t, c], i) => `<path d="M${L + 10 + i * 100} ${Tp + 8}h20" class="${c}"/>` + text(L + 35 + i * 100, Tp + 12, t, "tag")).join("");
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${plain(`${S.y} / ${S.x}`)}"><clipPath id="${id}"><rect x="${L}" y="${Tp - 3}" width="${W - L - R}" height="${H - B - Tp + 6}"/></clipPath>`
      + yt.map((v) => `<path d="M${L} ${Y(v).toFixed(1)}H${W - R}" class="grid${v === 0 && d.zero ? " zero" : ""}"/>` + text(L - 7, Y(v) + 4, f(v), "tick", "end")).join("") + xt.map((v) => `<path d="M${X(v).toFixed(1)} ${H - B}v4" class="axis"/>` + text(X(v), H - B + 17, f(v), "tick", "middle")).join("")
      + `<path d="M${L} ${H - B}H${W - R}" class="axis"/><g clip-path="url(#${id})">${d.series.map((s) => `<path d="${path(s.pts)}" class="${s.cls}"/>`).join("")}</g>${over.join("")}${key}` + text((L + W - R) / 2, H - 6, S.x, "axisname", "middle") + "</svg>";
  }

  /* ---- page ---- */
  const quiz = (id, kind, q) => `<fieldset class="quiz" data-kind="${kind}"><legend>${q.q}</legend>${q.options.map((t, i) => `<button type="button" data-i="${i}" aria-pressed="false">${t}</button>`).join("")}<p class="feedback" role="status" hidden></p></fieldset>`;
  const control = (id, k, c) => { const S = T.problems[id], name = S.controls[k], sym = P[id].symbols[k], note = P[id].added?.includes(k) ? `<small class="added">${U.added}</small>` : "";
    if (c.values) return `<div class="ctl" data-k="${k}"><span class="name" id="${id}-${k}-n">${name}</span><div class="seg" role="group" aria-labelledby="${id}-${k}-n">${c.values.map((v) => `<button type="button" data-v="${v}" aria-pressed="false">${S.choices[k][v]}</button>`).join("")}</div></div>`;
    const lo = c.log ? 0 : c.min, hi = c.log ? 1000 : c.max, st = c.log ? 1 : c.step;
    return `<div class="ctl" data-k="${k}"><label for="${id}-${k}"><span class="name">${name}${sym ? ` ${sym}` : ""} ${note}</span><output for="${id}-${k}"></output></label><input type="range" id="${id}-${k}" min="${lo}" max="${hi}" step="${st}"></div>`; };
  const section = (id, i) => { const S = T.problems[id], p = P[id], next = ids[i + 1];
    const last = !next || P[next].group !== p.group, g = T.groups[p.group];
    return `<section class="prob" id="${id}" aria-labelledby="${id}-h"><h2 id="${id}-h">${S.title}</h2><p class="ref">${U.problem} ${i + 1} ${U.of} ${ids.length}. ${U.source} ${S.ref}</p><div class="read">${S.problem}</div>
      <div class="read"><h3>${U.predict}</h3>${quiz(id, "predict", S.predict)}</div>
      <div class="bench"><figure><div class="fig"></div><figcaption>${S.caption}</figcaption></figure>
      <div class="side"><div class="ctls">${Object.entries(p.controls).map(([k, c]) => control(id, k, c)).join("")}</div>
      <div class="acts"><button type="button" class="reset">${U.reset}</button>${id === "brushless" ? `<button type="button" class="spin" aria-pressed="false">${S.turn}</button>` : id === "servo" ? `<button type="button" class="again">${S.again}</button>` : ""}${id === "brushless" ? "" : `<button type="button" class="motion"></button>`}</div></div>
      <p class="change" aria-live="polite"></p>
      <dl class="outs">${Object.keys(p.outs).map((k) => `<div data-o="${k}"><dt>${S.outs[k]}</dt><dd><span class="v"></span><span class="b"></span></dd></div>`).join("")}</dl>
      <figure class="plot"><figcaption>${S.plot.y}</figcaption><div class="canvas"></div></figure></div>
      <div class="cols"><div class="theory"><h3>${U.why}</h3>${S.theory}<dl class="syms">${S.symbols.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl></div>
      <div class="work"><h3>${U.work}</h3><ol></ol>${S.differs ? `<div class="differs"><h3>${U.differs}</h3><p>${S.differs}</p></div>` : ""}</div></div>
      <div class="read"><h3>${U.check}</h3>${quiz(id, "check", S.check)}</div>
      ${last ? `<div class="recap read"><h3>${U.recap}: ${g[0].toLowerCase()}</h3><p>${g[1]}</p></div>` : ""}
      ${next ? `<p class="bridge read">${S.bridge} <a href="#${next}">${U.next} ${T.problems[next].nav.toLowerCase()}</a></p>` : ""}</section>`; };

  const toc = Object.entries(T.groups).map(([g, [name]]) => `<div><h2>${name}</h2><ol start="${ids.findIndex((i) => P[i].group === g) + 1}">${ids.filter((i) => P[i].group === g).map((i) => `<li><a href="#${i}">${T.problems[i].title}</a></li>`).join("")}</ol></div>`).join("");
  document.title = T.title;
  const tie = (h) => h.replace(/(\d) (?=(?:V|A|Ω|W|°C|oz-in|rpm|ms|s|g·cm²|N·m|k?Hz|mV|mH|mm|in)\b|Ω|°C)/g, "$1\u00a0");
  $("#app").innerHTML = tie(`<header class="top"><h1>${T.title}</h1><p>${T.intro}</p><p>${T.units}</p><p class="warn">${T.safety}</p></header><nav class="toc" aria-label="${U.contents}">${toc}</nav><nav class="bar" aria-label="${U.contents}">${ids.map((i, n) => `<a href="#${i}"><span>${n + 1}</span> ${T.problems[i].nav}</a>`).join("")}</nav><main>${ids.map(section).join("")}<section class="end read"><h2>${T.end.title}</h2><ul>${T.end.items.map((x) => `<li>${x}</li>`).join("")}</ul><p>${T.end.limits}</p><p class="warn">${T.end.warnings}</p><p>${T.safety}</p></section></main>`);

  /* ---- behaviour ---- */
  let moving = !calm; const V = {};
  const toSlider = (c, v) => (c.log ? (1000 * Math.log(v / c.min)) / Math.log(c.max / c.min) : v);
  const fromSlider = (c, s) => { if (!c.log) return Number(s); const v = c.min * (c.max / c.min) ** (s / 1000), p = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.min(c.max, Math.max(c.min, Math.round(v / p) * p)); };
  const same = (a, b) => (Number.isFinite(a) && Number.isFinite(b) ? Math.abs(a - b) <= 1e-6 * Math.max(Math.abs(a), Math.abs(b), 1e-6) : a === b);
  const list = (x) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} ${U.and} ${x.at(-1)}`);

  for (const id of ids) {
    const el = document.getElementById(id), p = P[id], S = T.problems[id], v = (V[id] = { q: { ...p.book }, t0: 0, seen: false, spin: false, last: null, from: null });
    v.book = p.calc(p.book); v.fig = $(".fig", el);
    const values = (o) => Object.fromEntries(Object.entries(p.outs).map(([k, [get]]) => [k, get(o)])), bookOuts = values(v.book);
    const paintFrame = (t) => { const parts = FIG.frame(id, v.q, v.o, t); for (const k in parts) { const g = v.slots[k]; if (g) g.innerHTML = parts[k]; } };
    v.paint = paintFrame;
    v.now = () => (moving ? (v.clock ?? p.still ?? 1) : (p.still ?? 1));
    v.update = (why) => {
      v.o = p.calc(v.q); const now = values(v.o), atBook = Object.keys(p.book).every((k) => p.controls[k].when?.(v.q) === false || same(v.q[k], p.book[k]) || v.q[k] === p.book[k]);
      for (const [k, c] of Object.entries(p.controls)) { const box = $(`[data-k="${k}"]`, el); box.hidden = c.when ? !c.when(v.q) : false; if (c.values) box.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === v.q[k]))); else { const i = $("input", box), text = c.show(v.q[k]); if (why !== k) i.value = toSlider(c, v.q[k]); $("output", box).innerHTML = text; i.setAttribute("aria-valuetext", plain(text)); i.style.setProperty("--fill", `${((i.value - i.min) / (i.max - i.min)) * 100}%`); } }
      for (const [k, [, show]] of Object.entries(p.outs)) { const box = $(`[data-o="${k}"]`, el), diff = !same(now[k], bookOuts[k]); $(".v", box).innerHTML = show(now[k], v.o); $(".b", box).innerHTML = diff || (k === "path" && !atBook && v.q.scheme !== p.book.scheme) ? `${U.bookcase} ${show(bookOuts[k], v.book).replace(/ <small>.*<\/small>/, "")}` : ""; }
      const line = $(".change", el);
      if (atBook) line.textContent = why === "reset" ? U.back : U.same;
      else if (why in p.controls && v.from) { const up = [], down = [], still = []; for (const k of Object.keys(p.outs)) { const a = v.from[k], b = now[k], n = S.outs[k]; if (same(a, b)) still.push(n); else if (k === "path") up.push(null); else (b > a ? up : down).push(n); }
        const ups = up.filter(Boolean), bits = []; if (ups.length) bits.push(`<b>${U.up}:</b> ${list(ups)}`); if (down.length) bits.push(`<b>${U.down}:</b> ${list(down)}`);
        line.innerHTML = `${plain(S.controls[why])} ${U.changed}. ${bits.length ? `${bits.join(". ")}.` : U.nothing} ${still.length && bits.length ? `${U.unaffected} ${list(still)}.` : ""}`; }
      $(".work ol", el).innerHTML = S.steps(v.q, v.o).map((x) => `<li>${x}</li>`).join("");
      v.fig.innerHTML = FIG.draw(id, v.q, v.o, plain(S.title)); v.slots = Object.fromEntries([...v.fig.querySelectorAll("[data-live]")].map((g) => [g.dataset.live, g]));
      if (p.once && why !== "size" && why !== "first") v.t0 = performance.now(), v.clock = 0;
      paintFrame(v.now()); v.drawPlot();
    };
    v.drawPlot = () => { const box = $(".canvas", el), w = Math.max(280, Math.round(box.clientWidth)); v.w = w; box.innerHTML = plotSvg(p.plot(v.q, v.o, S.plot, v.book), S.plot, w); };
    let queued = false; const ask = (why) => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; v.update(why); }); };
    const set = (k, value) => { if (v.last !== k) { v.last = k; v.from = values(v.o); } v.q[k] = value; ask(k); };
    v.setTheta = (deg) => { v.q.theta = deg; v.o = p.calc(v.q); v.update("spin"); };
    el.addEventListener("input", (e) => { const k = e.target.closest("[data-k]")?.dataset.k; if (!k) return; if (k === "theta") stopSpin(); set(k, fromSlider(p.controls[k], e.target.value)); });
    const spinBtn = $(".spin", el); const stopSpin = () => { if (!v.spin) return; v.spin = false; spinBtn.setAttribute("aria-pressed", "false"); spinBtn.textContent = S.turn; };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.v) { const k = b.closest("[data-k]").dataset.k; v.last = null; return set(k, b.dataset.v); }
      if (b.matches(".reset")) { stopSpin(); v.q = { ...p.book }; v.last = null; return v.update("reset"); }
      if (b.matches(".again")) { v.t0 = performance.now(); v.clock = 0; return; }
      if (b.matches(".motion")) { moving = !moving; setMotion(); return; }
      if (b === spinBtn) { if (v.spin) return stopSpin(); v.spin = true; b.setAttribute("aria-pressed", "true"); b.textContent = S.stop; return; }
      const quizBox = b.closest(".quiz"); if (quizBox) { const q = S[quizBox.dataset.kind], right = Number(b.dataset.i) === q.answer; quizBox.querySelectorAll("button").forEach((x) => { x.setAttribute("aria-pressed", String(x === b)); x.classList.toggle("right", x === b && right); x.classList.toggle("wrong", x === b && !right); }); const fb = $(".feedback", quizBox); fb.hidden = false; fb.innerHTML = `<b>${right ? U.yours : U.notyours}</b> ${q.why}`; }
    });
    v.update("first");
  }
  function setMotion() { document.querySelectorAll(".motion").forEach((b) => (b.textContent = moving ? U.pause : U.play)); for (const id of ids) V[id].paint(V[id].now()); }
  setMotion();
  const seen = new IntersectionObserver((es) => es.forEach((e) => (V[e.target.closest(".prob").id].seen = e.isIntersecting))); document.querySelectorAll(".fig").forEach((x) => seen.observe(x));
  let before = 0; const loop = (now) => {
    requestAnimationFrame(loop); if (now - before < 32 || document.hidden) return; const dt = Math.min(0.1, (now - before) / 1000); before = now;
    for (const id of ids) { const v = V[id]; if (!v.seen) continue; if (id === "brushless") { if (v.spin) v.setTheta((v.q.theta + Math.max(1, Math.round(dt * 45))) % 360); continue; } if (!moving) continue; v.clock = (v.clock ?? 0) + dt; if (P[id].once && v.clock > P[id].once + 2) continue; v.paint(v.clock); }
  }; requestAnimationFrame(loop);
  new ResizeObserver(() => { for (const id of ids) { const w = Math.max(280, Math.round($(`#${id} .canvas`).clientWidth)); if (w !== V[id].w) V[id].drawPlot(); } }).observe(document.body);
  const links = [...document.querySelectorAll(".bar a")], mark = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; links.forEach((a) => { const on = a.hash === `#${e.target.id}`; if (on) { a.setAttribute("aria-current", "true"); const bar = a.parentElement; bar.scrollLeft = a.offsetLeft - bar.clientWidth / 2 + a.offsetWidth / 2; } else a.removeAttribute("aria-current"); }); }), { rootMargin: "-20% 0px -70% 0px" });
  document.querySelectorAll(".prob").forEach((s) => mark.observe(s));
})();
