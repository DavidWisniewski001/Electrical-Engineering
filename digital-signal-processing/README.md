# Digital Signal Processing

An interactive lesson on digital signal processing. Nine problems, one for each of Chapters 2 to 10 of *DSP First*, are built as machines you can adjust. It starts with adding pure tones and ends with designing filters by placing zeros and poles. It is in English.

<p>
<img src="preview-strobe.png" width="48%" alt="A strobe table where a disk turning clockwise looks as if it turns counterclockwise at 56 revolutions per minute">
<img src="preview-zeros.png" width="48%" alt="A ring of posts around the unit circle that drops to nothing at two zeros, with a test tone at 90 degrees">
</p>

## Use it

Download [digital-signal-processing.html](digital-signal-processing.html) and open it in a browser. It is one file and works offline, on a phone too. You need basic algebra and a little trigonometry.

Each problem has a prediction, controls set to the book's values, a line that says what changed and what did not, the theory, a solution worked with your own numbers, and one more question. Chapter 3 has a button to hear the two tones.

## Problems

| Chapter | Problem | Where in the book |
|---|---|---|
| 2 | Add two cosines of the same frequency | Section 2-6.3, page 31 |
| 3 | Beats from two tones a little apart | Section 3-2.2, pages 55 to 57 |
| 4 | A strobe makes a wheel turn backwards | Section 4-5, pages 129 to 133 |
| 5 | A 3-point running average | Section 5-2, pages 149 to 152 |
| 6 | An 11-point average on 25 Hz and 250 Hz | Section 6-8.1, pages 225 to 226 |
| 7 | Design a lowpass filter with a window | Example 7-7, pages 266 to 271 |
| 8 | Tell two close tones apart | Section 8-7.4.1, pages 330 to 331 |
| 9 | Remove one tone with two zeros | Section 9-6.3, pages 372 to 373 |
| 10 | Poles that make a filter ring | Example 10-18, page 445 |

Not covered: Fourier series and chirps, interpolation, linearity and cascades, autocorrelation, spectrograms over time, the FFT algorithm, inverse z-transforms and block diagrams.

## Where the numbers differ from the book

- **Page 31** gives 0.9477 for an imaginary part because it adds rounded parts. The exact value is 0.9476. The final amplitude and phase agree.
- **Example 7-7** differs by up to about 0.0015π, probably because the book measured its band edges from plots. The lesson computes them.
- **Section 8-7.4.1** shows its result as plots. Whether two close tones merge also depends on their relative phase, so the lesson puts them in step at the middle of the window. That gives the book's result: two peaks at 301 samples and one at 75.

The book does not print answers to the check questions. Those answers were worked out for this lesson.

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
| `src/model.js` | Every formula, as plain functions |
| `src/strings.js` | The wording of the nine problems. Copy and translate this file to add a language |
| `src/machines.js` | The nine drawn machines |
| `src/app.js`, `src/page.html` | The controls and plots, and the page with its styles, title, menu and footer |
| `tests/` | `book-values.mjs` checks the formulas against the book. `browser.py` moves every control and presses every button at two screen sizes |

## Limits

The machines teach ideas and are not measuring tools. Motion is slowed down and some movements are exaggerated; the captions say where. A real strobe light at the rates in Chapter 4 can trigger seizures in people with photosensitive epilepsy. The lesson's lamp only glows gently.

## Sources and third-party parts

Problem and page numbers follow J. H. McClellan, R. W. Schafer and M. A. Yoder, *DSP First* (2nd edition, Pearson, 2016). The wording, drawings and solutions here are new, and the book is not included.

The drawing kit in `project/kit` is under the MIT license, in the `LICENSE` file of that folder. The Archivo font in `project/fonts` is under the SIL Open Font License, in `Archivo-OFL.txt`.

## Get the book

This lesson is an unofficial study aid. It isn't affiliated with or endorsed by the authors or publisher, and it doesn't replace the book. Please buy from the original publisher:

- J. H. McClellan, R. W. Schafer and M. A. Yoder, *DSP First* (2nd edition, Pearson, 2016, ISBN 978-0-13-601925-1): [Pearson, current eTextbook](https://www.pearson.com/en-us/pearsonplus/p/9780137848188)
