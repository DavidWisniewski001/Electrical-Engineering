# Promo tools

These scripts make the video that runs through all 11 lessons, and the promo videos and pictures for seven of them. The other four (circuit analysis, electrical machines, position sensors, signals and systems) have their own films. For those, `film.py older` adds the opening hook, plus music where a film had none.

The scripts open the real lesson, take one drawing out of the page, and step the page's clock frame by frame while they move its sliders. The numbers on screen are read from the lesson, so the promos stay true if a lesson changes and you render again.

You need Python with Playwright, NumPy and SciPy, Chromium, and ffmpeg.

```
cd tools/promo
python3 film.py stills maxwells-equations       # check frames in /tmp/promo
python3 film.py pictures maxwells-equations     # the pictures
python3 film.py video maxwells-equations reel   # or feed
python3 film.py showcase reel                   # every lesson in one video, or feed
python3 film.py older circuit-analysis reel     # or feed
python3 poster.py                               # the tile picture
```

| File | What it holds |
|---|---|
| `scenes.py` | Every scene: which drawing, which slider moves, the captions and the readings shown |
| `film.py` | The filming, the layout and the end card |
| `stage.js` | Runs in the page: the clock, the sliders and the readings |
| `music.py` | The music: drums, bass, chords and a tune at 120 beats a minute, with a different key and pattern for each lesson |
| `poster.py` | The picture with one tile per lesson |

The font is Barlow, under the SIL Open Font License, from `electrical-machines-course/fonts`.
