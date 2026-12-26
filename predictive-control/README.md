# Predictive control of converters and drives

An interactive lesson on model predictive control, the method that tries every switch position on paper and applies the best one. It covers all 13 chapters of a standard textbook, from a single thyristor to a servo motor, with 27 problems on drawn machines.

<p>
<img src="preview-switching-weight.png" width="48%" alt="A strip chart recorder with a sliding weight at its left and sliders for the weight on switching, sampling time, amplitude, inductance, resistance and voltage">
<img src="preview-matrix-converter.png" width="48%" alt="A matrix converter drawn as three copper bars crossing three others, with orange posts where a switch is closed">
</p>

<p>
<a href="promo/facebook-reel-try-every-move.mp4"><img src="promo/preview-reel-try-every-move.gif" width="38%" alt="Moving preview: a voltage vector turns, a rough current smooths out, and a servo reverses sooner"></a>
<a href="promo/facebook-video-one-step-late.mp4"><img src="promo/preview-video-one-step-late.gif" width="55%" alt="Moving preview: a controller that answers one step late draws a rough current until it predicts further"></a>
</p>

Full videos: [try every move, 27 seconds](promo/facebook-reel-try-every-move.mp4) and [one step late, 21 seconds](promo/facebook-video-one-step-late.mp4). Both have music.

Pictures and a post to share are in the [promo folder](promo).

## Use it

Download [predictive-control.html](predictive-control.html) and open it in a browser. It is one file and works offline, on a phone too. You need basic algebra and Ohm's law.

Pick English, Spanish, Portuguese or Tagalog at the top of the page. Your numbers stay when you switch, and the lesson remembers your choice. The Tagalog version keeps engineering terms such as inverter, duty cycle and torque in English. A native-speaking engineer has not reviewed the translations yet, so corrections are welcome.

In every problem you can:

- change any boxed number in the text, or use the sliders, and watch the machine, the results and the worked solution follow
- throw levers, click switches and drag targets on several of the machines
- pick a variable and see what it does to each result across its whole range
- pin one case and compare another with it
- try a task, such as switching below 600 Hz with an error under 0.6 A

## Problems

The book has no end-of-chapter exercises, so the problems come from its worked examples and simulation studies. "Checked" means the book prints a result or a graph and the lesson agrees with it. "Partly" means some values agree and others don't, as the page explains. For the others the book prints no result to compare with. Those were checked with formulas, energy balances or by comparing cases.

| Problem | Question | Idea | Where in the book | Checked |
|---|---|---|---|---|
| 1.1 | How do you turn down a valve that shuts itself? | Phase control with a thyristor | Section 1.3.1 and Figure 1.4, pages 7 to 9 | No |
| 1.2 | Can you make 29 V by switching 48 V on and off? | Averaging: the idea behind classical control | Section 1.3.1 and Figure 1.5, pages 7 to 9 | No |
| 2.1 | What if you just switch whenever it drifts too far? | Hysteresis control | Section 2.1.1, Figures 2.1 to 2.3, pages 18 to 20 | No |
| 2.2 | How do you make a voltage the inverter doesn’t have? | Space vector modulation | Section 2.1.2.2, equations 2.2 to 2.6 and Table 2.1, pages 20 to 23 | No |
| 2.3 | Can an AC motor have separate knobs for flux and torque? | Field-oriented control | Section 2.2.1, equations 2.7 and 2.8, pages 24 to 25 | No |
| 2.4 | Can a lookup table run a motor? | Direct torque control | Section 2.2.2, equations 2.9 to 2.11 and Table 2.2, pages 26 to 29 | No |
| 3.1 | When does a simple prediction go wrong? | Discretization | Section 3.3.1, equation 3.6, page 37, with the filter of equations 7.27 to 7.30 and Code C.1 | No |
| 3.2 | Does looking further ahead pay? | Prediction horizon and receding horizon | Section 3.2, equations 3.1 to 3.4 and Figure 3.2, pages 32 to 34 | No |
| 4.1 | What can the inverter actually do? | Switching states and voltage vectors | Section 4.4, Table 4.2 and Figure 4.3, pages 45 to 47 | Yes |
| 4.2 | Where will the current be next? | Prediction with a discrete model | Equations 4.20 to 4.22, page 49, with the load values of page 52 | No |
| 4.3 | Which state should it choose? | The cost function | Equation 4.1 and Figure 4.7, pages 44 to 52 | No |
| 4.4 | Take the controller’s seat | The control loop, sample by sample | Table 4.1, Figure 4.8 and Section 4.7, pages 45 to 53 | No |
| 4.5 | How often should it decide? | Sampling time, ripple and switching frequency | Section 4.8, Figures 4.10 and 4.11, pages 52 to 55, and page 61 | Yes |
| 5.1 | Do more voltage levels help? | Three-level inverter with three wishes | Chapter 5, equation 5.19, Table 5.2 and Figures 5.13 and 5.14, pages 65 to 78 | Partly |
| 6.1 | Can the inverter run backwards? | Controlling power instead of current | Section 6.4, equations 6.12 to 6.17 and Figures 6.10 and 6.12, pages 84 to 92 | Yes |
| 7.1 | Can you do without a DC link? | The matrix converter | Section 7.2, equations 7.1 to 7.7, pages 99 to 101 | No |
| 7.2 | What did people do before trying all 27? | The Venturini method | Section 7.3, equations 7.8 to 7.21, pages 101 to 104 | No |
| 7.3 | Can it please the motor and the grid at once? | Predictive control of the matrix converter | Section 7.4, equations 7.24 to 7.36, pages 104 to 113, and Appendix C | Partly |
| 8.1 | Can it steer a motor by torque? | Predictive torque control | Section 8.4, equations 8.18 to 8.28, pages 123 to 126, and Appendix B, pages 211 to 217 | No |
| 9.1 | How fast can a servo turn around? | Predictive current control of a permanent magnet motor | Section 9.3, equations 9.7 to 9.17 and Figures 9.4 to 9.6, pages 135 to 139 | No |
| 9.2 | Can one cost function do the whole job? | Predictive speed control | Section 9.4, equations 9.18 to 9.24 and Figure 9.9, pages 139 to 143 | No |
| 9.3 | Why does a steady motor look nervous? | Speed from encoder counts | Section 9.4.3, equation 9.25 and Figure 9.8, pages 141 to 142 | Yes |
| 10.1 | Can it be told to switch less? | Weighting factors | Section 10.3.1, equation 10.11 and Figures 10.3 and 10.4, pages 150 to 152 | Yes |
| 11.1 | How do you find a weight nobody can calculate? | Tuning weighting factors by branch and bound | Chapter 11, equations 11.2 to 11.7 and Figures 11.1 to 11.5, pages 163 to 175 | No |
| 12.1 | What if the answer comes too late? | Delay compensation | Sections 12.2 and 12.3, equation 12.3 and Figure 12.7, pages 177 to 183 | No |
| 12.2 | Can it see where the target is going? | Predicting the reference | Section 12.4, equations 12.10 and 12.16, Figures 12.8 to 12.12, pages 181 to 188 | Yes |
| 13.1 | What if the model is wrong? | Sensitivity to R and L | Chapter 13, Figures 13.7 and 13.9, pages 191 to 201 | Yes |

## Where the lesson differs from the book

- Equation 8.26, line 18 of Code B.2: the present current is multiplied by a factor where equation 8.14 gives a division. The lesson divides.
- Equations 6.13 and 6.14: the factor 3/2 is missing for the space vectors the book uses. The lesson includes it, and then matches the currents in Figure 6.10.
- Equation 7.21: the factor 1/3 is missing. Without it the shares of an output don't add up to 100%.
- Figure 4.7: the seven printed costs can't all come from equation 4.1. The chosen state is still right.
- Three-level inverter: the switching frequency agrees at the high weight and is lower than the book's laboratory value at the low one.
- Matrix converter: the grid current distortion settles near 11%, not near 5% as in Figure 7.9.

Values the book does not print, such as the data of the permanent magnet motor, were chosen for the lesson. Each problem says which.

## Change it

```
cd project
npm install
npm run build
npm test
npm run test:browser
```

`test:browser` needs Chrome. Set `CHROME_PATH`, or run `npx playwright install chromium` first.

| File | What it holds |
|---|---|
| `src/lang/` | All text, two files per language. `index.mjs` lists the languages and the words engraved on the machines |
| `src/problems.mjs` | Each problem's controls, book values, outputs and task |
| `src/model.mjs`, `src/more.mjs`, `src/more2.mjs` | The simulations and formulas |
| `src/figs.mjs` | The drawn machines |
| `src/app.mjs`, `src/build.mjs` | The page |
| `tests/math.mjs` | Compares the models with the book, proves most tasks can be solved, and tries extreme values |
| `tests/languages.mjs` | Compares each translation with the English: same shape, numbers, placeholders and worked solutions |
| `tests/browser.mjs` | Opens every chapter in every language, and moves every control and presses every button in English and Spanish |

## Limits

Switches are ideal, with no dead time or losses, and coils and iron don't saturate. Don't use the lesson to size or build real equipment. Converters hold a dangerous charge after they are switched off.

## Sources and third-party parts

Section, equation and page numbers follow Jose Rodriguez and Patricio Cortes, *Predictive Control of Power Converters and Electrical Drives* (Wiley, 2012). The wording, drawings and solutions here are new, and the book is not included.

The drawing kit in `project/kit` is under the MIT license. The fonts in `project/fonts` are under the SIL Open Font License. Both licenses are in those folders.

## Get the book

This lesson is an unofficial study aid. It isn't affiliated with or endorsed by the authors or publishers, and it doesn't replace the book. Please buy from the original publisher:

- J. Rodriguez and P. Cortes, *Predictive Control of Power Converters and Electrical Drives* (Wiley, 2012): [Wiley](https://www.wiley.com/en-us/Predictive+Control+of+Power+Converters+and+Electrical+Drives-p-9781119963981)
