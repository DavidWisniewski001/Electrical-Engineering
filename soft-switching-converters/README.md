# Soft switching in eight problems

An interactive lesson on soft-switching full-bridge converters. It works one problem from each of the 8 chapters of a standard textbook, all on the same drawn converter board. Guess what will happen, move a slider, and step through a switching cycle to see which parts carry the current and which switches turn on hard. The theory comes after, as the explanation. It comes in English, Spanish, Portuguese and Tagalog.

<p>
<img src="preview-hard-switching.png" width="48%" alt="The converter board at light load, with switch Q2 red because it turned on with voltage still across it">
<img src="preview-ringing.png" width="48%" alt="The converter board without clamping diodes, where the output diode voltage overshoots">
</p>

## Use it

Download [soft-switching-converters.html](soft-switching-converters.html) and open it in a browser. It is one file and works offline, on a phone too. The language menu is at the top right. You need basic algebra and Ohm's law.

Each problem has a prediction, controls set to the book's values, a play button that runs one switching cycle, the theory, a solution worked with your own numbers, and one more question. Your language is saved in that browser only.

## Problems

| No. | Problem | Where in the book |
|---|---|---|
| 1 | Turn 210 V into 54 V, and compare five converters | Table 1.1, page 13, with numbers from eq. 3.49, page 59 |
| 2 | The nine switch-timing patterns | Figure 2.4, pages 33 to 43 |
| 3 | Size the resonant inductor | Design example, section 3.6, page 59 |
| 4 | Soft switching with almost no load | Design example, section 4.5.3, page 80 |
| 5 | Bring the current to zero before switching | Design example, section 5.4, page 115 |
| 6 | Ringing at the output diode, and how to clamp it | Section 6.2, page 122, with the prototype on page 143 |
| 7 | Clear the clamp current | Section 7.5, page 173, with the prototype on page 175 |
| 8 | The current-doubler rectifier | Design, section 8.3, page 188 |

## Where the book disagrees with itself

- **Section 4.5.3** says it uses a 910 µH auxiliary inductor. Its answers (4.808 mH, 1.475 nF, 0.055 A) only come out with 1 mH.
- **Eq. 4.19** as printed contains the load current. The book's own times follow from a version without it, which the lesson uses.
- **Figure 8.5** is read as a 1.9 µF limit for the blocking capacitor at 200 V. Eq. 8.37 with the stated leakage gives 2.26 µF. The chosen 1.5 µF is safe either way.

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
| `src/model.js` | Every formula, as plain functions, with the book's equation numbers |
| `src/strings.js` | All the English wording |
| `lang/` | Spanish, Portuguese and Tagalog, in the same shape as the English |
| `src/board.js`, `theme.css` | The drawn converter board |
| `src/app.js`, `page.css` | The page, the controls and the plots |
| `tests/` | `book-values.mjs` checks the formulas against the book. `languages.mjs` checks that every language has the same text, numbers and answers. `browser.py` moves every control in every language at two screen sizes |

## Limits

The switches and diodes are ideal apart from their capacitance, and the output ripple is left out where the book leaves it out. The book gives no output-diode capacitance for problems 6 and 7, so 2 nF and 300 pF are assumptions, and so is the damping in problem 6. The heat estimates in problems 3 and 4 are added for the lesson. Don't use it to size or build real equipment. These converters run from 200 to 645 V DC, and capacitors keep their charge after power is off.

The translations have not been reviewed by a native-speaking engineer. Decimal points are used in every language.

## Sources and third-party parts

Problem and page numbers follow Xinbo Ruan, *Soft-Switching PWM Full-Bridge Converters: Topologies, Control, and Design* (Wiley, 2014). The wording, drawings and solutions here are new, and the book is not included.

The drawing kit in `project/kit` is under the MIT license, in the `LICENSE` file of that folder. The Archivo font in `project/fonts` is under the SIL Open Font License, in `Archivo-OFL.txt`.

## Get the book

This lesson is an unofficial study aid. It isn't affiliated with or endorsed by the author or publishers, and it doesn't replace the book. Please buy from the original publisher:

- X. Ruan, *Soft-Switching PWM Full-Bridge Converters: Topologies, Control, and Design* (Wiley, 2014, ISBN 978-1-118-70220-8): [Wiley](https://doi.org/10.1002/9781118702215)
