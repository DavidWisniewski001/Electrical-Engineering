# Power system analysis in ten problems

An interactive lesson on how electric power gets from the generator to the load, and what happens when something goes wrong. It takes ten worked examples from a standard textbook, from one three-phase circuit to four kinds of fault on a line. Guess what will happen, move a slider, and watch the machines, lines and meters on the drawn bench respond. The theory comes after, as the explanation.

<p>
<img src="preview-line.png" width="48%" alt="A transformer feeding a town over a three-conductor line on lattice masts, with a voltage column at each end, controls and a table of values">
<img src="preview-fault.png" width="48%" alt="Two generators and two transformers joined by a line, with one conductor arcing to earth, controls and a table of fault currents">
</p>

## Use it

Download [power-system-analysis.html](power-system-analysis.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English. You need basic algebra.

Each problem has a prediction, controls set to the book's values, the theory, a solution worked with your own numbers, plots and one more question. The last question in each problem was written for this lesson and is not from the book.

## Problems

| Problem | Where in the book |
|---|---|
| One phase stands for three | Examples 2-1 and 2-2, pages 68 to 75 |
| Adding loads | Example 2-3, pages 77 to 78 |
| Sharing a load | Example 6-2, pages 279 to 281 |
| What the wires themselves do | Example 9-1, pages 463 to 464 |
| Voltage along a line | Examples 9-2 and 9-3, pages 473 to 475 and 479 to 481 |
| The per-unit system | Example 10-2, pages 496 to 498 |
| Power flow in a network | Example 11-2, pages 521 to 526, with figure 11-1 and table 11-1 on page 515 |
| A short circuit at a generator | Example 12-1, pages 560 to 561 |
| Splitting an unbalanced load | Example 13-1, pages 596 to 597 |
| Four kinds of line fault | Example 13-6, pages 628 to 637 |

Page numbers are the printed ones.

Chapters 1, 3, 4, 5, 7 and 8 are not covered. They deal with the machines themselves. Inside the chapters used, the lesson leaves out synchronizing and the infinite bus (chapter 6), long lines (chapter 9), node equations in general (chapter 10), generator buses in a power flow (chapter 11), faults inside larger networks and short-circuit MVA (chapter 12), and fault impedance (chapter 13).

## Where the book's numbers disagree

The lesson explains each of these where it comes up.

- **Examples 2-1 and 2-2** multiply a current already rounded to three figures. The delta load is printed as 6571 W, 4928 var and 8213 VA. Unrounded, it is 6591 W, 4943 var and 8239 VA. The star load is printed as 2839 VA and comes to 2834 VA.
- **Example 2-3** prints a total of 7.00 kvar and an angle of 4.14°. Unrounded, they are 6.91 kvar and 4.09°.
- **Figure 6-14** marks generator 2's no-load frequency as 60 Hz. The text and the solution use 61 Hz.
- **Example 9-1** prints 0.225 Ω/km in part (d), where part (a) and the total use 0.0225. It also gives the admittance per kilometre in S/m.
- **Example 9-2** states a resistance of 0.09 Ω/km and solves with 0.12. The lesson uses 0.12. Powers in examples 9-2 and 9-3 are printed in kW and are MW. Page 473 prints the voltage limit as ≤ 0.95 where ≥ is meant.
- **Example 9-3** takes the no-load voltage of the medium line as equal to the sending voltage, for a regulation of 27.6 %. Its own equation (9-66) gives a higher no-load voltage, and the regulation is then 32.4 %. The sending current is printed as 366 A. That needs the load current rounded to 412 A first. Unrounded, it is 366.6 A.
- **Example 10-2** prints the resistance of transformer T₂ as 0.238 per unit. Its formula gives 0.0238. The motor formulas show 14.8 kV, but the answers use 13.8 kV.
- **Example 11-2** reprints its matrix on page 521 with 7.0558 for 7.0588 and 1.5661 for 1.5611. Its angles match in the last digit only when the matrix is rounded to four decimals. With exact values, the angle at bus 2 is −5.3542° instead of −5.3553°. The program calls itself Gauss-Seidel but waits for each pass to finish before it uses new values.
- **Example 12-1** shows X′ in the formula for the steady current, where the value is X<sub>S</sub>.
- **Example 13-6** prints 0.016 for 0.16 in one formula, and I<sub>A2</sub> = −I<sub>A2</sub> where I<sub>A2</sub> = −I<sub>A1</sub> is meant.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 22 or later. There is nothing to install. The browser test drives Chrome directly. Set `CHROME` to the path of your browser if it is not found.

```
cd project
node build.mjs
node tests/book-values.mjs
node tests/browser.mjs 1280 1 10
node tests/browser.mjs 375 1 10
```

| File | What it holds |
|---|---|
| `src/model.mjs` | Every formula, as plain functions, with the book's equation numbers, and the range of every control |
| `src/strings.js` | All the wording, in one object, ready for other languages |
| `src/figures.js` | The drawn benches and the plots |
| `src/app.js`, `src/style.css` | The page and the controls |
| `kit/` | The drawing kit and its licence |
| `tests/book-values.mjs` | Checks the formulas against the book's answers and sweeps every control |
| `tests/browser.mjs`, `tests/cdp.mjs` | Moves every control to both ends, presses every button and looks for errors, cut-off labels and overflow |

## Limits

The models are the book's own: balanced sources, steady sine waves, lines and machines as fixed impedances, and faults without arc resistance. The generator short circuit starts from no load. The benches are not to scale. Line thickness, needles, glow and voltage columns follow the values, and thickness and glow stop growing at a limit.

The lesson is for learning. Power equipment can kill, and a fault can destroy it. Closing a breaker between generators that are not matched can severely damage them, and a breaker that is too small for the fault current can fail when it opens. Leave real design, switching and protection settings to qualified people.

## Credits

The problems come from *Electric Machinery and Power System Fundamentals* by Stephen J. Chapman (McGraw-Hill, 2002), restated in new words. The book is not in this repository. This is an unofficial study aid, not affiliated with or endorsed by the author or the publisher.

The drawings use the anatomy kit (`project/kit/`, MIT license, copyright 2026 Ryan).
