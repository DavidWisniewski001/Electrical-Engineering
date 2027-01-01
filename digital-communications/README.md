# Digital communications in ten problems

An interactive lesson on how bits survive a noisy radio link. It takes ten problems from a lab textbook, from the sampling of a voice to the guard interval of OFDM. Guess what will happen, move a control, and watch the bench respond. The theory comes after, as the explanation.

<p>
<img src="preview-aliasing.png" width="48%" alt="A row of pins showing the spectrum of a sampled voice, with red pins where the copies overlap inside the filter">
<img src="preview-decoder.png" width="48%" alt="A board of posts and cords showing the path a decoder chose, with two flipped bits standing up in red">
</p>

## Use it

Download [digital-communications.html](digital-communications.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English. You need basic algebra. You do not need MATLAB or Simulink.

Each problem has a guess, controls set to the book's values, a table that compares your setting with them, the theory, a solution worked with your own numbers, one more question, and a note on what the book prints.

## Problems

| Problem | Where in the book |
|---|---|
| Sampling | Chapter 7, problems 3.A and 3.E, pages 68 to 75 |
| Deciding a bit | Chapter 16, problems 1.A to 1.F, 2.A and 2.D, pages 175 to 181 |
| Pulse shaping | Chapter 20, problems 1.A to 1.C, 2.B and 2.E, pages 209 to 216 |
| Matched filter | Problems 20.3 and 21.4.A to 4.C, pages 216 to 218 and 226 to 235 |
| PSK and phase | Problems 21.5.G, 22.1.A to 1.F, 22.4 and 22.5.C, pages 237 to 249 |
| QAM | Chapter 23, problems 1.B to 1.D, 4.A, 4.D and 4.F, pages 255 to 266 |
| Error correction | Chapter 24, problems 1.B to 1.D, 3.A and 3.B, pages 269 to 280 |
| Fading | Chapter 25, problems 1.A to 1.D and 2.G, pages 289 to 294 |
| Diversity | Chapter 25, problems 3.A and 4.A to 4.E, pages 295 to 300 |
| OFDM | Problems 26.2.A to 2.B, 26.3.B, 27.2 and 27.3.C to 3.E, pages 303 to 323 |

Page numbers are the printed ones. The 3 kHz test tone, the message 10110 and the "gain right now" control were added here. The guesses and the closing questions are also new.

Not covered from the book: chapters 1 to 6 (software basics and signal analysis), 8 to 13 (correlation, analog AM, single sideband, FM and phase-locked loops), 14 and 15 (probability and random signals, apart from the normal distribution), 17 to 19 (detection in vector spaces), the offset QPSK part of 22, 28 and 29 (MIMO) and 30 (an ultrasonic modem project). The book has no chapter on quantization, spread spectrum or block codes, and mentions FSK only in passing, so the lesson leaves them out.

## What the book prints and what was worked out here

The book is a lab manual. It leaves most results blank for the student. The lesson never shows its own result as a book answer. The numbers the book does print all match the models: the output scale of 1/10, the 6 dB bandwidth, *E*<sub>b</sub> = 2.5 and the noise setting 12.5 for 16-QAM, the error rate of 1/4 at ten times the size, the pattern 110111, and the stated trends for fading, diversity and guards. Everything else was checked against exact formulas or a simulation.

## Where the book's numbers disagree

- **Page 69** marks Figure 7.5 with a sampling rate of 1*B*. The text says 2*B* = 8 kHz.
- **Page 235** expects a higher roll-off to lower the error rate under any timing error. That holds at 2 and 4 samples. At 8 samples the rates are 0.2547, 0.2529 and 0.2534 for roll-offs 0.25, 0.5 and 0.75.
- **Page 255** prints one point as (−3.3). It should be (−3, 3).
- **Page 266** gives a bandwidth that is half of the one on page 306. The second is right, so 16-QAM carries 4 bit/s per hertz at most, not 8.
- **Page 271** defines the free distance by inputs that differ in one bit. In general it is the smallest distance over all inputs. Both give 5 for this code.
- **Page 272** calls 110111 a 5-bit pattern. It has six bits.
- **Page 280** picks the smallest count among all final states. The tail bits force the final state to be 00. Using that, all 3,360 cases with one or two flips decode correctly. The book's rule gets 96 wrong.
- **Page 289** gives complex noise a variance of *N*<sub>0</sub>/2. That is the variance of each of its two parts, as the book's own program shows.
- **Page 306** refers to a problem 3.A-3 that does not exist, and **page 318** runs a carrier index one step too far.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20.11 or later. There is nothing to install. The browser test uses Chrome, or set `CHROME` to the path of your browser.

```
cd project
npm run build
npm test
npm run test:browser
```

Add `phone` or `still` (reduced motion) after `node tests/browser.mjs` for the other runs.

| File | What it holds |
|---|---|
| `src/model.mjs` | Every formula, as plain functions |
| `src/strings.js` | All the wording, in one object, ready for other languages |
| `src/figures.js` | The drawn benches |
| `src/app.js`, `style.css` | The page, the controls and the plots |
| `kit/` | The drawing kit |
| `tests/` | `book-values.mjs` checks the formulas and sweeps every input. `browser.mjs` moves every control to both ends and presses every button |

## Limits

- Noise is white and Gaussian. Fading is Rayleigh, and the receiver knows the channel exactly.
- OFDM error rates are averages over 240 fixed random channels, so they carry a few percent of random error. Interference past the guard is treated as extra noise. For a 1/32 guard with no noise this gives 0.0115, where a direct simulation gave 0.0103.
- Equal-weight combining is added up numerically, within 0.4% of the exact formula for two paths.
- The benches show scaled shapes. Each caption says what was scaled.
- The lesson is for learning. It is not a design tool, and radio transmitters need a licence in most places.

## Credits

The problems come from *Problem-Based Learning in Communication Systems Using MATLAB and Simulink* by Kwonhue Choi and Huaping Liu (IEEE Press/Wiley, 2016), restated in new words. The book is not included here. This is an unofficial study aid, not affiliated with or endorsed by the authors or the publisher.

The drawings use the anatomy kit (`project/kit/`, MIT license).
