# High voltage engineering in ten problems

An interactive lesson on how very high voltages are made, measured, shaped and held back. It takes ten problems from a standard textbook, from a stack of rectifiers to a surge arrester on a 420 kV line. Guess what will happen, move a slider, and watch the parts on the drawn test bench respond. The theory comes after, as the explanation.

**For learning only.** High voltage kills. The lesson shows how the equipment behaves. It does not tell you how to build or run it.

<p>
<img src="preview-surge-arrester.png" width="48%" alt="A line tower, a silicon carbide arrester and a transformer, with the voltage left on the line above the insulation level">
<img src="preview-partial-discharge.png" width="48%" alt="A block of insulation with a void that discharges, a coupling capacitor and a detector showing a saw-tooth voltage">
</p>

## Use it

Download [high-voltage-engineering.html](high-voltage-engineering.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English. You need basic algebra.

Each problem has a prediction, controls, a drawing with numbered parts, a table that compares the present state with the start values, a plot, the theory, a solution worked with your own numbers and one more question.

## Problems

| Problem | Where in the book | Start values |
|---|---|---|
| 1. Cascade rectifier | Section 2.1.1, pages 14 to 19 | Example on page 19 |
| 2. Series resonant test set | Section 2.2.2, pages 40 to 47 | Test set on page 47 |
| 3. Lightning impulse generator | Section 2.3.1, pages 48 to 59 | Capacitors added, resistors from the book's formulas |
| 4. Peak voltmeter | Section 3.5.2, pages 113 to 115 | Example on page 115, test voltage added |
| 5. Coaxial busbar in gas | Section 4.2.2, pages 210 to 214, with section 5.10, page 346 | Pipe from figure 4.6, voltage added |
| 6. Paschen's law | Section 5.6, pages 333 to 339, with table 5.10, page 332 | Gas constants from page 337, voltage added |
| 7. Void in solid insulation | Section 6.1.6, pages 381 to 384, and section 7.3.1, pages 423 to 427 | Added |
| 8. Particles in oil | Section 6.2.2, pages 387 to 390 | Added, within the range of figure 6.15 |
| 9. Schering bridge | Section 7.2.1, pages 412 to 415 | Sample added, fixed resistor from the book |
| 10. Surge arrester and insulation level | Sections 8.6 and 8.7, pages 492 to 502, with eqn 8.14, page 482 | Levels from table 8.3, arrester voltage added |

## What is not covered

The book has nine chapters. Chapter 1, an introduction, and chapter 9, on outdoor insulators and pollution, are not covered. The other seven are covered in part. These sections are left out: electrostatic generators and test transformers in cascade (chapter 2); sphere gaps, voltage dividers for impulses and digital recorders (chapter 3); numerical field calculation (chapter 4); the detail of ionisation, streamers and corona (chapter 5); treeing and thermal breakdown (chapter 6); dielectric response in time and frequency (chapter 7); and the physics of lightning and switching surges (chapter 8).

## Where the book's numbers disagree

The lesson keeps the correct result and explains most of these where they come up.

- **Page 19** gets 10 as the best number of stages. Its eqn 2.12 gives 26.5 with the printed 7 µF, and 10 with 1 µF.
- **Page 337** gives constants for air that put the lowest breakdown voltage at 325 V, as printed, but at 0.89 torr cm. The measured table on the same page has 0.55 torr cm. At 1 cm and 760 torr the formula gives 35.8 kV. Table 5.10 has 31.6 kV measured.
- **Page 389** prints ¼kT in eqn 6.22. Eqn 6.23 and figure 6.15 need 2kT.
- **Page 390** gives a gas bubble in oil a weaker field than the oil, in eqn 6.24. Eqn 6.11 says the opposite. The usual result is 3ε/(2ε + 1) times the field in the oil.
- **Page 414** prints 1 + 1/(1 + tan²δ) in eqn 7.36. The circuit gives 1 + 1/tan²δ.
- **Page 494**, table 8.3, heads its middle column as a lightning level. The values are switching levels.
- **Page 213**, figure 4.6, has peaks up to 5 % away from the simple formula, because it uses a more exact strength for the gas.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 22 or later. There is nothing to install. The browser test needs Chrome or a Playwright Chromium; set `CHROME` to its path if it is not found.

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
| `src/figures.js`, `figure.css` | The drawings and their colours |
| `src/app.js`, `style.css` | The page, the controls and the plots |
| `kit/` | The anatomy drawing kit and its licence |
| `tests/` | `book-values.mjs` checks the formulas against the book and sweeps every control. `browser.mjs` moves every control in a real browser, driven by `cdp.mjs` |

## Limits

The models are the simple ones in the book: ideal parts, smooth electrodes and clean gas unless a problem says otherwise. Each problem lists what its model leaves out. Sizes in the drawings follow the values within limits and are not to scale between problems. The lesson is for learning. High voltage equipment can kill, and its capacitors can recharge after they have been shorted. Leave design and operation to qualified people.

## Credits

The problems come from *High Voltage Engineering: Fundamentals*, second edition, by E. Kuffel, W. S. Zaengl and J. Kuffel (Butterworth-Heinemann, Newnes, 2000), restated in new words. The book is not in this repository. This is an unofficial study aid, not affiliated with or endorsed by the authors or the publisher.

The drawings use the anatomy kit (`project/kit/`, MIT licence).
