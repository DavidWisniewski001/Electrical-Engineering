"""Writes the music and sound effects for the two promo videos and adds them.
   python3 film/sound.py            needs numpy, scipy and ffmpeg; run it after film.mjs
All of it is synthesized here, so there is nothing to license. Cue times are worked out
from the same motion formulas that film.js draws with, so change them together."""
import os, subprocess, sys, tempfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
PROMO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../promo")
rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
ease = lambda u: (lambda c: c * c * (3 - 2 * c))(np.clip(u, 0, 1))
ramp = lambda t, a, b, x, y: x + (y - x) * ease((t - a) / (b - a))
secs = lambda d: np.arange(int(d * SR)) / SR
def filt(x, kind, f): return sosfilt(butter(2, f, kind, fs=SR, output="sos"), x)

FX = 2.0   # effects against music, so they carry on a phone speaker

class Mix:
    def __init__(s, dur): s.n = int(dur * SR); s.level = 1.0; s.dry = np.zeros((s.n, 2)); s.wet = np.zeros((s.n, 2))
    def add(s, t, x, gain=1.0, pan=0.0, send=0.25):
        i = int(round(t * SR)); j = 0
        if i < 0: j, i = -i, 0
        x = x[j:j + max(0, s.n - i)]
        if not len(x): return
        st = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * gain * s.level
        s.dry[i:i + len(x)] += st; s.wet[i:i + len(x)] += st * send
    def out(s):
        t = secs(1.9); ir = rng.standard_normal((len(t), 2)) * np.exp(-t * 3.6)[:, None] * np.minimum(1, t / .012)[:, None]
        ir = np.stack([filt(ir[:, c], "lowpass", 5200) for c in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0))
        return s.dry + np.stack([fftconvolve(s.wet[:, c], ir[:, c])[:s.n] for c in (0, 1)], 1)

# ---- instruments
def pad(notes, d):
    t = secs(d + .9); x = np.zeros_like(t)
    for m in notes:
        for det in (-.06, .05):
            f = hz(m + det); x += sum(np.sin(2 * np.pi * f * h * t + rng.random() * 6) / h ** 1.9 for h in (1, 2, 3, 4))
    return filt(x * np.minimum(1, t / .5) * np.clip((d + .9 - t) / .9, 0, 1), "lowpass", 1700) / len(notes)
def pluck(m, d=.9):
    t = secs(d); f = hz(m)
    return (np.sin(2 * np.pi * f * t + 1.6 * np.exp(-t * 14) * np.sin(4 * np.pi * f * t)) * np.exp(-t * 5.5) + .25 * np.sin(6 * np.pi * f * t) * np.exp(-t * 13)) * np.minimum(1, t / .003)
def bass(m, d):
    t = secs(d); f = hz(m); return np.tanh(1.5 * (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t))) * np.minimum(1, t / .008) * np.clip((d - t) / .06, 0, 1) * np.exp(-t * 1.6)
def kick(): t = secs(.32); return np.sin(2 * np.pi * (48 * t + 5.2 * (1 - np.exp(-t * 26)))) * np.exp(-t * 11)
def hat(): t = secs(.07); return filt(rng.standard_normal(len(t)), "highpass", 7500) * np.exp(-t * 70)
def snap(): t = secs(.16); return filt(rng.standard_normal(len(t)), "bandpass", [1300, 5200]) * np.exp(-t * 30)

# ---- effects
def zap():
    t = secs(.16); return (np.sign(np.sin(2 * np.pi * 146.8 * t)) * .35 + filt(rng.standard_normal(len(t)), "highpass", 2500) * .5) * np.exp(-t * 34)
def ping(m=81): t = secs(1.3); f = hz(m); return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 9)) * np.exp(-t * 4.2) * np.minimum(1, t / .002)
def travel(d):
    t = secs(d); u = t / d; f = 520 + 620 * u
    return np.sin(2 * np.pi * np.cumsum(f) / SR + 2.2 * np.sin(2 * np.pi * 23 * t)) * np.minimum(1, t / .06) * np.clip((d - t) / .05, 0, 1) * (.45 + .55 * u)
def click(f=2100): t = secs(.05); return (np.sin(2 * np.pi * f * t) + .5 * rng.standard_normal(len(t))) * np.exp(-t * 130)
def thunk(): t = secs(.2); return np.sin(2 * np.pi * (95 * t + 2.4 * (1 - np.exp(-t * 40)))) * np.exp(-t * 20) + .5 * np.pad(click(1500), (0, len(t) - int(.05 * SR)))
def whoosh(d=.55): t = secs(d); return filt(rng.standard_normal(len(t)), "bandpass", [500, 2600]) * np.sin(np.pi * t / d) ** 2
def glide(pos, a, b):
    """The carriage motor: pitch and level follow the speed of the move."""
    t = a + secs(b - a); v = np.abs(np.gradient(pos(t), 1 / SR)); v = v / max(v.max(), 1e-9); f = 95 + 120 * v; ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + .5 * np.sin(2 * ph) + .28 * np.sin(5 * ph)) * v ** .7
def done(m, t, g=.18):
    for i, n in enumerate((74, 78, 81, 86)): m.add(t + i * .075, ping(n), g, -.3 + .2 * i, .5)
def cross(f, level, a, b):
    """Times in (a, b) at which f rises through level."""
    t = np.arange(a, b, 1 / 2000); y = f(t) - (level(t) if callable(level) else level); i = np.where((y[:-1] < 0) & (y[1:] >= 0) & (np.diff(y) < 5))[0]; return t[i + 1]
def steps(f, size, a, b): t = np.arange(a, b, 1 / 2000); q = np.floor(f(t) / size); return t[1:][np.diff(q) != 0]

def music(m, dur, beat, off, drums, end):
    """D major, four beats to a chord. Drums run over the spans in `drums`; the last chord starts at `end`."""
    m.level = 1.0
    prog = [((50, 57, 62, 66, 69), 38), ((47, 54, 62, 66, 69), 35), ((43, 55, 59, 62, 66), 31), ((45, 57, 61, 64, 69), 33)]
    b0 = -int(np.ceil(off / beat)); n = 0; t = off + b0 * beat
    while t < end - .02:
        k = n // 4 % 4; ch, lo = prog[k]; on = any(a - .02 <= t < b - .02 for a, b in drums)
        if n % 4 == 0: m.add(t, pad(ch, min(4 * beat, end - t)), .13, 0, .45)
        for h in (0, .5):
            arp = ch[1:] + (ch[2] + 12,); m.add(t + h * beat, pluck(arp[(n * 2 + int(h * 2)) * 3 % 5] + 12), .15 if on else .13, .45 * (-1) ** (n + int(h * 2)), .5)
        if on:
            m.add(t, bass(lo, beat * .9), .15, 0, .02); m.add(t + beat / 2, hat(), .1, .25, .1)
            if n % 2 == 0: m.add(t, kick(), .36, 0, .03)
            else: m.add(t, snap(), .13, -.1, .25)
        elif n % 4 == 0 and t > 1: m.add(t, bass(lo, beat * 3), .13, 0, .02)
        n += 1; t += beat
    m.add(end, pad((50, 57, 62, 66, 69, 74), dur - end - .5), .15, 0, .6); m.add(end, bass(38, 1.6), .15, 0, .1); m.add(end, kick(), .34, 0, .1)
    for i, q in enumerate((62, 66, 69, 74, 78)): m.add(end + i * .15, pluck(q + 12, 1.4), .2, -.4 + .2 * i, .6)
    m.level = FX

def reel():
    D = 28; m = Mix(D); beat = .6                       # scene changes at 4, 10, 14.2, 15.4 ... all fall on a beat
    music(m, D, beat, .4, [(3.9, 9.9), (14.1, 23.1)], 23.2)
    pos = lambda t: np.where(t < 10.3, 60, np.where(t < 12, ramp(t, 10.3, 11.9, 60, 92), ramp(t, 12.1, 13.8, 92, 28)))
    tof = lambda t: (pos(t) + 20) / 3
    def shot(T, tf, a, b, g=1):
        z = cross(T, 0, a, b); e = cross(T, tf, a, b)
        for s in z:
            m.add(s, zap(), .22 * g, -.1, .15); hit = e[e > s]
            stop = hit[0] if len(hit) else min(b, s + 2.2)
            if stop - s > .1: m.add(s + .04, travel(stop - s), .05 * g, -.2, .4)
        for s in e: m.add(s, ping(), .2 * g, -.35, .5)
    shot(lambda t: -2 + (t * 13) % 45, tof, 0, 3.95)
    shot(lambda t: ramp(t, 4.3, 4.5, -1, -.2) + np.clip(t - 4.5, 0, 5.3) * 5.4, tof, 4.2, 9.9, 1.25)
    shot(lambda t: ((t - 10) * 14) % 48 - .01, tof, 9.98, 14.0, .8)
    for a, b in ((10.3, 11.9), (12.1, 13.8)): m.add(a, glide(pos, a, b), .07, .1, .15)
    m.add(3.75, whoosh(), .16); m.add(9.75, whoosh(), .16)
    # each sensor makes its own sound as it passes
    for i in range(5): m.add(14.2 + 1.2 * i, thunk(), .3, 0, .15)
    t = secs(1.05); w = np.sin(np.pi * t / 1.05) ** .6
    m.add(14.3, np.sin(2 * np.pi * np.cumsum(294 * 2 ** ease(t / 1.05)) / SR) * w, .1, 0, .3)
    for q in np.cumsum(np.linspace(.05, .11, 13)): m.add(15.4 + q, click(1250), .15, 0, .15)
    m.add(16.7, (np.sin(2 * np.pi * 293.7 * t) * (1 - ease(t)) + np.sin(2 * np.pi * 440 * t) * ease(t)) * w, .1, 0, .3)
    hall = lambda t: ramp(t, 17.7, 19.05, 14, 82)
    for i, x in enumerate((30, 50, 70)):
        for s in cross(hall, x, 17.8, 19.0): m.add(s, ping(74 + (0, 4, 7)[i]), .12, -.3 + .3 * i, .4)
    for s in steps(lambda t: ramp(t, 18.9, 20.25, 20, 70), 2, 19.0, 20.2): m.add(s, click(3000), .11, .1, .1)
    # the problem: slider detents, then the target
    m.add(19.95, whoosh(), .16)
    val = lambda t: ramp(t, 20.6, 22.5, 120, 368.5)
    for s in steps(val, 10, 20.6, 22.5): m.add(s, click(1500 + 3 * float(val(s))), .11, .1, .12)
    done(m, float(cross(lambda t: np.round(val(t) * 2) / 2, 367.8, 21, 22.6)[0]))
    m.add(22.95, whoosh(), .18)
    fin = lambda t: (ramp(t, 23.2, 28, 50, 84) + 20) / 3
    shot(lambda t: ((t - 23.2) * 16) % 48 - .01, fin, 24.0, 27.3, .55)
    return m, D

def video():
    D = 22; m = Mix(D); beat = .625
    music(m, D, beat, .025, [(4.3, 9.3), (9.3, 16.8)], 16.9)
    pos = lambda t: ramp(t, .2, 3.2, 10, 66)
    m.add(.2, glide(pos, .2, 3.2), .10, 0, .15)
    t = .2 + secs(3); v = pos(t) / 20                   # the output voltage, as a rising tone
    m.add(.2, np.sin(2 * np.pi * np.cumsum(220 * 2 ** (v / 3.3)) / SR) * np.minimum(1, (t - .2) / .2) * np.clip((3.2 - t) / .25, 0, 1), .06, 0, .35)
    m.add(3.2, ping(69), .16, 0, .4)
    m.add(4.15, whoosh(), .15); m.add(4.9, thunk(), .5, .1, .2)   # the PLC input is connected, and the tone sags
    q = secs(1.0); m.add(4.92, np.sin(2 * np.pi * np.cumsum(440 * 2 ** (-ease(q / .8) * 5 / 12)) / SR) * np.minimum(1, q / .02) * np.clip((1 - q) / .4, 0, 1), .11, 0, .4)
    m.add(9.15, whoosh(), .15)
    load = lambda t: 10 * 86 ** ease((t - 10.4) / 4.6)
    for s in steps(lambda t: np.log(load(t)) / np.log(86) * 100, 2.5, 10.4, 15.0): m.add(s, click(1400 + 260 * float(np.log(load(s) / 10))), .11, .1, .12)
    err = lambda t: (lambda k: .66 - .66 / (1 + .66 * .34 * 5 / k))(np.round(load(t)))
    done(m, float(cross(lambda t: -err(t), -.001, 12, 15.1)[0]))
    m.add(16.7, whoosh(), .18)
    return m, D

def finish(name, made):
    m, D = made; x = m.out(); x = np.stack([filt(x[:, c], "highpass", 32) for c in (0, 1)], 1); t = np.arange(len(x)) / SR
    x *= (np.minimum(1, t / .04) * np.clip((D - t) / 1.1, 0, 1))[:, None]; x = np.tanh(x / np.abs(x).max() * 1.5)
    src = os.path.join(PROMO, name); tmp = src.replace(".mp4", ".part.mp4")
    with tempfile.TemporaryDirectory() as d:
        wav = os.path.join(d, "a.wav"); wavfile.write(wav, SR, (x * .85 * 32767).astype(np.int16))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "loudnorm=I=-15:TP=-1.5:LRA=9", "-ar", str(SR), "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp], check=True)
    os.replace(tmp, src); print(name, "has sound")

if __name__ == "__main__":
    finish("facebook-reel-time-a-twist.mp4", reel()); finish("facebook-video-plc-reading.mp4", video())
