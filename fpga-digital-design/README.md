# Digital design with FPGAs in ten problems

An interactive lesson on what happens to a digital design once it runs in real hardware. It takes ten problems from a textbook on programmable logic, from the memory cells inside an FPGA to the patterns that find a stuck wire. Guess what will happen, move a control, and watch the machine on the bench respond. The theory comes after, as the explanation.

<p>
<img src="preview-lookup-table.png" width="48%" alt="A row of eight memory cells with raised pins for stored ones, a gantry over the selected cell, and the truth table below">
<img src="preview-cic-filter.png" width="48%" alt="Six register dials of a digital filter, one of them stuck at its limit, and a plot of the output leaving the exact line">
</p>

## Use it

Download [fpga-digital-design.html](fpga-digital-design.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English. You need basic algebra, and you should know logic gates, flip-flops and simple state machines.

Each problem has a prediction, controls set to the book's values, the theory, a solution worked with your own numbers, a plot or table, and one more question.

## Problems

| Problem | Where in the book |
|---|---|
| Logic from memory cells | Figures 6.28 and 6.29, page 370, with section 1.6.3, page 28 |
| Counting down a fast clock | Section 8.4.4, pages 598 to 601, with setup time, page 287 |
| Reading a serial byte | Section 6.15.4, example 2, pages 432 to 438 |
| Do these chips agree on a 1? | Sections 2.13.3 and 2.13.4, pages 81 to 86, Table 2.3 |
| A track is a resistor | Section 3.2.2, pages 134 to 136 |
| How true is a DAC? | Section 8.2.2, pages 549 to 554, Tables 8.2, 8.3 and 8.5 |
| Weighing a voltage | Sections 8.3.2 to 8.3.4, pages 569 to 577, Table 8.9 |
| A speed controller in a chip | Section 10.3, pages 661 to 673 |
| A filter without multipliers | Section 10.4, pages 686 to 702 |
| Finding a stuck wire | Section 9.2.2, page 627, applied to the circuit of page 370 (added exercise) |

Chapter 4, on design languages, is not covered. Chapters 1, 2, 3, 5, 7 and 9 are covered only where a problem above uses them. That leaves out board manufacture, the z-transform, FIR and IIR filter design, memories, boundary scan and most of the VHDL syntax. Gates, Boolean algebra, Karnaugh maps and basic flip-flops are assumed.

Values that are not in the book are marked in the lesson. They are the delay per counter bit, the 0.5 A load, the 3.2 V converter input, the error multiplier and the filter's input average.

## Where the book's numbers disagree

- **Page 136** calls 17.5 µm copper 1 oz. Table 3.1 on page 134 gives 0.5 oz for 17.5 µm and 35 µm for 1 oz. The printed answer of 0.393 Ω is right for 17.5 µm. For 1 oz it would be 0.197 Ω.
- **Table 8.3** prints 4.35 V as the ideal output for code 7. Table 8.2 and the formula give 4.375 V.
- **Table 8.9** prints 2.8175 V for the fifth transition. Half-step spacing gives 2.8125 V.
- **Page 575** describes the ramp converter's comparator the other way round from Figure 8.26.
- **Page 438**, step 11, says the ready signal lasts four clocks. The code in Figure 6.85 gives two.
- **Figure 6.85** misses a second byte that follows directly after one stop bit, the format the book sets out on page 432.
- **Pages 698 to 702** prevent or saturate every integrator overflow. In a CIC filter, two's complement wrapping gives the exact output and saturating spoils it.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 22 or later. There is nothing to install. The browser test uses an installed Chrome or Chromium, or the one you name in `CHROME`.

```
cd project
npm run build
npm test
npm run test:browser
node tests/browser.mjs phone
```

| File | What it holds |
|---|---|
| `src/model.mjs` | Every formula, as plain functions, with page numbers |
| `src/config.mjs` | The controls, their ranges and the starting values |
| `src/strings.js` | All the wording, in one object, ready for other languages |
| `src/figures.js` | The drawn benches |
| `src/app.js`, `src/style.css` | The page, the controls and the plots |
| `kit/` | The anatomy drawing kit |
| `tests/` | `book-values.mjs` checks the formulas against the book. `browser.mjs` moves every control to both ends |

## Limits

The models use ideal parts unless a problem says otherwise, and each problem ends with its own limits. The drawings are not to scale. The lesson is for learning only. One problem times a pulse for a circuit on mains voltage, which can kill. The book asks for low-voltage and high-voltage circuits to be isolated from each other. Don't build a mains or motor circuit from this lesson.

## Credits

The problems come from *Digital Systems Design with FPGAs and CPLDs* by Ian Grout (Newnes, 2008), restated in new words. The book is not included. This is an unofficial study aid, not affiliated with or endorsed by the author or by Newnes, an imprint of [Elsevier](https://www.elsevier.com).

The drawings use the anatomy kit (`project/kit/`, MIT license).
