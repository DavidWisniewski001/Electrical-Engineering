# Resonant power converters, one bench at a time

An interactive lesson on resonant power converters. It covers every chapter of a standard textbook that has a circuit in it, 2 to 23, in 26 worked problems. Each one is a drawn circuit board. Guess what will happen, drag a part, and watch the currents, heat, meters and plots respond. The theory comes after, as the explanation. It comes in English, Spanish, Portuguese and Tagalog.

<p>
<img src="preview-converter.png" width="48%" alt="A CLL resonant converter on a circuit board beside sliders for frequency, load and supply">
<img src="preview-class-e.png" width="48%" alt="A Class E inverter on a circuit board beside sliders for load, capacitance, on-time and frequency">
</p>

<p>
<a href="promo/facebook-reel-tune-a-tank.mp4"><img src="promo/preview-reel-tune-a-tank.gif" width="38%" alt="Moving preview: a coil and capacitor reach resonance, a switch turns on at zero volts, and two bridges cancel"></a>
<a href="promo/facebook-video-hold-100-volts.mp4"><img src="promo/preview-video-hold-100-volts.gif" width="55%" alt="Moving preview: a converter's output climbs from 100 to 169 volts, then comes back"></a>
</p>

Full videos: [tune a tank, 27 seconds](promo/facebook-reel-tune-a-tank.mp4) and [hold 100 volts, 21 seconds](promo/facebook-video-hold-100-volts.mp4). Both have music.

Pictures and a post to share are in the [promo folder](promo).

## Use it

Download [resonant-converters.html](resonant-converters.html) and open it in a browser. It is one file and works offline, on a phone too. The language menu is at the top right. You need basic algebra and Ohm's law.

Each problem has a prediction, controls set to the book's values, three goals that tick themselves off, the theory, a solution worked with your own numbers, and one more question. Problem 6 also has a 40-second challenge: hold the output steady by hand, then let a controller try. Your language and finished goals are saved in that browser only.

## Problems

| No. | Circuit | Where in the book |
|---|---|---|
| 1 | Series resonance | Problems 6.1 to 6.4, page 191 |
| 2 | Half-bridge inverter | Example 6.2, page 177 |
| 3 | Switching loss | Example 6.1, page 174 |
| 4 | Current-driven rectifier | Example 2.1, page 17 |
| 5 | Output ripple | Example 2.2, page 20 |
| 6 | Series-resonant converter | Example 15.2, page 415 |
| 7 | Voltage-driven rectifier | Example 3.1, page 54 |
| 8 | Class E rectifier, low dv/dt | Example 4.1, page 89 |
| 9 | Class E rectifier, low di/dt | Example 5.1, page 123 |
| 10 | Parallel-resonant inverter | Example 7.1, page 225 |
| 11 | Series-parallel inverter | Example 8.1, page 254 |
| 12 | CLL inverter | Example 9.1, page 282 |
| 13 | Current-source inverter | Example 10.1, page 307 |
| 14 | Phase-controlled inverter | Example 11.1, page 328 |
| 15 | Class E inverter, zero voltage | Example 12.1, page 359 |
| 16 | Class E inverter, zero current | Example 13.1, page 379 |
| 17 | Class DE inverter | Example 14.1, page 395 |
| 18 | Parallel-resonant converter | Example 16.1, page 427 |
| 19 | Series-parallel converter | Example 17.1, page 440 |
| 20 | CLL converter | Example 18.1, page 453 |
| 21 | Current-source converter | Example 19.1, page 461 |
| 22 | Class D inverter with Class E rectifier | Example 20.1, page 471 |
| 23 | Phase-controlled converter | Example 21.1, page 480 |
| 24 | Zero-voltage quasiresonant cell | Example 22.1, page 500 |
| 25 | Zero-current quasiresonant cell | Example 22.4, page 527 |
| 26 | Dynamics and control | Examples 23.1 and 23.2, page 571 |

Where the book's printed answer does not follow from its own numbers, the lesson shows the corrected value and says why. The main cases are Examples 13.1, 18.1, 22.1, 22.4 and 23.1.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20 or later. The browser test needs Python with Playwright, and Chrome.

```
cd project
npm install
npm run build
npm test
npm run test:browser
```

| File | What it holds |
|---|---|
| `src/model.js`, `src/model2.js` | Every formula, as plain functions |
| `src/strings.js`, `strings2.js`, `strings3.js` | All the English wording |
| `lang/` | Spanish, Portuguese and Tagalog, keyed by the English text. The build stops and lists any text without a translation |
| `src/parts.js`, `figs.js`, `figs2.js` | The drawn boards |
| `src/app.js`, `more.js`, `benches2.js`, `start.js`, `style.css` | The page, the controls and the goals |
| `tests/` | The first two files check the models against the book. `goals.cjs` checks that every goal can be reached. `browser.py` moves every control in every language at two screen sizes |

## Limits

Most models treat the resonant current or voltage as a pure sine, as the book does, and leave out stray inductance, heating drift and most switching effects. In problem 26 the load step and the control loop are added for the lesson, and the page says so. Don't use it to size or build real equipment. These circuits put hundreds of volts on small parts, and capacitors keep their charge after power is off.

The translations have not been reviewed by a native-speaking engineer. Decimal points are used in every language.

## Sources and third-party parts

Problem and page numbers follow Marian K. Kazimierczuk and Dariusz Czarkowski, *Resonant Power Converters*, second edition (Wiley, 2011). The wording, drawings and solutions here are new, and the book is not included.

The drawing kit in `project/kit` is under the MIT license, in the `LICENSE` file of that folder.

## Get the book

This lesson is an unofficial study aid. It isn't affiliated with or endorsed by the authors or publishers, and it doesn't replace the book. Please buy from the original publisher:

- M. K. Kazimierczuk and D. Czarkowski, *Resonant Power Converters* (2nd edition, Wiley, 2011): [Wiley](https://www.wiley.com/en-us/Resonant+Power+Converters,+2nd+Edition-p-9780470905388)
