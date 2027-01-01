# Planning a telephone and data network in ten problems

An interactive lesson on how a telephone and data network is planned, from the wire to your house to the pattern of cells in a city. It takes ten problems from a standard textbook. Guess what will happen, move a slider, and watch the parts on the drawing respond. The theory comes after, as the explanation.

<p>
<img src="preview-microwave.png" width="48%" alt="Two radio towers over the bulge of the earth, with a fade margin scale and controls for distance, frequency, dish and power">
<img src="preview-cells.png" width="48%" alt="A field of hexagonal cells in which the cells that share channels stand taller, with a signal over interference scale">
</p>

## Use it

Download [telecommunications.html](telecommunications.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English. You need basic algebra. Decibels are explained in the first problem.

Each problem has a prediction, controls set to the book's values, the theory, a solution worked with your own numbers, a graph and one more question. Where the book gives no starting value, one was added and the problem says so.

## Problems

| Problem | Where in the book |
|---|---|
| Levels | Section 3.4, page 51, with sections C.6 and C.10, pages 625 and 634 |
| Subscriber loop | Sections 5.4.2 to 5.4.4, pages 94 to 99. The last question is the example on page 100 |
| Trunks | Section 4.2, pages 57 to 66, with table 4.1 on page 62 |
| Frames (T1 and E1) | Sections 6.2.1 to 6.2.3, pages 109 to 117, and section 6.8, pages 122 to 125 |
| Clock slips | Section 6.12, pages 138 to 144 |
| Echo | Section 8.5, pages 187 to 193 |
| Radio hop | Section 9.2, pages 201 to 213, with exercises 9, 10 and 12 on page 247 |
| Fiber | Section 9.4, pages 237 to 244 |
| Voice in packets | Section 15.4, pages 390 to 394, with table 14.2 on page 376 |
| Cells | Section 18.7, pages 476 to 478, with section 18.2, page 460 |

The radio link joins three separate exercises with a bit rate from page 210. The exercises have no printed answers.

Chapters 1, 2, 7, 10 to 13, 16, 17 and 19 to 21 are not covered. Chapter 14 is used only for its delay table. Satellite links (section 9.3) are left out, and so are appendices A, B and D.

**Added, not from the book:** the Erlang B formula behind table 4.1, the correction of the echo curve for other return losses, the pulse-spread limit on fiber, the link between pattern size and reuse distance, and the two interferers for three sectors. The lesson says so where each is used.

## Where the book's numbers disagree

The lesson explains most of these where they come up.

- **Page 57** prints 593.5 call-minutes for 237 calls of 2.5 minutes. It is 592.5. Page 58 turns 345 calls into 354 partway through.
- **Page 62**, table 4.1, gives 22.03 erlangs for 37 trunks at 0.001. The formula gives 22.08.
- **Page 65** counts 41.54 erlangs as carried by 47 trunks at 5% lost. That is what is offered. 39.46 are carried.
- **Page 66** gives 120 trunks for 100 erlangs at 1% lost. The formula gives 117.
- **Page 95** prints the diameter of 28 gauge wire as 0.032 mm. It is 0.32 mm. The book also says current is usually what limits a loop, but with its tables loss comes first on unloaded wire from 26 to 19 gauge.
- **Pages 98 to 100** give a load coil 15 Ω, 9 Ω, and about 7 Ω by implication in table 5.4.
- **Page 142** gives one slip in 70 days for clocks good to 1 part in 100 billion. This needs both clocks off in opposite directions, which gives 72 days. With one clock off it is 145 days.
- **Page 192** cites figure 8.20 for the curve in figure 8.19, and converts 578 miles to 925 km. It is 930 km.
- **Page 202** gives obstacle D a clearance of 25.2 ft and obstacle B an earth curvature of 91.7 ft. The book's formulas give 26.3 ft and 92.6 ft.
- **Pages 243 and 244** use a receiver figure for 1.3 µm with fiber loss and an amplifier for 1550 nm. At 1.3 µm throughout, the link reaches 54 km. The text says 160 km between repeaters and the table 161 km. The model gives 161.
- **Page 376**, table 14.2, prints 16.6 ms of radio delay for 2000 km. The other rows point to 6.6 ms.
- **Page 390**, table 15.1, leaves the 8 link-layer bytes out of its rates. Page 393 then sends the headers at 64 kb/s, on a line too slow for the 102.4 kb/s stream.
- **Page 477** allows cell patterns of 3, 4, 7, 9, 12 "and multiples". The rule is i² + ij + j², so 13 works and 6, 8 and 14 don't. The same page converts 87.3 ft to 26.9 m. It is 26.6 m.
- **Page 632** gives a return loss of 7.36 dB for 600 Ω against 450 Ω. The model gives 16.9 dB.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 22 or later, and there is nothing to install. The browser test uses Chrome. Set `CHROME` to its path if it isn't found.

```
cd project
npm run build
npm test
npm run test:browser
```

| File | What it holds |
|---|---|
| `src/model.mjs` | Every formula, as plain functions, with the book's equation numbers |
| `src/controls.mjs` | The range and starting value of each control |
| `src/strings.js` | All the wording, in one object, ready for other languages |
| `src/figures.js` | The drawings |
| `src/app.js`, `style.css` | The page, the controls and the graphs |
| `kit/` | The anatomy drawing kit and its license |
| `tests/` | `book-values.mjs` checks the formulas against the book and sweeps every input. `browser.mjs` moves every control to both ends. `look.mjs` takes screenshots |

## Limits

The models leave out temperature, bridged taps, rain, fiber nonlinearity, bursty traffic and terrain between cells. The echo curve and the signal needed for each modulation were read from printed graphs, to about 0.3 dB. The book is from 2005, and some of its limits have changed since.

The lesson is for learning only. Telephone lines carry battery and ringing voltage, fiber lasers can injure eyes without being visible, and work on towers and near microwave dishes is dangerous. Leave real equipment to trained people.

## Credits

The problems come from *Fundamentals of Telecommunications*, second edition, by Roger L. Freeman (John Wiley & Sons, 2005), restated in new words. The book is not in this repository. This is an unofficial study aid, not affiliated with or endorsed by the author or the publisher.

The drawings use the anatomy kit (`project/kit/`, MIT license).
