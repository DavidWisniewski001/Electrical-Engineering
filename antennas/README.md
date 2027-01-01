# Antennas in ten problems

An interactive lesson on how antennas work, from the end of the cable to a beam you can steer. It takes ten problems from a standard textbook. Guess what will happen, move a slider, and watch the parts on a drawn test bench respond. The theory comes after, as the explanation.

<p>
<img src="preview-gain.png" width="48%" alt="A short antenna on a protractor with its two-lobed pattern, and three gauges showing power returned, lost as heat and radiated">
<img src="preview-array.png" width="48%" alt="Ten antennas in a row, each with a phase dial, and a narrow beam pointing to one side on a protractor">
</p>

## Use it

Download [antennas.html](antennas.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English. You need basic algebra and a calculator with a log key.

Each problem has a prediction, controls that start at the book's values, the theory, a solution worked with your own numbers, a plot and one more question. Values that are not from the book are marked "added".

## Problems

| Problem | Where in the book |
|---|---|
| Mismatch | Examples 2.1, 2.4 and 2.6, pages 34 to 40 |
| Stub matching | Example 2.9, pages 47 to 50, with Figure 4.11, page 125 |
| Far field | Question Q4.7, page 126, with Table 4.1, page 112, and section 7.4.1, pages 264 to 265 |
| Gain | Examples 4.1 to 4.3, pages 115 to 118 |
| Dish and link | Question Q5.13, page 212, with Equations 4.29, 5.78 and 5.79, pages 121 and 177 |
| Short wires | Example 5.1, pages 135 to 137, with sections 5.1.2 and 5.1.3, pages 137 to 143 |
| Balun | Section 5.4.2, pages 205 to 206, with Question Q5.7, page 212 |
| Horn | Example 5.5, pages 171 to 174 |
| Patch | Example 5.7, pages 189 to 191 |
| Phased array | Section 5.3.2.1 and Figure 5.45, pages 194 to 196 |

Not covered: chapter 1 (history, vectors, Maxwell's equations), most of chapter 3 (reflection and materials), chapter 6 (computer modelling) and chapter 8 (small, mobile, wideband, RFID and reconfigurable antennas). From chapter 5 it leaves out helices, Yagi–Uda, log-periodic, slot and lens antennas. From chapter 7 it uses the far-field distance and gain measurement only.

The book prints no answers to Q4.7, Q5.7 and Q5.13. Those models are checked against the book's equations by hand calculation.

## Where the book's numbers disagree

The lesson explains each of these where it comes up.

- **Example 2.9**, page 47, lists admittances of ±0.04 and reactances of ±217.9 that belong to the coil-and-capacitor design of Example 2.8. The stub design on page 49 needs 1.0 + j4.83.
- **Example 4.2** prints a gain of −1.24 dBi. 10 log 0.75 is −1.25.
- **Example 4.3** gives an EIRP of 0.2813 W (−5.5 dBW) and an ERP of −7.65 dBW. It counts the 50% efficiency twice. The model gives 0.5625 W (−2.50 dBW) and −4.65 dBW.
- **Example 5.1** prints a radiation resistance of 1.93 Ω. Its own equation gives 1.97 Ω, so the efficiency is 98.03%, not 97.97%. At 100 MHz the unrounded efficiency is 61.10%, not 60.99%.
- **Page 144** calls b in the loop reactance formula the diameter of the wire. The usual formula uses the radius.
- **Example 5.5**, page 172, prints one coefficient as 21402 and as 214020. The second is right. Page 173 checks its first guess with Equation 5.69, but that equation makes the two lengths equal for any width. The printed 162.73 mm comes from Equation 5.67.
- **Example 5.7** gives √(50 × 254) as 122.69 Ω. It is 112.7 Ω, so the matching track is 0.79 mm wide and not 0.615 mm. The inset is 14.32 mm and not 11.32 mm. The 50 Ω track is 4.346 mm wide, against 4.367 mm.
- **Section 5.3.2.1** gives a beam angle of 14.3° because it leaves out the arcsine. The angle is −14.5°.
- **Equation 7.21**, page 273, is printed without its square root. The same page defines efficiency as directivity over gain, which is upside down.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 22 or later. There is nothing to install. The browser test needs Chrome, or set `CHROME` to the path of a Chromium browser.

```
cd project
node build.mjs
node tests/book-values.mjs
node tests/browser.mjs desktop
node tests/browser.mjs phone
```

| File | What it holds |
|---|---|
| `src/model.mjs` | The equations. No drawing code. |
| `src/figures.js` | The drawn benches, behind one function, `drawFigure` |
| `src/plots.js` | The line plots |
| `src/strings.js` | All the words on the page, ready for another language |
| `src/app.js`, `src/style.css` | Controls, results and layout |
| `kit/` | The drawing kit, with its licence |
| `tests/book-values.mjs` | Compares the models with the printed answers and sweeps every control |
| `tests/browser.mjs`, `tests/cdp.mjs` | Moves every control in a real browser |

## Limits

This lesson is for learning. A transmitting antenna can burn, and the field in front of a high-gain one can injure. Masts and wires near power lines kill people, and so does lightning. Have a qualified person check real equipment before it is put up or switched on.

The models are the book's formulas, with their approximations. Each problem lists its own limits. Three parts are added and are not from the book: the gain error in the far-field problem, the satellite's power and distance, and the split of current in the balun problem.

## Credits

The problems come from Yi Huang and Kevin Boyle, *Antennas: From Theory to Practice*, Wiley, 2008, restated in new words. This is an unofficial companion, not affiliated with the authors or the publisher. The book is not in this repository.

The drawings use the anatomy kit. Its licence is in `project/kit/LICENSE`.
