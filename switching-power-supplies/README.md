# Switching power supplies

An interactive lesson for engineers on how switching power supplies work, built from the problems in a standard textbook. Each problem is a power stage on a drawn circuit board, with a scope probe on every part. Guess what will happen, move a value, and watch the waveforms, heat sinks, choke and capacitor respond. The theory comes after, as the explanation.

<p>
<img src="preview-buck.png" width="48%" alt="A buck regulator on a circuit board with a small scope on every part, beside sliders for load, voltage, inductance and frequency">
<img src="preview-flyback-scope.png" width="48%" alt="Voltage and current waveforms at every part of a flyback converter on one time axis">
<img src="preview-foil.png" width="97%" alt="Two layers of thick copper foil cut open, colored by which way the current flows inside them, beside sliders for layers, thickness and frequency">
<img src="preview-push-pull.png" width="97%" alt="A push-pull converter whose core walks toward saturation, with the current in one transistor curving upward, beside sliders for mismatch, resistance and air gap">
<img src="preview-bridge.png" width="97%" alt="A half-bridge converter at the moment both transistors conduct, beside sliders for the on-time limit, storage time, frequency and wiring inductance">
<img src="preview-current-mode.png" width="97%" alt="A current-mode buck stage whose pulses come out uneven at 60 percent on-time, beside sliders for input voltage, slope compensation, inductance and the size of the nudge">
<img src="preview-snubber.png" width="97%" alt="A forward converter with a snubber beside its transistor, zoomed in on the half microsecond of turn-off, with a small scope on every part">
<img src="preview-loop.png" width="97%" alt="A forward converter with its control circuit, showing the output ringing after a load step while the loop has lost gain, beside sliders and the loop gain plot">
</p>

<p>
<a href="promo/facebook-reel-two-transistors-that-must-never-meet.mp4"><img src="promo/preview-reel-two-transistors-that-must-never-meet.gif" width="38%" alt="Moving preview: two transistors overlap and short a supply, a boost choke works harder, and a lamp is held back by a capacitor"></a>
<a href="promo/facebook-video-thicker-copper-runs-hotter.mp4"><img src="promo/preview-video-thicker-copper-runs-hotter.gif" width="55%" alt="Moving preview: a winding's copper gets thicker and its resistance doubles"></a>
</p>

Full videos: [two transistors that must never meet, 28 seconds](promo/facebook-reel-two-transistors-that-must-never-meet.mp4) and [thicker copper runs hotter, 21 seconds](promo/facebook-video-thicker-copper-runs-hotter.mp4). Both have music.

Pictures and a post to share are in the [promo folder](promo).

## Use it

Download [switching-power-supplies.html](switching-power-supplies.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English.

In each problem you can:

- change the inputs and compare the results with the book's values
- read the voltage and current waveforms at every part, and drag through the switching cycle
- take on three design challenges, 234 in all
- plot any result against any input, and save up to three designs to compare
- follow the solution worked with your own numbers

The core saturation problem has no waveforms, because the book gives only its peak current.

## Problems

"Checked" means the book prints answers and the lesson agrees with them, apart from the differences listed below.

| Chapter | Problem | Where in the book | Checked |
|---|---|---|---|
| 1 | Heat in a linear regulator | Section 1.2.3, table on p. 7 | Yes |
| 1 | Conduction and switching losses in a buck | Sections 1.3.3 and 1.3.4, pp. 15–20 | Yes |
| 1 | The buck choke, and when it runs dry | Section 1.3.6, pp. 21–29 | Yes |
| 1 | Output capacitor and its ESR | Section 1.3.7, pp. 27–30 | Yes |
| 1 | Boost, 5 V to 12 V | Problem added, using Section 1.4, pp. 31–40 | No |
| 1 | Polarity inverter, 12 V to −5 V | Problem added, using Section 1.5, pp. 40–43 | No |
| 2 | One loop, a master and a slave output | Sections 2.2.1 to 2.2.4, pp. 45–50. The values were chosen for the lesson | The book gives no numbers |
| 2 | Flux walking in a push-pull | Sections 2.2.5 to 2.2.8, pp. 50–59. The values were chosen for the lesson | The book gives no numbers |
| 2 | Heat and voltage stress in push-pull transistors | Sections 2.2.11 and 2.2.12, pp. 67–71 | Yes, except one printed value |
| 2 | Resetting a forward converter's core | Sections 2.3.6 to 2.3.9, pp. 81–92 | Yes, every row of the table on p. 86 |
| 2 | One transistor, double-ended or interleaved | Sections 2.3.7, 2.4 and 2.5, pp. 82–84 and 94–101 | Yes, except one printed value |
| 3 | The voltage link, 120 V or 220 V | Section 3.2.1, pp. 103–105. Power and capacitance were chosen for the lesson | Yes, the voltages |
| 3 | The blocking capacitor of a half bridge | Section 3.2.4, pp. 107–108 | Yes |
| 3 | Shoot-through, and the 80% limit | Sections 3.2.1 and 3.2.2, pp. 104–106. The values were chosen for the lesson | The book gives no numbers |
| 3 | Half bridge, full bridge or double-ended forward | Sections 3.2.3, 3.2.6, 3.2.7 and 3.3, pp. 106–115 | Yes |
| 4 | Turns ratio and the stress on the transistor | Sections 4.5.1 and 4.6, pp. 130–133 | Yes |
| 4 | A 50 W flyback, step by step | Section 4.6, pp. 132–134 | Yes |
| 4 | The flyback's output capacitor | Sections 4.6 and 4.6.4, pp. 134–135 and 145–146 | Yes |
| 4 | Continuous against discontinuous mode | Section 4.8.4, pp. 153–154 | Yes |
| 4 | Core saturation in four powder cores | Section 4.6.3, pp. 142 and 148–149 | Yes |
| 5 | Slope compensation in current-mode control | Sections 5.5.1 to 5.5.4, pp. 176–181. The values were chosen for the lesson | The book gives no numbers |
| 5 | A turn-on snubber for a buck transistor | Sections 5.6.6.3 to 5.6.6.7, pp. 198–203 | Yes, except the charging time |
| 5 | Overlap in a voltage-fed and a current-fed bridge | Sections 5.6.2, 5.6.6.1 and 5.6.6.2, pp. 184–188 and 193–198 | Yes, for the voltage-fed bridge. The book gives no numbers for the other |
| 5 | A flyback current-fed push-pull | Sections 5.6.7.3 to 5.6.7.13, pp. 212–227 | Table 5.1 agrees. Table 5.2 agrees up to 160 V, except the RMS column |
| 6 | A thyristor half bridge | Sections 6.2 to 6.4.3, pp. 231–248 | Yes |
| 6 | One thyristor, one kilowatt | Sections 6.3 and 6.4.5, pp. 235–254. Turns, capacitor and inductor were chosen for the lesson | Table 6.1 agrees. The worked example does not |
| 6 | Ripple steering in a Cuk converter | Section 6.5, pp. 254–259. The values were chosen for the lesson | The book gives no numbers |
| 6 | A Royer oscillator, voltage-fed and current-fed | Sections 6.6.4 to 6.6.4.2, pp. 266–273 | Yes, efficiency within 3 points and voltage within 7% |
| 7 | How much power a core can pass, and how hot it gets | Sections 7.3.5.1 and 7.4, pp. 314–320 | Yes |
| 7 | Foil layers and the proximity effect | Sections 7.5.2 and 7.5.6, pp. 321–336. Foil thickness and frequency were chosen for the lesson | Yes, the resistance ratios |
| 7 | A gapped ferrite choke | Section 7.9, pp. 375–386 | Yes |
| 7 | A Kool Mµ powder toroid | Section 7.11.3, pp. 397–402 | The force and permeability agree. The turns do not |
| 7 | One boost choke in three powder materials | Section 7.12, pp. 403–417 | Yes |
| 7 | A swinging choke | Section 7.13, pp. 417–421 | Yes, except the swing |
| 8 | Driving a bipolar transistor, and its storage time | Sections 8.2.1 to 8.2.4, pp. 424–429. The values were chosen for the lesson | The 3 µs storage time. The book shows the rest as curves |
| 8 | A Baker clamp fed by a transformer | Sections 8.3 to 8.3.3.1, pp. 430–442 | Yes |
| 8 | A base drive paid for by the collector | Section 8.3.5, pp. 443–450 | The part values agree. The base current does not |
| 9 | Gate current and the Miller effect | Sections 9.2.3 to 9.2.5, pp. 464–472 | Yes, except one printed value |
| 9 | The spike a rising drain puts on the gate | Section 9.2.12, pp. 484–485. Resistor and rise time were chosen for the lesson | Yes, the 29 V |
| 9 | Choosing a MOSFET by its resistance | Section 9.2.9, pp. 477–480. Heat sink and air temperature were chosen for the lesson | Yes |
| 9 | Two MOSFETs in parallel | Section 9.2.10, pp. 480–482. The values were chosen for the lesson | The book gives no numbers |
| 9 | MOSFET or IGBT | Section 9.3, pp. 487–519. The values were chosen for the lesson | The book gives no worked example |
| 10 | A magnetic amplifier as postregulator | Sections 10.3.1 to 10.3.8, pp. 516–540 | Yes |
| 10 | A pulse-width controller made of two rings | Section 10.4, pp. 540–544. The power stage was chosen for the lesson | The book gives no numbers for it |
| 11 | Turn-off loss without a snubber | Section 11.2, pp. 547–548 | Yes |
| 11 | An RCD snubber | Sections 11.3 to 11.5, pp. 548–552 | Yes |
| 11 | The leakage spike and the safe area | Section 11.7, pp. 555–558 | Yes, within 2% |
| 11 | A lossless snubber | Section 11.6, pp. 553–555. The inductor was chosen for the lesson | The book gives no numbers |
| 11 | A clamp transformer | Section 11.8, pp. 558–559. Uses the converter from the earlier examples | The book gives no numbers |
| 12 | What the output filter does to a signal | Sections 12.2.3, 12.2.5 and 12.8, pp. 567–584 | Yes |
| 12 | A Type 2 error amplifier | Section 12.9, pp. 582–585 | Yes, within 10% |
| 12 | A Type 3 error amplifier | Sections 12.10 to 12.14, pp. 585–593 | Yes, except one printed value |
| 12 | A loop that is stable only at full gain | Section 12.15, pp. 593–595. Uses the Type 3 design. The gain drop was chosen for the lesson | The book gives no numbers |
| 12 | Closing the loop on a flyback | Sections 12.16 to 12.18, pp. 595–602 | Crossover and margin at full load |
| 13 | A resonant forward converter | Sections 13.3 and 13.3.1, pp. 609–614 | Yes, 1.54 A and 3.3 V against 1.5 A and 3.56 V measured |
| 13 | A series-loaded resonant half bridge | Sections 13.5.1 to 13.5.3, pp. 616–621. Part values were chosen for the lesson | Two of three points on the gain curve |
| 13 | Parallel and series-parallel (LCC) tanks at light load | Sections 13.5.4 and 13.5.5, pp. 621–623. Part values were chosen for the lesson | The book gives no numbers |
| 13 | A control loop on the wrong side of resonance | Sections 13.4.1, 13.5.3 and 13.5.5, pp. 614–623. The values were chosen for the lesson | The book gives no numbers |
| 13 | Zero-voltage switching | Section 13.5.6, pp. 623–626. The values were chosen for the lesson | The book gives no numbers |
| 14 | The ledge in a push-pull's waveforms | Sections 14.3.2 and 14.3.8 to 14.3.15, pp. 644–659 | Yes, the three measured outputs |
| 14 | Ringing at a rectifier | Section 14.3.6, p. 650. Leakage and diode values were chosen for the lesson | The book gives no numbers |
| 14 | A flyback's second output | Sections 14.4.1 to 14.4.4, pp. 660–666. The leakages are fitted | Yes, within 0.3 V |
| 15 | Line current of a rectifier and capacitor | Sections 15.1 and 15.2, pp. 669–672. The values were chosen for the lesson | The book gives no numbers |
| 15 | A boost stage that follows the sine | Sections 15.3, 15.4.4 and 15.4.6, pp. 673–688 | Yes |
| 15 | Riding through a power cut | Section 15.4.7, pp. 688–690 | Yes |
| 15 | A voltage loop that has to be slow | Sections 15.3.3 and 15.4.9, pp. 680 and 690–691. The loop was chosen for the lesson | The book gives no numbers |
| 15 | A corrector that sets its own frequency | Section 15.5, pp. 691–697 | Yes, except two frequencies |
| 16 | A fluorescent lamp and its ballast | Sections 16.1, 16.3.3 and 16.6.6, pp. 699–700, 711–713 and 733 | The ballast capacitor does not agree |
| 16 | A current-fed push-pull that lamps tune | Sections 16.6.1, 16.6.2 and 16.6.6, pp. 718–721 and 731–733 | Yes |
| 16 | The feed choke | Sections 16.6.3 and 16.6.4, pp. 721–729 | Yes, within 8% |
| 16 | The ballast transformer | Section 16.6.6, pp. 729–736 | Yes |
| 16 | Striking a lamp with a series tank | Section 16.7, pp. 737–740. The values were chosen for the lesson | The book gives no numbers |
| 17 | A boost regulator with the switch inside | Sections 17.3 to 17.3.2 and 17.3.6.1, pp. 749–756 and 764–765 | Yes, input current within 4% |
| 17 | How hot a regulator chip gets | Section 17.3.3, pp. 756–758 | Yes, except one product |
| 17 | Output ripple from a capacitor's ESR | Section 17.3.6.2, pp. 765–766 | The ESR agrees. The ripple does not |
| 17 | The switch drop of a buck regulator | Sections 17.3.7.1, 17.3.8.3, 17.3.9.1 and 17.3.9.2, pp. 767–778. The MOSFETs were chosen for the lesson | Yes, except one product |
| 17 | Fixed off-time and burst mode | Sections 17.3.9.2 to 17.3.9.6, pp. 775–781 | Yes, except one printed value |
| 17 | Tuning a loop with a load step | Section 17.3.12, pp. 783–787. The gains were chosen for the lesson | The shapes of the book's scope pictures |

The two added problems have no printed answer. They were checked against the book's equations and with an energy balance.

## Where the lesson differs from the book

- **p. 7:** the table prints 50% efficiency from rounded figures. Unrounded, it is 49.3%.
- **p. 20:** one line prints 5/(5 + 1 + 2.44). It should be 5/(5 + 2.44). The final 67.2% is right.
- **p. 29:** the capacitive ripple is counted twice, as 10 mV. Peak to peak it is 5 mV.
- **p. 71:** the switching loss prints as 11.8 W. Its own figures give 11.1 W, which also fits the ratio of 4.5 given next to it.
- **p. 83:** the 200 W offline example prints 22 where it means 200. The 4.17 A result is right.
- **p. 97:** the 400 W double-ended example prints 9.6 A. Its formula gives 9.3 A with 134 V.
- **pp. 51–53:** the book says that an imbalance soon saturates the core and destroys a transistor. With a diode across each transistor and a fixed mismatch, the lesson's model settles close to saturation, at about twice the normal peak current. It leaves out the heating that makes the mismatch grow.
- **p. 110:** the book gives a double-ended forward twice the primary turns of a half bridge. That holds when both have the same flux swing. With the swings the book uses elsewhere, 1600 G and 3200 G, it is almost four times.
- **p. 114:** the RMS current of the full bridge prints as I<sub>rms</sub> = I<sub>rms</sub>√0.8. The right side should be the flat-topped current. The 1.40 P<sub>o</sub>/V<sub>dc</sub> that follows is right.
- **p. 146, Eq. 4.15:** the formula gives 8.9 A RMS of capacitor ripple current for the 50 W design. The whole waveform gives about 18 A.
- **p. 154:** the continuous-mode "peak" currents, 2.77 A and 24.6 A, are mid-ramp values. The peaks are about 3.05 A and 27.1 A.
- **p. 203:** the snubber's charging time uses 6.4 Ω where the page before works out 9.6 Ω. With 9.6 Ω it is 2.5 µs, not 3.7 µs. The period also prints as 2 µs once, where it means 20 µs.
- **p. 217:** the center tap current of 24.5 A uses 102 V. With the turns ratio of 2 that the book then chooses, the center tap sits at 98 V and the current is 25.5 A.
- **p. 225, Eq. 5.20:** the diode drop is left out, so the on-times in Table 5.2 read 2 to 3% low above 160 V. The two equations then no longer meet at 160 V.
- **p. 225, Table 5.2:** above 160 V the current column uses Eq. 5.21, which only holds while the pulses overlap. At 185 V the input power gives 16.3 A, not 13.1 A. The RMS column is up to 14% below what Eq. 5.22 gives: 24.6 A against 28.6 A at 50 V.
- **p. 247:** (L3 + L1)·C3 prints as 3.18 × 10⁻⁶. That is the square root of the product. The parts that follow, 0.95 µF and 10.6 µH, are right.
- **p. 248:** the diode's peak prints as 34.7/4. It should be 64.7/4. The 16.2 A result is right.
- **pp. 252–254:** the single-thyristor example does not work. With 0.024 µF each pulse holds 5.7 mJ, which is 214 W at 37.5 kHz, not 1000 W. The output also looks like 414 V to the primary, so the current cannot turn around and the thyristor never turns off. The lesson starts from values that do work.
- **p. 259:** the book says that two equal, fully coupled Cuk chokes have no ripple. Each keeps half. Zero ripple at one end needs a coupling of √(L2/L1).
- **p. 319:** the book reads a rise of 185 °C for the E55 core from its chart. The formula printed with the chart gives 205 °C.
- **p. 330–333:** the book says proximity loss grows exponentially with layers. Its own formula grows with the square of the layers.
- **pp. 377–383:** the EC41 core area is given as 106, 71 and 121 mm² in different places. The lesson uses 106 mm², so the flux swing is 45 mT, not 68 mT.
- **p. 399:** the Kool Mµ toroid needs about 220 turns, not 70. The book divides by 25.5 × 10⁻⁶ where it should be 25.5 × 10⁻⁹. With 70 turns the inductance is about 0.14 mH, not 1.2 mH.
- **p. 410:** the iron powder core loss prints as 13.4 W. Its own figures, 47.7 cm³ at 300 mW/cm³, give 14.3 W.
- **p. 420:** 2 A through 98 turns gives 20 oersteds, not 2. The choke then swings about 3.6 to 1 from 2 A to 20 A, not 5 to 1.
- **pp. 443–450:** the proportional base drive treats its transformer as ideal. With the 162 µH that the book works out, the transformer's own current reverses during a 10 µs pulse, and the base ends up with 83% of what a gain of 6 needs. About 250 µH or five base turns repair it.
- **p. 449:** one line prints N<sub>c</sub> = 6 turns where it means N<sub>b</sub>.
- **p. 469:** the gate's fall time prints as 270 µs. Its own formula gives 2.7 µs.
- **p. 480:** the duty cycle prints as 0.4%. It should be 0.4.
- **p. 538:** 14.4 turns are rounded down to 14. The ring then lets the last 0.1 µs of the pulse through, so the output stops at about 0.56 V when it is switched off. 15 turns block it all.
- **p. 548:** one line prints 63 where it means 635. The 19 W result is right.
- **p. 550, Eq. 11.2:** the resistor's heat is printed with V<sub>dc</sub>². It should be (2V<sub>dc</sub>)², as the worked example on p. 552 uses.
- **p. 552:** the 3.2 W in the transistor assumes an empty snubber capacitor. With the book's 714 Ω, some 10 V is left on it, and the loss is 3.7 W.
- **p. 555:** the ring current in the lossless snubber peaks after a quarter period, not half, and the diode stops it at half. The capacitor needs half a ring period, not a full one.
- **p. 557:** the book has 1.7 A still flowing in the transistor at the top of the spike. Section 11.4 sizes the capacitor so that the current has already reached zero.
- **p. 584:** the filter loss is read from a chart as 40 dB. Calculated, it is 39.1 dB, so R2 is about 90 kΩ, not 100 kΩ.
- **p. 591:** the 50 dB loss is 51.4 dB when calculated, so R2 is 74 kΩ, not 71 kΩ.
- **p. 592:** C1 is printed as 0.011 µF. Its own line works out at 0.0011 µF.
- **pp. 584 and 591:** both worked designs would oscillate if they lost some 21 to 23 dB of gain. The book explains this effect on p. 593 but does not say that its own designs have it.
- **p. 594:** the book says such an oscillation carries on once it has started. In the lesson's model it dies out when the gain returns.
- **pp. 595–597:** in the flyback, the filter pole should sit at twice the printed frequency, because the stage delivers fixed power and not fixed current. The book also leaves out the 2 to 1 divider at the error amplifier. Near the crossover the two cancel.
- **p. 612:** the resonant frequency prints once as 2.5 Hz where it means 2.5 MHz.
- **p. 621:** the book reads a frequency ratio of 1.15 from its chart for Q = 5. The formula gives 1.11.
- **pp. 622–623:** the book says that an LCC tank keeps more of its efficiency at light load. With equal capacitors it keeps about 79% of its current at a tenth of the load, just like the parallel tank. What it gains is a narrower frequency range. The printed LCC gain formula also mixes 8/π² with a load of 8R/π², which belong to different output filters.
- **p. 650:** the book says the output choke sets the ringing at the rectifier. The leakage inductance does. With typical values that is 36 MHz, not 6 MHz.
- **pp. 655–659:** the book blames the ledge for the drop of the 23 V output. The ledge appears on every winding in proportion to its turns. Diode and wiring drops explain all three measured values within 0.05 V.
- **pp. 687–688:** the choke is sized at the peak of the lowest line voltage. Its ripple is largest where the line passes half of the output voltage: 1.04 A at 250 V, against 0.92 A in the design case.
- **p. 689:** 378 µF comes from rounded steps. It is 376 µF.
- **p. 696:** at 10° the frequency is 91 kHz, not 99 kHz, once the off-time is added. The 20 kHz at 138 V belongs to 181 W. At the 80 W of the example it is 46 kHz.
- **p. 720:** the center tap peak prints as (2/π)V<sub>dc</sub>. It should be (π/2)V<sub>dc</sub>, which the book's 322 V uses. The 205 V in it is printed as 195 + 20.
- **pp. 722–727:** the choke's area is estimated by eye as 800 µV·s. It is 863 µV·s, so a ripple of ±20% needs 5 mH, not 4 mH. The core loss chart is then read with the whole flux swing where it expects half.
- **p. 730:** one line prints 0.412 × 0.5 = 0.291. It should be 0.412 × √0.5.
- **p. 733:** the ballast capacitor is found by subtracting the lamp voltage from the source voltage. Across a capacitor the two are a quarter cycle apart. The right value is 6.2 nF, not 7.7 nF. With 7.7 nF the lamp gets about 540 mA instead of 430 mA.
- **p. 757:** 5 V times 0.096 A prints as 0.70 W. It is 0.48 W, so the chip makes 3.15 W, not 3.4 W.
- **p. 766:** the ripple of the boost's output capacitor is counted as four load currents times the ESR, 0.96 V. The capacitor current swings by three, which gives 0.72 V, or 0.77 V with the ripple of the coil. The book also says that this ripple has twice the switching frequency. It has the same.
- **p. 774:** the control loss prints as 1.7 W. Its own figures give 1.55 W. The thermal resistance of the package prints as 25 °C/W where 2.5 is used.
- **p. 780:** the timing capacitor formula prints a factor of 0.0025. The discharge current of 0.25 mA makes it 0.00025.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20 or later. The browser test needs Python with Playwright. Set `CHROME_PATH` to use a Chrome you already have.

```
cd project
npm run build
npm test
npm run test:browser
```

| File | What it holds |
|---|---|
| `src/ch2.mjs` | The push-pull and forward converter models of Chapter 2, with their waveforms |
| `src/ch3.mjs` | The half-bridge and full-bridge models of Chapter 3 and the line rectifier, with their waveforms |
| `src/ch5.mjs` | The current-mode and current-fed models of Chapter 5, with their waveforms |
| `src/ch6.mjs`, `src/ch6.en.mjs`, `src/ch6.ui.js` | Chapter 6 in three files: models, boards and challenges, then the text, then the page wiring. New chapters follow this pattern: add the number to `NEW` in `build.mjs` |
| `src/ch8.*` to `src/ch10.*`, `src/ch13.*` to `src/ch17.*` | Chapters 8 to 10 and 13 to 17, the same way |
| `src/lib.mjs` | Helpers for the newer chapters |
| `src/loop.mjs` | The feedback loop models of Chapter 12 |
| `src/model.mjs` | The other circuit models and the waveforms, with no drawing or text |
| `src/problems.mjs` | Controls, ranges, book values and challenges |
| `src/strings.en.mjs`, `src/steps.en.mjs` | All the text. Another language is another pair of files |
| `src/board.mjs` | The drawn circuit boards |
| `src/app.js`, `src/page.css`, `src/board.css` | The page |
| `tests/` | `math.mjs` checks the models against the book and balances every waveform over a cycle. `browser.py` moves every control and solves every challenge at two screen sizes. Give it chapter numbers to test only those: `python3 tests/browser.py 12` |

## Limits

The models are the book's first-order formulas with ideal or near-ideal parts. Only the buck loss problem, the push-pull loss problem and Chapter 11 draw switching edges at their real length. Diode recovery and the ringing after the first spike are left out. Inductance values in the core problem are estimates between zero current and the one point the book gives. In Chapter 7, core loss between the points of the book's table is interpolated. Powder loss is assumed to grow with the square of the flux swing. Permeability curves pass through the book's readings and are estimates elsewhere. The foil model assumes a sine wave. In Chapter 3 the line rectifier has 0.5 Ω in series and 1 V per diode, the clamp diodes and magnetizing current are not drawn, and the shoot-through current is limited only by the wiring. In Chapter 5 the slope-compensation problem freezes the error amplifier and holds the output voltage, and the clamp in the current-fed bridge is set 30 V above the highest input. In Chapter 11 the transistor current falls in a straight line, the primary current rises by a quarter during the on-time, and the magnetizing current is taken as 0.35 A. The safe area is read off the book's printed curve. In Chapter 12 the signals are averages over each switching cycle, so the switching ripple is not drawn and results near half the switching frequency are not reliable. The load-step waveforms assume a 14 V pulse and a 4.2 V ramp, which keep the book's gain and leave the on-time room to grow. In Chapter 13 the gain curves use the first harmonic only, as in the book. In Chapter 15 the switching ripple is worked out at one point of the line cycle at a time. In Chapter 16 the lamp is a resistance that falls with current, and a lamp that has not struck is only a large resistance. In Chapter 17 the loop is a small-signal model without current limits, and burst mode sends one pulse at a time. Don't use the lesson to sign off a design. A real supply can hold a lethal charge after it is unplugged.

All 17 chapters are covered, but not every section. Sections 1.3.8, 2.2.7, 2.2.14, 2.3.10, 2.3.11, 3.2.5, 4.9, 4.10, 5.6.6.8, 6.4.4, 8.3.4, 8.3.6, 9.2.11, 9.2.13, 12.19, 14.2, 16.6.7, 16.8, 16.10, 17.3.4, 17.3.11 and 17.4 are missing, and so are the common-mode choke and rod-core parts of Chapter 7.

## Sources and third-party parts

Problem and page numbers follow Abraham Pressman, Keith Billings and Taylor Morey, *Switching Power Supply Design*, third edition (McGraw-Hill, 2009). The wording, drawings and solutions here are new, and the book is not included.

The drawing kit in `project/kit` is under the MIT license, in the `LICENSE` file of that folder. The Barlow typeface in `project/fonts` is under the SIL Open Font License, in `Barlow-OFL.txt`.

## Get the book

This lesson is an unofficial study aid. It isn't affiliated with or endorsed by the authors or publishers, and it doesn't replace the book. Please buy from the original publisher:

- A. Pressman, K. Billings and T. Morey, *Switching Power Supply Design* (3rd edition, McGraw-Hill, 2009): [McGraw Hill](https://www.mhprofessional.com/9780071482721-usa-switching-power-supply-design-3rd-ed-group)
