# Power electronics, one bench at a time

An interactive lesson on power electronics that follows all 23 chapters of a standard textbook. Every problem is drawn on a bench. Guess what will happen, then grab a part, drag it, and watch the currents, heat, meters and scope respond. The theory comes after, as the explanation.

<p><img src="preview-start.png" width="98%" alt="The opening page: a running buck-boost converter on a drawn board, with sliders for duty cycle, input voltage and load"></p>

<p>
<img src="preview-buck-boost.png" width="48%" alt="A buck-boost converter on a circuit board with a scope and two meters, beside sliders for duty cycle, voltage, load and parts">
<img src="preview-neutral.png" width="48%" alt="A three-phase panel feeding three computer power supplies, with a neutral bar that glows red">
</p>

<p><img src="preview-live-lab.png" width="98%" alt="The live lab: a buck converter whose controller is set too high, with the output voltage and inductor current oscillating on a scope"></p>

<p>
<a href="promo/facebook-reel-turn-a-voltage-upside-down.mp4"><img src="promo/preview-reel-turn-a-voltage-upside-down.gif" width="38%" alt="Moving preview: a converter turns 30 volts into minus 90, a hot transistor cools when it switches, and uneven pulses settle"></a>
<a href="promo/facebook-video-the-hot-neutral.mp4"><img src="promo/preview-video-the-hot-neutral.gif" width="55%" alt="Moving preview: the neutral bar of a balanced panel glows as the loads turn into computer power supplies"></a>
</p>

Full videos: [turn a voltage upside down, 27 seconds](promo/facebook-reel-turn-a-voltage-upside-down.mp4) and [the hot neutral, 21 seconds](promo/facebook-video-the-hot-neutral.mp4). Both have music.

Pictures and a post to share are in the [promo folder](promo).

## Use it

Download [power-electronics.html](power-electronics.html) and open it in a browser. It is one file and works offline, on a phone too. You need basic algebra.

There are four ways to play with it:

- **Drag the parts.** Green labels mark parts you can drag sideways. On many graphs you can drag the dot too.
- **Reach the goals.** There are 67, such as "make −48 V with less than 5% current ripple". The page ticks them off and remembers them.
- **Find the mystery setting.** The page hides one setting, shows you a reading, and you work back to it.
- **Run the live lab.** It simulates a buck, boost or buck–boost converter switch by switch. Double the load, dip the input, pull the load off, tune the controller until it oscillates, or blow the fuse.

Each problem also has a prediction, controls set to the starting values, a table of results compared with those values, plots, the theory, a solution worked with your own numbers, and one more question.

## Problems

"Checked" means the book prints an answer or a value and the lesson agrees with it. For the others the book prints no answer. Those were checked by hand or with an energy balance.

| Chapter | Problem | Where in the book | Checked |
|---|---|---|---|
| 1 | Turn 100 V into 50 V without wasting half the power | Section 1.1 example, page 4 | Yes |
| 1 | How much output can one heat sink support? | Section 1.1, Eq. (1.2) and Fig. 1.3, page 3 | Yes |
| 2 | A buck–boost converter: 30 V in, −20 V out | Problem 2.1, page 38 | No |
| 2 | Hold 28 V while the input wanders from 18 V to 36 V | Problem 2.3, page 39 | No |
| 3 | Get 5 V at 1 A from a single 1.5 V cell | Problem 3.8, page 63 | No |
| 3 | 300 V battery to a 400 V load: boost or buck–boost? | Problem 3.10, page 65 | No |
| 4 | The diode that keeps conducting after it should have stopped | Section 4.3.4 example, page 94 | Yes |
| 4 | Ringing on the scope is energy you are losing | Problem 4.14, page 133 | No |
| 5 | When the load gets light, the converter changes its rules | Problems 5.4 and 5.19, pages 155 and 161 | No |
| 5 | Pick an inductor that keeps a boost discontinuous on purpose | Problem 5.17, page 160 | No |
| 6 | A flyback converter with a real diode and a real core | Problem 6.11, page 210 | No |
| 6 | Why a 1.5 V supply cannot use diodes | Problem 6.6, page 206 | No |
| 7 | Blur out the switching and keep the motion that matters | Section 7.2, buck–boost converter. Values from Eq. (8.145), page 313 | Yes |
| 7 | How a voltage becomes a duty cycle | Problem 7.12, page 274 | No |
| 8 | Wiggle the duty cycle and measure what comes out | Section 8.2.1 example, page 313 | Yes |
| 8 | Read an impedance by looking for the biggest part | Section 8.3.2 example, page 320 | Yes |
| 9 | Tune the controller of a 28 V to 15 V regulator | Section 9.5.4 design example, page 383 | Yes |
| 9 | From phase margin to overshoot | Section 9.4.3 and 9.4.4, pages 370 to 376 | Yes |
| 10 | Two coils on one iron core | Problem 10.2, page 452 | No |
| 10 | Thicker wire, more heat? | Based on Problem 10.7, page 454, and Section 10.4 | No |
| 11 | Choose a core for a 100 W flyback transformer | Section 11.4.2 example, page 476 | Yes |
| 11 | A filter inductor for a 40 V to 20 V buck | Problem 11.1, page 482 | No |
| 12 | Balance iron loss against copper loss | Section 12.3.1 example, page 492 | Yes |
| 12 | Whole turns force your hand | Section 12.3.2 example, page 496 | Yes |
| 13 | A real op amp ruins a good compensator | Section 13.3 example, page 519 | Yes |
| 13 | The same op amp in three amplifiers | Problem 13.4, page 543 | No |
| 14 | Replace the switches with one averaged part | Section 14.3.4 example, page 572 | No |
| 14 | How much of the power really goes through the switches? | Section 14.1.4, page 555. Numbers added | No |
| 15 | A transistor that looks like a resistor | Section 15.3.1 example, page 607 | Yes |
| 15 | A small buck in discontinuous mode | Problem 15.6, page 624 | No |
| 16 | Plug in one extra part without redoing the math | Section 16.2.1 example, page 632. Values added | No |
| 16 | Damp a ringing filter with one extra branch | Problem 16.8, page 673. Values from Section 17.3 | Yes |
| 17 | The input filter that made a good converter oscillate | Section 17.3 example, page 685 | Yes |
| 17 | Get the same damping from a capacitor a quarter the size | Section 17.4.1 example, page 695 | Yes |
| 18 | Control the peak current and watch the pulses go uneven | Section 18.2 example, page 741 | Yes |
| 18 | One pole is easier to control than two | Section 18.1, simple model. Converter from Section 9.5.4 | No |
| 19 | How many bits does a digital controller need? | Section 19.1.1 examples, pages 807 to 809 | Yes |
| 19 | The time it takes to think costs phase margin | Section 19.3.2 design example, page 824 | Yes |
| 20 | A balanced panel with a hot neutral | Section 20.5.1, page 859, with the spectrum of Fig. 20.7, page 857 | Yes |
| 20 | Why a 15 A outlet can only run a 776 W computer load | Section 20.3.2, Eqs. (20.27) and (20.28), page 857 | Yes |
| 21 | Make a 1 kW rectifier look like a resistor | Section 21.5.2 example, page 908 | Yes |
| 21 | What dc bus does a 480 V active rectifier need? | Section 21.7, Eq. (21.164), page 921. Numbers added | No |
| 22 | Tune a converter like a radio | Section 22.2.1, page 944. Values added | Yes |
| 22 | A parallel resonant converter: 270 V to 5 V | Problem 22.5, page 991 | No |
| 23 | Turn the transistor off when its current is already zero | Problem 23.5, page 1036 | No |
| 23 | The energy hiding in a transistor’s own capacitance | Section 23.1. Numbers added | No |

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20 or later. The browser test needs Python with Playwright.

```
cd project
npm run build
npm test
npm run test:browser
npm run test:play
```

| File | What it holds |
|---|---|
| `src/ch_a.js` to `src/ch_d.js` | The problems: text, controls, models, plots, steps and book values |
| `src/rigs.js` | The drawn benches |
| `src/play.js` | The other benches, the parts you can drag, the sweeps and the goals |
| `src/lab.js` | The live lab and its simulation |
| `src/app.js`, `src/style.css` | The page |
| `src/math.js` | Complex numbers, frequency response and number formatting |
| `tests/` | `math.mjs` checks every model against its known values and at the ends of every control, and proves every goal can be reached. `browser.py` moves every control in a browser at two screen sizes. `play.py` drags every part and graph dot, runs every sweep, and compares the lab simulation with the formulas |

## Limits

The models are the book's: ideal waveforms, averaged behavior, constant device values. Where a model stops being valid, the page says so. The live lab simulates each switch action, with the inductor's saturation current, fuse rating and losses chosen for the lab. Don't use it to size or build real equipment. Power converters hold dangerous voltage and stored energy, even after power is off.

## Sources and third-party parts

Problem and page numbers follow Robert W. Erickson and Dragan Maksimović, *Fundamentals of Power Electronics*, third edition (Springer, 2020). The wording, drawings and solutions here are new, and the book is not included.

The drawing kit in `project/kit` is under the MIT license, in the `LICENSE` file of that folder. The Barlow fonts in `project/fonts` are under the SIL Open Font License, in `OFL.txt` of that folder.

## Get the book

This lesson is an unofficial study aid. It isn't affiliated with or endorsed by the authors or publishers, and it doesn't replace the book. Please buy from the original publisher:

- R. W. Erickson and D. Maksimović, *Fundamentals of Power Electronics* (3rd edition, Springer, 2020): [Springer](https://doi.org/10.1007/978-3-030-43881-4)
