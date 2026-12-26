"""Original music for the promo videos, made from scratch in code, so there is nothing to license.
120 beats a minute: one bar is 2 seconds. The first bar is the hook (a hit and a rising build), then the beat drops.
Each lesson has its own key, chords, drums and melody. cuts are the times where the picture changes; each gets a swell and a crash."""
import subprocess, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000; BEAT = .5; TAU = 2 * np.pi
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
filt = lambda x, f, kind='low', order=2: sosfilt(butter(order, f, kind, fs=SR, output='sos'), x)
T = lambda d: np.arange(round(d * SR)) / SR

# chords as steps in the minor scale of the key: root, and the shape above it
PROG = {'drive': [(0, 'm'), (-4, 'M'), (3, 'M'), (-2, '7')], 'lift': [(-4, 'M'), (-2, '7'), (0, 'm'), (3, 'M')], 'dark': [(0, 'm'), (0, 'm'), (-4, 'M'), (-5, 'm')]}
SHAPE = {'m': (0, 3, 7, 10), 'M': (0, 4, 7, 11), '7': (0, 4, 7, 10)}
KICK = {'house': (0, 4, 8, 12), 'break': (0, 6, 10), 'electro': (0, 3, 8, 11)}
LEAD = [  # sixteenth-note melodies over one bar: (step, index into the chord, octave, length)
    [(0, 2, 1, 3), (3, 1, 1, 3), (6, 0, 1, 2), (8, 2, 1, 3), (11, 3, 1, 3), (14, 1, 1, 2)],
    [(0, 0, 1, 2), (3, 0, 1, 1), (4, 2, 1, 2), (7, 1, 1, 3), (10, 2, 1, 2), (12, 0, 2, 4)],
    [(0, 0, 2, 3), (3, 2, 1, 3), (6, 1, 1, 4), (10, 2, 1, 2), (12, 1, 1, 2), (14, 0, 1, 2)]]


def saw(f, d, detune=(0,), seed=0):
    t = T(d); r = np.random.default_rng(seed); out = np.zeros(len(t))
    for c in detune:
        g = f * 2 ** (c / 1200); n = min(24, int(9000 / g)); p = r.uniform(0, TAU)
        for k in range(1, n + 1): out += np.sin(k * (TAU * g * t + p)) / k
    return out / len(detune) ** .5


def env(n, a, d, s=0., r=.02):
    t = np.arange(n) / SR; return np.minimum(1, t / a) * (s + (1 - s) * np.exp(-t / d)) * np.minimum(1, (n / SR - t) / r)


def drums(rng):
    t = T(.34); kick = np.sin(TAU * (48 * t + 11 * (1 - np.exp(-t / .028)) * 1.0)) * np.exp(-t / .13); kick[:240] += rng.uniform(-1, 1, 240) * np.linspace(.5, 0, 240)
    t = T(.28); n = rng.normal(0, 1, len(t)); clap = filt(n, (900, 7000), 'band') * (np.exp(-t / .07) + .8 * np.exp(-np.abs(t - .012) / .003) + .8 * np.exp(-np.abs(t - .024) / .003)) * .5 + np.sin(TAU * 185 * t) * np.exp(-t / .05) * .35
    t = T(.06); hat = filt(rng.normal(0, 1, len(t)), 7500, 'high') * np.exp(-t / .014)
    t = T(.24); ohat = filt(rng.normal(0, 1, len(t)), 6500, 'high') * np.exp(-t / .075)
    t = T(1.8); crash = filt(rng.normal(0, 1, len(t)), 4200, 'high') * np.exp(-t / .5)
    t = T(1.2); boom = np.sin(TAU * (38 * t + 9 * (1 - np.exp(-t / .06)))) * np.exp(-t / .38)
    return dict(kick=kick, clap=clap, hat=hat, ohat=ohat, crash=crash, boom=boom)


def make(path, seconds, end, cuts=(), key=45, prog='drive', groove='house', lead=0, seed=1, original=None):
    """end is when the closing card comes in. original: a wav whose own sound carries on after the hook bar."""
    N = round(seconds * SR); rng = np.random.default_rng(seed); D = drums(rng); bus = {k: np.zeros((N, 2)) for k in ('drum', 'duck', 'lead', 'fx')}

    def add(b, t, x, g=1., pan=0.):
        i = round(t * SR)
        if i < 0: x = x[-i:]; i = 0
        x = x[:max(0, N - i)]
        if len(x): bus[b][i:i + len(x), 0] += x * g * np.sqrt((1 - pan) / 2) * 1.41; bus[b][i:i + len(x), 1] += x * g * np.sqrt((1 + pan) / 2) * 1.41

    chord = lambda bar: PROG[prog][bar % 4]
    kicks = []
    # the hook: hit, held chord opening up, snare roll and riser into the drop
    add('fx', 0, D['boom'], .95); add('fx', 0, D['crash'], .28)
    r, s = chord(3); n = round(2 * SR); sweep = np.linspace(0, 1, n)
    for i, k in enumerate(SHAPE[s]):
        x = saw(hz(key + 12 + r + k), 2, (-11, -4, 4, 11), i); bright = filt(x, 5200); dull = filt(x, 500)
        add('fx', 0, (dull * (1 - sweep ** 2) + bright * sweep ** 2) * (.35 + .65 * sweep) * np.minimum(1, (n - np.arange(n)) / 2400), .085, (-.6, .4, -.3, .6)[i])
    noise = rng.normal(0, 1, n); add('fx', 0, filt(noise, (1500, 9000), 'band') * sweep ** 3 * np.minimum(1, (n - np.arange(n)) / 1200), .3)
    for i, t in enumerate([1, 1.25, 1.5, 1.625, 1.75, 1.8125, 1.875, 1.9375]): add('fx', t, D['clap'], .22 + .05 * i)
    if original is not None:
        o = original[:max(0, N - n)]; mix = bus['fx'] * np.minimum(1, np.maximum(0, (2.6 * SR - np.arange(N)) / (.6 * SR)))[:, None]; mix *= .55 / max(1e-9, np.abs(mix).max()); mix[n:n + len(o)] += o
        return save(path, mix, loud=True)
    # the drop, and every picture change
    add('fx', 2, D['crash'], .42); add('fx', 2, D['boom'], .7)
    for c in cuts:
        if c > 2.1:
            t = T(.5); add('fx', c - .5, filt(rng.normal(0, 1, len(t)), (2500, 10000), 'band') * (t / .5) ** 3, .16); add('fx', c, D['crash'], .2)
    step = BEAT / 4; bars = int(np.ceil((end - 2) / 2))
    for b in range(bars):
        r, s = chord(b); t0 = 2 + 2 * b; notes = [key + r + k for k in SHAPE[s]]; last = b % 4 == 3
        for i in range(16):
            t = t0 + i * step
            if t >= end - .01: break
            if i in KICK[groove]: add('drum', t, D['kick'], .8); kicks.append(t)
            if i in (4, 12): add('drum', t, D['clap'], .5)
            if last and i in (13, 14, 15): add('drum', t, D['clap'], .16 + .06 * (i - 13))
            add('drum', t, D['hat'], (.2, .09, .15, .11)[i % 4] * 1.5, .25 if i % 2 else -.15)
            if i % 4 == 2: add('drum', t, D['ohat'], .16, .1)
            on = (i % 4 != 0) if groove == 'house' else i in (0, 3, 6, 8, 11, 14)
            if on:   # bass
                m = key - 12 + r + (12 if i % 8 == 7 else 0); x = saw(hz(m), step * .92, (0,), 3); e = env(len(x), .004, .09, .45)
                add('duck', t, (filt(x, 750) * .8 + np.sin(TAU * hz(m) * T(step * .92)[:len(x)]) * .9) * e, .23)
            k = notes[(i * 3) % 4] + (24 if i % 8 < 4 else 12); x = saw(hz(k), .22, (-5, 5), i); add('duck', t, filt(x, 2600) * env(len(x), .003, .07), .075, .55 if i % 2 else -.55)   # arpeggio
        for i, m in enumerate(notes):   # wide chords
            d = min(2, end - t0); x = saw(hz(m + 12), d, (-13, -6, 0, 7, 12), 10 * b + i); add('duck', t0, filt(x, 1900) * env(len(x), .03, 9, 0.9, .05), .085, (-.7, .7, -.35, .35)[i])
        for st, ci, o, ln in LEAD[(lead + (last and 1)) % 3]:   # the tune, from the second bar on
            t = t0 + st * step
            if b >= 1 and t < end - .05:
                f = hz(notes[ci] + 12 * o + 12); d = ln * step * .95; tt = T(d); x = np.sin(TAU * f * tt + 1.6 * np.exp(-tt / .12) * np.sin(TAU * 2 * f * tt)) + .35 * filt(saw(f, d, (-7, 7), st), 3800)
                add('lead', t, x * env(len(x), .006, .3, .4, .03), .21, .12)
    # the closing card: one last hit and a ringing chord
    add('fx', end, D['crash'], .4); add('fx', end, D['boom'], .9); d = seconds - end
    for i, k in enumerate((0, 7, 12, 15, 19, 24)):
        x = saw(hz(key + 12 + k), d, (-10, -3, 3, 10), i); add('fx', end, filt(x, 2300) * env(len(x), .01, 1.3, .12, 1.2), .085, (i - 2.5) / 4)
        for j in range(3): add('lead', end + .25 * i / 2 + j * .75, np.sin(TAU * hz(key + 24 + k) * T(.5)) * env(24000, .004, .18), .07 / (j + 1), (-1) ** i * .5)
    duck = np.ones(N)   # the chords and bass make room for each kick
    for t in kicks:
        i = round(t * SR); n = min(N - i, round(.24 * SR)); duck[i:i + n] = np.minimum(duck[i:i + n], .22 + .78 * (np.arange(n) / (.24 * SR)) ** .8)
    room = rng.normal(0, 1, (round(1.1 * SR), 2)) * np.exp(-np.arange(round(1.1 * SR)) / SR / .28)[:, None]; room /= np.sqrt((room ** 2).sum(0))
    wet = bus['duck'] * .25 * duck[:, None] + bus['lead'] * .6 + bus['fx'] * .2; wet = np.stack([filt(fftconvolve(wet[:, c], room[:, c])[:N], 300, 'high') for c in (0, 1)], 1)
    mix = bus['drum'] + bus['duck'] * duck[:, None] + bus['lead'] + bus['fx'] + .5 * wet
    mix = np.stack([filt(mix[:, c], 32, 'high') for c in (0, 1)], 1); mix = np.tanh(mix * 1.15) * np.minimum(1, (N - np.arange(N)) / (.9 * SR))[:, None]
    save(path, mix)


def save(path, mix, loud=True):
    raw = str(path) + '.raw.wav'; mix = mix / max(1e-9, np.abs(mix).max()) * .9
    with wave.open(raw, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.2:LRA=9', '-ar', str(SR), str(path)], check=True)
