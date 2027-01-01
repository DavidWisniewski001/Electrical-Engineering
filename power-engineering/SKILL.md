---
name: power-lesson-builder
description: Rebuilds, edits or extends David's interactive lesson "Power Engineering" (house path, substation equipment in pictures, AC and DC transmission, transformer connections, commercial customer, UL 891 main-tie-gen-tie-main board, three magnetics pages on transformers and inductors, and an electrical machines course with a test bench, practice and an exam). Use when the user asks to change that lesson, add a page, part, connection or waveform to it, export it as HTML, or make a similar electrical power lesson in the same style.
---

# Power lesson builder

The full source of the lesson is in `project/`. Change the source and rebuild. Never edit the built HTML by hand.

## Start

```bash
cp -r <this skill>/project ./lesson && cd lesson
node test.mjs && node build.mjs          # writes index.html, about 5 MB, one self-contained file
```

Needs Node 20 or later and nothing else. The source here is a snapshot. If the lesson also lives as an artifact, find it by its title and compare it with a fresh build before replacing it. If the live page is newer, tell the user, and carry its changes into the source first.

## What each file holds

| File | Holds |
|---|---|
| `model.js` | House path: voltages, line loss, house loads |
| `conn.js` | Transformer connections. Voltages are solved from the wiring |
| `cmodel.js` | Commercial customer: 500 kVA pad-mount and its loads |
| `swmodel.js` | Switchboard: breakers, interlock, automatic sequence, feeders |
| `parts.js`, `cparts.js` | Words, key numbers, waveforms and moving drawing for each numbered part |
| `scene.mjs`, `shop.mjs`, `bench.mjs`, `swbd.mjs` | The four isometric scenes and the pin positions |
| `iso.mjs`, `mats.mjs`, `kit/` | Drawing helpers, material colors, the Anatomy toolkit (MIT, keep its LICENSE) |
| `views.html` | HTML and styles of pages 2 to 4 |
| `yard.html`, `yard.js`, `img/` | The Substation page (`#yard`): its HTML, its data and behavior, and the pictures. `viewer()` is the picture with zooming pins, also used by the AC or DC page. `YARD` holds the ten items, `YPHOTO` the pins on the transformer picture, `YQUIZ` the questions |
| `hvmodel.js` | AC or DC page: the example DC link, converter waves and harmonics, skin effect, long-line voltage rise, cable charging, cost curves. `HV.OFF` holds the separate HVDC system on page 1 |
| `hvparts.js`, `hvscene.mjs`, `hvdc.html`, `hvdc.js` | The AC or DC page (`#hvdc`): eight parts, their scene, the HTML, and the behavior. `ACDC`, `CONVS`, `LINKPICS` and `CABLES` hold the notes on its four pictures, `HROWS` the comparison table, `HREAL` the real links (dated, with sources), `HQUIZ` the questions |
| `mviews.html`, `mag.css` | HTML and styles of pages 5 to 7: Magnetics, Magnetics design, High frequency |
| `mag.js` | The magnetics model `MG`: fields, cores, gaps, design rules, skin and proximity effect, core loss, capacitance, planar coils, variable inductors |
| `mparts1.js`, `mparts2.js`, `mparts3.js` | The 11, 13 and 15 numbered parts of those pages: words, sliders, graphs, drawing, formulas, worked example |
| `magA.mjs`, `magB.mjs`, `magC.mjs`, `magkit.mjs` | Their isometric benches, and the kit of cores, coils, boards and meters they are built from |
| `figs1.js`, `figs2.js`, `figs3.js` | The 39 live isometric figures of those pages, one per part, keyed by part id |
| `figkit.js`, `figcss.css` | What the figures are drawn with (meters, displays, scopes, cables, knobs), the figure card and its styles |
| `isoscript.mjs` | Packs the isometric kit and `magkit.mjs` into the page as `ISO`, so figures redraw in the browser |
| `emodel.js` | Page 8, Electrical machines: the model `M` of all eight machines |
| `ebench.js` | Its isometric test bench, `Bench`. One base, meter cabinet and dynamometer; the machine in the middle changes by chapter |
| `ecourse.js` | Its eight chapters, `COURSE`: lessons, experiments, practice problems, questions, notes on the book, links |
| `emlive.js` | Its simulators (`sims`), curves, quizzes, review schedule, exam and saved progress |
| `emviews.html`, `em.css` | Its shell, footer and styles, all scoped under `#v-machines` |
| `deeper.js` | The "magnetics inside" notes on the parts of pages 1 to 4, each with a link to a magnetics part |
| `refs.mjs` | The reference tables and design steps at the foot of pages 5 to 7 |
| `mlib.js`, `mlive.js` | Drawing helpers for circuits and cores. Graphs with their own axes, sliders, the math block |
| `live.js` | Behavior: viewer, graphs, page tabs |
| `padbox.js`, `padbox.html` | The residential pad-mounted transformer on the Transformers page (`#connections-padfront`, `#connections-padwiring`): its switch, fuse and tap model (`PM`), front panel, working wiring diagram, and notes on David’s two pictures. The scene’s box follows the front-panel picture |
| `build.mjs` | Page 1 HTML, shared styles, assembly |
| `test.mjs`, `magtest.mjs`, `emtest.mjs`, `clickall.json`, `tools/` | Checks. `magtest.mjs` and `emtest.mjs` hold the models to worked examples from the literature |

## Common changes

- **A number** (kVA, load, impedance, feeder size): change it in the model file only. Then search the parts files and `views.html` for the old value, because sentences quote some numbers.
- **A numbered part:** add an entry to `parts.js` or `cparts.js`, draw it in the scene and give it a `pin("id", [x, y, z])` with the same id. The numbering follows the order in the parts file. An entry needs `id, area, name, zoom, sum, how, nums, v, i, m`. Copy the nearest one.
- **A transformer connection:** add an entry to `CONN` in `conn.js`: each unit lists the bars its H1, H2, X1, X3 and optional X2 land on. The jumpers, diagram, voltages and waves follow from that. Add its textbook values to `want` in `test.mjs`.
- **A feeder or a source on the switchboard:** `FD` in `swmodel.js`, then its door in `swbd.mjs` and its position in `oneline()` in `live.js`.
- **A magnetics part:** add an entry to an `mparts` file and draw it in the matching scene with `pin("id", [x, y, z])`. It needs `id, name, zoom, sum, ctl, how, nums, g1, m, eq, ex`, and `g2` if there is a second graph. `ctl` holds sliders (`sl`) and buttons (`op`). Every function gets their values as `s`. `F()` turns `B_{max}^2` into subscripts and superscripts. In a graph, `at` is the marker and `set` lets the reader drag it.
- **A magnetics figure:** every part needs one, under its id in `FIGS`: `t` title, `h` hint, `x: [half width, half depth, top]`, `r(s, t)` readout and `b(o, s)`, which draws it. `s` holds the same slider values as the part, and numbers come from `MG`. Use `put` for still solids and `live` for anything that moves with time. Dragging changes the first slider, and clicking steps the first row of buttons. Raise `top` if something is cut off at the top. Keep the flat diagram (`m`) too. Then look at the figure at each end of every slider, because parts grow into each other there.
- **A deeper note on an older part:** add it to `DEEP` in `deeper.js` under `house`, `shop` or `conn`, with the part's id. Work every figure out from a model there.
- **Something in the machines course:** a chapter is one entry in `COURSE`. `kind` names its simulator in `sims`, `goals` are the experiments (`init` sets the bench, `ok` decides when it is solved), `calcs` make a new problem from `r(min, max, step)`, and the first answer in `quiz` is the right one. In text, `[[a|b]]` is a fraction, `_` a subscript and `^` a superscript. Write units as N⋅m with ⋅ (U+22C5), because the page font draws · as nothing. When you change an experiment, change its solution in `emtest.mjs`. Never renumber or reorder goals, calcs or questions: saved progress is stored by chapter id and position.
- **A pin or view on the Substation page:** positions are on a 2000 by 1125 grid laid over each picture, whatever its real size. `at` is the pin, `box` is center and width to move in on, `pic` is a second view cut from another picture, and `mech` borrows a moving drawing from `parts.js`. The pictures come from an image generator, so check what they show before teaching from it. Known faults: the “Reconnector” label, two arrows that miss their equipment, and the arc on the disconnect. The page says so.
- **A picture beside a part on page 1:** `YARDOF` in `yard.js` maps the part to an item on the Substation page. `ACOF` does the same for the AC or DC page. `YCROP` is the crop used when that item has no second view. Any new substation item goes in both places: a part in `parts.js` with its drawing in `scene.mjs`, and an entry in `YARD`.
- **A link between a part and a machine:** `more` at the end of `deeper.js` for a part on pages 1 to 4, `also` in `COURSE` for the way back.
- **New material goes on page 1 too.** David wants every addition to show on the clickable overview, not only behind its tab.
- **Put detail on the page that suits it.** Page 1 gets the numbered part, its picture and a link. Longer sections, picture notes and experiments go on the topic’s own page. If a separate lesson in the repository covers it better, link to that lesson instead of repeating it. Look in his other repositories too: house wiring past the service panel belongs to `home-wiring` in the Construction repository, and motor design to Electric-Motor-Design-Tools. An outside link in a part’s `more` must also be listed in `OUTSIDE` in `test.mjs`.
- **Page 1 shows three separate systems** and they never share wires: AC (`plant`, `corr`, `sub`, `hood`), the underground supply (`under`) and HVDC (`hvdc`). David asked for this so that it does not look as if AC and DC are always used together. Each has its own heading, its own button above the drawing, and its own run of parts in `parts.js`. The underground house has its own fuse, so it uses `calc(true)`.
- **A new page:** a `<div id="v-name" hidden>` in `views.html`, a tab in `build.mjs`, a scene file built on `iso.mjs`, and an entry in `VIEWS` in `live.js` with `start()` and `frame(now)`. Use `explorer({...})` when the page is a scene with numbered parts.

## Rules that keep the lesson right

1. **Model first.** Work out the numbers in a model file and test them against known values before drawing. A voltage or current on the page comes from the model, not from typing.
2. **Real wiring.** In a scene, a conductor starts and ends on a real terminal, runs clear of other parts and matches the one-line. Check who is grounded, where the neutral goes and which side is live when a breaker is open.
3. **No unsafe pictures.** Never show two unsynchronized sources joined, a generator without a transfer interlock, or a slash-rated breaker on a delta.
4. **Say what is an example.** Ratings and delays that were chosen, not given, are called example values in the page footer.
5. **Check standards facts** (UL 67, 845, 891, 1558, 508A, NEC) against a current source before adding or changing one. Do not quote section numbers from memory or copy text from a standard.
6. **Original drawings and words.** Use reference pictures, videos and books for ideas and content, not to copy. The magnetics pages follow the topics of Hurley and Wölfle, *Transformers and Inductors for Power Electronics* (Wiley, 2013), and credit it in the footer. Do not paste its text or figures. Three of its printed results don't follow from its own formulas (examples 2.4, 7.1 and 7.7), so the model uses the corrected values. The machines page follows J. F. Gieras, *Electrical Machines: Fundamentals of Electromechanical Energy Conversion*, on the same terms. Its machines keep the book’s 50 Hz and 60 Hz ratings, and the footer says so.
7. **Colors carry meaning.** Phase A red, B yellow, C blue, neutral white, L2 violet. DC positive pink, DC negative mint. Breakers: red closed, green open. On the machines page, violet is where flux leaves the rotor and teal where it enters. On the magnetics pages, copper is current, blue is field or flux, red is loss.
8. **Plain words.** Short sentences for a reader who isn't an engineer, and US spelling. Each part answers what it does, how it works and why it matters.
9. **Private data stays out.** Real job names, customers and one-lines go in only when the user asks, and the user is told the page would show them.

## Check before delivering

```bash
node test.mjs && node build.mjs
node tools/drive.mjs index.html --actions clickall.json --width 1280 --height 900   # "console: clean"
node tools/drive.mjs index.html --actions clickall.json --width 390 --height 844    # page width equals window width
```

`tools/drive.mjs` needs Chrome or Chromium. It also takes pictures: `["shot","a.png","body",1,[0,0,1280,1000]]`. `test.mjs` also draws every magnetics figure at the ends of its sliders. Open one part directly with a link such as `#highfreq-skin`, or a chapter with `#machines-induction`. Look at every page that changed, on desktop and phone, zoomed in on the new parts. Look for wires that end in the air, wires drawn through equipment, overlapping labels and text that runs out of its box.

## Deliver

- **HTML file:** `node build.mjs "Power Engineering.html"`. It works offline, apart from the Overpass font, which falls back to a system font.
- **Artifact:** it declares `db` and `user`, so progress in the machines course is saved to the reader’s account. In the plain HTML file it is saved in the browser. Keep both declared. Update the existing one with its current version rather than making a second one. If it is shared, say so before replacing it.
- Tell the user what changed, which values are examples and what they should verify.
