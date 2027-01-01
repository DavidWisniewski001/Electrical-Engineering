# Active filters you can turn

An interactive lesson on analog filters in fifteen problems. Chapter 3 decides what filter you need, on a drawn limit gauge. Chapter 5 builds it, on a drawn circuit board with a scope. Guess what will happen, move a slider, and see which parts change. The theory comes after, as the explanation. It is in English.

<p>
<img src="preview-limit-gauge.png" width="48%" alt="A frame of wires with one bead per frequency. The beads follow an elliptic filter's response and stay out of two red zones">
<img src="preview-oscillating.png" width="48%" alt="A filter board with its gain set too high. The warning lamp is lit and the scope shows a steady oscillation">
</p>

## Use it

Download [active-filters.html](active-filters.html) and open it in a browser. It is one file and works offline, on a phone too. You need basic algebra.

Each problem has a prediction, controls set to the book's values, a solution worked with your own numbers, and one more question.

## Problems

| Problem | What it teaches | Where in the book |
|---|---|---|
| 3.1 | Design with easy numbers, then scale | Example 3.4, page 52, with Example 3.1, page 43 |
| 3.2 | How the specification sets the order | Examples 3.5 and 3.6, pages 56 and 59 |
| 3.3 | Trading ripple for a steeper cut | Example 3.7, page 64 |
| 3.4 | Four filter shapes compared | Example 3.8, page 67, and section 3.9.4 |
| 3.5 | Low-pass to high-pass by swapping frequencies | Example 3.9, page 70 |
| 3.6 | Low-pass to band-pass | Example 3.10, page 72 |
| 3.7 | Constant delay, so a pulse keeps its shape | Example 3.11, page 76 |
| 5.1 | Corner frequency and peak | Example 5.1, page 112 |
| 5.2 | Gain, feedback and oscillation | Example 5.2, page 112 |
| 5.3 | Unity-gain design | Example 5.3, page 113 |
| 5.4 | Low-pass to high-pass by swapping parts | Example 5.4, page 114 |
| 5.5 | One circuit with three filter outputs | Example 5.5, page 121 |
| 5.6 | Part drift and sensitivity | Example 5.6, page 125, and Table 5.9 |
| 5.7 | Op-amps that are too slow | Example 5.7, page 135 |
| 5.8 | Tuning with a bias current | Problem 5.33(b), page 157 |

The first number is the book's chapter. The second counts the problems in this lesson.

## Where the book's printed answers don't hold

The lesson uses the corrected values and explains each one.

- **Example 3.4** prints 1 pF. Its own steps give 1 µF.
- **Example 3.9** prints two constants as × 10³¹ that should be × 10²⁰.
- **Example 3.10** prints n = 4.703, which belongs to the stopband edge before the book moved it. With the moved edge it is 4.93. Both round up to 5.
- **Example 3.11** reads order 6 from a graph. Calculated, order 6 loses 1.58 dB against a limit of 1.5 dB. Order 7 meets it.
- **Example 5.2** prints 100 pF. It should be 1 µF, because Eq. 5.17 squares ωp where it should not.
- **Example 5.3** prints resistors that give Q = 5.55. For Q = 4 they are 4.07 kΩ and 246 kΩ.
- **Example 5.4** carries the 100 pF forward. The high-pass resistors should be 100 Ω, not 1 MΩ.
- **Example 5.5** swaps the names of the low-pass and high-pass outputs.
- **Example 5.7** prints Q = −1.088. Its own formula gives −10.16. The filter oscillates either way.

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
| `src/shapes.mjs` | Chapter 3 formulas: filter shapes, orders, poles and delay |
| `src/model.mjs` | Chapter 5 formulas: the circuits |
| `src/text-ch3.mjs`, `src/text.mjs` | All the English wording |
| `src/gauge.mjs`, `src/bench.mjs`, `src/figures.css` | The two drawn machines |
| `src/app.mjs`, `src/page.html` | The page, the controls and the plots |
| `tests/` | `book-values.mjs` checks the formulas against the book. `browser.py` moves every control to both ends at two screen sizes |

## Limits

Amplifiers are ideal except in problem 5.7, and outputs stop at ±13 V. The book gives no part values for problems 5.7 and 5.8, so those are ours. "3 dB" means half power, 3.0103 dB, as in the book. The lesson is for learning, not a design sign-off.

It doesn't cover duals and reversed networks (sections 3.3 to 3.6), band-reject filters, delay equalizers, the Fleischer–Tow circuit, or how the parts are made on a chip (section 5.10).

## Sources and third-party parts

Example, problem and page numbers follow R. Raut and M. N. S. Swamy, *Modern Analog Filter Analysis and Design: A Practical Approach* (Wiley-VCH, 2010). The wording, drawings and solutions here are new, and the book is not included.

The drawing kit in `project/kit` is under the MIT license, in the `LICENSE` file of that folder. The Inter and Libre Caslon Text fonts in `project/fonts` are under the SIL Open Font License, in the two `OFL.txt` files.

## Get the book

This lesson is an unofficial study aid. It isn't affiliated with or endorsed by the authors or publishers, and it doesn't replace the book. Please buy from the original publisher:

- R. Raut and M. N. S. Swamy, *Modern Analog Filter Analysis and Design: A Practical Approach* (Wiley-VCH, 2010, ISBN 978-3-527-40766-8): [Wiley-VCH](https://www.wiley-vch.de/en/areas-interest/engineering/modern-analog-filter-analysis-and-design-978-3-527-40766-8)
