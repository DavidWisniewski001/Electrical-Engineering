# Electrical machines, on the bench

An interactive course that follows the eight chapters of J. F. Gieras, *Electrical Machines: Fundamentals of Electromechanical Energy Conversion*. Each chapter has a machine you can run, short lessons with book page numbers, three experiments, three calculation types with new numbers each time, and six questions. A review page brings questions back at growing intervals, and an exam covers all eight chapters.

**Build a motor** is a separate section. Starting from a steel blank, you size the core, punch the stator slots, wind it, build a cage or magnet rotor, slide the rotor in and test the result against a specification. The last step, *Vendor questions*, is a practice conversation: a pretend stator vendor asks what a real one would need and reacts to your design. Nothing is sent or ordered. The stock core sizes come from jystator.com, read on 24 December 2026, and this project has no connection with them.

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
| `design-model.js` | Motor design calculations: dimensions in, performance out |
| `design-bench.js`, `design.css` | The assembly bench and the enlarged slot |
| `design-buy.js` | Practice vendor questions and the request sheet |
| `i18n.js`, `lang-es.js`, `lang-pt.js`, `lang-tl.js` | Languages: English, Spanish, Portuguese and Tagalog |
| `design-app.js` | The builder's jobs, steps, checks and saved designs |

After a change, run the tests and rebuild the single file:

```
node tests/book.test.cjs
node tests/content.test.cjs
node tests/design.test.cjs
node tests/vendor.test.cjs
node tests/languages.test.cjs
python3 tools/pack.py
```

## Limits

The simulators are teaching models, mostly without saturation or skin effect. The motor builder uses standard textbook leakage terms, an estimated temperature rise and no skew, and its pull-out torque reads high. Don't size real equipment from any of it. The book itself is not included.

## Third-party parts

`kit.js` is under the MIT licence (`kit-LICENSE.txt`). The Barlow fonts are under the SIL Open Font License (`fonts/OFL.txt`).

## Languages

Pick a language in the top bar, or add `?lang=es`, `?lang=pt` or `?lang=tl` to the address. English is the text in the code; each `lang-*.js` file maps it to a translation, and a missing entry falls back to English. When you change an English sentence, change its key in the three files too. The translations haven't been reviewed by a native-speaking engineer yet. Section titles under *Read next* stay in English to match the printed book.
