# Linear Position Sensors

An interactive lesson on how machines measure a straight-line position. One drawn test bench carries six sensors, cut open so you can see what each one measures. Drag the carriage and an oscilloscope on the bench shows the signal.

<p>
<a href="promo/facebook-reel-time-a-twist.mp4"><img src="promo/preview-reel-time-a-twist.gif" width="38%" alt="Moving preview: a twist travels along a wire to a pickup coil, then other sensors run on the same bench"></a>
<a href="promo/facebook-video-plc-reading.mp4"><img src="promo/preview-video-plc-reading.gif" width="55%" alt="Moving preview: a potentiometer reading drops when a PLC input is connected"></a>
</p>

## Use it

Download [linear-position-sensors.html](linear-position-sensors.html) and open it in a browser. It is one file and works offline. Progress is saved in that browser only.

## Sections

| Section | What it covers |
|---|---|
| Vocabulary | Position or displacement, absolute or incremental, contact or contactless |
| Accuracy | Four ways to state nonlinearity, and combining errors |
| Potentiometer | A sliding voltage divider, and what a load does to it |
| Capacitive | Plate overlap, gap, insulator and sideways movement |
| LVDT | A transformer with a moving core, the null and demodulation |
| Hall and magnetoresistive | A row of chips read coarse and fine |
| Magnetostrictive | Timing a twist in a wire |
| Encoder | Quadrature counting, binary and Gray code, and a power cut |
| Choose one | A picker that says which sensors fit a job, and why the others don't |

There are nine questions you can test on the bench, and nine problems with sliders. Solve one and a graph shows how each variable moves the answer.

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
| `problems.js` | The nine problems: numbers, answers, working and targets |
| `stations.js` | The six sensors: drawings and models |
| `engine.js` | The shared test bench |
| `test.mjs` | Checks the models and every problem against separate arithmetic |
| `film/` | Makes the videos and pictures in `promo/`. `film.mjs` needs ffmpeg, Chrome and the `playwright` package. Run `sound.py` after it to add the music and effects; it needs Python with numpy and scipy |

## Limits

This is a teaching model. Component values, coil voltages and field shapes are chosen to show the behavior, not to match one product. The sensor limits come from a 2004 book, and the nonlinearity of capacitive sensors and encoders is an estimate. Check a current datasheet before you specify a sensor.

## Sources and third-party parts

The lesson follows David S. Nyce, *Linear Position Sensors: Theory and Application* (Wiley, 2004). The explanations, drawings and problems here are new, and the book is not included.

The drawing kit in `project/kit` is under the MIT license, in its `LICENSE` file. The Barlow fonts in `project/fonts` are under the SIL Open Font License, in `OFL.txt`.
