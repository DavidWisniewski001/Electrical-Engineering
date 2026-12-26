"""Sound for the promo videos. A soft plucked pattern runs underneath, button presses click, and one held tone follows a reading:
when the number on screen rises, so does the note."""
import math, re, wave
import numpy as np

SR = 48000; TAU = 2 * math.pi
UNIT = {'n': 1e-9, 'µ': 1e-6, 'm': 1e-3, 'k': 1e3, 'M': 1e6}


def number(s):
    """'1.13 V' -> 1.13, '136 mV' -> 0.136. None when there is no number."""
    m = re.match(r'([−-]?[\d,]*\.?\d+)\s*([nµmkM](?=[A-Za-zΩ]))?', s)
    return None if not m else abs(float(m[1].replace(',', '').replace('−', '-'))) * UNIT.get(m[2], 1)


def make(path, L, scenes, logs):
    end = sum(s['dur'] for s in scenes); n = round((end + 4) * SR); out = np.zeros((n, 2)); key = L['key']; rng = np.random.default_rng(7)

    def add(t0, x, pan=0.0):
        i = round(t0 * SR); x = x[:max(0, n - i)]
        out[i:i + len(x), 0] += x * math.sqrt((1 - pan) / 2); out[i:i + len(x), 1] += x * math.sqrt((1 + pan) / 2)

    def pluck(t0, f, g, pan=0.0, d=.6):
        t = np.arange(round(d * 5 * SR)) / SR
        add(t0, g * np.minimum(1, t / .005) * (np.exp(-t / d) * np.sin(TAU * f * t) + .3 * np.exp(-t / (d * .4)) * np.sin(2 * TAU * f * t) + .12 * np.exp(-t / (d * .2)) * np.sin(3 * TAU * f * t)), pan)

    def click(t0, g=.35):
        t = np.arange(round(.12 * SR)) / SR; noise = np.convolve(rng.uniform(-1, 1, len(t)), np.ones(5) / 5, 'same')
        add(t0, g * (noise * np.exp(-t / .008) + .4 * np.sin(TAU * 1500 * t) * np.exp(-t / .012) + .8 * np.sin(TAU * 180 * t) * np.exp(-t / .03)))

    steps = [1, 1.5, 2, 2.5, 1.5, 2, 3, 2.5]; beat = .4; k = 0
    while k * beat < end - .2:
        pluck(k * beat, key * steps[k % 8], .062 * (.7 if k % 8 else 1), .35 if k % 2 else -.35, .45)
        if k % 8 == 0: pluck(k * beat, key / 2, .1, 0, 1.3)
        k += 1
    t0 = 0
    for s, log in zip(scenes, logs):
        for a, _ in s.get('acts', []): click(t0 + a)
        if 'tone' in s:
            v = [number(row[s['tone']][1]) for row in log]; v = np.array([0 if x is None else x for x in v], float); lo, hi = v.min(), v.max()
            if hi > lo:
                if lo > 0 and hi / lo > 8: v, lo, hi = np.log(v), math.log(lo), math.log(hi)
                pitch = key * 2 ** ((v - lo) / (hi - lo) * 1.5)
                move = np.abs(np.gradient((v - lo) / (hi - lo))) > 4e-4
                loud = np.convolve(np.pad(move.astype(float), 12, 'edge'), np.ones(25) / 25, 'valid')[:len(v)]
                m = round(s['dur'] * SR); x = np.arange(m) / SR * 30; f = np.interp(x, np.arange(len(v)), np.convolve(np.pad(pitch, 3, 'edge'), np.ones(7) / 7, 'valid')); g = np.interp(x, np.arange(len(v)), np.minimum(1, loud * 1.6))
                e = np.minimum(1, np.minimum(np.arange(m), np.arange(m)[::-1]) / (.2 * SR)); p = np.cumsum(TAU * f / SR)
                add(t0, .13 * g * e * (np.sin(p) + .25 * np.sin(2 * p) + .1 * np.sin(3 * p)))
        t0 += s['dur']
    for i, r in enumerate((.5, 1, 1.25, 1.5, 2, 2.5)): pluck(end + .05 + i * .07, key * r, .12, (i - 2.5) / 6, 1.1)
    fade = np.minimum(1, (n - np.arange(n)) / (.7 * SR))[:, None]; y = np.tanh(out * 1.9) * .89 * fade
    with wave.open(str(path), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes())
