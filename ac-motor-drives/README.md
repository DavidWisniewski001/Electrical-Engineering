# AC motor drives in ten problems

An interactive lesson on the electronics that set the speed of an AC motor. It takes ten problems from one textbook, from volts per hertz to a 4 MW cement mill. Guess what will happen, move a slider, and watch the drive on the drawn test bench respond. The theory comes after, as the explanation.

<p>
<img src="preview-six-step.png" width="48%" alt="A test bench with a supply bridge, reactor, capacitor, inverter, motor and load, above the controls and results for a six-step inverter">
<img src="preview-braking.png" width="48%" alt="The braking problem on the same bench, with the link capacitor in red because its voltage has reached the trip level">
</p>

> **For learning only.** A motor drive can hold a lethal voltage after its power is removed. Do not use this lesson to design, set up, repair or work on a real one.

## Use it

Download [ac-motor-drives.html](ac-motor-drives.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English. You need basic algebra. Each problem explains the motor theory it uses.

Each problem has a prediction, controls set to the book's values, the theory, a solution worked with your own numbers, plots and one more question.

## Problems

| Problem | Where in the book |
|---|---|
| Volts per hertz and slip | Section 1.2.6, examples 1 and 2, pages 28 and 29 |
| Field weakening | Section 1.3.4, example 1, pages 42 and 43 |
| Six-step voltage source inverter | Section 4.3.3, examples 1 to 3, pages 148 to 151 |
| PWM and gear changing | Section 5.3.4, example 1, pages 188 to 190 |
| Current source inverter | Section 6.3.5, examples 1 to 3, pages 224 to 228 |
| Harmonics and torque pulsation | Added. Based on sections 1.4.2, 3.2.5 and 6.6.4, pages 46, 116 and 236 to 238 |
| Regeneration and braking | Added. Based on sections 3.2.2, 4.4.3 and 5.4.2, pages 111 to 112, 155 and 193 to 194, with the drive of pages 190 and 191 |
| Synchro-converter | Section 7.3.5, examples 1 to 3, pages 257 to 261 |
| Cycloconverter | Section 9.3.5, examples 1 and 2, pages 331 and 332 |
| Slip energy recovery | Section 10.3.5, example 1, pages 365 and 366 |

Two problems are marked as added, because the book explains those ideas but sets no example on them. Their inputs are the lesson's own.

Chapter 2 (power switching devices) and chapter 8 (current source inverters for motors with their own capacitors) are not covered. Neither are the detailed equivalent circuit in chapter 1, most of chapter 3, or the sections on control and protection.

## Where the book's numbers disagree

The first four affect a result. The lesson explains them where they come up, except where noted.

- **Page 191** prints a torque of 5612 N·m. The book's own 5227 W at 888 rpm gives 56.2 N·m, so the decimal point is missing.
- **Page 225** subtracts 54.95 from 61.06 and gets 6.01 kW. It is 6.11 kW. The link voltage becomes 770 V instead of 769.1 V.
- **Page 367** finds a rotor back voltage of 111 V, then 224.6 A and 255 V in the link. Solving the same triangle exactly gives 108.0 V, 232.6 A and 248.6 V.
- **Page 238** says a no-load torque ripple of 30 to 40 per cent of rated torque is not unusual. The lesson's simple model gives about 57 per cent for its motor. The model switches the current instantly, and real current does not.
- **Misprints with the right final answer:** 126.6 for 128.2 on page 365, 103 for 193 on page 366, and SIN 2.84 for SIN 29.84 on page 261. Page 259 gives a power factor of ".839 per cent" that is per unit. These last two are listed only here.

The lesson also makes two choices that differ from the book. In the six-step problem it keeps one motor efficiency and one switch drop at every speed, and it holds the speed when the link voltage changes. With the book's assumptions the model matches the book's answers.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 22 or later. There is nothing to install. The browser test needs Chrome, or set `CHROME` to the path of your browser.

```
cd project
npm run build
npm test
npm run test:browser -- desktop
npm run test:browser -- phone
```

| File | What it holds |
|---|---|
| `src/model.mjs` | Every formula, as plain functions, with the book's equation numbers |
| `src/strings.js` | All the wording, in one object, ready for other languages |
| `src/figures.js` | The drawn test bench |
| `src/app.js`, `src/style.css` | The page, the controls and the plots |
| `tests/book-values.mjs` | Checks the formulas against the book and sweeps every control |
| `tests/browser.mjs`, `tests/cdp.mjs` | Move every control to both ends and press every button in a real browser |

## Limits

The models describe steady running with ideal waveforms. They leave out stator resistance, switching losses in detail, and the short overlap while current moves from one switch to the next. The bench is not to scale, and its shaft and switches move much slower than real ones.

Drives hold lethal voltages. The book warns that the link capacitor needs a means of discharging, because otherwise it can stay dangerous for a long time after switch-off. The discharge time in the braking problem is an exercise. Never rely on a calculated time. On real equipment, a qualified person isolates and locks off every supply, waits the time the maker marks, and proves the circuit dead with a suitable tester.

## Credits

The problems come from *Variable Frequency AC Motor Drive Systems* by David Finney (Peter Peregrinus, 1988; reprinted by the Institution of Engineering and Technology, 2006), restated in new words. The book is not in this repository. This is an unofficial study aid, not affiliated with or endorsed by the author or the publisher.

The drawings use the anatomy kit (`project/kit/`, MIT license).
