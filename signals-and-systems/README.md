# Signals and Systems

An interactive lesson for complete beginners, with no calculus. It opens with a crank that draws a wave and a spring-and-damper bench that smooths it, then works through sampling, convolution, harmonics, filters and stability. Red ink is always the input and blue ink is always the output.

## Use it

Download [signals-and-systems.html](signals-and-systems.html) and open it in a browser. It is one file and works offline, apart from the Archivo and STIX Two Text fonts, which fall back to system fonts. Progress and most answers are saved in that browser only.

## Steps

| Step | What it covers |
|---|---|
| Signals | Amplitude, frequency and phase |
| Simple shapes | Impulse, step and ramp, and sliding or flipping a signal |
| Sampling | How fast to sample, and what goes wrong below that |
| Systems | Input, output and time constant, as a machine, an RC circuit and one line of code |
| Two rules | Linear and time-invariant |
| Convolution | Predicting any output from one tap |
| Harmonics | Building a wave from sinusoids, drawing your own, and hearing the result |
| Filters | Frequency response and cutoff |
| Stability | Poles inside, on and outside the circle |
| Build one | Set five numbers to make a digital system and watch it run |
| What next | Which Fourier tool to use, a reading order and the symbols |

There are nine quick checks and eleven practice problems with hints and full working.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20 or later, and Chrome or Chromium for the test.

```
cd project
node build.mjs
node test.mjs
```

| File | What it holds |
|---|---|
| `build.mjs` | The words, layout and styles, and the script that builds the page |
| `lesson.js` | Everything that moves or responds, the quick checks and the practice problems |
| `bench.mjs` | The two drawn machines |
| `test.mjs` | Solves every problem in a browser and checks key numbers against the books |

## Limits

This is a teaching model. The workplace examples are there to show where an idea turns up. Don't design or set real equipment from them.

## Sources and third-party parts

The lesson follows D. Sundararajan, *A Practical Approach to Signals and Systems* (Wiley, 2008). The practice problems are adapted from A. Palamides and A. Veloni, *Signals and Systems Laboratory with MATLAB* (CRC Press, 2011), and each one names the problem it comes from. The explanations and drawings here are new, and neither book is included.

The drawing kit in `project/kit` and the browser tools in `project/tools` are under the MIT license, in the `LICENSE` file of each folder.
