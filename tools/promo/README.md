# Promo tools

These scripts make the promo videos and pictures for seven lessons: Maxwell's equations, power electronics, power engineering, predictive control, resonant converters, substation automation and switching power supplies. The other four lessons have their own scripts or finished files in their folders.

The scripts open the real lesson, take one drawing out of the page, and step the page's clock frame by frame while they move its sliders. The numbers on screen are read from the lesson, so the promos stay true if a lesson changes and you render again.

You need Python with Playwright and NumPy, Chromium, and ffmpeg.

```
cd tools/promo
python3 film.py stills maxwells-equations       # check frames in /tmp/promo
python3 film.py pictures maxwells-equations     # the pictures
python3 film.py video maxwells-equations reel   # or feed
```

| File | What it holds |
|---|---|
| `scenes.py` | Every scene: which drawing, which slider moves, the captions and the readings shown |
| `film.py` | The filming, the layout and the end card |
| `stage.js` | Runs in the page: the clock, the sliders and the readings |
| `sound.py` | The music, the clicks and the note that follows a reading |

The font is Barlow, under the SIL Open Font License, from `electrical-machines-course/fonts`.
