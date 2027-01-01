# Satellite links in ten problems

An interactive lesson on how a satellite link works, from the height of the orbit to the spare amplifier on board. It takes ten worked examples from a standard textbook. Guess what will happen, move a slider, and watch the drawn bench change. The theory comes after, as the explanation.

<p>
<img src="preview-rain.png" width="48%" alt="A dish and a satellite with rain falling through the beam between them, a column of noise in four colours and a gauge of signal quality">
<img src="preview-backoff.png" width="48%" alt="A travelling wave tube with a glowing beam, two wanted signals with red intermodulation beside them, two dials and four gauges">
</p>

## Use it

Download [satellite-communications.html](satellite-communications.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English. You need basic algebra. Decibels are explained on the first page.

Each problem has a prediction, controls set to the book's values, the theory, a solution worked with your own numbers, a plot and one more question.

## Problems

| Problem | Where in the book |
|---|---|
| Why a satellite hangs still | Sections 2.2.4 and 2.2.5, Tables 2.6 and 2.7, page 59, with section 2.2.5.3, page 61 |
| Where to point the dish | Sections 2.2.5.1 to 2.2.5.4, pages 60 to 61, with section 8.3.5, page 390 |
| Beam from orbit | Section 5.4.3, pages 173 to 174 |
| Uplink budget | Section 5.6.2, pages 187 to 189 |
| Noise from a warm cable | Section 5.5.5, page 186, with the station of section 5.6.3, page 189 |
| Downlink in rain | Sections 5.6.3 and 5.7.4.2, pages 189 to 192 and 209 to 210, with section 5.7.1.1 |
| Amplifier back-off | Section 5.9.3, pages 221 to 225 |
| Sharing a channel | Sections 6.6.5.3 and 6.7.5.3, pages 271 and 281 to 282, with section 6.5.5, page 259 |
| Eclipse and battery | Section 2.2.5.5, pages 61 to 64, and section 10.4.4.3, page 580 |
| One spare tube | Section 13.3.3.4, pages 688 to 690 |

The questions, and the presets marked "(added)", are not from the book. Three models are added too, and the page says so where they appear:

- **Two signals in the amplifier.** The book draws the effect of intermodulation (Figure 5.35) but gives no numbers for it. The lesson starts from the 10 to 12 dB of Table 9.2 (page 463) and assumes signals 10 MHz wide and 2 dB of improvement for each decibel of output back-off.
- **Rainfall in mm an hour.** This runs the book's rain method backwards for an assumed satellite 10° above the horizon, a station at 45° latitude, circular polarisation and rain up to 2.86 km.
- **Ground covered by the beam**, for a beam aimed straight down.

FDMA is described but not modelled. The book gives a curve for it, not a formula, so the plot shows only the one point its text states.

Not covered: chapter 1 (introduction), chapter 3 (signals and quality), chapter 4 (modulation and coding), chapter 7 (networks), chapter 11 (launch) and chapter 12 (space environment). Of chapters 8, 9, 10 and 13, only the parts named above are used. Inclined and elliptical orbits, regenerative satellites, links between satellites and interference are also left out.

## Where the book's numbers disagree

The lesson explains the ones that affect its problems. Pages are the printed ones.

- **Table 2.6, page 59** gives hours in view for lower orbits. It calls them approximate and takes them from a CCIR report. Ten of the sixteen agree with the model to the printed digit. Six do not:

  | Orbit and latitude | Printed, h | Model, h |
  |---|---|---|
  | 12 h, 0° | 10.1 | 10.19 |
  | 12 h, 15° | 10.0 | 10.12 |
  | 12 h, 45° | 9.3 | 9.39 |
  | 8 h, 45° | 4.2 | 4.25 |
  | 6 h, 15° | 2.9 | 2.97 |
  | 6 h, 45° | 2.5 | 2.56 |

  The test allows 0.06 h, so the rows with 4.25 and 2.56 pass it. The other four are recorded as differences. The model uses the table's own altitudes, a horizon at 0°, the sidereal day and an earth radius of 6378.1 km. A solar day, exact whole-hour periods, a radius of 6371 km or a horizon raised by up to 5° do not explain all six.
- **Table 2.7, page 59** prints 6.614 for the height divided by the earth's radius. Its own values give 5.611.
- **Page 61** prints 83 352.6 km for the longest path up and down. The formula gives 83 358 km. The delay is 278 ms either way.
- **Page 62** prints 12.4° in the eclipse sum. The figure beside it has 17.4°, which gives the printed answer to within 0.2 minutes.
- **Table 5.1, page 203** repeats one factor for vertical polarisation in the row for 20 to 25 GHz. At 20 GHz it gives 0.027 where the table's own fixed point is 0.069. The lesson uses the fixed points.
- **Page 224** gives an input back-off of −16.4 dB for 80 dBHz. That setting gives 80.1 dBHz. The equation is met at −16.55 dB, with an output back-off of −10.9 dB.
- **Figure 6.9, page 259** has 120 Mbit/s in its caption. The figure and the text have 54 Mbit/s.
- **Page 578** prints a solar flux of 123 W/m². The product shown is 1219.
- **Page 579** counts 78 650 solar cells, then 79 750. The sum gives about 131 080, which the page itself uses for the mass. It also prints 129.6 kg where the sum is 129.45 kg.
- **Page 580** rounds 52.24 battery cells down to 52. That drains the battery to 80.4%, so 53 are needed to stay within 80%. The book's extra cells cover it.
- **Page 684** has 34 months of lost service. It should be 3.4.

The book also adds terms already rounded to 0.1. Ten of its sums therefore differ from the unrounded model by 0.06 to 0.11 dB (or 0.06 K). The tests repeat the rounded sums exactly and list these.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 22 or later. There is nothing to install. The browser test uses Google Chrome on Windows, or set `CHROME` to the path of a Chromium browser.

```
cd project
npm run build
npm test
npm run test:browser
```

| File | What it holds |
|---|---|
| `src/model.mjs` | Every formula, as plain functions, with the book's equation numbers |
| `src/strings.js` | All the wording, in one object, ready for other languages |
| `src/figures.js` | The drawn benches, behind one function, `drawFigure` |
| `src/app.js`, `style.css` | The page, the controls and the plots |
| `kit/` | The anatomy drawing kit, with its licence |
| `tests/` | `book-values.mjs` checks the formulas against the book and sweeps every control. `browser.mjs` moves every control to both ends at desktop and phone width. `figures.mjs` takes pictures of single drawings |

## Limits

Geostationary orbits are taken as perfect circles over the equator, and link examples use the book's fixed 40 000 km. Failures are treated as random at a constant rate. The drawings are to scale only where the page says so. The lesson is for learning. Do not use it to design, aim or run real equipment. A transmitting dish and its power supply can injure people.

## Credits

The problems come from *Satellite Communications Systems: Systems, Techniques and Technology*, fifth edition, by Gérard Maral and Michel Bousquet, revised by Zhili Sun, with contributions from Isabelle Buret (Wiley, 2009), restated in new words. The book is not in this repository. This is an unofficial study aid, not affiliated with or endorsed by the authors or the publisher.

The drawings use the anatomy kit (`project/kit/`, MIT license).
