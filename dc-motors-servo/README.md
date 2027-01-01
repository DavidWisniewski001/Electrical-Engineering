# DC motors and servo systems

An interactive lesson on DC motors and the systems that control them, in ten problems. The problems come from *DC Motors, Speed Controls, Servo Systems: An Engineering Handbook*, prepared by Electro-Craft Corporation (Pergamon Press, 1977). The book's foreword is to its third edition, dated August 1975. Each problem starts from the book's numbers. Change one, and the bench, the read-outs, the plot and the worked steps change with it.

| | |
|---|---|
| ![A geared motor with the gear ratio set to twice its best value](preview-gear-ratio.png) | ![A position servo swinging around its command](preview-position-servo.png) |

## Use it

Open `dc-motors-servo.html` in a browser. It is one file, works offline and loads nothing from the network. It works with touch, mouse and keyboard, on phones and larger screens, and stays still if your system asks for reduced motion.

The book works in ounce-inches and volts per 1000 rpm. SI values are shown beside them.

## Problems

| # | Idea | Book reference |
|---|---|---|
| 1 | Torque constant, voltage constant and the speed-torque line | Section 2.3.5, pp. 2-27 to 2-28. Check question: pp. 2-53 to 2-54 |
| 2 | Mechanical time constant and break frequency | Example p. 4-7, eq. (4.1.26) and (2.3.29) |
| 3 | Heating in repeated bursts | Example p. 2-43, eq. (2.5.24). Check question: pp. 2-46 to 2-47 |
| 4 | Losses in a repeated move | Example pp. 2-35 to 2-36, eq. (2.4.12). Check question: p. 4-54 |
| 5 | Gear ratio and motor choice | Section 4.8.3, example 1 pp. 4-57 to 4-58. Check question: pp. 4-64 to 4-65 |
| 6 | Linear, switching and SCR amplifiers, form factor | Section 3.3, pp. 3-17 and 3-23 to 3-25, with the motor from p. 3-14 |
| 7 | Tachometer feedback and a velocity loop | Example pp. 3-14 to 3-16 |
| 8 | Position servo, gain limit and tachometer damping | Example pp. 4-9 to 4-13, with section 4.3.3 pp. 4-23 to 4-25 |
| 9 | Phase-locked loop and lead network | Section 4.6.3, pp. 4-43 to 4-45 |
| 10 | Brushless commutation, compared with step motors | Fig. 6.3.8, pp. 6-10 to 6-12 and 6-18 to 6-19. Check question: pp. 6-2 and 6-31 to 6-34 |

Values that are not in the book are marked as added in the lesson:

- Problem 1: the starting torque of 135 oz-in.
- Problem 6: the 30 V supply, 2 mH winding inductance, 1.5 V switch drop, switching frequency and conduction angle.
- Problem 7: the tachometer error.
- Problem 8: reading the book's abstract equation as a position servo with a tachometer, and the starting gain of 10.
- Problem 9: the starting gain of 0.03 V/rad.
- Problem 10: the torque constant of 10 oz-in/A, the current, the rotor angle and the sensor error.
- The check questions in problems 2, 6, 7 and 8 are written for this lesson.

Not covered: chapter 1 (terms and units), chapter 5 (applications) and chapter 7 (data sheets). From the other chapters, torsional resonance, moving-coil motors, motor testing, SCR circuits, capstan design beyond the motor ranking, and torque and hybrid control are left out.

## Where the book's numbers disagree

The lesson uses the corrected values and points out the differences, except the one in eq. (4.8.3), which it does not show.

| Page | Book | Lesson | Why |
|---|---|---|---|
| 2-43 | Winding rise 90 °C, armature 155 °C | 67.3 °C and 132 °C | The printed formula, with the printed numbers, gives 67.3 °C |
| 4-7 | Break frequency 206.5 Hz | 206.3 Hz | The book rounds the constants first |
| 4-7 | Eq. (4.1.27), phase lag | Includes 2πf | The printed formula leaves the frequency out |
| 4-11 | Eq. (4.1.47) uses (s + 2)(s + 3) | (s + 3)(s + 4) | The printed factors give a breakaway at −0.45. The right ones give −0.498, which matches the book's −0.5 |
| 4-52 | Eq. (4.8.3), energy without R | Includes R | Energy needs the resistance, and the later equations include it |
| 4-54 | Trapezoid saves 20.83% over a triangle | 15.6% | The book's own factors are 13.5 and 16 |
| 4-55 | A gear ratio wrong by 2 costs 56% | 59.5% in this example | 56% holds only without load torque |
| 4-65 | Motor term 0.072, ratio 3.1 | 0.092, ratio 2.4 | The printed formula gives 0.092. The choice of motor stays the same |

The misprints in eq. (4.1.27) and (4.8.3) do not affect the other results used here. On page 4-45 the book rounds an improvement of 5.45 to 5.5.

## Change it

The source is in `project/`. It needs Node.js 22 or later and no packages.

```
cd project
node build.mjs
node tests/book-values.mjs
node tests/browser.mjs 1280 1
```

| File | Holds |
|---|---|
| `src/model.mjs` | Every formula, as plain functions |
| `src/strings.js` | All text, in one object. Copy it to add a language |
| `src/figures.js`, `kit/` | All drawing code, behind `FIG.draw` and `FIG.frame` |
| `src/app.js`, `src/style.css` | Controls, plots, page logic and looks |
| `tests/book-values.mjs` | Compares the model with the book, checks unit conversions and sweeps every input |
| `tests/browser.mjs`, `tests/cdp.mjs` | Moves every control and presses every button in Chrome or Chromium. Arguments: page width, then part 1 or 2 |

## Limits

This lesson is for learning. Motors, brakes and amplifiers can crush, burn and shock people. Have a qualified person check any real design.

The models assume constant torque and voltage constants, a stiff shaft, and no saturation or commutation loss. Problem 7 has no lags, so it cannot show the instability that too much gain causes in a real loop. Problem 3 keeps its thermal resistances fixed, so temperatures far above the limit only show that the motor would fail. The drawings are not to scale from one problem to the next.

## Credits

Problems and data: Electro-Craft Corporation, *DC Motors, Speed Controls, Servo Systems* (Pergamon Press, 1977). The text here is reworded, and no page or figure of the book is reproduced.

Drawing kit in `project/kit/`: MIT License, see `project/kit/LICENSE`.
