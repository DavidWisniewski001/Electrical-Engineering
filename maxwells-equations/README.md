# Maxwell's equations at the bench

An interactive lesson on Maxwell's equations. Each law gets a drawn machine built around a textbook problem. Move a slider and the machine, its dial, the graphs and the worked solution all follow. It comes in English, Spanish, Portuguese and Tagalog.

<p>
<img src="preview-generator.png" width="48%" alt="A hand-cranked generator between two magnet poles, with sliders for field, area, speed and resistance">
<img src="preview-rogowski-coil.png" width="48%" alt="A Rogowski coil around a copper busbar that sits off center">
</p>

## Use it

Download [maxwells-equations.html](maxwells-equations.html) and open it in a browser. It is one file and works offline. The language menu is at the top right. Your language, finished tasks and quiz answers are saved in that browser only.

- **Sliders:** every setting has a knob on the machine that turns with it. You can also drag the probe, or drag on a graph.
- **The table:** shows what doubling each setting does to every reading.
- **Tasks:** three per lesson. They tick themselves off when the machine reaches the right state.

## Lessons

| Lesson | Machine | Problem in the book |
|---|---|---|
| Gauss, electric | Charged ball inside a measuring dome | 3.1 |
| Gauss, magnetic | Pair of coils with a flux drum | 3.17, 3.18 |
| Faraday | Hand-cranked generator | 7.1 |
| Ampère | Current-carrying wire through a compass table | 3.12 |
| Maxwell's term | Cutaway coaxial line and the displacement current | 4.7 |
| Waves | Moving wave with a polarization ring | 4.11, 9.3 |
| On the job | Rogowski coil around a busbar | 4.5 |

An eight-question check closes the lesson.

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
| `physics.js` | Every formula, as plain functions in SI units |
| `rigs.js` | The seven machines |
| `labs.js` | The words, sliders, readings, graphs and tasks of each lesson, and the quiz |
| `app.js`, `i18n.js`, `body.html`, `style.css` | The page |
| `lang/` | Spanish, Portuguese and Tagalog, keyed by the English text |
| `texts.mjs` | Lists any text that is missing a translation |
| `tests/` | `physics.mjs` checks the formulas. `languages.mjs` opens every lesson in every language |

## Limits

Each problem is idealized: perfect symmetry, thin wires, uniform current. The coaxial solution loses accuracy once the displacement current passes about 5% of the real current, and the page says so. Lengths of arrows are compressed so that weak and strong fields both show. Don't use it to size real equipment.

## Sources and third-party parts

Problem numbers follow Richard Fitzpatrick, *Maxwell's Equations and the Principles of Electromagnetism* (Infinity Science Press, 2008). The wording, drawings and solutions here are new, and the book is not included.

The drawing kit in `project/kit` is under the MIT license, in the `LICENSE` file of that folder. The IBM Plex Sans and STIX Two fonts are under the SIL Open Font License, in `project/fonts`.
