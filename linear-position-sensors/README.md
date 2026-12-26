# Linear Position Sensors

An interactive lesson on how machines measure a straight-line position. One drawn test bench carries seven sensors, cut open so you can see what each one measures. Drag the carriage and an oscilloscope on the bench shows the signal.

It covers all ten chapters of David S. Nyce's *Linear Position Sensors: Theory and Application*. The last section of the lesson lists the book's 104 sections and links each one to the part that teaches it.

<p>
<a href="promo/facebook-reel-time-a-twist.mp4"><img src="promo/preview-reel-time-a-twist.gif" width="38%" alt="Moving preview: a twist travels along a wire to a pickup coil, then other sensors run on the same bench"></a>
<a href="promo/facebook-video-plc-reading.mp4"><img src="promo/preview-video-plc-reading.gif" width="55%" alt="Moving preview: a potentiometer reading drops when a PLC input is connected"></a>
</p>

## Use it

Download [linear-position-sensors.html](linear-position-sensors.html) and open it in a browser. It is one file and works offline. Progress is saved in that browser only.

## Sections

| Section | What it covers |
|---|---|
| Vocabulary | Position or displacement, absolute or incremental, contact or contactless, and rating each technology |
| Accuracy | Four ways to state nonlinearity, and combining errors |
| Datasheet | Zero and span, repeatability, hysteresis, drift, calibration and reliability |
| Signals | Response time, eight output types, and a 4 to 20 mA loop |
| Harsh places | Vibration, spikes, supply voltage and hazardous areas |
| Potentiometer | A sliding voltage divider, what a load does to it, and element materials |
| Capacitive | Plate overlap, gap, insulator, circuits, guards and interference |
| Inductive | One coil and a sliding core, and what heat does to it |
| LVDT | A transformer with a moving core, core length, carrier, demodulation and filtering |
| Hall and magnetoresistive | A row of chips read coarse and fine, AMR, GMR and bridges |
| Magnetostrictive | Timing a twist in a wire, and several magnets on one wire |
| Encoder | Quadrature counting, binary and Gray code, a power cut, and cleaning up a noisy signal |
| Choose one | A picker that says which sensors fit a job, and why the others don't |
| Chapters | Where each section of the book is covered |

Under each of the seven benches is a full-size oscilloscope. Shake the carriage, make it jump or push it steadily, change the drive signal, and see what the sensor puts out.

There are 13 questions you can test, 7 bench tasks, 20 smaller figures with live controls, and 12 problems with sliders. Solve one and a graph shows how each variable moves the answer.

## Change it

The source is in `project/`. Edit it there and rebuild. Don't edit the built HTML by hand. You need Node 20 or later.

```
cd project
node build.mjs
node test.mjs
```

| File | What it holds |
|---|---|
| `lesson.html` | The words, layout and styles |
| `lesson.js` | Controls, charts, questions, problems and the picker |
| `waves.js` | The oscilloscopes: motion, drive signals and waveforms |
| `demos.js` | The smaller figures with live controls |
| `models.js` | The arithmetic behind those figures |
| `book.js` | The list of chapters and where each section is taught |
| `problems.js` | The twelve problems: numbers, answers, working and targets |
| `stations.js` | The seven sensors: drawings and models |
| `engine.js` | The shared test bench |
| `test.mjs` | Checks the models and every problem against separate arithmetic |
| `film/` | Makes the videos and pictures in `promo/`. `film.mjs` needs ffmpeg, Chrome and the `playwright` package. Run `sound.py` after it to add the music and effects; it needs Python with numpy and scipy |

## Limits

This is a teaching model. Component values, coil voltages and field shapes are chosen to show the behavior, not to match one product. The sensor limits come from a 2004 book, and the nonlinearity of capacitive sensors and encoders is an estimate. Check a current datasheet before you specify a sensor.

The part on hazardous areas is for learning only. Do not use it to design, install or approve equipment.

Three figures printed in the book look wrong, and the lesson says so where they come up: the three-sigma result in section 2.9, the 28% reliability example in section 2.17 (it should be 59%), and copper's temperature coefficient in section 5.6.

## Sources and third-party parts

The lesson follows David S. Nyce, *Linear Position Sensors: Theory and Application* (Wiley, 2004). The explanations, drawings and problems here are new, and the book is not included.

The drawing kit in `project/kit` is under the MIT license, in its `LICENSE` file. The Barlow fonts in `project/fonts` are under the SIL Open Font License, in `OFL.txt`.

## Get the book

This lesson is an unofficial study aid. It isn't affiliated with or endorsed by the authors or publishers, and it doesn't replace the book. Please buy from the original publisher:

- D. S. Nyce, *Linear Position Sensors: Theory and Application* (Wiley, 2004): [Wiley](https://www.wiley.com/en-us/Linear+Position+Sensors%3A+Theory+and+Application-p-9780471474272)
