"""Writes the music and sound effects for the two promo videos and adds them.
   python3 sound.py            needs numpy, scipy and ffmpeg; run it after "node make.mjs reel" and "node make.mjs feed"
All of it is synthesized here, so there is nothing to license. The times are the ones in plan.cjs and film.js:
change them together."""
import os, subprocess, tempfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
PROMO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../promo")
rng = np.random.default_rng(11)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
ease = lambda u: (lambda c: c * c * (3 - 2 * c))(np.clip(u, 0, 1))
ramp = lambda t, a, b: ease((t - a) / (b - a))
secs = lambda d: np.arange(int(round(d * SR))) / SR
def filt(x, kind, f): return sosfilt(butter(2, f, kind, fs=SR, output="sos"), x)

class Mix:
    def __init__(s, dur): s.n = int(dur * SR); s.dry = np.zeros((s.n, 2)); s.wet = np.zeros((s.n, 2))
    def add(s, t, x, gain=1.0, pan=0.0, send=0.25):
        i = int(round(t * SR))
        if i < 0: x, i = x[-i:], 0
        x = x[:max(0, s.n - i)]
        if not len(x): return
        a = (np.asarray(pan) + 1) * np.pi / 4; st = np.stack([x * np.cos(a), x * np.sin(a)], 1) * gain; s.dry[i:i + len(x)] += st; s.wet[i:i + len(x)] += st * send
    def out(s):
        t = secs(1.8); ir = np.random.default_rng(3).standard_normal((len(t), 2)) * (np.exp(-t * 3.8) * np.minimum(1, t / .012))[:, None]
        ir = np.stack([filt(ir[:, c], "lowpass", 5000) for c in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0))
        return s.dry + np.stack([fftconvolve(s.wet[:, c], ir[:, c])[:s.n] for c in (0, 1)], 1)

# ---- instruments
def pad(notes, d):
    t = secs(d + .8); x = sum(sum(np.sin(2 * np.pi * hz(m + e) * h * t + rng.random() * 6) / h ** 2 for h in (1, 2, 3)) for m in notes for e in (-.05, .05))
    return filt(x * np.minimum(1, t / .45) * np.clip((d + .8 - t) / .8, 0, 1), "lowpass", 1500) / len(notes)
def keys(m, d=1.1): t = secs(d); f = hz(m); return (np.sin(2 * np.pi * f * t + 1.1 * np.exp(-t * 9) * np.sin(2 * np.pi * f * t)) + .3 * np.sin(8 * np.pi * f * t) * np.exp(-t * 18)) * np.exp(-t * 4.2) * np.minimum(1, t / .004) * np.clip((d - t) / .05, 0, 1)
def bass(m, d): t = secs(d); f = hz(m); return np.tanh(1.4 * (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t))) * np.minimum(1, t / .008) * np.clip((d - t) / .06, 0, 1) * np.exp(-t * 1.4)
def kick(): t = secs(.32); return np.sin(2 * np.pi * (47 * t + 5 * (1 - np.exp(-t * 27)))) * np.exp(-t * 11)
def hat(): t = secs(.07); return filt(rng.standard_normal(len(t)), "highpass", 7500) * np.exp(-t * 75)
def snap(): t = secs(.16); return filt(rng.standard_normal(len(t)), "bandpass", [1200, 5000]) * np.exp(-t * 30)
# ---- effects
def ping(f, d=1.2): t = secs(d); return (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 10)) * np.exp(-t * 4.5) * np.minimum(1, t / .002)
def click(f=2000): t = secs(.05); return (np.sin(2 * np.pi * f * t) + .5 * rng.standard_normal(len(t))) * np.exp(-t * 130)
def whoosh(d=.55): t = secs(d); return filt(rng.standard_normal(len(t)), "bandpass", [450, 2600]) * np.sin(np.pi * t / d) ** 2

# A major: A, F#m, D, E. Each entry is the chord and its bass note
PROG = [((57, 61, 64, 69), 33), ((54, 61, 66, 69), 30), ((50, 62, 66, 69), 38), ((52, 59, 64, 68), 28)]
def band(m, start, off, beat, end, drums, bars=8, keys_on=lambda t: True):
    """Two beats to a step: chords change every `bars` beats, drums play only inside the spans in `drums`."""
    n = -int(np.floor((off - start) / beat + 1e-6)); t = off + n * beat; n0 = n
    while t < end - .02:
        k = n - n0; ch, lo = PROG[k // bars % 4]; on = any(a - .02 <= t < b - .02 for a, b in drums)
        if k % bars == 0: m.add(t, pad(ch, min(bars * beat, end - t)), .14, 0, .4); m.add(t, bass(lo, beat * (2 if on else bars)), .2, 0, .02)
        if keys_on(t): m.add(t, keys(ch[(0, 2, 1, 3, 2, 1, 3, 2)[k % 8]] + 12), .16, .4 * (-1) ** k, .45)
        if on:
            if k % 4 == 0: m.add(t, kick(), .42, 0, .02)
            if k % 4 == 2: m.add(t, snap(), .13, -.1, .2); m.add(t, bass(lo, beat * 1.6), .17, 0, .02)
            if k % 2 == 1: m.add(t, hat(), .09, .25, .1)
        n += 1; t += beat
def finale(m, end, dur):
    m.add(end, pad((57, 61, 64, 69, 73), dur - end - .3), .17, 0, .5); m.add(end, bass(33, 1.8), .2, 0, .05); m.add(end, kick(), .4, 0, .08)
    for i, q in enumerate((69, 73, 76, 81, 85)): m.add(end + .12 * i, keys(q, 1.6), .2, -.4 + .2 * i, .6)

# ---- the waves on screen: odd harmonics that add up to a square wave
ODD = [1, 3, 5, 7, 9, 11, 13, 15]; amp = lambda k: 4 / (k * np.pi) * (1 if k % 4 == 1 else -1)
def square(f, t, weights, fc=None):
    s = np.zeros_like(t)
    for w, k in zip(weights, ODD): g, l = (1, 0) if fc is None else (1 / np.hypot(1, k / fc), np.arctan(k / fc)); s += w * amp(k) * g * np.cos(2 * np.pi * f * k * t - l)
    return s

def reel():
    D = 29.4; m = Mix(D); beat = .4                     # every scene change (6.2, 13.4, 19.8, 25.4) falls on a beat
    band(m, 0, .2, beat, 25.4, [(3.4, 13.0), (16.6, 25.0)])
    for s in (6.2, 13.4, 19.8, 25.4): m.add(s - .3, whoosh(), .3)
    # the crank: a tone that rises and falls with the pen, faster when the crank speeds up
    t = secs(6.0); f = .38 + .62 * ramp(t, 3, 3.9); turn = .38 * 8 + np.cumsum(f) / SR; x = np.cos(2 * np.pi * turn); env = np.minimum(1, t / .3) * np.clip((6 - t) / .3, 0, 1)
    m.add(0, np.sin(2 * np.pi * np.cumsum(330 * 2 ** (x * 5 / 12)) / SR) * env, .065, x * .6, .3)
    for q in t[1:][np.diff(np.floor(turn)) > 0]: m.add(q, click(1300), .22, .3, .15)
    # the bench: red on the left, blue on the right. When the shaking speeds up, blue nearly vanishes
    t = secs(15.0) - 8; f = .2 + 1.3 * ramp(t, 3.5, 4.1); x = .9 * np.cos(2 * np.pi * np.cumsum(f) / SR); a = 1 - np.exp(-1 / SR / .5); y = sosfilt(np.array([[a, 0, 0, 1, a - 1, 0]]), x)
    on = t >= 0; t = t[on]; env = np.minimum(1, t / .25) * np.clip((6.9 - t) / .25, 0, 1)
    for sig, base, pan, g in ((x[on], 220, -.65, .065), (y[on], 330, .65, .09)): m.add(6.2, np.sin(2 * np.pi * np.cumsum(base * 2 ** (sig * 5 / 12)) / SR) * env * (.25 + .75 * np.abs(sig)), g, pan, .25)
    # sampling: a buzz while the fast wave is drawn, then each measurement plays its own height
    b = 13.4; t = secs(1.3); m.add(b + .3, np.sin(2 * np.pi * np.cumsum(440 * 2 ** (np.cos(2 * np.pi * 9 * ease(t / 1.3)) * 4 / 12)) / SR) * np.sin(np.pi * t / 1.3) ** .5, .08, 0, .3)
    u = np.arange(0, 1.2, 1 / 2000); dots = ease(u / 1.2) * 11
    for n in range(11): m.add(b + 1.6 + u[np.argmax(dots >= n + .5 - 1e-9)] if dots.max() >= n + .5 else b + 2.8, ping(hz(76 + round(7 * np.cos(2 * np.pi * .9 * n))), .5), .2, -.5 + .1 * n, .3)
    t = secs(1.1); m.add(b + 3, np.sin(2 * np.pi * np.cumsum(330 * 2 ** (np.cos(2 * np.pi * ease(t / 1.1)) * 7 / 12)) / SR) * np.sin(np.pi * t / 1.1) ** .5, .17, .3, .4)
    # stacking: the tone gains a harmonic with every wave added
    b = 19.8; t = secs(5.4); w = [np.ones_like(t)] + [ramp(t, .7 + i * .42, 1 + i * .42) for i in range(1, 8)]
    m.add(b, square(220, t, w) * np.minimum(1, t / .2) * np.clip((5.4 - t) / .4, 0, 1), .075, 0, .12)
    for i, k in enumerate(ODD[1:], 1): m.add(b + .7 + i * .42, ping(220 * k), .17 / (1 + .08 * k), -.5 + i / 7, .4)
    finale(m, 25.4, D); return m.out(), D

def feed():
    D = 20; beat = .58; F, END = 10.6, 16.4; join = [0, 3, 4.6, 6, 6.7, 7.3, 7.8, 8.3]     # the filter and the end card fall on a beat
    bed = Mix(D); band(bed, .5, F, beat, END, [(6.0, END)], 4, lambda t: t > 6)
    for i, s in enumerate(join[1:], 1): bed.add(s, ping(220 * ODD[i]), .12 / (1 + .06 * ODD[i]), -.5 + i / 7, .4)
    x = bed.out() * 1.2
    # the filter closes on the band as well as on the melody
    t = np.arange(len(x)) / SR; fc = np.where(t < F, 40.0, 40 * (.8 / 40) ** ramp(t, F + .5, F + 4.2)); cut = np.clip(fc * 220, 420, 8800); bank = np.geomspace(420, 8800, 12); pos = np.interp(np.log(cut), np.log(bank), np.arange(12)); y = np.zeros_like(x)
    for i, c in enumerate(bank): g = np.clip(1 - np.abs(pos - i), 0, 1)[:, None]; y += g * np.stack([filt(x[:, ch], "lowpass", c) for ch in (0, 1)], 1)
    x = np.where((t < F)[:, None], x, y)
    # the melody is the wave on screen: one held note while it is being explained, then a tune
    w = [np.ones_like(t)] + [ramp(t, a, a + .45) for a in join[1:]]; lead = Mix(D); q0 = F - 8 * beat                 # 5.96 s
    tune = [(0, q0 - .02, 57)] + [(q0 + 2 * i * beat, 2 * beat, n) for i, n in enumerate((57, 61, 64, 61, 66, 64, 61, 62, 64))]
    for a, d, n in tune:
        d = min(d, END - a); i = int(round(a * SR)); s = slice(i, i + int(round((d + .06) * SR))); u = t[s] - a; env = np.minimum(1, u / (.4 if a == 0 else .02)) * np.clip((d + .06 - u) / .08, 0, 1)
        lead.add(a, square(hz(n), t[s], [q[s] for q in w], np.where(t[s] < F, 1e6, fc[s])) * env * (1 + .55 * ramp(t[s], F + 1, F + 4.2)), .165, 0, .12)
    z = Mix(D); finale(z, END, D); z.add(F - .1, whoosh(1.2), .22); z.add(END - .3, whoosh(), .25)
    return x + lead.out() + z.out(), D

def finish(name, made):
    x, D = made; x = np.stack([filt(x[:, c], "highpass", 32) for c in (0, 1)], 1); t = np.arange(len(x)) / SR
    x *= (np.minimum(1, t / .03) * np.clip((D - t) / 1.0, 0, 1))[:, None]; x = np.tanh(x / np.percentile(np.abs(x), 99.95) * 1.1) * .85
    src = os.path.join(PROMO, name); tmp = src.replace(".mp4", ".part.mp4")
    with tempfile.TemporaryDirectory() as d:
        wav = os.path.join(d, "a.wav"); wavfile.write(wav, SR, (x * 32767).astype(np.int16))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "loudnorm=I=-15:TP=-1.5:LRA=9", "-ar", str(SR), "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp], check=True)
    os.replace(tmp, src); print(name, "has music")

if __name__ == "__main__":
    finish("facebook-reel-signals-from-zero.mp4", reel()); finish("facebook-video-hear-a-square-wave.mp4", feed())
