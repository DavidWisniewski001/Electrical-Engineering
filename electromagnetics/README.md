# Electromagnetics at the bench

An interactive electromagnetics lesson: 16 lessons, one for each drawn machine, covering all 14 chapters of a standard textbook. Each starts with a problem from the book and asks you to predict what will happen. Then you move a slider and see. It comes in English, Spanish, Portuguese and Tagalog.

<p>
<img src="preview-iron-core.png" width="48%" alt="A three-legged iron core with a coil and an air gap, beside its problem, a prediction and sliders">
<img src="preview-standing-wave.png" width="48%" alt="A slotted line with a sliding probe and a standing wave drawn above it">
</p>

<img src="preview-charge-pump.png" width="98%" alt="A glass pipe of oil with two mesh electrodes, charges moving between them and a standpipe showing the pressure">

## Use it

Download [electromagnetics.html](electromagnetics.html) and open it in a browser. It is one file and works offline. The language menu is at the top right. Your language, answers and finished tasks are saved in that browser only.

- **Predict first:** answer before you touch anything. The page tells you why you were right or wrong.
- **Sliders:** every setting has a knob on the machine that turns with it. You can also drag most machines, or drag on a graph.
- **What changed:** a line under the machine names the readings that went up, went down or held still. Small numbers beside each reading show the book's values.
- **The table:** shows what doubling each setting does to every reading.
- **Tasks and checks:** three tasks and one question per lesson. All 16 questions are also on one page.

## Lessons

| Chapter | Lesson | Machine | In the book |
|---|---|---|---|
| 1 | Adding vectors | Boat drifting on a river table | Example 1.3 |
| 2 | Three ways to say where | Crane on a turntable | Example 2.1 |
| 3 | Flux and divergence | Glass drum in a spreading flow | Example 3.7 |
| 4 | Sorting with a field | Ore separator with two charged plates | Example 4.3 |
| 5 | Charge on a belt | Van de Graaff generator | Example 5.2, Practice Exercise 5.2 |
| 6 | Pumping with charge | Oil pump with no moving parts | Example 6.1 |
| 7 | Field of a coil | Solenoid with a sliding probe | Example 7.4, Practice Exercise 7.4 |
| 8 | Magnetic circuit | Three-legged iron core with an air gap | Example 8.15 |
| 9 | Bar on rails | Sliding bar and a voltmeter | Example 9.1 |
| 10 | AC resistance | Cut end of a coaxial cable | Example 10.6 |
| 11 | Standing waves | Slotted line with a probe, and a Smith chart | Example 11.6 |
| 11 | Bouncing step | Switched line with a resistor at the end | Example 11.8 |
| 12 | Cavity resonator | Copper box with its lid off | Example 12.8 |
| 13 | Antenna array | Row of antennas on a protractor table | Example 13.6 |
| 13 | Radar | Dish, pulse and aircraft | Example 13.10 |
| 14 | Solving by averages | L-shaped pegboard | Example 14.3 |

The lessons work one or two examples for each chapter. They don't cover every section or replace the book's derivations.

## Where the numbers differ from the book

- **Example 12.8** lists five resonances and leaves out mode TE 012, which ties with TM 110 at 4.80 GHz. That makes 5.03 GHz the sixth resonance.
- **Example 10.6** rounds a step on the way and gets 0.5484 Ω at 100 MHz. Carried through, it is 0.554 Ω.
- **Example 11.6** reads 70 + j37.5 Ω off a Smith chart. Worked out, it is 69.5 + j36.8 Ω.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20 or later. The browser test also needs Playwright and Chrome.

```
cd project
npm run build
npm test
npm install
npm run test:browser
```

| File | What it holds |
|---|---|
| `physics.js` | Every formula, as plain functions in SI units |
| `rigs.js` | The machines |
| `labs.js` | The words, sliders, readings, graphs, tasks and questions of each lesson |
| `app.js`, `i18n.js`, `body.html`, `style.css` | The page |
| `lang/` | Spanish, Portuguese and Tagalog, keyed by the English text |
| `texts.mjs` | Lists any text that is missing a translation |
| `tests/` | `physics.mjs` checks the formulas against the book's answers and separate calculations. `languages.mjs` opens every lesson in every language |

## Limits

Each problem is idealized, and the note under the machine says how. Air drag, stray field at gaps, losses in fillings, and rain and clutter are left out. Iron saturation and air breakdown are not modeled, but a note appears when a setting goes past them. The dome radius in the generator lesson, and the electrode distance and oil constants in the pump lesson, were added here. Motion is slowed down and arrow lengths are compressed. Don't use it to size real equipment.

## Sources and third-party parts

Example and page numbers follow the sixth edition of Sadiku's book. The wording, drawings and solutions here are new, and the book is not included.

The drawing kit in `project/kit` is under the MIT license, in the `LICENSE` file of that folder. The IBM Plex Sans and STIX Two fonts are under the SIL Open Font License, in `project/fonts`.

## Get the book

This lesson is an unofficial study aid. It isn't affiliated with or endorsed by the authors or publishers, and it doesn't replace the book. Please buy from the original publisher. Page numbers in newer editions will differ.

- M. N. O. Sadiku, *Elements of Electromagnetics* (6th edition, Oxford University Press, 2015, ISBN 978-0-19-932138-4): [Oxford University Press, current 7th edition](https://global.oup.com/ukhe/product/elements-of-electromagnetics-9780190698621)
