// Runs inside a lesson page before its own code. It replaces the page's clock, so a film can be drawn frame by frame,
// then lifts one drawing out of the page onto a promo stage. The lesson's own code still does all the drawing and all the numbers.
(() => {
  let now = 1000, queue = new Map(), id = 0; const base = 1.7e12, born = new WeakMap();
  window.requestAnimationFrame = (f) => (queue.set(++id, f), id);
  window.cancelAnimationFrame = (i) => queue.delete(i);
  performance.now = () => now; Date.now = () => base + now;
  const S = window.__stage = {};
  S.tick = (ms) => {
    now += ms; const q = queue; queue = new Map(); for (const f of q.values()) f(now);
    for (const a of document.getAnimations()) {
      if (!born.has(a)) { born.set(a, now); a.pause(); }
      const t = now - born.get(a), end = a.effect ? a.effect.getComputedTiming().endTime : 0;
      try { if (t >= end) a.finish(); else a.currentTime = t; } catch { a.cancel(); }
    }
  };
  const $ = (q) => document.querySelector(q);
  S.set = (q, v) => { const e = $(q); if (!e) throw Error("no control " + q); if (e.type === "range" ? +e.value === +v : e.value === String(v)) return; e.value = v; for (const n of ["input", "change"]) e.dispatchEvent(new Event(n, { bubbles: true })); };
  S.click = (q) => { const e = $(q); if (!e) throw Error("no button " + q); e.click(); };
  const clean = (e) => { const c = e.cloneNode(true); c.querySelectorAll("[aria-hidden=true],style,svg").forEach((x) => x.remove()); return c.textContent.replace(/[▲▼＝\u2002-\u200b]/g, " ").replace(/\s+/g, " ").replace(/-(?=\d)/g, "−").trim(); };
  // "css: selector" reads an element. "root | label" reads the value beside a label in a table or list of readings
  S.read = (q) => {
    if (q.startsWith("css:")) { const e = $(q.slice(4)); if (!e) throw Error("no reading " + q); return e.matches("input") ? e.value : clean(e); }
    const [root, label] = q.split("|").map((s) => s.trim());
    for (const r of document.querySelectorAll(root)) {
      for (const tr of r.querySelectorAll("tr")) if (tr.cells.length > 1 && clean(tr.cells[0]).startsWith(label)) return clean(tr.cells[1]);
      for (const dt of r.querySelectorAll("dt")) if (clean(dt).startsWith(label)) return clean(dt.nextElementSibling);
    }
    throw Error("no reading " + q);
  };
  S.lift = (figSel, css, zoom) => {
    const fig = $(figSel); if (!fig) throw Error("no drawing " + figSel);
    const st = document.createElement("style"); st.textContent = css; document.head.append(st);
    const box = document.createElement("div"); box.id = "promo";
    box.innerHTML = '<div id="pband"></div><div id="ptitle"></div><div id="pctl"></div><div id="pstat"></div><div id="pfoot"></div>';
    document.body.append(box);
    for (let e = fig; e !== document.body; e = e.parentElement) {
      for (const s of e.parentElement.children) if (s !== e && s !== box && !["STYLE", "SCRIPT"].includes(s.tagName)) s.classList.add("promo-off");
      if (e !== fig) e.classList.add("promo-up");
    }
    fig.classList.add("promo-fig"); S.fig = fig;
  };
  const put = (q, h) => { const e = $(q); if (e.__h !== h) { e.innerHTML = h; e.__h = h; } };
  S.show = (f) => {
    for (const e of S.fig.querySelectorAll(".tags em")) if (/ [pfa]A$/.test(e.textContent)) e.textContent = "0 A"; // rounding noise around zero
    const vis = (q, o, dy = 0) => { const e = typeof q === "string" ? $(q) : q; e.style.setProperty("opacity", o, "important"); if (e.id) e.style.translate = `0 ${dy}px`; };
    const T = $("#ptitle"); if (T.__h !== f.title) { put("#ptitle", `<span>${f.title}</span>`); T.__h = f.title; T.style.fontSize = ""; const w = T.firstChild.offsetWidth, W = T.clientWidth; if (w > W) T.style.setProperty("font-size", Math.floor(parseFloat(getComputedStyle(T).fontSize) * W / w) + "px", "important"); } vis("#ptitle", f.o * f.to, (1 - f.to) * 26);
    put("#pstat", f.stats.map(([l, v]) => `<div><small>${l}</small><b>${v}</b></div>`).join("")); vis("#pstat", f.o);
    if (f.slider) put("#pctl", `<p><span>${f.slider.label}</span><b>${f.slider.value}</b></p><i><u style="width:${(f.slider.x * 100).toFixed(2)}%"></u><s style="left:${(f.slider.x * 100).toFixed(2)}%"></s></i>`);
    else if (f.pick) put("#pctl", `<p><span>${f.pick.label}</span></p><div class="seg">${f.pick.options.map((x, i) => `<em class="${i === f.pick.on ? "on" : ""}">${x}</em>`).join("")}</div>`);
    else put("#pctl", "");
    if (f.pop) { $("#ptitle").style.scale = f.pop; S.fig.style.setProperty("scale", f.push, "important"); }
    vis("#pctl", f.o); put("#pfoot", f.foot || ""); vis("#pfoot", f.o * (f.fo ?? 1)); vis(S.fig, f.o);
  };
})();
