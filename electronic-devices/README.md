# Diodes, op amps and transistors in ten circuits

An interactive lesson on basic electronics, from a thermistor to a transistor amplifier with feedback. It takes ten examples from a textbook on circuit simulation and works them as electronics. Guess what will happen, move a slider, and watch the parts on the drawn test board respond. The theory comes after, as the explanation.

<p>
<img src="preview-rectifier.png" width="48%" alt="A bridge rectifier on a test board, with sliders for the load and the capacitor and a table of results">
<img src="preview-feedback.png" width="48%" alt="A transistor amplifier with a feedback resistor on the same board, with its controls and results">
</p>

## Use it

Download [electronic-devices.html](electronic-devices.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English. You need basic algebra and Ohm's law. You do not need PSPICE or MATLAB.

Each problem has a prediction, controls set to the book's values, the theory, a solution worked with your own numbers, a plot against the book's printed table where there is one, and one more question.

## Problems

| Problem | Where in the book |
|---|---|
| Reading temperature with a thermistor | Example 3.4, pages 87 to 89 |
| A diode as it warms up | Example 6.2, pages 220 to 222 |
| Charging a battery through one diode | Example 6.3, pages 223 to 225 |
| Smoothing a bridge rectifier | Example 6.4, pages 226 to 230 |
| Holding 12 V with a zener diode | Example 6.7, pages 235 to 237 |
| An op amp that runs out of room | Example 7.1, pages 257 to 259 |
| Trading gain for bandwidth | Example 7.2, pages 260 to 262 |
| Steadying a MOSFET with a source resistor | Example 8.5, pages 314 to 316, with example 8.2, pages 303 to 305 |
| A bias point that ignores the transistor | Example 8.3, pages 308 to 310, with example 8.1, pages 298 to 301 |
| A transistor amplifier with feedback | Example 8.11, pages 332 to 334, with section 8.7 |

The closing questions were written for this lesson. One uses the values of problem 6.4 (page 249) and one the circuit of example 8.9 (page 326). The book prints no answer to the first. The explanation of the second is this lesson's.

Not covered: chapters 1, 2, 4 and 5, which teach PSPICE and MATLAB on basic circuits, and all of chapter 3 except the thermistor. Within chapters 6 to 8, the lesson leaves out the peak detector, limiters, slew rate, active filters, the common-source amplifier, the emitter follower, worst-case and temperature analysis of bias, and the two-stage feedback amplifier.

## Where the answers come from

All the book's answers here come from PSPICE runs. This is how the lesson's parts compare with the simulated ones.

| Problem | Part values in the lesson | Agreement |
|---|---|---|
| Diode | Same: saturation current 0.1 pA, 4 Ω in series, PSPICE's default temperature law | Table 6.2 within 0.1 mV |
| Battery charger | Same: 0.1 pA, 2 Ω | Differs, see below |
| Rectifier | Same diodes (0.01 pA, 1 Ω) and transformer ratio. The transformer's small leakage inductance is left out | Differs, see below |
| Zener | Same: 12 V at 5 µA, 9 Ω | Table 6.7 within 1 mV |
| Inverting op amp | Simpler. Gain 200,000 from a data sheet. The output stops 0.39 V short of the supply, set from the book's limit | Table 7.1 within 0.01 V |
| Op-amp bandwidth | Simpler, with two lags fitted to two rows of table 7.2 | Other rows within 0.03 dB to 40 MHz, 0.3 dB at 100 MHz |
| MOSFET | Same: threshold 2.24 V, 125 µA/V², 59 µm by 10 µm, λ = 0.005 per volt | Tables 8.3 and 8.6 within 0.03% |
| Transistor bias | Same: β = 100, 3.295 × 10⁻¹⁴ A, Early voltage 200 V | Collector currents and all six sensitivities within 0.03% |
| Feedback amplifier | Same transistor, with no capacitances, as in the book | All ten rows of table 8.12 within 0.04% |

## Where the book's numbers disagree

The lesson explains each of these where it comes up.

- **Example 3.4** prints 4.734 V at 300 K. The formula gives 4.776 V. The simulation listing rounds 1/298 to 0.00336. With that rounding the model matches the whole table.
- **Example 6.2**: equation 6.6 raises the saturation current by 7.2% per degree. That gives a fall of 0.5 mV per degree, not the 2.3 mV the book finds. Figure 6.2 also swaps R2 and R3 compared with the listing.
- **Example 6.3** gives a 63.27 mA peak, 8.670 mA average and 437.8 µC. The model gives 63.41 mA, 8.795 mA and 439.7 µC. The book samples every 0.5 ms. Rows 3 to 6 ms of table 6.3 are off the model's curve, by about 2% to 3% while the diode conducts, and at 6 ms the book has 2.06 mA where no current should flow.
- **Example 6.4** shows about 0.11 V rms of ripple at 10 kΩ. The model gives 0.036 V. In the book's own table 6.4 the output falls straight through a mains peak, so its run seems to have stepped over some refills.
- **Example 7.1** gives R1 as 2 kΩ in the text and 1 kΩ in the listing. The printed answers belong to 1 kΩ.
- **Example 7.2** reports 100 kHz and 1 MHz. Those are the nearest points of the sweep. The crossings are near 105 kHz and 915 kHz.
- **Example 8.1**: equation 8.1 corrects the current with the collector-emitter voltage. The printed table fits a correction with the collector-base voltage. The two differ by about 0.3%.
- **Example 8.2** names the transistor both M2N4351 and M2N4531.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 22 or later and there is nothing to install. The browser test needs a Chromium browser. Set `CHROME` to its path if it is not found.

```
cd project
node build.mjs
node tests/book-values.mjs
node tests/browser.mjs 1280
node tests/browser.mjs 390
```

| File | What it holds |
|---|---|
| `src/model.mjs` | Every formula, as plain functions, with the book's equation numbers |
| `src/strings.js` | All the wording, in one object, ready for other languages |
| `src/figures.js` | The drawn boards, behind one function |
| `src/app.js`, `style.css` | The page, the controls and the plots |
| `kit/` | The anatomy drawing kit and its license |
| `tests/` | `book-values.mjs` checks the formulas against the book and sweeps every control. `browser.mjs` moves every control to both ends and presses every button |

## Limits

These are models of a few textbook circuits. The transistor models have no capacitances, so the amplifier shows no upper frequency limit. Parts never burn out on screen, though the zener warns when it passes its 1 W rating (a data-sheet figure, not the book's). The drawings are not to scale.

The lesson is for learning only. Do not use it to build or repair equipment. Mains circuits can kill, capacitors stay charged after power is removed, and a battery charged without proper control can catch fire.

## Credits

The problems come from *PSPICE and MATLAB for Electronics: An Integrated Approach*, second edition, by J. O. Attia (CRC Press, 2010), restated in new words. The book is not in this repository. This is an unofficial study aid, not affiliated with or endorsed by the author or the publisher.

The drawings use the anatomy kit (`project/kit/`, MIT license).
