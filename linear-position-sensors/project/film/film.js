/* Runs inside the built lesson: lays a stage over the page and draws promo frames from the lesson's own benches and problems. */
{
  document.querySelectorAll("header,nav,main,footer").forEach((e) => (e.style.cssText = "position:absolute;left:-9999px;width:480px"));
  document.documentElement.dataset.theme = "light"; motion.off = true;
  const css = document.createElement("style"); css.textContent = `
  body{overflow:hidden}#film{position:fixed;inset:0;overflow:hidden;background:var(--bg);color:var(--ink)}#film.blue{background:#1d3fc4;color:#fff}
  #film .sc{position:absolute;inset:0;visibility:hidden}#film .h{position:absolute;left:36px;right:36px;font:700 46px/1.08 "Barlow Semi Condensed";text-wrap:balance;letter-spacing:-.2px}
  #film .fig{position:absolute;left:0;width:540px;transform-origin:50% 50%}#film .tag{position:absolute;left:36px;right:36px;font:600 32px/1.15 "Barlow Semi Condensed"}
  #film .stats{position:absolute;left:36px;right:36px;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:18px}#film .stats div{border-top:2px solid currentColor;padding-top:8px;font:500 16px/1.25 Barlow}#film .stats b{display:block;font:700 34px/1.15 "Barlow Semi Condensed";font-variant-numeric:tabular-nums;white-space:nowrap}#film .bad b{color:var(--cop)}
  #film .card{position:absolute;left:28px;right:28px;background:#fff;color:#14171d;border-radius:12px;padding:16px 22px}
  #film .prob{margin:0;border:0;padding:0;background:none}#film .prob .g{display:block}#film .prob h3,#film .prob form,#film .prob .more,#film .prob .say,#film .prob ol,#film .prob .was,#film .prob .sens,#film .prob .lock{display:none}#film .prob .q{font-size:18px;margin-bottom:10px}#film .prob .open{margin-top:8px;padding-top:12px}#film .var{padding-top:5px}#film .var label,#film .var output{font-size:17px}#film .var input{height:32px}#film .prob .goal{margin-top:6px;font-size:17px}#film .prob .goal strong{display:none}#film .chart text{font-size:14px}
  #film .grid{position:absolute;left:44px;right:44px;display:grid;grid-template-columns:1fr 1fr;gap:12px 32px}#film svg{display:block}#film .grid span{display:block;font:600 21px/1 "Barlow Semi Condensed";margin:2px 0 0 6px}
  #film .tight .var input{height:22px}#film .tight .var{padding-top:4px}#film .tight .prob .open{margin-top:4px;padding-top:8px}#film .tight .prob .goal{margin-top:0;padding-top:6px;font-size:16px;line-height:1.35}
  #film .foot{position:absolute;left:0;right:0;bottom:0;margin:0;max-width:none;padding:9px 36px 11px;background:#1d3fc4;color:#fff;font:500 16px/1.35 Barlow}#film .foot b{font-weight:600;font-size:18.5px;display:block}#film.blue .foot{background:#10277f}
  #film .url{font:600 21px/1.35 Barlow}`; document.head.append(css);
  const film = document.createElement("div"); film.id = "film"; document.body.append(film);
  const FOOT = `<p class="foot">Free lesson, in the linear-position-sensors folder at<b>github.com/DavidWisniewski001/Electrical-Engineering</b></p>`;
  const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, ramp = (t, a, b, x = 0, y = 1) => x + (y - x) * ease((t - a) / (b - a));
  const add = (html) => { const d = document.createElement("div"); d.className = "sc"; d.innerHTML = html; film.append(d); return d; };
  const show = (d, o) => { d.style.visibility = o > 0.001 ? "visible" : "hidden"; d.style.opacity = o; };
  const env = (t, a, b, f = 0.28) => Math.min(a <= 0 ? 1 : ramp(t, a - f / 2, a + f / 2), ramp(t, b - f / 2, b + f / 2, 1, 0));
  const bench = (host, st, p, options) => { const f = mountBench(host, st, { start: p, quiet: true, options }); return { f, at(q, t, T) { f.p = f.to = q; f.t = T === undefined ? t : ((T + 3) / CYC) * SHOW; f.draw(); } }; };
  const stat = (d, rows) => { d.innerHTML = rows.map(([a, b, c]) => `<div class="${c || ""}"><b>${b}</b>${a}</div>`).join(""); };
  const solve = (n, x) => { const h = document.querySelector(`.prob[data-p="${n}"]`); for (const q in x) slideTo(`p${n}${q}`, x[q]); const v = Object.fromEntries(PROB[n].v.map((q) => [q[0], +h.querySelector(`#p${n}${q[0]}`).value])); h.querySelector("form input").value = PROB[n].f(v); h.querySelector(".go").click(); return h; };
  const END = `<p class="h" style="top:TOPpx;font-size:50px">Linear position sensors</p><p class="tag" style="top:MIDpx;font-size:27px;font-weight:600">A free interactive lesson.<br>Works offline in your browser.</p><p class="url" style="position:absolute;left:36px;right:36px;top:BOTpx">github.com/DavidWisniewski001/<br>Electrical-Engineering<br><span style="color:#ffd84d">Folder: linear-position-sensors</span></p><div class="fig hero2" style="top:FIGpx"></div>`;
  const end = (top, mid, bot, fig) => { const d = add(END.replace("TOP", top).replace("MID", mid).replace("BOT", bot).replace("FIG", fig)); d.querySelector(".fig").classList.add("blueart"); return d; };
  /* the blue drawing colors come from the page's own hero rule */
  for (const sh of [...document.styleSheets]) for (const r of [...sh.cssRules]) if (r.selectorText === ".hero .stage") { const s = document.createElement("style"); s.textContent = r.cssText.replace(".hero .stage", "#film.blue .fig,.blueart"); document.head.append(s); }

  const FILMS = {
    reel() {
      film.className = "blue"; const secs = 28;
      const a = add(`<p class="h h1" style="top:150px">This sensor times a twist in a wire.</p><p class="h h2" style="top:150px">A pulse of current twists the wire at the magnet.</p><p class="h h3" style="top:150px">Time the trip and you have the distance.</p><div class="fig" style="top:300px"></div><div class="stats" style="top:706px"></div>`);
      const m = bench(a.querySelector(".fig"), mag, 60), fg = a.querySelector(".fig"), st = a.querySelector(".stats"), hs = [...a.querySelectorAll(".h")];
      const L = [["Potentiometer", pot, 20, 80], ["Capacitive", cap, 12, 52], ["LVDT", lvdt, -16, 14], ["Hall and magnetoresistive", hall, 14, 82], ["Encoder", enc, 20, 70, { code: "gray" }]];
      const b = add(`<p class="h" style="top:150px">Six sensors,<br>one test bench.</p>`), subs = L.map(([n, s, p, q, o]) => { const d = document.createElement("div"); d.innerHTML = `<div class="fig" style="top:300px"></div><p class="tag" style="top:706px;color:#ffd84d">${n}</p>`; b.append(d); return { d, b: bench(d.querySelector(".fig"), s, p, o), p, q }; });
      const c = add(`<p class="h" style="top:110px">Then solve it with your own numbers.</p><div class="card" style="top:232px"></div>`), pr = solve(6, {}); c.querySelector(".card").append(pr);
      const e = end(150, 262, 350, 470), em = bench(e.querySelector(".fig"), mag, 70);
      return { secs, draw(t) {
        show(a, env(t, 0, 14.2)); hs.forEach((h, i) => (h.style.opacity = env(t, [0, 4, 10][i], [4, 10, 99][i])));
        const p = t < 10.3 ? 60 : t < 12 ? ramp(t, 10.3, 11.9, 60, 92) : ramp(t, 12.1, 13.8, 92, 28);
        const T = t < 4 ? -2 + ((t * 13) % 45) : t < 10 ? ramp(t, 4.3, 4.5, -1, -0.2) + clamp(t - 4.5, 0, 5.3) * 5.4 : ((t - 10) * 14) % 48;
        if (t < 14.5) { m.at(p, t, T); const z = 1.28 - 0.1 * ease(t / 4) + (t > 3.8 ? ramp(t, 4, 5.4, 0, 0.47) - ramp(t, 9.7, 10.8, 0, 0.65) : 0); fg.style.transform = `translate(${ramp(t, 4, 5.4, -6, 70) - ramp(t, 9.7, 10.8, 0, 70)}px,${ramp(t, 4, 5.4, 20, 92) - ramp(t, 9.7, 10.8, 0, 92)}px) scale(${z})`;
          st.style.opacity = ramp(t, 10.4, 10.9); stat(st, [["time of flight", fx(tof(p), 1) + " µs"], ["speed", "3000 m/s"], ["from the pickup", fx(p + PICK) + " mm"]]); }
        show(b, env(t, 14.2, 20.2)); subs.forEach((s, i) => { const t0 = 14.2 + i * 1.2, o = env(t, i ? t0 : 0, i === 4 ? 99 : t0 + 1.2, 0.2); show(s.d, t > 14 && t < 20.5 ? o : 0); if (o > 0 && t > 14 && t < 20.5) s.b.at(ramp(t, t0 - 0.1, t0 + 1.25, s.p, s.q), t); });
        show(c, env(t, 20.2, 23.4)); if (t > 20 && t < 23.6) slideTo("p6t", Math.round(ramp(t, 20.6, 22.5, 120, 368.5) * 2) / 2);
        show(e, t < 23.2 ? 0 : ramp(t, 23.26, 23.54)); if (t > 23.2) em.at(ramp(t, 23.2, 28, 50, 84), t, ((t - 23.2) * 16) % 48);
      } };
    },
    video() {
      const secs = 22, V = { V: 5, R: 5, l: 10, p: 66 };
      const a = add(`<p class="h h1" style="top:38px">A potentiometer is a sliding voltage divider.</p><p class="h h2" style="top:38px">Connect a PLC input and the reading drops.</p><div class="fig" style="top:160px"></div><div class="stats" style="top:566px"></div>`);
      const m = bench(a.querySelector(".fig"), pot, 10), hs = [...a.querySelectorAll(".h")], st = a.querySelector(".stats");
      const c = add(`<p class="h" style="top:26px;font-size:40px">Move a slider to see why.</p><div class="card" style="top:80px;padding:0;background:none;left:36px;right:36px"></div>`), pr = solve(2, V); c.classList.add("tight"); c.querySelector(".card").append(pr); pr.querySelector(".q").style.display = "none";
      const e = end(36, 98, 176, 290), em = bench(e.querySelector(".fig"), mag, 60);
      return { secs, draw(t) {
        show(a, env(t, 0, 9.4)); hs.forEach((h, i) => (h.style.opacity = env(t, [0, 4.4][i], [4.4, 99][i])));
        if (t < 9.7) { const p = t < 3.4 ? ramp(t, 0.2, 3.2, 10, 66) : 66, k0 = ramp(t, 4.9, 5.7); m.f.o.load = k0 > 0 ? String(2 / Math.max(k0, 1e-3)) : "none"; m.at(p, t); const v = potV(p, m.f.o); a.querySelector(".fig").style.transform = `scale(${ramp(t, 0, 9, 1.0, 1.07)})`; stat(st, [["wiper position", fx(p, 0) + " mm"], [k0 > 0.02 ? "with a 10 kΩ input" : "output", fx(v, 2) + " V", k0 > 0.02 ? "bad" : ""], ["error", fx(((v - p / 20) / 5) * 100) + "%", k0 > 0.02 ? "bad" : ""]]); }
        show(c, env(t, 9.4, 17)); if (t > 9.2 && t < 17.3) slideTo("p2l", Math.round(10 * 86 ** ease((t - 10.4) / 4.6)));
        film.className = t > 17 ? "blue" : ""; show(e, t < 17 ? 0 : 1); if (t >= 17) em.at(ramp(t, 17, 22, 40, 84), t, ((t - 17) * 15) % 48);
      } };
    },
    pic1() { film.className = "blue"; const a = add(`<p class="h" style="top:36px;font-size:62px">Time a twist in a wire.</p><div class="fig" style="top:206px;transform:scale(1.18)"></div>${FOOT}`); show(a, 1); bench(a.querySelector(".fig"), mag, 66).at(66, 0, 13); },
    pic2() { const a = add(`<p class="h" style="top:22px;font-size:40px">Six sensors on one test bench.</p><div class="grid" style="top:120px;left:78px;right:78px"></div>${FOOT}`); show(a, 1); for (const [n, s, p, o] of [["Potentiometer", pot, 60], ["Capacitive", cap, 40], ["LVDT", lvdt, 8], ["Hall and MR", hall, 46], ["Magnetostrictive", mag, 70], ["Encoder", enc, 40, { code: "gray" }]]) { const d = document.createElement("div"); d.innerHTML = `<div></div><span>${n}</span>`; a.querySelector(".grid").append(d); bench(d.firstChild, s, p, o).at(p, 1, 12); } },
    pic3() { const a = add(`<p class="h" style="top:18px;font-size:42px">Expecting 6 V? Your PLC sees 5.66 V.</p><div class="card" style="top:116px;padding:0;background:none;left:36px;right:36px"></div>${FOOT}`); a.classList.add("tight"); show(a, 1); const p = solve(2, { V: 10, R: 5, l: 20, p: 60 }); a.querySelector(".card").append(p); p.querySelector(".q").style.display = "none"; p.querySelector(".goal").style.display = "none"; slideTo("p2p", 61); slideTo("p2p", 60); },
    pic4() { const a = add(`<p class="h" style="top:28px;font-size:48px">Cut the power. Which reading survives?</p><div class="fig" style="top:134px"></div><div class="stats" style="top:516px"></div>${FOOT}`); show(a, 1); const b = bench(a.querySelector(".fig"), enc, 60.5, { code: "gray" }); b.f.state.on = true; b.f.state.zero = 60; b.at(60.5, 0); stat(a.querySelector(".stats"), [["true position", "60.5 mm"], ["restarted counter", "0 mm", "bad"], ["absolute code", decode(bitsAt(60.5, b.f.o), b.f.o) * PIT + " mm"]]); },
  };
  window.start = async (name) => { await document.fonts.ready; const F = FILMS[name](); await Promise.all(['700 40px "Barlow Semi Condensed"', '600 20px "Barlow Semi Condensed"', "400 16px Barlow", "500 16px Barlow", "600 16px Barlow"].map((f) => document.fonts.load(f))); window.F = F; if (F) F.draw(0); return F ? F.secs : 0; };
}
