# Inside a microcontroller, in ten problems

An interactive lesson on how an STM32 chip behaves: pins, timers, interrupts, serial lines, converters and DMA. You need no board and no tools. Guess what will happen, move a control, and watch the parts on the drawn bench respond. The theory comes after, as the explanation.

<p>
<img src="preview-uart.png" width="48%" alt="A UART frame drawn as tall and short blocks. The receiver's clock runs 7% fast, so its last samples are red and the screen shows a framing error">
<img src="preview-adc.png" width="48%" alt="A 12-bit conversion drawn as weights of halving size, sorted into trays marked rejected, to try and kept">
</p>

## Use it

Download [embedded-stm32.html](embedded-stm32.html) and open it in a browser. It is one file and works offline, on a phone too. It is in English. You need basic algebra.

Each problem has a prediction, controls, the theory, a solution worked with your own numbers, a plot and one more question.

## Problems

The book is an EPUB with no printed page numbers, so the references give the chapter and the section or demonstration title instead.

| Problem | Where in the book | Checked against |
|---|---|---|
| Output pin | Chapter 5, "GPIO Pin Hardware" and "LED Test Demonstration" | The book's reset values and mode codes. The LED current is based on the project |
| Input pin | Chapter 5, "GPIO Pin Hardware" and "Push-Button Test Demonstration" | The book's high and low states. The charging time is checked against the exact formula |
| Timer | Chapter 7, "Update Event Calculation" and the blink demonstrations | Book answer, 1.0 s |
| Interrupt | Chapter 6, "Interrupt Process", Figure 6-2 | The book's 12 cycles. Handler, loop and event numbers are added |
| UART frame | Chapter 8, "UARTs and USARTs" and "USART Configuration", Figure 8-1 | The book's byte and settings. The timing is checked against the exact formula |
| Three buses | Chapter 1, "Bit Serial Ports" | Based on the project. The clock rates are the book's |
| ADC | Chapter 9, "ADC Functions" and "ADC Module with HAL" | Book answer, 0101, and the cycle counts |
| Sensor and filter | Chapter 9, "ADC Demonstration", Figure 9-10 | The book's sensor equation and 15 readings. The averaging filter is added, not from the book |
| PWM and servo | Chapter 10, Demonstrations One and Four, Tables 10-1 and 10-2 | Book answers, all 12 rows of Table 10-1 |
| DAC and DMA | Chapter 11, "DAC Principles", Demonstrations Two and Three, Table 11-1 | Book answers, 66.67 Hz and all 8 rows of Table 11-1 |

Values that are not from the book are marked "added" in the lesson.

Chapters 2, 3 and 4 (tools, CubeMX and the first project) are not covered. Neither are the pin speed test of chapter 5, the RGB LED of chapter 10, the general DMA setup of chapter 11, or the board options and watchdogs of chapter 1. The LED dimming demonstration (chapter 10) and the USART receive demonstration (chapter 8) are also left out. The book has no digital filter and no I2C or SPI project.

## Where the book's numbers disagree

The lesson explains each of these where it comes up.

- **Chapter 6** gives 1.5 µs for 12 cycles at 80 MHz. It is 0.15 µs. The text also says 12 registers are saved, while Figure 6-2 lists 8.
- **Chapter 7** divides the clock by the two register factors, which gives restarts per second, but labels the result in seconds. The two agree only in its example, where both are 1. The demonstrations store 500 and 250, which give 0.501 s and a 0.502 s blink, not 0.5 s.
- **Chapter 8** draws the start and stop bits 1.5 bits long, 11 bit times in all. A standard frame, and the book's own setting, is 10.
- **Chapter 9** says the third comparison gives 0, but Figure 9-3 labels it 1. It equates 4,095 with roughly 5 V, gives a 3.3 V reference, and uses a measured 0.452 mV per count. A 3.3 V reference gives 0.806 mV. The readings in Figure 9-10 are all whole millivolts, which 0.452 would not produce.
- **Chapter 9** lists sampling times from 3 cycles up. Its program uses 1.5.
- **Chapter 10** puts the prescaled clock at 977 kHz. It is 97.6 kHz. Its tick of 10.23 µs divides by 655 where the hardware divides by 656, so the tick is 10.25 µs and the period 20.10 ms, not 20.05 ms. Compare values 98, 148 and 196 give −59.5°, 2.0° and 61.1° instead of −60°, 0° and 60°.
- **Chapter 10** explains duty cycle with a formula and a figure for PWM mode 2. Its program and Table 10-1 use mode 1.
- **Chapter 11** says the timer period must be 13,334. That is the sample rate. The register holds 4799.
- **Chapter 11** says each step of the triangle wave waits 1 ms. A thousand steps would then take 1 s, but the book measured 1.626 ms. The listing asks for a delay of 0.001 ms in a function that takes whole milliseconds. The peak is 3.22 V, not 3.3 V.
- **Chapter 1** calls 1 MHz nonstandard for I2C. The current specification includes it as Fast-mode Plus.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 22 or later, and nothing to install. The browser test uses a Chromium or Chrome already on the computer, or set `CHROME` to its path.

```
cd project
npm run build
npm test
node tests/browser.mjs desktop
node tests/browser.mjs phone
```

| File | What it holds |
|---|---|
| `src/model.mjs` | Every formula, as plain functions |
| `src/strings.js` | All the wording, in one object, ready for other languages |
| `src/problems.js` | Controls, starting values and plots |
| `src/figures.js` | The drawn benches |
| `src/app.js`, `src/style.css` | The page |
| `tests/` | `book-values.mjs` checks the formulas against the book and sweeps every input. `browser.mjs` moves every control to both ends |

## Limits

The models are ideal. LED voltage, pull-up size, wire capacitance, handler length and event rate are typical values, not the book's. Heights in the sensor drawing and lengths in the bus drawing are scaled to fit, as the plots and tables show.

The lesson is for learning. Before you wire a real board, check the data sheet. Keep analog inputs at or below 3.3 V, and power a servo from its own supply with the grounds joined, as the book does.

## Credits

The problems come from *Programming with STM32: Getting Started with the Nucleo Board and C/C++* by Donald Norris (McGraw-Hill Education, 2018), restated in new words. The book is not in this folder, and its listings are not copied. This is an unofficial study aid, not affiliated with or endorsed by the author, the publisher or STMicroelectronics.

The drawings use the anatomy kit (`project/kit/`, MIT license).
