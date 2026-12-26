# Signals and Systems

An interactive lesson for complete beginners. Each idea starts as a picture you can move, and the calculus behind it comes next. It opens with a crank that draws a wave and a spring-and-damper bench that smooths it, then works through sampling, convolution, harmonics, filters and stability. The second half goes on to Laplace and z-transforms, Bode plots, state space, digital filters, correlation, pictures and wavelets. Every chapter of the two main books has at least one step. Red ink is always the input and blue ink is always the output. It reads in English, Spanish, Portuguese and Tagalog.

## See it

<p>
<a href="promo/facebook-reel-signals-from-zero.mp4"><img src="promo/preview-reel-signals-from-zero.gif" width="38%" alt="Moving preview: a crank draws a wave, a spring bench smooths one, and smooth waves stack into a square"></a>
<a href="promo/facebook-video-hear-a-square-wave.mp4"><img src="promo/preview-video-hear-a-square-wave.gif" width="55%" alt="Moving preview: a square wave is built from smooth waves, then filtered"></a>
</p>

Full videos: [signals from zero, 31 seconds](promo/facebook-reel-signals-from-zero.mp4) and [hear a square wave, 22 seconds](promo/facebook-video-hear-a-square-wave.mp4). Both have music.

<p>
<img src="promo/facebook-1-a-crank-draws-a-wave.png" width="48%" alt="A drawn machine whose turning crank moves a red pen and draws a wave">
<img src="promo/facebook-2-red-in-blue-out.png" width="48%" alt="A spring-and-damper bench: a red pen draws the input and a blue pen draws the smaller output">
<img src="promo/facebook-3-a-wave-that-isnt-there.png" width="48%" alt="A 9 Hz wave measured 10 times a second looks like a 1 Hz wave">
<img src="promo/facebook-4-square-from-smooth.png" width="48%" alt="One, two, four and eight smooth waves added together, getting closer to a square wave">
<img src="promo/facebook-5-four-languages.png" width="48%" alt="The same lesson page in English, Spanish, Portuguese and Tagalog">
</p>

## Use it

Download [signals-and-systems.html](signals-and-systems.html) and open it in a browser. It is one file and works offline, apart from the Archivo and STIX Two Text fonts, which fall back to system fonts. Progress and most answers are saved in that browser only.

## Steps

| Step | What it covers |
|---|---|
| Signals | Amplitude, frequency and phase |
| Simple shapes | Impulse, step and ramp, and sliding or flipping a signal |
| Sampling | How fast to sample, and what goes wrong below that |
| Slope and area | The derivative and the integral, and how step, ramp and impulse are linked |
| Systems | Input, output and time constant, as a machine, an RC circuit and one line of code, then as a differential equation |
| Two rules | Linear and time-invariant |
| Convolution | Predicting any output from one tap, first as a sum and then as an integral |
| Harmonics | Building a wave from sinusoids, drawing your own, hearing the result, and the integral behind each bar |
| Filters | Frequency response and cutoff, worked out from the differential equation, and the Fourier transform |
| Stability | Poles on the round map and on the s-plane, and the Laplace transform |
| Energy | Energy, average power and RMS |
| Laplace | Partial fractions, the transform rules, zeros on top of poles |
| Feedback | Block diagrams, closed loops, circuits as impedances, op-amp amplifiers and integrators |
| Bode plots | Decibels, straight-line plots, phase and phase margin |
| One-time signals | The Fourier transform: width, delay, moving a spectrum, energy |
| Phase | Sizes from one shape and phases from another, for signals and for pictures |
| z-transform | Region of convergence, inverse transforms, difference equations with a past |
| Build one | Set five numbers to make a digital system and watch it run |
| Car ride | A quarter-car suspension rig on curbs, potholes and washboard roads: natural frequency and damping |
| Balance | An inverted pendulum: hold it up by hand, then with proportional and integral feedback |
| Motor | A telescope on a turntable: two gains, two poles, wind |
| State space | Two water tanks: state, matrices, eigenvalues and paths in the state plane |
| Filter design | Drag poles and zeros and watch the frequency response, then take a whistle out of a note by ear |
| Radio | Amplitude modulation, sidebands and an envelope detector you can listen to |
| Spectrum | The DFT, leakage, windows and telling two close frequencies apart |
| Arrows | The DTFT as arrows laid end to end, the FFT and circular convolution |
| Inside the FFT | An 8-sample butterfly diagram you can trace back |
| Echo and noise | Deconvolution, comb filters and cleaning a signal with a threshold |
| Digital filters | FIR filters by windowing, IIR filters by sampling and by the bilinear transform |
| Rates and bits | Downsampling, upsampling, bits and oversampling |
| Find a pulse | Correlation, spectrograms and changing the sampling rate |
| Heartbeat | Autocorrelation and matched filters |
| Pictures | Kernels you can draw under, edges, blur, and restoring a blurred picture |
| Stripes | The frequencies inside a picture |
| Wavelets | The Haar transform, compression and compressed sensing |
| What next | Which Fourier tool to use, a table from book chapters to steps, and the symbols |

There are 146 problems in all:

- **130 live problems**, most with numbers from Ulaby and Yagle and a few from Sundararajan. Drag any value and the plot, the answers and the working follow. Predict what will happen before you look, press **Test me** for fresh numbers, or press **Match it** to find the hidden numbers behind a dashed curve. Six problems have no curve that changes, so they skip Match it.
- **16 practice problems** with hints and full working.

Each step also has goals to reach with the controls ("Find it yourself") and a quick check. Your progress is saved in your browser only.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20 or later, and Chrome or Chromium for the test.

```
cd project
node build.mjs
node test.mjs
node test-live.mjs
```

| File | What it holds |
|---|---|
| `build.mjs` | The words, layout and styles, and the script that builds the page |
| `lesson.js` | Everything that moves or responds, the quick checks and the practice problems |
| `bench.mjs` | The crank recorder and the spring bench |
| `i18n.js`, `lang-es.js`, `lang-pt.js`, `lang-tl.js` | Languages: English, Spanish, Portuguese and Tagalog |
| `texts.mjs` | Lists the English texts in the code, for the test |
| `test.mjs` | Solves every problem in a browser, in every language, and checks key numbers against the books |
| `rigs.mjs` | The car suspension rig and the balance cart |
| `chapters.mjs` | The words and layout of the 12 steps from Laplace to wavelets |
| `labs2.js` | Everything that moves in those 12 steps, and their missions |
| `rigs2.mjs` | The two water tanks |
| `chapters2.mjs`, `labs3.js`, `rigs3.mjs` | The seven steps from Energy to Stripes: words, moving parts, and the telescope |
| `live.js`, `live2.js`, `live3.js`, `live4.js` | The 130 live problems: one entry each, with the model, plot, working and the book's printed answer |
| `labs.js` | The car ride, balance, filter design, radio and spectrum steps, and the missions |
| `finish.js` | Quick checks, score and start-up |
| `test-live.mjs` | Checks every live problem against the book, every slider at both ends, and that every mission can be reached |
| `promo/` | The scripts that make the pictures and videos in `../promo`; `make.mjs` says how to run them, and `sound.py` adds the music |

## Languages

Pick a language at the top of the page, or add `?lang=es`, `?lang=pt` or `?lang=tl` to the address. Otherwise the page follows your last choice, then your browser. English is the text in the code. Each `lang-*.js` file maps it to a translation, and a missing entry falls back to English. When you change an English sentence, change its key in the three files too; the test lists any you miss. Numbers keep a decimal point in every language, and the answer boxes accept a comma as well. The translations haven't been reviewed by a native-speaking engineer yet.

## Limits

This is a teaching model. The workplace examples are there to show where an idea turns up. Don't design or set real equipment from them.

## Sources and third-party parts

The lesson follows D. Sundararajan, *A Practical Approach to Signals and Systems* (Wiley, 2008). Eleven of the practice problems are adapted from A. Palamides and A. Veloni, *Signals and Systems Laboratory with MATLAB* (CRC Press, 2011), and each one names the problem it comes from. The five calculus problems, the explanations and the drawings are new, and none of the books is included.

The live problems, and the steps from Laplace to wavelets, follow F. T. Ulaby and A. E. Yagle, *Signals and Systems: Theory and Applications*, 2nd edition (Michigan Publishing, 2024). Each problem names its exercise and page, or says that its numbers are ours. The colours follow that book too.

Two printed results there don't hold up. In Examples 2-17(c) and 2-18(b), the underdamped car responses don't satisfy the book's own equation 2.158. The lesson uses the corrected response and says so on that problem. Exercise 5-9(c) prints an angle of −36.9°, but part (b) of the same exercise gives a circuit whose angle is −53.1°.

The drawing kit in `project/kit` and the browser tools in `project/tools` are under the MIT license, in the `LICENSE` file of each folder.

## Get the books

This lesson is an unofficial study aid. It isn't affiliated with or endorsed by the authors or publishers, and it doesn't replace the books. Please buy from the original publisher:

- D. Sundararajan, *A Practical Approach to Signals and Systems* (Wiley, 2008): [Wiley](https://www.wiley.com/en-us/A+Practical+Approach+to+Signals+and+Systems-p-9780470823545)
- A. Palamides and A. Veloni, *Signals and Systems Laboratory with MATLAB* (CRC Press, 2011): [CRC Press](https://www.crcpress.com/Signals-and-Systems-Laboratory-with-MATLAB/Palamides-Veloni/9781439830550)
- F. T. Ulaby and A. E. Yagle, *Signals and Systems: Theory and Applications* (2nd edition, Michigan Publishing, 2024): [Michigan Publishing](https://services.publishing.umich.edu/Books/S/Signals-and-Systems2)
