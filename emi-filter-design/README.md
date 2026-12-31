# EMI filter design in twenty problems

An interactive lesson on designing the filters that keep switching noise off power lines. It takes twenty problems from a standard textbook, from ground leakage to the weight of the finished box. Guess what will happen, move a slider, and watch the parts on the drawn board change size. The theory comes after, as the explanation.

<p>
<img src="preview-choke.png" width="48%" alt="A common-mode choke whose winding does not fit, with a red lamp and the turns needed against the turns that fit">
<img src="preview-damping.png" width="48%" alt="A converter filter with a damping resistor and capacitor, and a lamp showing that it oscillates">
</p>

## Use it

Download [emi-filter-design.html](emi-filter-design.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English. You need basic algebra and Ohm's law.

Each problem has a prediction, controls set to the book's values, the theory, a solution worked with your own numbers, a plot and one more question.

## Problems

| Problem | Where in the book |
|---|---|
| Ground leakage | Section 3.4, pages 3-7 to 3-8 |
| Supply impedance | Section 4.5, pages 4-10 to 4-11 |
| Rectifier peaks | Section 5.2, pages 5-1 to 5-6 |
| DC switcher filter | Section 6.2, pages 6-4 to 6-5 |
| Pulse spectrum | Sections 14.2 to 14.4, pages 14-3 to 14-5, with the pulses of section 6.2 |
| Capacitor foil | Section 8.5, pages 8-5 to 8-6 |
| Filter inductor | Section 9.4, pages 9-7 to 9-8 |
| Stranded wire | Section 9.3, page 9-7, with section 4.1 |
| Common-mode choke | Section 10.4, pages 10-4 to 10-5 |
| Transformer loss | Section 11.6, pages 11-2 to 11-5 |
| Surge clamp | Section 12.5.1, pages 12-7 to 12-10 |
| Choke for a capped capacitor | Section 15.6, pages 15-8 to 15-10 |
| π filter | Section 17.3, pages 17-4 to 17-5 |
| Double L filter | Sections 16.11 and 7.6, pages 16-17 to 16-20 and 7-7 to 7-8 |
| Matched response | Section 18.6, pages 18-8 to 18-10 |
| 100 W converter | Section 19.4, pages 19-6 to 19-14 |
| Damping | Sections 19.4.6.4 and 19.4.6.5, pages 19-15 to 19-18 |
| Two stages | Section 19.5.1, pages 19-28 to 19-30 |
| Ground wire | Section 13.7, pages 13-5 to 13-6, with section 19.4.6.8 |
| Size and weight | Sections 20.2 and 20.3, pages 20-3 to 20-6 |

Chapters 1 and 2 are background and are not covered. Neither are the three-phase filters of chapter 16 and the double and triple π filters of chapter 17.

## Where the book's numbers disagree

The lesson explains each of these where it comes up.

- **Section 5.2** says a larger storage capacitor moves the current peak away from 90°. The model shows it moving closer.
- **Section 9.3** asks for 48 strands of No. 20 wire. It takes the wire's area as 104.2 circular mils instead of about 1022. The answer is 5 strands.
- **Section 9.4** picks No. 23 wire by its size over insulation. The bare copper misses the book's own target of 600 circular mils per ampere.
- **Section 10.4** uses the outside diameters of the cores as their inside diameters. With the real hole, 33 of the 45 turns fit. It also prints the inductance of 41 turns for 42.
- **Section 13.7** puts 6 in of wire at 1.5 µH. The usual straight-wire formula gives about 0.17 µH.
- **Section 16.11** shows 7.8 dB of loss with the RC shunt. The model gives 2.9 or 4.4 dB, depending on which of the book's two capacitor values is used.
- **Section 18.6** prints 2.25 µF for the Butterworth capacitor. Its own matching gives 4.5 µF.
- **Section 19.4** treats 2 mA as equal to 66 dBµV. Across 50 Ω, 66 dBµV is 0.04 mA, 34 dB lower. It also quotes a cutoff of 2.414 kHz where its equations give 2.38 kHz.
- **Section 19.4.6.5** fits a 3 Ω damping resistor where its formula gives 1.8 Ω. With 3 Ω, the ideal model oscillates at 18 V and full load.
- **Section 20.2** applies an exponent to the top of a fraction only. Applied to the whole fraction, the filter comes to 158 cm³, not 267 cm³.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20.11 or later. There is nothing to install for the build. The browser test needs Python with Playwright. It uses Playwright's own Chromium, or set `CHROME` to the path of your browser.

```
cd project
npm run build
npm test
npm run test:browser
```

| File | What it holds |
|---|---|
| `src/model.mjs` | Every formula, as plain functions, with the book's equation numbers |
| `src/content.js`, `content-more.js` | All the wording, in one object, ready for other languages |
| `src/scene.js`, `scene-more.js` | The drawn boards |
| `src/app.js`, `style.css` | The page, the controls and the plots |
| `tests/` | `book-values.mjs` checks the formulas against the book. `browser.py` moves every control to both ends at three screen widths |

## Limits

The models use ideal parts unless a problem says otherwise. Capacitor sizes and turn counts in the drawings follow the values within limits, and are not to scale between problems. The lesson is for learning. Filters connect to supplies that can kill, and their capacitors stay charged after power is removed. Have a qualified person check any design before it is built or energised.

## Credits

The problems come from *EMI Filter Design*, third edition, by Richard Lee Ozenbaugh and Timothy M. Pullen (CRC Press, 2012), restated in new words. The book is not in this repository. The [publisher's page](https://www.routledge.com/EMI-Filter-Design/Ozenbaugh-Pullen/p/book/9781138074071) sells it. This is an unofficial study aid, not affiliated with or endorsed by the authors or the publisher.

Core sizes are from the Magnetics ferrite catalogue. The drawings use the anatomy kit (`project/kit/`, MIT license). The typeface is Geist (`project/fonts/`, SIL Open Font License).
