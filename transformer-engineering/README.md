# Transformer design in ten problems

An interactive lesson on how a power transformer is designed, from the size of its core to the temperature of its hottest turn. Most problems use one rating from the book: 31.5 MVA, 132/33 kV, 50 Hz. Guess what will happen, move a slider, and watch the drawn machine respond. The theory comes after, as the explanation.

<p>
<img src="preview-windings.png" width="48%" alt="A strip-wound disk with its leakage field, sliders for strip thickness and count, and the losses">
<img src="preview-short-circuit.png" width="48%" alt="Windings seen from above during a fault, with the inner winding buckled between its supports">
</p>

## Use it

Open [transformer-engineering.html](transformer-engineering.html) in a browser. It is one file and works offline, on a phone too. It is in English. You need basic algebra, turns ratio and the equivalent circuit. The lesson does not teach those last two.

Each problem has a prediction, controls set to the starting values, a plot, the theory, a solution worked with your own numbers and one more question.

## Problems

| Problem | Where in the book |
|---|---|
| Core size | Example 1.1, pages 28–29, and section 2.4, page 46. Core data from Example 2.1, page 60 |
| Core loss (added) | Section 2.2, pages 42–43, and section 2.1.2, pages 40–41. The 21 kW is from Example 1.2, page 29 |
| Inrush | Example 2.1, pages 60–62 |
| Leakage reactance | Example 3.1, pages 94–96 |
| Winding losses | Section 4.6.1, pages 159–160, with sections 4.5.1 and 4.5.3, pages 144–151 |
| Stray loss | Section 5.7, page 198, with pages 143 and 173–177 |
| Short circuit | Section 6.2, pages 239–240, with sections 6.3.1 and 6.5.2, pages 242–254 |
| Lightning surge (added) | Sections 7.1 to 7.3, pages 277–293, on the dimensions of Example 3.1 |
| Oil gap (added) | Sections 8.4 and 8.5, pages 349–352, and equation 8.18, page 344 |
| Hot spot | Examples 9.1 and 9.2, pages 382–383, and section 9.5, pages 380–382 |

"Added" problems are ours, not the book's. They use its formulas and data, because it has no worked example there. The short-circuit problem also adds stress and support counts to the book's temperature example.

Chapters 10 to 12 and the appendices are not covered. Chapter 1 is mostly basic theory and is left out except for two examples. Also left out: finite element methods and zero-sequence reactance in chapter 3, tank and flitch plate losses in chapter 5, axial forces in chapter 6, and cooling equipment in chapter 9.

## Where the book's numbers disagree

- **Equation 4.116, page 159** prints 4.8×10⁻⁴. The book's own working uses 0.48×10⁻⁴. The printed value would make the circulating loss 10,000 times larger.
- **Example 2.1** gives current peaks of 869, 846, 825, 805 and 786 A. Without rounding along the way they are 870, 848, 827, 808 and 789 A. The line currents differ in the same way, by up to 0.4%.
- **Example 3.1** gives 15.12% reactance. Without rounding it is 15.11%. The book's finite element result is 15.0%.
- **Section 9.5** adds up a hot spot of about 98 °C. The sum is 98.7 °C.
- **Example 2.1** states 920 turns. Its core area and flux density give 918. Example 3.1 has 1000 turns for a transformer of the same rating, and 15% impedance where Example 1.2 has 10%. They are separate designs.
- **Table 8.3** pairs a 550 kV impulse level with a 230 kV test. The 0.44 factor of table 8.2 gives 242 kV.
- **Equation 8.18** gives 8.2 kV/mm for an 8 mm oil duct. Page 351 uses 8.4.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20.11 or later. There is nothing to install. The browser test uses a headless Chromium if it finds one, or Chrome installed in `C:/Program Files`. Or set `CHROME` to the path of your browser.

```
cd project
npm run build
npm test
npm run test:browser
```

| File | What it holds |
|---|---|
| `src/model.mjs` | Every formula, as plain functions, with the book's equation numbers |
| `src/inputs.mjs` | Each control's starting value, range and step |
| `src/strings.js` | The wording, in one object, ready for other languages |
| `src/figures.js` | The drawn machines and their labels |
| `src/app.js`, `src/style.css` | The page, the controls and the plots. Plot labels are in `PLOTS` in `app.js` |
| `tests/` | `book-values.mjs` checks the formulas against the book and sweeps every input. `browser.mjs` moves every control to both ends at desktop and phone width |

## Limits

Each problem states its own limits. Three matter most. The core loss figures use a steel curve we chose to match the book's 21 kW. The stainless plate leaves out heating at the hole edges. The winding stress assumes an even field and leaves out axial force.

The lesson is for learning. Power transformers carry voltages and fault energies that kill. A qualified engineer must check any real design.

## Credits

The problems come from *Transformer Engineering: Design and Practice* by S. V. Kulkarni and S. A. Khaparde (Marcel Dekker, 2004), restated in new words. The book is not included. This is an unofficial study aid, not affiliated with or endorsed by the authors or the publisher.

The drawings use the anatomy kit (`project/kit/`, MIT license). The typeface is Geist (`project/fonts/`, SIL Open Font License).
