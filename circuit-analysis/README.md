# Circuit analysis, live

An interactive circuit analysis lesson. Every circuit is solved as you change it: move a slider and the voltages, currents, graph and method all follow. It has 153 interactive problems in 17 chapters, and comes in English, Spanish, Portuguese and Tagalog.

## Use it

Download [circuit-analysis.html](circuit-analysis.html) and open it in a browser. It is one file and works offline, apart from the Barlow and STIX Two Text fonts, which fall back to system fonts. The language menu is at the top right. Your score, language and circuit builder drawing are saved in that browser only.

- **Explore:** drag any value. The dashed curve keeps the starting numbers for comparison. Tap a part to read its voltage, current and power.
- **Test me:** hides the results so you can type your own. "New numbers" gives a fresh version.
- **Circuit builder:** draw your own circuit and solve it for DC, AC or switch-on.

## Chapters

| Chapters | What they cover | Problems from |
|---|---|---|
| 1 to 10 | Power, simple circuits, nodal and mesh analysis, op amps, L and C, phasors, RMS, natural and total response | All 91 end-of-chapter problems in Karris, plus 15 from Alexander and Sadiku |
| 11 to 16 | Second-order RLC, three-phase, transformers, frequency response, Fourier series, two-ports | 36 selected from Alexander and Sadiku |
| 17 | Control panel circuits: voltage drop, shared returns, 4–20 mA loops, RTD leads, contactor pull-in, coil spikes, precharge, power factor, fault current, lost neutral, parallel cables | 14 of our own |

Some of the printed answers don't hold up. Where this lesson disagrees with a book, a yellow note on that problem says what the book prints and why the lesson shows something else.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20 or later. The browser tests also need Python with Playwright, and Chrome.

```
cd project
npm install
npm run build
npm test
python tests/sliders.py 1 18
python tests/builder.py
python tests/languages.py
```

| File | What it holds |
|---|---|
| `data1.js` to `data5.js` | The problems. One line of text per circuit both draws it and solves it |
| `engine.js` | The circuit solver: DC, AC phasors and switching |
| `ui.js`, `app.js` | Drawings, graphs, pages and the circuit builder |
| `lang/` | Spanish, Portuguese and Tagalog, keyed by the English text |
| `extract.mjs` | Lists any text that is missing a translation |
| `figs.mjs` | The two drawn bench machines. Run `node figs.mjs` after changing them |
| `tests/` | `test.js` checks every problem against its reference answer. The Python files check the page in a browser |

## Limits

This is a teaching model with ideal parts. The control panel problems use typical values, not design data. Size real equipment from the applicable code, UL standard and manufacturer's data.

## Sources and third-party parts

Problem numbers and values follow S. T. Karris, *Circuit Analysis I with MATLAB Computing and Simulink/SimPowerSystems Modeling* (Orchard, 2009), and C. K. Alexander and M. N. O. Sadiku, *Fundamentals of Electric Circuits*, 6th ed. (McGraw-Hill). The wording, drawings and methods here are new, and neither book is included.

The drawing kit in `project/kit` is under the MIT license, in the `LICENSE` file of that folder.
