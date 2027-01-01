# Photonic signal processing

An interactive lesson about optical circuits that work as filters: couplers, fibre loops, amplifiers, taps and rings. Its ten problems come from *Photonic Signal Processing*, second edition, by Le Nguyen Binh (CRC Press, 2019). It assumes basic algebra and introduces poles, zeros and the z-transform along the way.

| | |
|---|---|
| ![Two couplers, an amplifier and a loop of fibre on a bench, with sliders and results](preview-loop.png) | ![A pulse before the fibre, after it and after a 21-tap filter](preview-dispersion.png) |

## Use it

Open `photonic-signal-processing.html` in a browser. It is one file and works offline. Each problem asks for a prediction, then lets you change the circuit. The drawing, plots, results and worked steps follow. Sliders and plots also work with the arrow keys.

## Problems

| # | Problem | From the book | Kind |
|---|---|---|---|
| 1 | A coupler you can tune with heat | §2.2.1.1, Eq. 2.1, pp. 10–11; §3.2.3.1, Eqs. 3.25–3.27, p. 87; Table 3.10, p. 95 | Book table |
| 2 | One loop makes a pole | §5.2.1–5.2.3, Eqs. 5.17, 5.21, pp. 172–177; Figs. 5.3, 5.5 | Book example, graph values |
| 3 | Placing a pole and a zero on purpose | §2.7, Eqs. 2.22–2.37, pp. 25–30 | Book design 1 |
| 4 | Two loops that share a path | §5.2.4, Eqs. 5.51, 5.53, pp. 178–188; Tables 5.1, 5.2, p. 188 | Book tables |
| 5 | An integrator built from taps | §4.2, Tables 4.2–4.5, Eqs. 4.42, 4.79, pp. 125–141 | Book tables |
| 6 | A differentiator needs minus signs | §4.3, Table 4.8, Eqs. 4.83–4.97, pp. 144–152 | Book taps; pulse width and phase error are added |
| 7 | A ring that holds light back | §6.3, Eqs. 6.1–6.3, Fig. 6.5, pp. 249–255; §3.2.5.3, pp. 92–93 | Book graph and example |
| 8 | How many rings does a channel filter need? | §3.1.3, Eqs. 3.1–3.9, pp. 72–79 | Book design |
| 9 | Retuning a filter with heaters | §3.2, Eqs. 3.24–3.72, pp. 84–100; Tables 3.9, 3.10, pp. 94–96 | Book tables |
| 10 | Undoing 100 km of fibre | §5.3.2, Eqs. 5.104–5.116, Table 5.4, pp. 222–227; §5.2.6, pp. 211–213 | Book design, with a pulse from another section |

The book has no numbered exercises for these topics, so the problems use its designs, tables and graphs. The prediction and check questions are added, and none of them is a book problem.

Not covered: chapter 1, the systolic arrays in §4.1, gain flattening and the coherent double-ring circuit in chapter 5, fibre gratings and wavelets in chapter 6, pulse generators and solitons (chapter 7), two-dimensional processing (chapter 8), radio and terahertz waves (chapter 9), devices (chapter 10) and the OPTMASON program.

## Where the book's numbers disagree

The lesson keeps the result that follows from the formulas. Each item is also shown under its problem.

| Place | Printed | Calculated |
|---|---|---|
| Table 3.10, p. 95, bandpass width 0.2 | φ = 1.7790 | 1.7793, which the bandstop row also prints |
| p. 176, text | smallest at a pole, largest at a zero | the reverse, as in Fig. 5.3 |
| Eq. 2.35 | factor (1 − 2κ₁) squared | no square. The design's ratio of −0.99 needs this |
| Figs. 5.14–5.16, captions | passive circuit | the settings include gain |
| Table 4.3, p. 137, Simpson 3/8, last tap | 0.50 | 0.75 |
| Table 4.4, p. 141, both taps +5% | −0.5% | −5.0% |
| Table 4.4, one row | Δb₀ = −0.05 | +0.05 fits the printed error |
| Fig. 4.18a, p. 150 | first two curve labels | swapped. Peaks are 2 for order 1 and 4 for order 2 |
| Eq. 6.3, ring resonance spacing | c/(2n<sub>g</sub>L) | c/(n<sub>g</sub>L), as in the example on p. 93 |
| p. 255, loop for 100 GHz | about 3 mm | 1 mm at a group index of 3. Page 254 gives about 1000 µm too |
| p. 79, Chebyshev poles | radii 1.0012 and 1.0006, unstable | 0.9988 and 0.9994, their reciprocals |
| p. 226, 200 km with 21 taps | 17.4 GHz | 17.0 GHz from Eq. 5.116 |
| Table 5.4, tap weights | not symmetric; gain varies by 2.45 dB | symmetric apart from signs; about 1.0 dB |

Values read from graphs carry a reading error: 0.02 on the echo in Fig. 5.5, 0.05 on its pulse response, 0.3 on Fig. 4.18a, 0.2 round trips on the delay in Fig. 6.5 and 1 τ² on its dispersion.

## Change it

You need Node 22 or later. There is nothing to install.

```
cd project
node build.mjs                 # writes ../photonic-signal-processing.html
node tests/book-values.mjs     # models against the book, then sweeps of every input
node tests/browser.mjs desktop # every control in a real browser; also: phone
```

| File | What it holds |
|---|---|
| `project/src/model.mjs` | The equations, with no drawing or text |
| `project/src/figures.js` | All drawing, behind `FIG.draw(id, inputs, outputs)` |
| `project/src/app.js` | Controls, plots, results and quizzes |
| `project/src/strings.js` | Every word on the page, for translation |
| `project/src/style.css` | Layout and colours, light and dark |
| `project/build.mjs` | Joins the parts into one file |
| `project/tests/` | Book values, browser checks, screenshots |
| `project/kit/` | The Anatomy drawing kit and its licence |

## Limits

- The models are linear. They leave out amplifier noise, saturation, polarisation and temperature drift.
- An unstable circuit is reported as unstable. The lesson does not model what a real amplifier does next.
- Sizes in the drawings show change and are not to scale.
- With too few taps for the fibre, problem 10 shows a distorted pulse whose height should not be read as gain.
- This lesson is for learning only. Fibre lasers and optical amplifiers emit invisible infrared light that can injure an eye. No laser safety warning was found in the book, so this one is the lesson's own.

## Credits

- Book: Le Nguyen Binh, *Photonic Signal Processing*, second edition, [CRC Press](https://www.routledge.com/), 2019, ISBN 978-1-4987-6993-8. This is an unofficial study aid. The book is not included here.
- Drawings use the [Anatomy](https://github.com/wheresryan22/anatomy) kit by Ryan, MIT licence, in `project/kit/LICENSE`.
