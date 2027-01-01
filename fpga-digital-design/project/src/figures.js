// The drawings. Each entry: view(inputs, results) -> numbers that may be eased; draw(view, inputs, results) -> SVG string.
// K is kit/iso-kit.mjs, G is kit/lathe.mjs (the anatomy kit). Nothing here computes electronics.
const FIG = (() => {
  const W = 640, H = 430;
  const PLATE = { x: -136, y: -78, w: 272, d: 156, r: 9 }, PH = 10, FOOT = 5;
  const lerp = (a, b, t) => a + (b - a) * t;

  /** One picture: collects solids with their true bounding boxes, sorts them back to front, then adds the tags. */
  function scene(tall, label) {
    const P = K.fitProjection([...K.boxCorners(PLATE, -PH - FOOT, 0), [-90, -50, tall], [90, -50, tall]], W, H, { pad: 26, azimuth: 54, elevation: 31 });
    const items = [], tags = [];
    const at = (p) => K.iso(p, P);
    const ln = (d, tone = "lo", free) => K.lineSvg(d, { tone, free });
    const dots = (pts, size = 0.9, tone = "mid") => K.dotsSvg(pts.map(at), { size, tone });
    const put = (box, svg) => { items.push({ box, svg }); };
    const cls = (o) => ({ tone: o.tone || "mid", crease: o.crease || "faint", lit: o.lit, className: o.state ? `st-${o.state}` : undefined, inner: o.inner || "" });
    const word = (text) => STR.tags[text] ?? text;
    const S = {
      P, at, ln, dots, put,
      box(x, y, z, w, d, h, o = {}) {
        const plan = { x, y, w, d, r: o.r ?? 1 };
        put([x, x + w, y, y + d, z, z + h], K.solidSvg(K.slabOf(plan, z, h, P, o.steps ?? 3, o.bevel ?? 0), cls(o)) + (o.deco ? o.deco(plan, z + h) : ""));
      },
      cyl(x, y, z, r, h, o = {}) {
        put([x - r, x + r, y - r, y + r, z, z + h], K.solidSvg(K.cylinder(x, y, r, z, h, P, o.steps ?? (r > 12 ? 60 : 24), o.bevel ?? 0), cls(o)) + (o.deco ? o.deco(z + h) : "") + (o.knurl ? ln(K.knurl(x, y, r, z, z + h, o.knurl, P), "lo") : ""));
      },
      poly(ring, z, h, o = {}) {
        const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
        put([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), z, z + h], K.solidSvg(K.extrude(ring, z, h, P), cls(o)) + (o.deco ? o.deco(z + h) : ""));
      },
      /** A round bar lying along x or y. */
      bar(axis, x, y, z, r, len, o = {}) {
        const F = axis === "x" ? G.frameOf([x, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]) : G.frameOf([x, y, z], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
        put(axis === "x" ? [x, x + len, y - r, y + r, z - r, z + r] : [x - r, x + r, y, y + len, z - r, z + r], K.solidSvg(G.disc(0, len, r, F, P), cls(o)) + (o.deco ? o.deco(F) : ""));
      },
      ball(x, y, z, r, o = {}) { put([x - r, x + r, y - r, y + r, z - r, z + r], K.solidSvg(G.sphereOf([x, y, z], r, P), cls({ crease: "none", ...o }))); },
      /** A run of solids and lines given one box: strings, needles, nets. */
      line(box, d, tone = "mid", free) { put(box, ln(d, tone, free)); },
      wire(pts, tone = "lo") { const q = pts.map(at); return K.wireSvg(q[0], q[q.length - 1], { via: q.slice(1, -1), tone, size: 1.4 }); },
      text(x, y, z, text, size = 7, tone = "mid") { return K.faceTextSvg(K.topMatrix([x, y], z, P, "x"), text, { size, tone, anchor: "middle" }); },
      screw(x, y, z) { return ln(K.ring(x, y, 2.1, z, P, 16), "lo") + dots([[x, y, z]], 0.8); },
      tag(p, text, dx, dy, state) { tags.push({ p: at(p), text: word(text), dx, dy, state }); },
      lamp(x, y, state, z = 0) {
        S.box(x - 8, y - 8, z, 16, 16, 4, { r: 2.5, bevel: 0.6, deco: (_, t) => dots([[x - 6, y - 6, t], [x + 6, y + 6, t], [x + 6, y - 6, t], [x - 6, y + 6, t]]) });
        S.cyl(x, y, z + 4, 6, 3, { knurl: 24 });
        S.ball(x, y, z + 12, 5.4, { state, lit: !!state, tone: "hi" });
      },
      toggle(x, y, on, name) {
        S.box(x - 8, y - 13, 0, 16, 26, 5, { r: 2, bevel: 0.6, deco: (_, t) => ln(K.planOutline({ x: x - 3.5, y: y - 8.5, w: 7, d: 17, r: 3 }, t, P), "mid") + dots([[x, y - 11, t], [x, y + 11, t]]) });
        S.box(x - 3, y + lerp(0.5, -7.5, on), 5, 6, 7, 9, { r: 1.5, state: on > 0.5 ? "on" : undefined, lit: true, tone: "hi" });
        S.box(x - 7, y + 15, 0, 14, 9, 1.2, { r: 1, crease: "none", tone: "lo", deco: (_, t) => S.text(x, y + 22, t, name, 7, "hi") });
      },
      /** The programmable chip: a quad flat pack with pins on the two sides you can see, a pin-1 dot and a rule-line legend. */
      chip(x, y, s = 34) {
        const pins = Math.floor((s - 6) / 4), b = [];
        for (let i = 0; i < pins; i++) {
          const o = 4 + i * 4;
          b.push(K.solidSvg(K.slabOf({ x: x + o, y: y + s, w: 2, d: 3.4, r: 0.3 }, 0, 1, P, 1), { tone: "mid", crease: "none" }));
          b.push(K.solidSvg(K.slabOf({ x: x + s, y: y + o, w: 3.4, d: 2, r: 0.3 }, 0, 1, P, 1), { tone: "mid", crease: "none" }));
        }
        put([x, x + s + 4, y, y + s + 4, 0, 6], b.join("") + K.solidSvg(K.slabOf({ x, y, w: s, d: s, r: 1.5 }, 1, 5, P, 3, 0.8), { tone: "hi" }) + ln(K.planOutline({ x: x + 3, y: y + 3, w: s - 6, d: s - 6, r: 1 }, 6, P), "faint") + ln(K.ring(x + 6, y + 6, 1.5, 6, P, 14), "mid") + ln([0, 1, 2].map((i) => K.lineOnTop([x + 9, y + s / 2 - 3 + i * 4], [x + s - 8 - i * 4, y + s / 2 - 3 + i * 4], 6, P)).join(""), "lo", true));
      },
      /** A pin header with its pins, for the cable that loads or reads the board. */
      header(x, y, n, z = 0) {
        S.box(x, y, z, n * 5 + 2, 11, 5, { r: 0.8, deco: (_, t) => ln(K.lineOnTop([x, y + 5.5], [x + n * 5 + 2, y + 5.5], t, P), "faint") });
        for (let i = 0; i < n; i++) for (const j of [3, 8]) S.box(x + 2.8 + i * 5, y + j - 0.7, z + 5, 1.4, 1.4, 6, { r: 0.2, tone: "mid", crease: "none", steps: 1 });
      },
      render() {
        const n = items.length, after = items.map(() => []), wait = new Array(n).fill(0), e = 1e-6;
        const behind = (a, b) => a[1] <= b[0] + e || a[3] <= b[2] + e || a[5] <= b[4] + e;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const a = items[i].box, b = items[j].box, ab = behind(a, b), ba = behind(b, a);
          if (ab && !ba) { after[i].push(j); wait[j]++; } else if (ba && !ab) { after[j].push(i); wait[i]++; }
          else if (!ab && !ba) { after[i].push(j); wait[j]++; }
        }
        const out = [], done = new Array(n).fill(false); let forced = 0;
        for (let c = 0; c < n; c++) {
          let k = -1;
          for (let i = 0; i < n; i++) if (!done[i] && wait[i] === 0) { k = i; break; }
          if (k < 0) { forced++; for (let i = 0; i < n; i++) if (!done[i] && (k < 0 || wait[i] < wait[k])) k = i; }
          done[k] = true; out.push(items[k].svg); after[k].forEach((j) => wait[j]--);
        }
        const T = tags.map(({ p, text, dx, dy, state }) => {
          const x = p[0] + dx, y = p[1] + dy, side = dx > 6 ? "start" : dx < -6 ? "end" : "middle";
          return `<g class="tag${state ? ` tag-${state}` : ""}"><path class="tag-line" d="M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}"/><circle class="tag-dot" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2"/><text x="${(x + (side === "start" ? 4 : side === "end" ? -4 : 0)).toFixed(1)}" y="${(y + (side === "middle" ? (dy < 0 ? -5 : 14) : 4)).toFixed(1)}" text-anchor="${side}">${text}</text></g>`;
        });
        return `<svg xmlns="http://www.w3.org/2000/svg" class="iso-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}" data-parts="${n}" data-forced="${forced}">${base()}${out.join("")}${T.join("")}</svg>`;
      },
    };
    function base() {
      const out = [`<path class="iso-halo" d="${K.haloOf(PLATE, -PH - FOOT, PH, P)}"/>`], solid = (s, o) => out.push(K.solidSvg(s, o));
      const byDepth = (pts) => [...pts].sort((a, b) => K.depthOf([...a, 0], P) - K.depthOf([...b, 0], P));
      for (const [x, y] of byDepth(K.corners(PLATE, 20))) { solid(K.cylinder(x, y, 8, -PH - FOOT, 1.6, P, 28), { tone: "lo" }); solid(K.cylinder(x, y, 6, -PH - FOOT + 1.6, FOOT - 1.6, P, 28), { tone: "mid" }); }
      solid(K.slabOf(PLATE, -PH, PH, P, 8, 1.6), { tone: "mid", inner: K.lineSvg(K.sideSeam(PLATE, -PH + 3, P, 8), { tone: "faint" }) });
      out.push(ln(K.planOutline(K.insetPlan(PLATE, 4), 0, P), "lo"), K.corners(PLATE, 10).map(([x, y]) => S.screw(x, y, 0)).join(""));
      const lab = { x: 92, y: 62, w: 32, d: 9, r: 1 };
      solid(K.slabOf(lab, 0, 0.8, P, 3), { tone: "lo", crease: "none" });
      out.push(ln([0, 1].map((i) => K.lineOnTop([lab.x + 5, lab.y + 3 + i * 3], [lab.x + 26 - i * 8, lab.y + 3 + i * 3], 0.8, P)).join(""), "lo", true), dots([[lab.x + 2.4, lab.y + 4.5, 0.8], [lab.x + 29.6, lab.y + 4.5, 0.8]], 0.7));
      return out.join("");
    }
    return S;
  }
  const ruler = (S, x, y, w, step, every) => S.box(x, y, 0, w, 7, 0.8, { r: 0.8, tone: "lo", crease: "none", deco: (_, z) => { const t = K.topTicks(x + 2, x + w - 2, step, every, y, z, [2.4, 4.4], S.P); return S.ln(t.minor, "lo") + S.ln(t.major, "mid"); } });
  const rail = (S, x, y, w, h = 4) => { S.box(x, y, 0, w, 5, h, { r: 1, bevel: 0.4, deco: (_, z) => S.dots([[x + 5, y + 2.5, z], [x + w - 5, y + 2.5, z]]) }); };

  const F = {};

  /* Eight memory cells in a row; a gantry stands over the addressed one and its plunger rests on the stored bit. */
  F.lut = {
    view: (i, o) => ({ x: o.address, ...Object.fromEntries(o.bits.map((b, k) => ["b" + k, b])), A: i.A, B: i.B, C: i.C }),
    draw(v, i, o, t) {
      const S = scene(70, t), X = (k) => -108 + 25 * k;
      S.chip(94, -68, 32); S.header(-118, -70, 6); S.header(-60, -70, 9);
      rail(S, -124, -42, 212); rail(S, -124, 11, 212);
      for (const x of [-129, 88]) S.box(x, -44, 0, 5, 62, 7, { r: 1.2, bevel: 0.4, deco: (_, z) => S.dots([[x + 2.5, -38, z], [x + 2.5, 12, z]]) });
      const top = (k) => lerp(8, 24, v["b" + k]);
      for (let k = 0; k < 8; k++) {
        S.box(X(k) - 9, -24, 0, 18, 25, 6, { r: 1.6, bevel: 0.6, deco: (p, z) => S.ln(K.planOutline(K.insetPlan(p, 2), z, S.P, 3), "faint") + S.text(X(k), -1, z, k.toString(2).padStart(3, "0"), 6, k === o.address ? "hi" : "mid") });
        S.cyl(X(k), -14, 6, 5.4, top(k) - 6, { state: o.bits[k] ? "on" : undefined, lit: !!o.bits[k], tone: "hi", deco: (z) => S.ln(K.ring(X(k), -14, 3.4, z, S.P, 20), "lo") });
      }
      const x = X(v.x), k0 = Math.floor(v.x), rest = lerp(top(k0), top(Math.min(7, k0 + 1)), v.x - k0);
      for (const y of [-43, 10]) { S.box(x - 7, y, 4, 14, 7, 5, { r: 1.2, tone: "hi" }); S.box(x - 4, y + 1.5, 9, 8, 4, 39, { r: 1, tone: "hi" }); }
      S.cyl(x, -14, rest, 2, 48 - rest, { lit: true, tone: "hi", steps: 16 });
      S.box(x - 6, -44, 48, 12, 62, 6, { r: 2, bevel: 0.6, tone: "hi", deco: (_, z) => S.dots([[x, -40, z], [x, 14, z]], 1) });
      S.cyl(x, -14, 54, 5, 5, { knurl: 28, tone: "hi" });
      S.toggle(-96, 42, v.A, "A"); S.toggle(-70, 42, v.B, "B"); S.toggle(-44, 42, v.C, "C");
      S.lamp(36, 46, o.out1 ? "on" : null); S.lamp(72, 46, o.out2 ? "on" : null);
      S.tag([X(0), -14, top(0)], "Memory cells", -30, -52); S.tag([x + 6, 14, 54], "Selector", 34, -46);
      S.tag([36, 52, 0], "Out1", -6, 40, o.out1 ? "on" : ""); S.tag([72, 52, 0], "Out2", 6, 40, o.out2 ? "on" : "");
      return S.render();
    },
  };

  /* A row of flip-flop sockets, a 20-position dial, and a slide gauge that fits the path delay between two clock edges. */
  F.divider = {
    view: (i, o) => ({ now: i.now, gate: i.gate, need: Math.min(1.24, o.need / o.period), bits: o.bits }),
    draw(v, i, o, t) {
      const S = scene(40, t);
      S.box(-126, -66, 0, 214, 22, 4, { r: 2, bevel: 0.6, deco: (p, z) => S.ln(K.planOutline(K.insetPlan(p, 2), z, S.P, 4), "faint") });
      const word = o.word.padStart(17, " ");
      for (let k = 0; k < 17; k++) {
        const x = -119 + k * 12.5, c = word[k];
        if (c === " ") { S.box(x - 4, -60, 4, 8, 10, 0.6, { r: 0.8, tone: "lo", crease: "none" }); continue; }
        S.box(x - 4.6, -61, 4, 9.2, 12, c === "1" ? 13 : 5, { r: 1, bevel: 0.4, state: c === "1" ? "on" : undefined, lit: c === "1", tone: "hi" });
      }
      S.chip(94, -70, 30);
      const cx = -76, cy = 18, R = 38, ang = (n) => (n / 20) * Math.PI * 2, pt = (n, r) => [cx + Math.sin(ang(n)) * r, cy - Math.cos(ang(n)) * r];
      S.cyl(cx, cy, 0, R + 6, 3, { bevel: 0.6 });
      S.cyl(cx, cy, 3, R, 7, { bevel: 0.8, tone: "hi", knurl: 90, deco: (z) => { const r = K.radialTicks(cx, cy, R - 2, 20, 5, z, [2.6, 4.2], S.P); return S.ln(r.minor, "mid") + S.ln(r.major, "hi") + S.ln(K.ring(cx, cy, R - 2, z, S.P, 60), "lo") + S.ln(K.ring(cx, cy, R - 12, z, S.P, 60), "faint"); } });
      const [gx, gy] = pt(v.gate, R - 16);
      S.cyl(gx, gy, 10, 3.6, 8, { state: "on", lit: true, tone: "hi" });
      const [nx, ny] = pt(v.now, R - 5);
      S.line([cx - R, cx + R, cy - R, cy + R, 18, 19], K.segment([cx, cy, 14], [nx, ny, 11], S.P), "lit", "end");
      S.cyl(cx, cy, 10, 4.5, 6, { knurl: 22, tone: "hi" });
      S.lamp(-12, 52, o.pulse ? "on" : null);
      // slide gauge: 90 units of rail stand for one clock period
      const gx0 = 4, y0 = 0, L = 90;
      S.box(gx0 - 8, y0 - 4, 0, 130, 34, 3, { r: 2, bevel: 0.5, deco: (_, z) => S.dots([[gx0 - 4, y0, z], [gx0 + 118, y0, z], [gx0 - 4, y0 + 26, z], [gx0 + 118, y0 + 26, z]]) });
      S.box(gx0, y0 + 22, 3, L, 6, 0.8, { r: 0.6, tone: "lo", crease: "none", deco: (_, z) => { const q = K.topTicks(gx0, gx0 + L, L / 20, 5, y0 + 22, z, [2.2, 4.2], S.P); return S.ln(q.minor, "lo") + S.ln(q.major, "mid"); } });
      S.box(gx0 - 5, y0, 3, 5, 20, 20, { r: 1, bevel: 0.5, tone: "hi" });
      const need = v.need * L, bad = !o.met;
      S.box(gx0, y0 + 6, 3, need, 9, 9, { r: 1, bevel: 0.6, state: bad ? "bad" : "on", lit: true, tone: "hi" });
      S.box(gx0 + L, y0 - 2, 14, 4, 24, 12, { r: 1, bevel: 0.5, tone: "hi" });
      S.box(gx0 + L, y0 - 2, 3, 4, 5, 11, { r: 1 }); S.box(gx0 + L, y0 + 18, 3, 4, 4, 11, { r: 1 });
      S.tag([-119, -55, 9], "Divider flip-flops", -8, -44); S.tag([gx, gy, 18], "Pulse state", -46, -34); S.tag([gx0 + Math.min(need, L) / 2, y0 + 15, 8], "Path delay", -8, 62, bad ? "bad" : ""); S.tag([gx0 + L + 2, y0 + 8, 26], "Next clock edge", 24, -30);
      return S.render();
    },
  };

  /* The received line is a relief tape. Eight feelers on a beam drop onto it at the counts the code decodes. */
  F.uart = {
    view: (i, o) => ({ bit: o.bit, first: i.first }),
    draw(v, i, o, t) {
      const S = scene(72, t), X = (tick) => -118 + tick * 1.2, end = 196;
      S.box(-126, -30, 0, 250, 34, 3, { r: 2, bevel: 0.6, deco: (p, z) => S.dots([[-122, -26, z], [120, -26, z], [-122, 0, z], [120, 0, z]]) });
      S.box(X(0), -20, 3, end * 1.2, 16, 2, { r: 0.4, tone: "mid" });
      const seq = [[-2, 0, 1]]; const push = (from, bitv) => seq.push([from, from + v.bit, bitv]);
      o.frame.forEach((b, k) => push(k * v.bit, b));
      const gap = (9 + i.stops) * v.bit; seq.push([9 * v.bit, gap, 1]); seq.push([gap, gap + v.bit, 0]); for (let k = 1; k < 3; k++) seq.push([gap + k * v.bit, gap + (k + 1) * v.bit, o.frame[k]]);
      for (const [a, b, h] of seq) { const x0 = X(Math.max(0, a)), x1 = X(Math.min(end, b)); if (h && x1 - x0 > 0.5) S.box(x0, -20, 5, x1 - x0, 16, 12, { r: 0.3, tone: "hi", lit: true, steps: 1 }); }
      const hi = (tick) => seq.some(([a, b, h]) => h && tick >= a && tick < b);
      for (const x of [-124, 118]) { S.box(x, -48, 0, 6, 8, 44, { r: 1.2 }); S.box(x - 1.5, -51, 0, 9, 14, 3, { r: 1.2, deco: (_, z) => S.dots([[x + 3, -39, z]]) }); }
      S.box(-126, -48, 44, 252, 8, 6, { r: 1.5, bevel: 0.6, tone: "hi", deco: (_, z) => S.dots([-120, -60, 0, 60, 120].map((x) => [x, -44, z])) });
      for (let k = 0; k < 8; k++) {
        const tick = v.first + 0.5 + 16 * k, x = X(tick), foot = hi(tick) ? 17 : 5, right = ((o.value ^ i.byte) >> k) & 1;
        S.box(x - 3, -40, 43, 6, 30, 5, { r: 1.4 });
        S.cyl(x, -12, foot, 1.8, 43 - foot, { steps: 14, tone: "hi", lit: true, state: right ? "bad" : undefined });
        S.cyl(x, -12, 48, 3.4, 4, { knurl: 18 });
      }
      ruler(S, X(0) - 2, 8, 240, 16 * 1.2, 5);
      S.box(-70, 32, 0, 128, 24, 4, { r: 2, bevel: 0.6 });
      for (let k = 0; k < 8; k++) { const x = -60 + (7 - k) * 15.4, b = (o.value >> k) & 1, bad = ((o.value ^ i.byte) >> k) & 1; S.box(x - 5.5, 37, 4, 11, 13, b ? 14 : 4, { r: 1.2, bevel: 0.5, tone: "hi", lit: !!b || !!bad, state: bad ? "bad" : b ? "on" : undefined }); }
      S.lamp(88, 44, o.second ? "on" : "bad"); S.chip(-116, 30, 32); S.header(20, -70, 8);
      S.tag([X(24), -44, 50], "Sampling feelers", -20, -32); S.tag([X(168), -4, 17], "Rx line", 40, -58); S.tag([-60, 50, 18], "Received byte", -4, 74); S.tag([88, 50, 8], "Second byte", 34, 36, o.second ? "on" : "bad");
      return S.render();
    },
  };

  /* Two towers with 18 units to the volt: what the driver promises, and what the receiver accepts. */
  F.levels = {
    view: (i, o) => ({ voh: o.voh, vol: o.vol, vih: o.vih, vil: o.vil, noise: i.noise }),
    draw(v, i, o, t) {
      const S = scene(104, t), u = 18, z0 = 6;
      const tower = (x, low, high, states) => {
        S.box(x - 24, -30, 0, 48, 48, z0, { r: 4, bevel: 0.8, deco: (_, z) => [[-19, -25], [19, -25], [-19, 13], [19, 13]].map(([a, b]) => S.screw(x + a, b, z)).join("") });
        const s = [[0, low, 26, states[0]], [low, high, 16, null], [high, 5, 26, states[1]]];
        for (const [a, b, w, st] of s) if (b - a > 0.004) S.box(x - w / 2, -6 - w / 2, z0 + a * u, w, w, (b - a) * u, { r: 1.5, bevel: st ? 0.6 : 0, tone: st ? "hi" : "lo", lit: !!st, state: st || undefined });
        S.box(x - 15, -21, z0 + 5 * u, 30, 30, 3, { r: 3, bevel: 0.6, deco: (_, z) => S.screw(x, -6, z) });
        const y = 22; S.box(x - 3, y, 0, 7, 3, z0 + 5 * u, { r: 0.4, deco: () => { const q = K.sideTicks(0, 0, 1, 1, 0, 0, [0, 0], S.P); let d = ""; for (let k = 0; k <= 25; k++) d += K.segment([x - 3, y + 3, z0 + k * u * 0.2], [x - 3 + (k % 5 ? 2 : 4), y + 3, z0 + k * u * 0.2], S.P); return S.ln(d, "mid"); } });
      };
      tower(-66, v.vol, v.voh, ["on", "on"]); tower(56, v.vil, v.vih, [o.lowOk ? "on" : "bad", o.highOk ? "on" : "bad"]);
      const link = (volt, ok, sign) => { const n = Math.max(0.6, v.noise * u), z = z0 + volt * u; S.box(-53 + 0.2, 3, sign > 0 ? z : z - n, 96 - 0.4, 3, n, { r: 0.3, lit: true, tone: "hi", state: ok ? "on" : "bad", steps: 1 }); };
      link(v.voh, o.highOk, -1); link(v.vol, o.lowOk, 1);
      const ic = (x) => { for (let k = 0; k < 7; k++) S.box(x + 4 + k * 5.4, 62, 0, 2, 3, 5, { r: 0.2, steps: 1, crease: "none" }); S.box(x, 44, 3, 42, 18, 7, { r: 1, bevel: 0.8, tone: "hi", deco: (_, z) => S.ln(K.ring(x + 4, 53, 2, z, S.P, 14), "mid") + S.ln(K.lineOnTop([x + 12, 53], [x + 34, 53], z, S.P), "lo", true) }); };
      ic(-88); ic(34);
      if (i.pull) { S.box(-26, 50, 0, 3, 3, 10, { r: 0.4 }); S.box(8, 50, 0, 3, 3, 10, { r: 0.4 }); S.bar("x", -30, 51.5, 12, 1, 44); S.bar("x", -19, 51.5, 12, 4.5, 22, { state: "on", lit: true, tone: "hi" }); }
      else { S.cyl(-24, 51, 0, 3, 2, {}); S.cyl(10, 51, 0, 3, 2, {}); }
      S.header(-20, -72, 7);
      S.tag([-79, -10, z0 + 5 * u + 3], "Driver", -34, -22); S.tag([56, -6, z0 + 5 * u + 3], "Receiver", 40, -20);
      S.tag([0, 6, z0 + v.voh * u], "High level", 0, -40, o.highOk ? "on" : "bad"); S.tag([-4, 6, z0 + v.vol * u + 0.6], "Low level", 8, 104, o.lowOk ? "on" : "bad");
      return S.render();
    },
  };

  /* A copper track on FR-4. The fence behind it stands as tall as the voltage left at each point. */
  F.track = {
    view: (i, o) => ({ len: i.length, w: i.width, th: i.thick, left: Math.max(0, o.left), amps: i.amps, drop: Math.min(1, o.drop / 3.3) }),
    draw(v, i, o, t) {
      const S = scene(84, t), L = lerp(26, 224, (v.len - 10) / 290), x0 = -112, w = 3 + v.w * 7.2, th = (v.th / 17.5) * 1.4, y = 16;
      for (const [x, yy] of [[-124, -20], [118, -20], [-124, 48], [118, 48]]) S.cyl(x + 3, yy, 0, 4, 6, {});
      S.box(-128, -26, 6, 256, 82, 6, { r: 3, bevel: 0.6, tone: "hi", inner: S.ln(K.sideSeam({ x: -128, y: -26, w: 256, d: 82, r: 3 }, 9, S.P, 3), "faint"), deco: (_, z) => [[-121, -19], [121, -19], [-121, 49], [121, 49]].map(([a, b]) => S.screw(a, b, z)).join("") });
      S.box(x0 + 4, y - w / 2, 12, L - 8, w, th, { r: 0.4, lit: true, tone: "hi", steps: 1 });
      for (const x of [x0 - 6, x0 + L - 4]) { const c = x + 5; S.box(x, y - 21, 12, 10 - (x < x0 ? 0 : 0), 42, 7, { r: 2, bevel: 0.6, deco: (_, z) => S.screw(c, y - 15, z) + S.screw(c, y + 15, z) }); S.cyl(c, y, 19, 5, 8, { knurl: 26, tone: "hi" }); }
      const n = 12, sh = 16;
      S.box(-122, -20, 12, 244, 8, 2, { r: 1, tone: "lo" });
      for (let k = 0; k < n; k++) { const f = k / (n - 1), volts = 3.3 * (1 - v.drop * f), x = x0 + 1 + f * (L - 6); if (volts > 0.01) S.box(x, -18, 14, Math.min(4, (L / n) * 0.62), 4, volts * sh, { r: 0.4, steps: 1, tone: "hi", lit: true, state: "on" }); }
      const top = 14 + 3.3 * sh;
      for (const x of [-126, 120]) S.box(x, -18, 12, 4, 4, top - 12, { r: 0.3 });
      S.line([-126, 124, -14, -14, top, top + 1], K.segment([-122, -14, top], [120, -14, top], S.P), "mid");
      S.header(-60, -70, 10); S.chip(60, -72, 32);
      S.tag([x0 + 2, -18, top], "3.3 V in", -20, -36); S.tag([x0 + L - 4, -16, 14 + v.left * sh], "Voltage left", 30, -54); S.tag([x0 + L / 2, y + w / 2, 12 + th], "Track", -20, 96);
      return S.render();
    },
  };

  /* Eight output columns, each beside a slim post with a cap at the ideal height. */
  F.dac = {
    view: (i, o) => ({ code: i.code, ...Object.fromEntries(o.actual.map((a, k) => ["a" + k, Math.max(0, a / i.vfs)])) }),
    draw(v, i, o, t) {
      const S = scene(104, t), X = (k) => -108 + 28 * k, h = 96;
      S.box(-126, -34, 0, 228, 52, 5, { r: 3, bevel: 0.8, deco: (_, z) => S.screw(-121, -29, z) + S.screw(97, -29, z) + S.screw(-121, 13, z) + S.screw(97, 13, z) });
      for (let k = 0; k < 8; k++) {
        const sel = k === i.code;
        if (k) S.cyl(X(k), -26, 5, 1.6, (k / 8) * h, { steps: 12 });
        S.cyl(X(k), -26, 5 + (k / 8) * h, 6, 2, { steps: 28, tone: "hi" });
        S.box(X(k) - 9, -13, 5, 18, 18, 2, { r: 1.4 });
        S.box(X(k) - 7, -11, 7, 14, 14, Math.max(0.3, v["a" + k] * h - 2 + 2), { r: 1.2, bevel: 0.6, lit: true, tone: "hi", state: sel ? "on" : undefined });
        S.box(X(k) - 9, 7, 5, 18, 9, 1, { r: 0.8, tone: "lo", crease: "none", deco: (_, z) => S.text(X(k), 14, z, k.toString(2).padStart(3, "0"), 6.5, sel ? "hi" : "mid") });
      }
      rail(S, -124, 24, 224, 3);
      S.box(X(v.code) - 8, 22, 3, 16, 9, 5, { r: 1.5, bevel: 0.5, tone: "hi", lit: true }); S.cyl(X(v.code), 26.5, 8, 3.5, 5, { knurl: 18 });
      for (let b = 0; b < 3; b++) S.toggle(-60 + b * 26, 48, (i.code >> (2 - b)) & 1, "b" + (b + 1));
      S.chip(46, 36, 30); S.header(106, -40, 3);
      S.tag([X(7), -26, 7 + (7 / 8) * h], "Ideal height", 18, -34); S.tag([X(i.code), -4, 7 + v["a" + i.code] * h], "Actual output", i.code > 4 ? -120 : -30, i.code > 4 ? -34 : -56, "on"); S.tag([-60, 44, 14], "Input code", -34, 58);
      return S.render();
    },
  };

  /* An equal-arm balance. The input sits on the left; the register tries half, a quarter, an eighth... on the right. */
  F.adc = {
    view: (i, o) => ({ tilt: clampT((i.vin + o.lsb / 2 - o.nowVolts - (o.done < i.bits ? 0 : o.lsb / 2)) / 5), vin: i.vin, ...Object.fromEntries(Array.from({ length: 8 }, (_, k) => ["k" + k, k < o.done ? (o.trials[k].kept ? 1 : 0) : 0])) }),
    draw(v, i, o, t) {
      const S = scene(112, t), th = -v.tilt * 0.34, arm = 74, zp = 98, y = -20;
      S.box(-24, -40, 0, 48, 40, 6, { r: 5, bevel: 1, deco: (_, z) => S.screw(-18, -34, z) + S.screw(18, -34, z) + S.screw(-18, -6, z) + S.screw(18, -6, z) });
      S.cyl(0, y - 7, 6, 9, 5, { knurl: 34 }); S.cyl(0, y - 7, 11, 4.4, zp + 6 - 11, { tone: "hi", deco: () => S.ln([40, 70].map((z) => K.sideArc(0, y - 7, 4.4, z, S.P, 16)).join(""), "faint") }); S.cyl(0, y - 7, zp + 6, 6, 3, { tone: "hi" });
      S.box(-14, y - 1.5, 24, 28, 2, 16, { r: 0.4, deco: () => S.ln([-3, -2, -1, 0, 1, 2, 3].map((k) => K.segment([k * 4, y + 0.5, 40], [k * 4, y + 0.5, k ? 36.5 : 33], S.P)).join(""), "mid") });
      S.chip(93, 22, 32); S.header(-30, -72, 11); rail(S, -124, 71, 214, 2.5);
      const c = Math.cos(th), s = Math.sin(th), rot = (a, b) => [a * c - b * s, a * s + b * c], F0 = G.frameOf([0, y + 1, zp], [0, 1, 0], [1, 0, 0], [0, 0, 1]);
      const beam = [[-arm - 4, 0], [-arm, -2.4], [0, -5], [arm, -2.4], [arm + 4, 0], [arm, 2.4], [0, 5.5], [-arm, 2.4]].map(([a, b]) => rot(a, b));
      S.put([-arm - 6, arm + 6, y + 1, y + 6, 40.5, zp + 30], K.solidSvg(G.prismOf(F0, beam, 0, 5, S.P), { tone: "hi", lit: true }) + S.ln(K.segment([0, y + 6, zp], [rot(0, -60)[0], y + 6, zp + rot(0, -60)[1]], S.P), "hi", "end") + K.solidSvg(G.disc(5, 8, 3.4, F0, S.P), { tone: "hi" }));
      const pan = (sx) => { const [ex, ez] = rot(sx * arm, 0), z = zp + ez - 62; return { x: ex, z, top: zp + ez }; };
      const Lp = pan(-1), Rp = pan(1), py = y + 3, r = 27;
      const strings = (p, a) => a.map((q) => K.segment([p.x, py, p.top], [p.x + Math.cos(q) * (r - 1), py + Math.sin(q) * (r - 1), p.z + 3], S.P)).join("");
      for (const p of [Lp, Rp]) { S.line([p.x - r, p.x + r, py - r, py - 13, p.z + 3, p.z + 4], strings(p, [-Math.PI / 2 - 0.6]), "mid"); S.cyl(p.x, py, p.z, r, 3, { bevel: 0.8, tone: "hi", deco: (z) => S.ln(K.ring(p.x, py, r - 3, z, S.P, 60), "faint") }); }
      if (v.vin > 0.01) S.box(Lp.x - 12, py - 12, Lp.z + 3, 24, 24, v.vin * 8, { r: 2, bevel: 0.8, lit: true, tone: "hi", deco: (_, z) => S.screw(Lp.x, py, z) });
      let z = Rp.z + 3; const size = (k) => [13 * 2 ** (-k / 4), 40 * 2 ** (-k - 1) * 1.0];
      for (let k = 0; k < i.bits; k++) {
        const tx = -112 + k * 27, kept = v["k" + k] > 0.5, [rr, hh] = size(k), hgt = Math.max(1.4, hh);
        S.box(tx - 12, 38, 0, 24, 30, 2.5, { r: 2, bevel: 0.4, deco: (_, q) => S.ln(K.ring(tx, 50, rr + 1, q, S.P, 40), kept ? "mid" : "faint") + S.text(tx, 66, q, "b" + (k + 1), 6, k < o.done ? "hi" : "lo") });
        if (kept) { S.cyl(Rp.x, py, z, rr, hgt, { state: "on", lit: true, tone: "hi" }); z += hgt; } else S.cyl(tx, 50, 2.5, rr, hgt, { tone: k < o.done ? "hi" : "mid" });
      }
      for (const p of [Lp, Rp]) S.line([p.x - r, p.x + r, py + 14, py + r, p.z + 60, p.z + 61], strings(p, [Math.PI / 2 - 0.35, Math.PI - 0.5]), "mid");
      S.tag([Lp.x, py + 8, Lp.z + 3 + v.vin * 8], "Input voltage", -40, 66); S.tag([Rp.x + 6, py, z], "Bits kept", 46, 58, "on"); S.tag([-112 + (i.bits - 1) * 27, 56, 6], "Bits set aside", 26, 30);
      return S.render();
    },
  };
  const clampT = (v) => Math.max(-1, Math.min(1, v * 1.5));

  /* A motor with a flywheel, a speed dial with two pointers, and three columns for P, I and the drive they add up to. */
  F.pi = {
    view: (i, o) => ({ p: lim(o.now.p), i: lim(o.now.i), u: lim(o.now.u), y: Math.max(-2.5, Math.min(2.5, o.now.y)), r: o.now.r, turn: o.now.turn }),
    draw(v, i, o, t) {
      const S = scene(100, t);
      const cols = [["P", v.p], ["I", v.i], ["Drive", v.u]], zc = 42, k = 6.4;
      S.box(-128, -70, 0, 116, 34, 5, { r: 3, bevel: 0.7, deco: (_, z) => S.screw(-123, -65, z) + S.screw(-17, -65, z) });
      cols.forEach(([, val], n) => {
        const x = -108 + n * 38;
        for (const a of [-11, 9]) S.box(x + a, -61, 5, 2, 2, 74, { r: 0.4, steps: 1 });
        const h = Math.abs(val) * k; if (h > 0.15) S.box(x - 7, -59, val > 0 ? zc : zc - h, 14, 12, h, { r: 1.2, bevel: 0.4, lit: true, tone: "hi", state: val > 0 ? "on" : "neg" });
        S.box(x - 11, -46.5, zc - 0.6, 22, 2, 1.2, { r: 0.2, steps: 1, tone: "hi" });
        S.box(x - 12, -62, 79, 24, 18, 3, { r: 1.5, bevel: 0.4, deco: (_, z) => S.text(x, -50, z, ["P", "I", "P+I"][n], 7, "hi") });
      });
      // motor
      const y = -48, z = 27, fr = (x) => G.frameOf([x, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
      S.box(22, y - 17, 0, 54, 34, 5, { r: 2, bevel: 0.6, deco: (_, q) => [[26, -13], [72, -13], [26, 13], [72, 13]].map(([a, b]) => S.screw(a, y + b, q)).join("") });
      for (const x of [28, 60]) S.box(x, y - 12, 5, 8, 24, 5, { r: 1 });
      S.put([20, 78, y - 17, y + 17, 10, 44], K.solidSvg(G.disc(0, 5, 14, fr(20), S.P), { tone: "hi" }) + K.solidSvg(G.disc(0, 46, 17, fr(25), S.P), { tone: "hi", inner: S.ln([6, 40].map((s) => G.arcOf(fr(25), s, 17, S.P)).join(""), "lo") }) + K.solidSvg(G.disc(0, 6, 9, fr(71), S.P), { tone: "hi" }));
      S.bar("x", 78, y, z, 2.4, 10);
      S.put([88, 98, y - 26, y + 26, 0.5, 54], K.solidSvg(G.disc(0, 10, 26, fr(88), S.P), { tone: "hi", lit: true }) + (() => { const f = fr(98), n = 5; let d = G.circleOf(f, 0, 21, S.P) + G.circleOf(f, 0, 8, S.P); for (let q = 0; q < n; q++) { const a = v.turn * 9 + (q / n) * Math.PI * 2; d += K.pathOf([S.at(G.pointOf(f, 0, 8, a)), S.at(G.pointOf(f, 0, 21, a))]); } return S.ln(d, "mid"); })());
      S.bar("x", 98, y, z, 4.5, 4, { tone: "hi" });
      // dial
      const cx = 62, cy = 34, R = 34, a = (val) => (val / 2.5) * Math.PI * 0.78, hand = (val, r, h) => [cx + Math.sin(a(val)) * r, cy - Math.cos(a(val)) * r, h];
      S.cyl(cx, cy, 0, R + 5, 3, { bevel: 0.6 });
      S.cyl(cx, cy, 3, R, 8, { bevel: 0.8, tone: "hi", knurl: 84, deco: (q) => { const T = K.radialTicks(cx, cy, R - 3, 21, 5, q, [2.6, 4.2], S.P, -Math.PI * 0.78, Math.PI * 1.56 * (21 / 20)); return S.ln(T.minor, "mid") + S.ln(T.major, "hi") + S.ln(K.ring(cx, cy, R - 3, q, S.P, 60), "lo"); } });
      S.put([cx - R, cx + R, cy - R, cy + R, 11, 12], K.lineSvg(K.segment([cx, cy, 11.4], hand(v.r, R - 9, 11.4), S.P), { tone: "mid", className: "hand-want", free: "end" }) + K.lineSvg(K.segment([cx, cy, 11.6], hand(v.y, R - 5, 11.6), S.P), { tone: "lit", className: "hand-now", free: "end" }));
      S.cyl(cx, cy, 12, 4, 4, { knurl: 20, tone: "hi" });
      S.chip(-112, 14, 36); S.header(-64, 24, 9); S.header(-64, 46, 9);
      S.tag([-119, -60, 82], "P and I actions", -20, -10); S.tag([-21, -60, 82], "Drive to motor", 26, -26); S.tag([93, y, 53], "Flywheel", 16, -38); S.tag([cx + 10, cy + R, 8], "Speed dial", 10, 52);
      return S.render();
    },
  };
  const lim = (v) => Math.max(-5.6, Math.min(5.6, v));

  /* Six register dials. Half a turn either way is the full range of the word, so a value that wraps simply goes round. */
  F.cic = {
    view: (i, o) => ({ ...Object.fromEntries(o.regs.map((r, k) => ["r" + k, r])), y: clampY(o.y / o.full), want: clampY(o.want / o.full) }),
    draw(v, i, o, t) {
      const S = scene(52, t), R = 19;
      const dial = (x, y, val, name, stop) => {
        S.box(x - 23, y - 23, 0, 46, 46, 3, { r: 4, bevel: 0.6, deco: (_, z) => [[-19, -19], [19, -19], [-19, 19], [19, 19]].map(([a, b]) => S.dots([[x + a, y + b, z]], 1)).join("") });
        const full = Math.abs(val) > 0.999;
        S.cyl(x, y, 3, R, 8, { bevel: 0.7, tone: "hi", lit: true, state: stop && full ? "bad" : undefined, knurl: 56, deco: (z) => { const T = K.radialTicks(x, y, R - 1.5, 16, 4, z, [2.4, 4.1], S.P), a = val * Math.PI; return S.ln(T.minor, "lo") + S.ln(T.major, "mid") + S.ln(K.ring(x, y, R - 1.5, z, S.P, 48), "lo") + K.lineSvg(K.lineOnTop([x, y], [x + Math.sin(a) * (R - 5), y - Math.cos(a) * (R - 5)], z, S.P), { tone: "lit", className: "hand-now", free: "end" }); } });
        S.cyl(x, y, 11, 3.8, 3, { steps: 20 });
        if (stop) S.box(x - 1.5, y + R - 6, 11, 3, 4, 6, { r: 0.4, steps: 1, tone: "hi" });
      };
      const stop = i.mode === "saturate", xs = [-92, -38, 16];
      xs.forEach((x, k) => { dial(x, -44, v["r" + k], "I" + (k + 1), stop); });
      xs.forEach((x, k) => { dial(16 - 54 * k, 28, v["r" + (3 + k)], "D" + (k + 1), stop); });
      for (const x of [-69, -15]) { S.box(x, -47, 0, 8, 6, 2.4, { r: 0.5, steps: 1 }); S.box(x, 25, 0, 8, 6, 2.4, { r: 0.5, steps: 1 }); }
      S.box(39, -47, 0, 26, 6, 2.4, { r: 0.5, steps: 1 }); S.box(39, 25, 0, 26, 6, 2.4, { r: 0.5, steps: 1 });
      S.box(65, -58, 0, 34, 98, 4, { r: 3, bevel: 0.7, deco: (_, z) => S.screw(70, -53, z) + S.screw(94, -53, z) + S.screw(70, 35, z) + S.screw(94, 35, z) });
      S.cyl(82, -26, 4, 9, 22, { tone: "hi", bevel: 0.6 }); S.cyl(82, 8, 4, 13, 18, { tone: "hi", bevel: 0.6 }); S.cyl(82, -26, 26, 4, 5, { knurl: 18 }); S.cyl(82, 8, 22, 4, 5, { knurl: 18 });
      // output gauge at the front left
      S.box(-129, 20, 0, 12, 18, 3, { r: 1.5 });
      const h = 20 + v.y * 15, hw = 20 + v.want * 15;
      S.box(-127, 23, 3, 8, 8, Math.max(0.4, h), { r: 0.8, bevel: 0.3, tone: "hi", lit: true, state: o.y === o.want ? "on" : "bad" });
      S.box(-128, 33, 3, 2, 2, 38, { r: 0.3, steps: 1 }); S.box(-128, 33, 41, 9, 3, 1.4, { r: 0.3, steps: 1 });
      S.box(-126, 32.5, 3 + hw, 8, 3, 1.4, { r: 0.3, steps: 1, tone: "hi", lit: true });
      S.header(-60, 58, 6); S.header(102, -70, 4);
      S.tag([-92, -44, 14], "Three integrators", 10, -50); S.tag([82, -26, 31], STR.keepOneIn(i.m), 22, -44); S.tag([-38, 47, 6], "Three combs", 6, 64); S.tag([-123, 26, 3 + h], "Output", -10, -40, o.y === o.want ? "on" : "bad");
      return S.render();
    },
  };
  const clampY = (v) => Math.max(-1.3, Math.min(1.3, v));

  /* The circuit of Figure 6.28 built from blocks, with a test pin on every node and a clamp that holds one of them. */
  F.testing = {
    view: (i, o) => ({ ...Object.fromEntries(["A", "B", "C", "N1", "N2", "Out2"].map((n) => [n, o.bad[n]])) }),
    draw(v, i, o, t) {
      const S = scene(56, t), g = o.bad, st = (n) => (g[n] ? "on" : undefined);
      const net = (n, pts) => { for (let k = 1; k < pts.length; k++) { const [a, b] = pts[k - 1], [c, d] = pts[k]; S.box(Math.min(a, c) - 1.5, Math.min(b, d) - 1.5, 3, Math.abs(c - a) + 3, Math.abs(d - b) + 3, 2.4, { r: 0.4, steps: 1, lit: !!g[n], tone: "hi", state: st(n) }); } };
      S.box(-126, -70, 0, 222, 92, 3, { r: 4, bevel: 0.8, deco: (_, z) => S.screw(-120, -64, z) + S.screw(90, -64, z) + S.screw(-120, 16, z) + S.screw(90, 16, z) });
      net("A", [[-108, -52], [-72, -52]]); net("B", [[-108, -30], [-72, -30]]); net("C", [[-108, 4], [-6, 4]]);
      net("N1", [[-42, -41], [-28, -41], [-28, -18.6]]); net("N1", [[-24.6, -20], [-6, -20]]);
      net("N2", [[34, -8], [88, -8]]); net("N2", [[46, -11.6], [46, -46], [52, -46]]); net("Out2", [[78, -46], [88, -46]]);
      const arc = (cx, cy, r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, k) => { const a = lerp(a0, a1, k / n); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
      const gate = (ring, name, x, y) => S.poly(ring, 3, 13, { tone: "hi", deco: (z) => S.text(x, y, z, name, 7, "hi") });
      gate([[-70, -58], ...arc(-59, -41, 17, -Math.PI / 2, Math.PI / 2), [-70, -24]], "AND", -58, -38);
      const bow = (a, c, b, n = 8) => Array.from({ length: n + 1 }, (_, k) => { const q = k / n; return [0, 1].map((j) => (1 - q) ** 2 * a[j] + 2 * q * (1 - q) * c[j] + q * q * b[j]); });
      gate([[-4, -28], ...bow([8, -28], [25, -26], [34, -8]), ...bow([34, -8], [25, 10], [8, 12]).slice(1), [-4, 12]], "OR", 12, -5);
      gate([[53.6, -57], [73, -46], [53.6, -35]], "", 60, -44); S.cyl(74.8, -46, 3, 1.6, 13, { tone: "hi", steps: 14 });
      const pins = { A: [-98, -52], B: [-98, -30], C: [-66, 4], N1: [-32, -41], N2: [60, -8], Out2: [86, -46] };
      const spots = { ...pins };
      for (const [n, [x, y]] of Object.entries(spots)) {
        const on = v[n], held = n === i.node;
        S.cyl(x, y, 5.4, 2.2, 12, { steps: 14, tone: "hi" });
        if (held) { S.box(x - 7, y - 6, 17.4, 14, 12, 9, { r: 2, bevel: 0.6, tone: "hi", lit: true, state: "bad" }); S.cyl(x, y, 26.4, 3.4, 5, { knurl: 18 }); S.box(x - 8, y - 1.5, 31.4, 16, 3, 3, { r: 1, tone: "hi" }); }
        else S.cyl(x, y, 17.4, 4.6, 3 + on * 3, { tone: "hi", lit: on > 0.5, state: on > 0.5 ? "on" : undefined });
      }
      S.lamp(110, -10, g.N2 ? "on" : null); S.lamp(110, -48, g.Out2 ? "on" : null);
      // rack of eight test vectors
      S.box(-112, 34, 0, 176, 26, 5, { r: 2.5, bevel: 0.7, deco: (_, z) => S.dots([[-108, 38, z], [60, 38, z], [-108, 56, z], [60, 56, z]], 1) });
      for (let k = 0; k < 8; k++) { const x = -100 + k * 21, used = (i.set >> k) & 1, here = k === i.vector; S.box(x - 7, 43, 5, 15, 7, used ? 20 : 8, { r: 1, bevel: 0.4, tone: "hi", lit: !!used || here, state: used ? "on" : undefined }); S.text(x, 58, 5, k.toString(2).padStart(3, "0"), 6, "mid"); S.box(x - 7, 52, 5, 15, 7, 0.6, { r: 0.6, steps: 1, tone: "lo", crease: "none", deco: (_, z) => S.text(x + 0.5, 58, z, k.toString(2).padStart(3, "0"), 5.6, here ? "hi" : "mid") }); }
      S.box(78, 32, 0, 40, 26, 5, { r: 2, bevel: 0.6, deco: (_, z) => S.dots([[82, 36, z], [114, 36, z], [82, 54, z], [114, 54, z]], 1) }); S.ball(98, 45, 13, 7.6, { state: o.seen ? "bad" : undefined, lit: !!o.seen, tone: "hi" });
      const [hx, hy] = spots[i.node];
      S.tag([hx, hy, 34], STR.stuckAt(i.level), hx < 0 ? -26 : 10, -34, "bad"); S.tag([110, -10, 14], "Out1", 14, 26, g.N2 ? "on" : ""); S.tag([110, -48, 17], "Out2", 14, -24, g.Out2 ? "on" : ""); S.tag([98, 50, 10], o.seen ? "Fault seen" : "Not seen", -14, 62, o.seen ? "bad" : ""); S.tag([-100, 48, 10], "Test set", -6, 48);
      return S.render();
    },
  };
  return F;
})();
