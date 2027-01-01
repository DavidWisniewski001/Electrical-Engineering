# Rectifier diodes: choosing and protecting real parts

An interactive lesson on using rectifier diodes without breaking them. It takes ten problems from a semiconductor maker's handbook, from the heat a metal plate can carry to the voltage spike when a diode snaps off. Guess what will happen, move a slider, and watch the parts on the drawn bench change. The theory comes after, as the explanation.

<p>
<img src="preview-runaway.png" width="48%" alt="A Schottky diode on a small heat sink, with a lamp and red text showing that it is in thermal runaway">
<img src="preview-snubber.png" width="48%" alt="A diode with a resistor and capacitor across it, a dial for peak voltage, and the table of values">
</p>

**This lesson is for learning only.** Mains rectifiers and charged capacitors can kill, and a capacitor stays charged after the power is off. Have a qualified person check any real circuit before it is built or switched on.

## Use it

Download [rectifiers.html](rectifiers.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English. You need basic algebra, and you should already know what a diode, a bridge and a zener do.

Each problem has a prediction, controls set to the starting values, a comparison with those values, the theory, a solution worked with your own numbers, a plot and one more question.

## Problems

Page numbers are the printed ones.

| Problem | Where in the book |
|---|---|
| 1. Heat sink plate | Chapter 13, pages 213, 215, 217 and 218 |
| 2. Short bursts | Chapter 2, example 1, page 43, with figure 38(a), page 38 |
| 3. Thermal runaway | Chapter 2, figure 46, pages 45 and 46 |
| 4. Polyphase circuits | Chapter 6, page 102, and table 18, page 104 |
| 5. Capacitor and surge | Chapter 7, pages 126 and 127, with page 122 |
| 6. Narrow pulses and power factor | Chapter 7, table 20, page 121, with pages 82, 191 and 192 |
| 7. Voltage doubler | Chapter 8, pages 131 to 133 |
| 8. Fuse and diode | Chapter 9, pages 149 and 150, with pages 144 and 146 |
| 9. Reverse recovery | Chapter 10, pages 164 to 167 |
| 10. Spikes, snubbers and clamps | Chapter 10, pages 169 to 171, with pages 78, 159 and 184 |

Some starting values are added because the book gives only ratios or formulas. The lesson says so in each case: the 100 V, 30 A load in problem 4, the 500 W load in problem 6, the rise time, lifetime and frequency in problem 9, and the 600 V diode, the frequency and the zener in problem 10. Some of the closing questions are added too.

Not covered: diode physics (chapter 1), computer models (chapter 3), the basic single-phase circuits (chapter 5), most of the switching-supply circuits in chapter 11, reliability (chapter 12), board assembly and mounting (chapters 14 and 15), and the appendices.

## Where the book's numbers disagree

The lesson explains the ones that affect a problem where they come up.

- **Page 43** lists the third pulse as 70 W. The drawing and the calculation use 60 W.
- **Pages 38, 43 and 44:** the transient values in both examples fit figure 38(a) only if it is read at ten times the actual time. Read as its axis is printed, the peak rise is 26 °C, not 72 °C.
- **Page 45** swaps the labels P1 and P2 in figure 46 against the text, and one sentence has the thermal resistance where equation 2.12 has its inverse.
- **Page 104**, table 18, 12-pulse series circuit: form factor 2.46, peak ratio 6.30 and reverse voltage 1.05 can't be right. The model gives 1.73, 3.04 and 0.52.
- **Page 127** reads a peak ratio of 7 and a form factor of 2.1, which gives 77 VA. The curves were entered with twice the right resistance ratio. The model gives 8.0, 2.5 and 90 VA.
- **Page 133**, table 22, prints 255 V next to 205 mA into 1 kΩ. That should be 205 V.
- **Page 150** prints "27,0000" for 27,000.
- **Pages 166 and 167:** the square root in equation 10.5 is √2 too large against equation 10.3. At a lifetime of four times the rise time, figure 164 reads 20, the printed equation gives 17 and the corrected one 14.7. The text says the ratio settles a little over two, but the equation goes to 1.
- **Page 169** gives the lowest peak, 1.5 times the supply, for a resistor at its base value. The book's own figures and the model put it near 1.3 times that value.
- **Page 217** uses an alloy called 63S that is not in table 26. The lesson uses the 68S entry.

## Values read from graphs

These have no other source in the book. The reading error is an estimate.

| Value | Source | Reading error |
|---|---|---|
| Fin efficiency, 50 % and 80 % | Figure 206 | ±4 points (the lesson calculates it instead) |
| Transient thermal curve | Figure 38(a) | ±5 % |
| Heat made by the Schottky diode | Figure 46 | ±0.04 W from 20 to 94 °C, extended beyond that |
| Fuse I²t and let-through current | Figures 147 and 148 | ±5 %, so ±10 % or more on clearing time |
| Form factor of a 28° pulse | Figure 76 | ±5 % |
| Doubler ratios | Chapter 8 curves | ±5 to 10 % (the lesson calculates them instead) |

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 22 or later, and nothing to install.

```
cd project
node build.mjs
node tests/book-values.mjs
node tests/browser.mjs desktop 1
```

The browser test comes in parts 1 to 3, each for `desktop` or `phone`. It uses Chrome, or set `CHROME` to the path of your browser.

| File | What it holds |
|---|---|
| `src/model.mjs` | All the formulas, with no drawing code |
| `src/figures.js` | The drawings |
| `src/app.js` | Controls, plots and page logic |
| `src/strings.js` | Every word on the page, in one object, ready to translate |
| `src/style.css` | Styles |
| `tests/book-values.mjs` | Compares the model with the book and sweeps every control |
| `tests/browser.mjs`, `tests/cdp.mjs` | Uses every control in a real browser |
| `kit/` | The drawing kit |

## Limits

The models use ideal diodes unless a problem says otherwise. The plate model treats the rectangle as a disc of equal area. The recovery model assumes the diode snaps off cleanly. The snubber model leaves out the diode's own capacitance, and it assumes a diode breaks down 10 % above its rating, which is a guess and not a specification. Use the maker's data sheet for any real part.

## Credits

Based on *Rectifier Applications Handbook, Reference Manual and Design Guide*, HB214/D, Rev. 2, November 2001, ON Semiconductor. Technical editor: William D. Roehr. This is an unofficial lesson and is not connected with the publisher. It contains no pages or figures from the book.

The drawings use the anatomy kit, MIT licence, in `project/kit/LICENSE`.
