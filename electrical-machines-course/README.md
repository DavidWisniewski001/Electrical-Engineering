# Electrical machines, on the bench

An interactive course that follows the eight chapters of J. F. Gieras, *Electrical Machines: Fundamentals of Electromechanical Energy Conversion*. Each chapter has a machine you can run, short lessons with book page numbers, three experiments, three calculation types with new numbers each time, and six questions. A review page brings questions back at growing intervals, and an exam covers all eight chapters.

## Use it

Download [electrical-machines-course.html](electrical-machines-course.html) and open it in a browser. It is one file and works offline. Progress is saved in that browser only.

## Change it

Open `index.html` in a browser to run the source directly; there is no build step.

| File | Contents |
|---|---|
| `content.js` | Lessons, experiments, calculations, questions and notes on misprints in the book |
| `model.js` | The physics behind each simulator |
| `bench.js`, `bench.css` | The drawings of the bench and machines |
| `app.js` | Controls, charts, quizzes, exam and saved progress |
| `kit.js` | Isometric drawing kit |

After a change, run the tests and rebuild the single file:

```
node tests/book.test.cjs
node tests/content.test.cjs
python3 tools/pack.py
```

## Limits

The simulators are teaching models, mostly without saturation or skin effect. Don't size real equipment from them. The book itself is not included.

## Third-party parts

`kit.js` is under the MIT licence (`kit-LICENSE.txt`). The Barlow fonts are under the SIL Open Font License (`fonts/OFL.txt`).
