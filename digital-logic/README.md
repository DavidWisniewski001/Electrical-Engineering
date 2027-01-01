# Digital logic in ten problems

An interactive lesson on how digital circuits work, from adding binary numbers to designing a state machine. It takes ten problems from a standard textbook. Guess what will happen, move a control, and watch the parts on the drawn bench follow. The theory comes after, as the explanation.

<p>
<img src="preview-adder.png" width="48%" alt="A dial of 6-bit numbers with an arm that has crossed the overflow gate, next to the keys for A, B and the sum">
<img src="preview-detector.png" width="48%" alt="A tape reader above a board of three states, with the output lamp on for the pattern 101">
</p>

## Use it

Download [digital-logic.html](digital-logic.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English and follows the light or dark setting of your device. You need basic algebra and nothing else.

Each problem has a prediction, a bench with controls, the theory, a solution worked with your own values, the limits of the model and one more question. The keys on the benches can be clicked too.

## Problems

| Problem | Where in the book |
|---|---|
| Signed addition | Problem 1.7, page 24, with section 1.4 |
| Boolean equations | Problem 4.2, page 114, with sections 2.2, 2.4 and 4.1 |
| Karnaugh map | Problem 5.5, page 160, with sections 5.3 and 5.4 |
| Two or three levels | Problem 7.1, page 218, with sections 7.1 to 7.4 |
| Hazards | Problem 8.3, page 243, with sections 8.4 and 3.3 |
| Multiplexer and decoder | Problem 9.24, page 288, with sections 9.2 to 9.4 |
| Latch | Problem 11.3, page 359, with section 11.2 |
| Register and adder | Problem 12.1, page 402, with section 12.1 |
| Counter | Problems 12.7 and 12.8, page 403, with sections 12.4 and 12.5 |
| State machine | Worked example in section 14.1, pages 457 to 463 |

Some starting values are ours, because the book gives none: the flow of 25, the gate delay of 5 ns, the multiplexer inputs, and the register values 5 and 17. The sensor faults, the stuck decoder output and most of the closing questions are added too. The lesson marks the added faults and questions.

Units 6, 10, 13 and 15 to 20 are not covered. Neither are shift registers, programmable logic and VHDL.

## Where the book's numbers disagree

The lesson explains the first two where they come up.

- Page 735, answer 5.5(b): the second term is printed as C₁′X₁X₁′, which is always 0. It should be C₁′X₁X₂′. As printed, the circuit misses two of the eight 1's.
- Page 462, Table 14-4: the next state of 11 for X = 1 is printed as 01. Table 14-3 and Figure 14-6 on page 461 need 10. As printed, the output would never become 1.
- Page 462, text: the Moore output is said to be independent of Z. It should say independent of X.

Problem 9.24 has no printed answer. The lesson checks it against equation 9-1 on page 261 and the bus table on page 267. The solutions manual we had is for the 6th edition, so none of its answers were used.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 22 or later. There is nothing to install. The browser test uses a Chromium that Playwright has installed, or Chrome, or the browser at the path in `CHROME`.

```
cd project
node build.mjs
node tests/book-values.mjs
node tests/browser.mjs 1280 light
node tests/browser.mjs 390 dark
```

| File | What it holds |
|---|---|
| `src/model.mjs` | Every calculation, as plain functions |
| `src/strings.js` | All the wording, in one object, ready for other languages |
| `src/figures.js` | The drawn benches and the plots |
| `src/app.js`, `src/style.css` | The page and its controls |
| `kit/` | The drawing kit, with its licence |
| `tests/` | `book-values.mjs` checks the models against the book. `browser.mjs` moves every control to both ends. `cdp.mjs` drives the browser |

## Limits

The models use ideal gates that know only 0 and 1. Delays are fixed, and heat, load and supply voltage are left out. Each problem states its own limits. Never tie the outputs of ordinary gates together: the book warns that this can damage them. The lesson is for learning only.

## Credits

The problems come from *Fundamentals of Logic Design*, 7th edition, by Charles H. Roth, Jr. and Larry L. Kinney (Cengage Learning, 2014), restated in new words. The book is not in this repository. This is an unofficial study aid, not affiliated with or endorsed by the authors or the publisher.

The drawings use the anatomy kit (`project/kit/`, MIT license).
