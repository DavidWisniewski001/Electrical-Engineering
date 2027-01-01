# Electronic communication in ten problems

An interactive lesson that follows a voice from the microphone to the far end of a radio link, a cable or a glass fiber. It takes ten problems from a standard textbook, from decibels to the power budget of a fiber link. Guess what will happen, change one value, and see which parts of the drawn bench respond. The theory comes after, as the explanation.

<p>
<img src="preview-fm.png" width="48%" alt="A signal generator and a spectrum analyzer that shows the sidebands of an FM signal, with controls for deviation and modulating frequency">
<img src="preview-superhet.png" width="48%" alt="A superheterodyne receiver laid out in modules, with a long display that shows the wanted station, the oscillator and the image">
</p>

## Use it

Download [electronic-communications.html](electronic-communications.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English. You need basic algebra.

Each problem has a prediction, controls set to the book's values, the theory, a solution worked with your own numbers and one more question. Nine have a plot, and the cable problem has a Smith chart.

## Problems

| Problem | Where in the book |
|---|---|
| Decibels | Section 2-1: Fig. 2-7, page 36, and the microphone on page 39 |
| Tuned circuit | Section 2-2: Fig. 2-18, pages 50 to 51 |
| AM and SSB | Examples 3-4 and 3-6, pages 107 to 108, with section 3-5 |
| FM bandwidth | Example 5-5, page 163, with Fig. 5-8, page 159 |
| Synthesizer | Examples 8-3 and 8-4, page 251, with pages 249 to 250 |
| Superheterodyne | Example 9-1, page 310, with pages 307 to 308 |
| Noise | Example 9-6, page 322, with page 318 |
| Multiplexing | Example 10-2, page 369, with the T-1 system on page 370 |
| Line and Smith chart | Smith chart Example 2, pages 498 to 499, with the cable of Example 1, pages 496 to 497 |
| Fiber link | Power budget example, page 761, with pages 759 to 760 |

The check questions use Examples 2-10 (page 39), 2-18 (page 50), 3-5 (page 107), 9-5 (page 321) and 13-5 (page 483), and figures from pages 160, 249, 308, 370 and 745.

These values are not from the book. The first two are labeled in the problem text and the rest beside the control or in the limit message:

- The microphone feeds the amplifier chain. The book uses the two separately.
- The tuned circuit resonates at 1000 kHz. The book gives only its reactances.
- The AM problem can switch to DSB and SSB.
- The synthesizer's oscillator tunes from 700 to 1100 MHz.
- The receiver has one to three tuned circuits with an adjustable Q.

Chapters 1, 4, 6, 7, 11, 12, 14 to 18 and 20 to 22 are not covered, apart from one sampling rule from chapter 7. That leaves out digital modulation, networks, antennas, microwaves, satellites and telephone systems. The other chapters are covered only as far as the ten problems go.

## Where the book's numbers disagree

The lesson explains each of these where it comes up.

- **Fig. 5-8, page 159** prints 0.31 for J8 and 0.20 for J10 at an index of 10. The values are 0.318 and 0.207.
- **Page 108** puts two thirds of AM power in the carrier. That is true only at 100 percent modulation.
- **Page 162** says Carson's rule keeps every sideband above 2 percent. In Example 5-5 it drops one of 5.7 percent. The page also says the rule always gives the smaller bandwidth. At an index of 0.25 it gives a larger one.
- **Example 8-3, page 251** names a 31/32 prescaler and calculates with 32. The printed 918.3 MHz fits a 32/33 prescaler. A 31/32 gives 889.8 MHz.
- **Page 250** multiplies 13,300 by 3,000. The reference is 30,000 Hz, and the printed answer is right.
- **Example 9-6, page 322** takes the noise power as 4kTB. Page 318 gives kTB, a quarter of that.
- **Rounding.** Example 3-6 has 373.4 W in the sidebands (373.2 unrounded). Example 9-6 has an S/N of 9.18 (9.12) and a noise temperature of 261 K (263).
- **Page 370** prints 722 kbps for half a T-1 line. It is 772.
- **Smith chart examples, pages 496 to 499** are read off a chart by eye. For Example 2 the book has 93.6 − j29.4 Ω and the formula gives 90.6 − j32.8 Ω. For Example 1 it has 36.4 − j18.7 Ω and the formula gives 35.9 − j17.1 Ω.
- **Page 745** multiplies 3.75 dB/km by 15 for a 5 km cable and prints 56.25 dB. The loss is 18.75 dB. It also takes a kilometer as 3274 ft instead of 3281.
- **Fig. 19-23, page 744** leaves 14 percent of the power after 8 dB. It is 15.8 percent.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 22 or later. There is nothing to install. The browser test uses the Chromium that Playwright installs, or Chrome. Set `CHROME` to the path of another browser.

```
cd project
node build.mjs
node tests/book-values.mjs
node tests/browser.mjs desktop
node tests/browser.mjs phone
```

| File | What it holds |
|---|---|
| `src/model.mjs` | Every formula, as plain functions, with page numbers |
| `src/strings.js` | All the wording, in one object, ready for other languages |
| `src/figures.js`, `figure.css` | The drawn benches and the plots |
| `src/app.js`, `style.css` | The page and the controls |
| `kit/` | The anatomy drawing kit and its license |
| `tests/` | `book-values.mjs` checks the formulas against the book and sweeps every input. `browser.mjs` moves every control to both ends and presses every button |

## Limits

The parts are ideal unless a problem says otherwise. Cables have no loss, tuned circuits have one fixed resistance and amplifiers never overload. One steady tone stands in for speech. The noise on the oscilloscope is simulated.

The lesson is for learning only. Transmitters, tuned circuits and antennas can carry voltages that burn or kill, and fiber light can damage an eye without being seen. Do not build or open real equipment from what you read here.

## Credits

The problems come from *Principles of Electronic Communication Systems*, fourth edition, by Louis E. Frenzel Jr. (McGraw-Hill Education, 2016, ISBN 978-0-07-337385-0), restated in new words. The book is not in this repository. This is an unofficial study aid, not affiliated with or endorsed by the author or the publisher.

The drawings use the anatomy kit (`project/kit/`, MIT license).
