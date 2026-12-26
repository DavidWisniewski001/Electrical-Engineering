# Circuit analysis, live

An interactive circuit analysis lesson. Every circuit is solved as you change it: move a slider and the voltages, currents, graph and method all follow. It has 226 interactive problems in 20 chapters, with problems from every chapter of both textbooks, and comes in English, Spanish, Portuguese and Tagalog.

## See it

<p>
<a href="promo/facebook-reel-circuits-you-can-move.mp4"><img src="promo/preview-reel-circuits-you-can-move.gif" width="38%" alt="Moving preview: a resistor slides on a bench, a neutral opens, a relay coil kicks back and two arms spin"></a>
<a href="promo/facebook-video-ghost-voltage.mp4"><img src="promo/preview-video-ghost-voltage.gif" width="55%" alt="Moving preview: a meter reads 60 volts on a cut wire until a load is added"></a>
</p>

Full videos: [circuits you can move, 32 seconds](promo/facebook-reel-circuits-you-can-move.mp4) and [ghost voltage, 24 seconds](promo/facebook-video-ghost-voltage.mp4). Both have music.

<p>
<img src="promo/facebook-1-slide-a-resistor.png" width="48%" alt="A drawn bench with a supply, two sliding resistors and three meters">
<img src="promo/facebook-2-lost-neutral.png" width="48%" alt="With the neutral open, one load gets 48 volts and the other gets 192">
<img src="promo/facebook-3-coil-kicks-back.png" width="48%" alt="The voltage on a 24 volt relay coil drops to minus 50 volts at switch-off, then dies away">
<img src="promo/facebook-4-ghost-voltage.png" width="48%" alt="A meter reads 60 volts on a wire that is cut at both ends, beside a live wire">
<img src="promo/facebook-5-four-languages.png" width="48%" alt="The same lesson page in English, Spanish, Portuguese and Tagalog">
</p>

## Use it

Download [circuit-analysis.html](circuit-analysis.html) and open it in a browser. It is one file and works offline, apart from the Barlow and STIX Two Text fonts, which fall back to system fonts. The language menu is at the top right. Your score, language and circuit builder drawing are saved in that browser only.

- **Explore:** drag any value. The dashed curve keeps the starting numbers for comparison. Tap a part to read its voltage, current and power.
- **Test me:** hides the results so you can type your own. "New numbers" gives a fresh version.
- **Circuit builder:** draw your own circuit and solve it for DC, AC or switch-on.

## Chapters

| Chapters | What they cover | Problems from |
|---|---|---|
| 1 to 10 | Power, simple circuits, nodal and mesh analysis, op amps, L and C, phasors, RMS, natural and total response | All 91 end-of-chapter problems in Karris, 5 on sections Karris has no problems for, and 34 from Alexander and Sadiku |
| 11 to 19 | Second-order RLC, three-phase, transformers, frequency response and filters, Laplace transform, circuits in the s-domain, Fourier series, Fourier transform, two-ports | 85 from Alexander and Sadiku, numbered by their chapters |
| 20 | Control panel circuits: voltage drop, shared returns, 4–20 mA loops, RTD leads, contactor pull-in, coil spikes, precharge, power factor, fault current, lost neutral, parallel cables | 14 of our own |

Some problems show a section of a book with values of our own. Their number starts with §, and the text says so. Karris's appendices A to C are software tutorials and aren't covered.

Some of the printed answers don't hold up. Where this lesson disagrees with a book, a yellow note on that problem says what the book prints and why the lesson shows something else.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20 or later. The browser tests also need Python with Playwright, and Chrome.

```
cd project
npm install
npm run build
npm test
python tests/sliders.py 1 21
python tests/builder.py
python tests/languages.py
```

| File | What it holds |
|---|---|
| `data1.js` to `data6.js` | The problems. One line of text per circuit both draws it and solves it |
| `engine.js` | The circuit solver: DC, AC phasors and switching |
| `ui.js`, `app.js` | Drawings, graphs, pages and the circuit builder |
| `lang/` | Spanish, Portuguese and Tagalog, keyed by the English text |
| `extract.mjs` | Lists any text that is missing a translation |
| `figs.mjs` | The two drawn bench machines. Run `node figs.mjs` after changing them |
| `promo/` | Makes the videos and pictures in `../promo`. Needs ffmpeg, Chrome and the packages named at the top of `make.mjs`. `sound.mjs` adds the sound |
| `tests/` | `test.js` checks every problem against its reference answer. The Python files check the page in a browser |

## Limits

This is a teaching model with ideal parts. The control panel problems use typical values, not design data. Size real equipment from the applicable code, UL standard and manufacturer's data.

## Sources and third-party parts

Except where a problem says its values are ours, problem numbers and values follow S. T. Karris, *Circuit Analysis I with MATLAB Computing and Simulink/SimPowerSystems Modeling* (Orchard, 2009), and C. K. Alexander and M. N. O. Sadiku, *Fundamentals of Electric Circuits*, 6th ed. (McGraw-Hill). The wording, drawings and methods here are new, and neither book is included.

The drawing kit in `project/kit` is under the MIT license, in the `LICENSE` file of that folder.

## Get the books

This lesson is an unofficial study aid. It isn't affiliated with or endorsed by the authors or publishers, and it doesn't replace the books. Please buy from the original publisher:

- S. T. Karris, *Circuit Analysis I with MATLAB Computing and Simulink/SimPowerSystems Modeling* (Orchard Publications, 2009, ISBN 978-1-934404-17-1). No publisher sales page was found.
- C. K. Alexander and M. N. O. Sadiku, *Fundamentals of Electric Circuits* (McGraw Hill): [McGraw Hill](https://www.mheducation.com/highered/product/fundamentals-of-electric-circuits-alexander.html)
