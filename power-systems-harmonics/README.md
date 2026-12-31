# Power systems harmonics on 20 machines

An interactive lesson on harmonics in power systems. It covers Chapters 2 to 10 of a standard textbook with 20 problems, each built as a drawn machine you can adjust. Guess what will happen, move a slider, and see which parts change. The theory comes after, as the explanation. It is in English.

<p>
<img src="preview-neutral.png" width="48%" alt="A four-wire panel with balanced loads, where the neutral bar glows because it carries almost as much current as a phase">
<img src="preview-damped-filter.png" width="48%" alt="A damped harmonic filter whose resistor grid glows at almost twice its rated power">
</p>

## Use it

Download [power-systems-harmonics.html](power-systems-harmonics.html) and open it in a browser. It is one file and works offline, on a phone too. The chapters are in the bar at the top. You need basic algebra and a little trigonometry.

Each problem has a prediction, controls set to the book's values, a table that compares your values with the book's, the theory, a solution worked with your own numbers, and one more question.

## Problems

| Chapter | Problem | Where in the book |
|---|---|---|
| 2 Fundamentals | Build a rectangular current from sine waves | Examples 2.2 and 2.5, pages 10 and 18 |
| | Measure a drive's distortion | Example 2.7, page 22 |
| | Balanced loads, busy neutral | Section 2.4.2, pages 13 to 15. The numbers are added |
| | Read a harmonics analyser | Problem 2.6, page 42 |
| | Tune a coil against a capacitor | Examples 2.8 and 2.9, pages 28 and 30 |
| | Switch capacitors onto a 400 V bus | Examples 2.10 to 2.12, pages 31 to 34 |
| | Correct a plant's power factor | Example 2.13, page 36 |
| 3 Causes | Fire a rectifier later | Examples 3.1 to 3.4, pages 52 to 63 |
| | Cancel harmonics with more bridges | Section 3.9.4 and Table 3.5, pages 71 to 74 |
| 4 Effects | Switch in a capacitor and amplify | Examples 4.1 and 4.2, pages 87 to 89 |
| | Wind harmonics out of a generator | Examples 4.3 and 4.4, pages 96 to 98 |
| 5 Filters | Derate a transformer | Example 5.1, page 109 |
| | Turn a capacitor bank into a filter | Examples 5.2 to 5.4, pages 113 to 118 |
| | Catch many harmonics with one filter | Example 5.7, page 122 |
| 6 Limits | Check a drive against the limits | Example 6.1, pages 141 to 143 |
| 7 Motors | Look into a running motor | Examples 7.10 to 7.12, pages 162 to 164 |
| 8 Transformers | Send a harmonic through a transformer | Example 8.8, pages 170 and 203 |
| 9 Lines | Watch a long line resonate | Section 9.18.1, pages 260 to 263 |
| 10 Studies | Scan a system and filter it | Example 10.1, pages 278 to 281 |
| | Check that a filter survives | Examples 10.2, 10.4 and 10.5, pages 282 to 289 |

Chapter 1 is an introduction and has no problems. The large case studies in sections 10.8 to 10.12 are not included.

## Where the book needs a note

- **Example 10.2** prints a current THD of 36.823 %. Its own rms currents (131.1 A and 122.3 A) give 38.6 %, which the lesson uses.
- **Problem 2.6** does not say whether 227 V is a phase or a line voltage. The other readings only agree if it is line to line.
- **Chapter 6** quotes the 1992 edition of IEEE 519. That was replaced in 2014 and again in 2022.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20 or later. There is nothing to install for the build. The browser test needs Python with Playwright, and Chrome.

```
cd project
npm run build
npm test
npm run test:browser
```

| File | What it holds |
|---|---|
| `src/model.js`, `src/model2.js` | Every formula, as plain functions. The first file is Chapter 2, the second Chapters 3 to 10 |
| `src/strings.js`, `src/strings2.js` | All the wording, so a language can be added without touching the rest |
| `src/figures.js`, `src/figures2.js` | The drawn machines |
| `src/app.js`, `src/style.css` | The page, the controls and the plots |
| `tests/` | Two files check the formulas against the book's printed answers. `browser.py` moves every control at two screen sizes |

## Limits

The models are simplified, and each problem says how. Some numbers are added where the book gives none, such as the resistance behind an impedance plot or the drive in Chapter 10, and they are marked. Don't use the lesson to size or build real equipment. Capacitor banks hold a dangerous charge after they are switched off, and work on energised equipment needs qualified people and your site's own procedures.

## Sources and third-party parts

Problem and page numbers follow George J. Wakileh, *Power Systems Harmonics: Fundamentals, Analysis and Filter Design* (Springer, 2001). The wording, drawings and solutions here are new, and the book is not included.

The drawing kit in `project/kit` is under the MIT license, in the `LICENSE` file of that folder. The Geist font in `project/fonts` is under the SIL Open Font License, in `Geist-OFL.txt`.

## Get the book

This lesson is an unofficial study aid. It isn't affiliated with or endorsed by the author or publisher, and it doesn't replace the book. Please buy from the original publisher:

- G. J. Wakileh, *Power Systems Harmonics: Fundamentals, Analysis and Filter Design* (Springer, 2001, ISBN 978-3-540-42238-9): [Springer](https://doi.org/10.1007/978-3-662-04343-1)
