# Maxwell's equations at the bench

An interactive lesson on Maxwell's equations: 26 lessons, one for each drawn machine, grouped by chapter. Every machine is built around a textbook problem. Move a slider and the machine, its dial, the graphs and the worked solution all follow. It comes in English, Spanish, Portuguese and Tagalog.

<p>
<img src="preview-generator.png" width="48%" alt="A hand-cranked generator between two magnet poles, with sliders for field, area, speed and resistance">
<img src="preview-rogowski-coil.png" width="48%" alt="A Rogowski coil around a copper busbar that sits off center">
</p>

<img src="preview-shield.png" width="98%" alt="A hollow iron ball cut in half, with blue magnetic field lines running around the hollow inside its wall">

<p>
<a href="promo/facebook-reel-crank-a-generator.mp4"><img src="promo/preview-reel-crank-a-generator.gif" width="38%" alt="Moving preview: a wire loop turns between two magnets and lights a lamp, field lines bend around an iron shell, and a fast electron beams"></a>
<a href="promo/facebook-video-measure-5000-amps.mp4"><img src="promo/preview-video-measure-5000-amps.gif" width="55%" alt="Moving preview: a busbar slides off center inside a coil and the reading stays at 514 millivolts"></a>
</p>

Full videos: [crank a generator, 27 seconds](promo/facebook-reel-crank-a-generator.mp4) and [measure 5000 amps, 21 seconds](promo/facebook-video-measure-5000-amps.mp4). Both have music.

Pictures and a post to share are in the [promo folder](promo).

## Use it

Download [maxwells-equations.html](maxwells-equations.html) and open it in a browser. It is one file and works offline. The language menu is at the top right. Your language, finished tasks and quiz answers are saved in that browser only.

- **Sliders:** every setting has a knob on the machine that turns with it. You can also drag the probe, or drag on a graph.
- **The table:** shows what doubling each setting does to every reading.
- **Tasks:** three per lesson. They tick themselves off when the machine reaches the right state.

## Lessons

| Chapter | Lesson | Machine | Problem in the book |
|---|---|---|---|
| 2 | Divergence and curl | Flow table with a square frame and a paddle wheel | 2.13 |
| 3 | Gauss, electric | Charged ball inside a measuring dome | 3.1 |
| 3 | Dipole | Carved potential landscape with a probe | 3.4 |
| 3 | Ampère | Current-carrying wire through a compass table | 3.12 |
| 3 | Gauss, magnetic | Pair of coils with a flux drum | 3.17, 3.18 |
| 3 | Magnetron | Two plates with electrons curling between them | 3.10, 3.11 |
| 4 | Faraday | Hand-cranked generator | 7.1 |
| 4 | Maxwell's term | Cutaway coaxial line and the displacement current | 4.7 |
| 4 | Waves | Moving wave with a polarization ring | 4.11, 9.3 |
| 4 | On the job | Rogowski coil around a busbar | 4.5 |
| 4 | Radiation | Small antenna with a swinging arm | 4.13 |
| 5 | Current in a washer | Copper washer fed at its hole | 5.12 |
| 5 | Image charge | Metal ball and a charged bead on a slide | 5.16 |
| 5 | Potential in a box | Cube with two live walls | 5.25 |
| 6 | Slab in a capacitor | Capacitor with a sliding slab | 6.12 |
| 6 | Magnetic shield | Hollow iron ball cut in half | 6.18 |
| 7 | Switching a circuit | Battery, switch, coil, capacitor and resistor on a board | 7.7 |
| 7 | Cable junction | Three cables meeting in a resistor box | 7.15 |
| 8 | Energy in a cable | Upright coaxial cable with a window | 8.2 |
| 8 | Lifting magnet | U-shaped electromagnet and its bar | 8.9 |
| 9 | Reflection | Two half-discs of glass on a protractor table | 9.9 |
| 9 | Skin depth | Metal block with a wave dying out in it | 9.10 |
| 9 | Waveguide | Rectangular pipe with its lid off | 9.12 |
| 10 | Adding speeds | Three lanes: wagon, runner and light | 10.2 |
| 10 | Moving charge | Charged ball with field spikes | 10.5 |
| 10 | Beaming | Swinging charge in a cage that shows its radiation | 10.11 |

A sixteen-question check closes the lesson.

Chapter 1 of the book is an introduction with no problems, so it has no lesson. Faraday's law sits with chapter 4, where the book teaches it, though its problem comes from chapter 7. The lessons pick one or two problems for each main idea. They don't work every exercise or replace the book's derivations.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20 or later. The browser test also needs Playwright and Chrome.

```
cd project
npm run build
npm test
npm install
npm run test:browser
```

| File | What it holds |
|---|---|
| `physics.js`, `physics2.js` | Every formula, as plain functions in SI units |
| `rigs.js`, `rigs2.js` | The machines |
| `labs.js`, `labs2.js` | The words, sliders, readings, graphs and tasks of each lesson, the quiz, and the chapter order |
| `app.js`, `i18n.js`, `body.html`, `style.css` | The page |
| `lang/` | Spanish, Portuguese and Tagalog, keyed by the English text |
| `texts.mjs` | Lists any text that is missing a translation |
| `tests/` | `physics.mjs` and `physics2.mjs` check the formulas against separate calculations. `languages.mjs` opens every lesson in every language |

## Limits

Each problem is idealized: perfect symmetry, thin wires, uniform current. The coaxial solution loses accuracy once the displacement current passes about 5% of the real current, and the page says so. Air breakdown, iron saturation and the near field of an antenna are not modeled. A note appears when a setting goes past the first two, or when you stand too close to the antenna. Lengths of arrows are compressed so that weak and strong fields both show. Don't use it to size real equipment.

## Sources and third-party parts

Problem numbers follow Richard Fitzpatrick, *Maxwell's Equations and the Principles of Electromagnetism* (Infinity Science Press, 2008). The wording, drawings and solutions here are new, and the book is not included.

The drawing kit in `project/kit` is under the MIT license, in the `LICENSE` file of that folder. The IBM Plex Sans and STIX Two fonts are under the SIL Open Font License, in `project/fonts`.

## Get the book

This lesson is an unofficial study aid. It isn't affiliated with or endorsed by the authors or publishers, and it doesn't replace the book. Please buy from the original publisher:

- R. Fitzpatrick, *Maxwell’s Equations and the Principles of Electromagnetism* (Infinity Science Press, 2008, ISBN 978-1-934015-20-9): [author’s page (no publisher sales page found)](https://farside.ph.utexas.edu/Books/Maxwell/Maxwell.html)
