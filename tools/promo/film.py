#!/usr/bin/env python3
"""Films the lessons for the promo pictures and videos.

  python3 film.py stills  LESSON              check frames in /tmp/promo, and print the readings
  python3 film.py pictures LESSON             the pictures in LESSON/promo
  python3 film.py video   LESSON reel|feed    a video with its hook and music, and its small preview
  python3 film.py showcase reel|feed          the video that runs through every lesson
  python3 film.py older   LESSON reel|feed    hook and music for the four lessons with their own films

The scenes are in scenes.py. Every number on screen is read from the lesson while it runs.
Needs Python with playwright and numpy, Chromium, and ffmpeg.
"""
import base64, json, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from playwright.sync_api import sync_playwright
from scenes import LESSONS, LESSONS_ALL, SHOWCASE, OLDER
import music

HERE = Path(__file__).resolve().parent; REPO = HERE.parent.parent; TMP = Path('/tmp/promo'); FPS = 30
SIZE = {'reel': (1080, 1920), 'feed': (1080, 1350), 'pic': (1080, 1350)}
FONTS = ''.join('@font-face{font-family:Promo;font-weight:%d;src:url(data:font/woff2;base64,%s)}' % (w, base64.b64encode((REPO / f'electrical-machines-course/fonts/barlow-latin-{w}-normal.woff2').read_bytes()).decode()) for w in (500, 600))
ease = lambda x: (lambda y: y * y * (3 - 2 * y))(max(0, min(1, x)))
ramp = lambda t, a, b: ease((t - a) / (b - a))


HOOK = '''#ptitle{font-size:150px!important;line-height:.98!important;align-items:flex-end!important;transform-origin:0 100%}
#pstat{justify-content:space-between;right:64px!important;align-items:flex-end}#pstat small{font-size:44px!important;font-weight:600!important}#pstat b{font-size:108px!important;line-height:1!important}
#pfoot{top:auto!important;bottom:0;left:0!important;right:0!important;height:16px;display:flex;gap:6px}#pfoot i{flex:1;background:currentColor;opacity:.25}#pfoot i.on{opacity:1}'''


def css(L, mode, sc):
    W, H = SIZE[mode]; reel = mode == 'reel'
    y = {'title': 236, 'band': 540, 'bh': 760, 'ctl': 1350, 'stat': 1500, 'foot': 1500} if reel else {'title': 62, 'band': 300, 'bh': 640, 'ctl': 984, 'stat': 1112, 'foot': 1250}
    if 'pick' in sc: y['stat'] += 42
    if sc.get('hook'): y = {'title': 168, 'band': 560, 'bh': 880, 'ctl': 0, 'stat': 1490, 'foot': 0} if reel else {'title': 46, 'band': 330, 'bh': 720, 'ctl': 0, 'stat': 1082, 'foot': 0}
    pad = sc.get('pad', 24); z = sc.get('zoom', 1); dx, dy = sc.get('shift', (0, 0)); bh = y['bh']; bg = L['band']
    w, h = (W - 2 * pad) * z, (bh - 2 * pad) * z
    if L.get('ratio'): w = min(w, h * L['ratio']); h = w / L['ratio']
    return FONTS + f"""
html,body{{margin:0!important;padding:0!important;overflow:hidden!important;height:{H}px!important;min-height:0!important;background:{L['bg']}!important;scroll-behavior:auto!important}}
.promo-off{{display:none!important}}
.promo-up{{display:block!important;position:static!important;transform:none!important;filter:none!important;contain:none!important;overflow:visible!important;opacity:1!important;background:none!important;border:0!important;container-type:normal!important;backdrop-filter:none!important;will-change:auto!important;animation:none!important;translate:none!important}}
.promo-fig{{position:fixed!important;left:{(W - w) / 2 + dx:.0f}px!important;top:{y['band'] + (bh - h) / 2 + dy:.0f}px!important;width:{w:.0f}px!important;height:{h:.0f}px!important;max-width:none!important;max-height:none!important;min-width:0!important;margin:0!important;padding:0!important;border:0!important;background:none!important;z-index:9000!important;overflow:visible!important}}
.promo-fig>svg{{width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;overflow:visible!important;margin:0!important;background:none!important}}
{sc.get('css', '')}{L.get('css', '')}
#promo{{position:fixed;inset:0;z-index:8000;font-family:Promo,sans-serif!important;color:{L['ink']};letter-spacing:0;line-height:1.1;text-align:left}}
#promo *{{font-family:Promo,sans-serif!important;box-sizing:border-box}}
#promo>div{{position:absolute;left:64px;right:56px}}
#promo #pband{{left:0;right:0;top:{y['band']}px;height:{bh}px;background:{bg}}}
#ptitle{{top:{y['title']}px;height:{y['band'] - y['title'] - 34}px;display:flex;align-items:{'flex-end' if reel else 'center'};font-weight:600;font-size:{94 if reel else 86}px;line-height:1.04;letter-spacing:-.015em;white-space:nowrap}}
#ptitle span{{flex:none}}
#pctl{{top:{y['ctl']}px}}#pctl p{{display:flex;justify-content:space-between;margin:0;font-size:42px;font-weight:500;color:inherit;max-width:none}}#pctl p b{{font-weight:600;font-variant-numeric:tabular-nums}}
#pctl i{{display:block;position:relative;height:10px;border-radius:5px;margin-top:26px;background:color-mix(in srgb,{L['ink']} 28%,transparent)}}#pctl u{{position:absolute;left:0;top:0;height:10px;border-radius:5px;background:{L['ink']}}}#pctl s{{position:absolute;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:{L['accent']};border:5px solid {L['ink']}}}
#pctl .seg{{display:flex;gap:12px;margin-top:14px}}#pctl em{{flex:1;font-style:normal;text-align:center;font-size:36px;font-weight:600;padding:15px 8px;border-radius:12px;border:4px solid {L['ink']};color:{L['ink']}}}#pctl em.on{{background:{L['ink']};color:{L['bg']}}}
#pstat{{top:{y['stat']}px;display:flex;gap:56px}}#pstat div{{flex:0 0 auto}}#pstat small{{display:block;font-size:36px;font-weight:500;color:inherit;opacity:1}}#pstat b{{display:block;font-size:{84 if reel else 76}px;font-weight:600;line-height:1.12;font-variant-numeric:tabular-nums;white-space:nowrap;color:inherit}}
#pfoot{{top:{y['foot']}px;font-size:38px;font-weight:500;line-height:1.22}}
{HOOK.replace('150px', ('180px' if sc.get('bar') else '160px') if reel else '124px') if sc.get('hook') else ''}
"""


def key(ks, t):
    """value of a list of [time, value] keyframes, eased"""
    if t <= ks[0][0]: return ks[0][1]
    for (a, u), (b, v) in zip(ks, ks[1:]):
        if t <= b: return u + (v - u) * ramp(t, a, b)
    return ks[-1][1]


class Scene:
    def __init__(self, browser, slug, sc, mode):
        L = self.L = LESSONS_ALL[slug]; self.sc, self.mode, self.i, self.done = sc, mode, 0, 0
        W, H = SIZE[mode]; vw = sc.get('page', 1200)
        p = self.p = browser.new_page(viewport={'width': vw, 'height': 1000})
        p.on('pageerror', lambda e: (_ for _ in ()).throw(e) if 'NaN' not in str(e) else None)
        p.route('**/*', lambda r: r.continue_() if r.request.url.startswith(('file:', 'data:', 'blob:')) else r.abort())
        p.add_init_script(path=str(HERE / 'stage.js'))
        p.goto(f"file://{REPO}/{slug}/{slug}.html#{sc['at']}", wait_until='domcontentloaded')
        for _ in range(12): p.evaluate('__stage.tick(33.33)'); p.wait_for_timeout(25)
        for q in sc.get('before', []): self.do(q)
        for q in sc.get('drive', []): p.evaluate('a=>__stage.set(...a)', [q['in'], q['keys'][0][1]])
        p.evaluate('a=>__stage.lift(...a)', [sc['fig'], css(L, mode, sc)])
        p.set_viewport_size({'width': W, 'height': H}); p.evaluate('scrollTo(0,0);document.fonts.load("600 40px Promo")')
        for _ in range(int(sc.get('warm', .5) * FPS)): p.evaluate('__stage.tick(33.33)')
        p.wait_for_timeout(150); self.log = []

    def do(self, q):
        self.p.evaluate('a=>__stage.set(...a)' if isinstance(q, (list, tuple)) else 'q=>__stage.click(q)', list(q) if isinstance(q, (list, tuple)) else q)

    def step(self, draw=True, hold=False):
        sc, t = self.sc, self.i / FPS; dur = sc['dur']
        for d in sc.get('drive', []):
            v = key(d['keys'], t); s = d.get('step', 1); v = round(v / s) * s
            self.p.evaluate('a=>__stage.set(...a)', [d['in'], round(v, 6)])
        acts = sc.get('acts', [])
        while self.done < len(acts) and t >= acts[self.done][0]:
            for q in acts[self.done][1]: self.do(q)
            self.done += 1
        self.p.evaluate('__stage.tick(33.3333)'); self.i += 1
        if not draw: return
        caps = sc['caps']; k = max(i for i, c in enumerate(caps) if t >= c[0]); a = caps[k][0]; n = caps[k + 1][0] if k + 1 < len(caps) else 1e9
        f = {'title': caps[k][1], 'to': 1 if hold or sc.get('hook') else min(ramp(t, a, a + .3) if a else 1, 1 - ramp(t, n - .16, n)), 'o': 1 if hold else min(ramp(t, 0, .3) if self.i > 1 or not sc.get('first') else 1, 1 - ramp(t, dur - .25, dur))}
        if sc.get('first') and t < .4: f['o'] = 1
        if sc.get('hook'):
            u = t - sc['from']; f['o'] = 1; f['pop'] = 1 + .16 * max(0, 1 - u / .22) ** 3; f['push'] = 1.02 + .13 * max(0, 1 - u / .3) ** 3 + .045 * u / 2; f['foot'] = sc.get('bar', '')
        read = lambda q: self.p.evaluate('q=>__stage.read(q)', q)
        f['stats'] = [[l, fix(re.search(rx[0], read(q)).group(1) + rx[1] if rx else read(q))] for l, q, *rx in sc.get('stats', [])]
        if 'slider' in sc:
            s = sc['slider']; x = self.p.evaluate('q=>{const e=document.querySelector(q);return (e.value-e.min)/(e.max-e.min)}', s['in']); f['slider'] = {'label': s['label'], 'value': fix(read(s['read'])) + s.get('unit', ''), 'x': x}
        if 'pick' in sc: f['pick'] = {'label': sc['pick']['label'], 'options': sc['pick']['options'], 'on': [o for a, o in sc['pick']['on'] if t >= a][-1]}
        self.log.append(f['stats'] + ([['slider', f['slider']['value']]] if 'slider' in f else []))
        self.p.evaluate('f=>__stage.show(f)', f)

    def shot(self, **k): return self.p.screenshot(**k)


def fix(s): return re.sub(r'^\S+ [pfa]A$', '0 A', re.sub(r'(?<=\d)\s+(?=[A-Za-zΩµ°])', ' ', s)).replace(' %', '%')


def end_html(L, mode):
    W, H = SIZE[mode]; langs = ''.join(f'<span>{x}</span>' for x in L.get('langs', []))
    return f"""<!DOCTYPE html><meta charset=utf-8><style>{FONTS}body{{margin:0;width:{W}px;height:{H}px;background:{L['bg']};color:{L['ink']};font-family:Promo;display:flex;flex-direction:column;justify-content:center;padding:0 72px {180 if mode == 'reel' else 0}px;box-sizing:border-box}}
h1{{margin:0;font-size:116px;line-height:1;font-weight:600;letter-spacing:-.015em}}p{{margin:36px 0 0;font-size:47px;line-height:1.3;font-weight:500}}div{{display:flex;flex-wrap:wrap;gap:14px;margin-top:52px}}span{{border:4px solid;border-radius:10px;padding:11px 20px;font-size:37px;font-weight:600}}b{{font-size:42px;line-height:1.25;font-weight:600;margin-top:60px}}</style><h1>{L['name']}</h1><p>{L['pitch']}</p>{'<div>' + langs + '</div>' if langs else ''}<b>github.com/DavidWisniewski001/<br>Electrical-Engineering</b>"""


ENC = ['-c:v', 'libx264', '-crf', '19', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-video_track_timescale', '15360']
VF = 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'


def hook_scene(slug, mode):
    n, t, text, *stat = LESSONS[slug][mode]['hook']; sc = dict(LESSONS[slug][mode]['scenes'][n]); sc.pop('slider', None); sc.pop('pick', None)
    sc.update(hook=True, dur=2, caps=[[0, text]], stats=[sc['stats'][i] for i in (stat or [0])]); sc['from'] = t; return sc


def render(a):
    slug, mode, n = a; sc = n if isinstance(n, dict) else hook_scene(slug, mode) if n == 'hook' else LESSONS[slug][mode]['scenes'][n]; out = TMP / f"{slug}-{mode}-{n['id'] if isinstance(n, dict) else n}.mp4"; part = out.with_suffix('.part.mp4')
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--force-color-profile=srgb']); s = Scene(b, slug, dict(sc, first=n == 0), mode); N = round(sc['dur'] * FPS)
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(FPS), '-i', '-', '-vf', VF, *ENC, str(part)], stdin=subprocess.PIPE)
        for _ in range(round(sc.get('from', 0) * FPS)): s.step(draw=False)
        for _ in range(N): s.step(); ff.stdin.write(s.shot(type='jpeg', quality=92))
        ff.stdin.close()
        if ff.wait(): raise SystemExit('ffmpeg failed')
        part.rename(out); b.close()
    return s.log


def end_card(L, mode, name, seconds=4, html=None):
    W, H = SIZE[mode]; png = TMP / f'{name}-end.png'; end = TMP / f'{name}-end.mp4'
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--force-color-profile=srgb']); p = b.new_page(viewport={'width': W, 'height': H}); p.set_content(html or end_html(L, mode)); p.evaluate('document.fonts.ready'); p.wait_for_timeout(200); p.screenshot(path=str(png)); b.close()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(FPS), '-i', str(png), '-vf', f'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,loop=-1:1,trim=duration={seconds}', *ENC, str(end)], check=True); return end


def join(parts, wav, out, reel):
    lst = TMP / f'{out.stem}.txt'; lst.write_text(''.join(f"file '{p}'\n" for p in parts)); part = TMP / out.name; out.parent.mkdir(exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-i', str(wav), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', str(part)], check=True)
    out.write_bytes(part.read_bytes()); gif(out, reel); print(out, flush=True)


def gif(f, reel):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(f), '-filter_complex', f"fps=8,scale={300 if reel else 400}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=none", str(f.parent / f"{f.stem.replace('facebook-', 'preview-')}.gif")], check=True)


def video(slug, mode):
    L = LESSONS[slug]; V = L[mode]; TMP.mkdir(exist_ok=True); names = ['hook', *range(len(V['scenes']))]
    todo = [n for n in names if n == 'hook' or not os.environ.get('KEEP') or not (TMP / f'{slug}-{mode}-{n}.mp4').exists()]   # KEEP=1 uses the scenes already filmed
    with ProcessPoolExecutor(int(os.environ.get('JOBS', 2))) as ex: list(ex.map(render, [(slug, mode, n) for n in todo]))
    end = end_card(L, mode, f'{slug}-{mode}'); t = [2.]
    for s in V['scenes']: t.append(t[-1] + s['dur'])
    cuts = t[1:-1] + [2 + a[0] for a in V['scenes'][0].get('acts', []) if len(V['scenes']) == 1]
    wav = TMP / f'{slug}-{mode}.wav'; music.make(wav, t[-1] + 4, t[-1], cuts, **L['music'][mode])
    join([*(TMP / f'{slug}-{mode}-{n}.mp4' for n in names), end], wav, REPO / slug / 'promo' / f"facebook-{V['file']}.mp4", mode == 'reel')


def showcase(mode):
    """One video through every lesson, one order per bar."""
    S = SHOWCASE; TMP.mkdir(exist_ok=True); n = len(S['apps']); jobs = []
    for i, (slug, sc, line, name, stat) in enumerate(S['apps']):
        sc = dict(sc); sc.pop('slider', None); sc.pop('pick', None); bar = ''.join(f'<i class="{"on" if j <= i else ""}"></i>' for j in range(n))
        sc.update(id=f'show{i}', hook=True, dur=2, caps=[[0, line]], stats=[(name, stat[0], *stat[1:])], bar=bar); sc.setdefault('from', 0); jobs.append((slug, mode, sc))
    with ProcessPoolExecutor(int(os.environ.get('JOBS', 2))) as ex: list(ex.map(render, jobs))
    # the opening: the first line on a plain page, then the second line knocks it over
    W, H = SIZE[mode]; intro = TMP / f'show-{mode}-intro.mp4'; page = lambda body, bg, ink: f"<style>{FONTS}body{{margin:0;width:{W}px;height:{H}px;background:{bg};color:{ink};font-family:Promo;font-weight:600;letter-spacing:-.02em;line-height:.96;display:flex;align-items:center;padding:0 64px 60px;box-sizing:border-box}}</style><div>{body}</div>"
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--force-color-profile=srgb']); p = b.new_page(viewport={'width': W, 'height': H}); shots = []
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(FPS), '-i', '-', '-vf', VF, *ENC, str(intro)], stdin=subprocess.PIPE)
        for k, (body, bg, ink) in enumerate(S['opening']):
            p.set_content(page(body, bg, ink)); p.evaluate('document.fonts.ready'); p.wait_for_timeout(100)
            for i in range(30):
                u = i / FPS; z = 1 + (.25 if k else .05) * max(0, 1 - u / .2) ** 3; x = (12 * max(0, 1 - u / .35) * (-1) ** i) if k else 0
                p.evaluate('([z,x])=>{const d=document.querySelector("div");d.style.scale=z;d.style.translate=x+"px"}', [z, x]); ff.stdin.write(p.screenshot(type='jpeg', quality=92))
        ff.stdin.close(); ff.wait(); b.close()
    L = S['end']; total = 2 + 2 * n; end = end_card(L, mode, f'show-{mode}')
    wav = TMP / f'show-{mode}.wav'; music.make(wav, total + 4, total, [2 + 4 * k for k in range(1, n // 2 + 1)], **S['music'])
    join([intro, *(TMP / f'{a[0]}-{mode}-show{i}.mp4' for i, a in enumerate(S['apps'])), end], wav, REPO / 'promo' / f"facebook-{S[mode]}.mp4", mode == 'reel')


def older(slug, mode):
    """The four lessons with their own films: the finished film keeps its picture, and gets the same kind of hook and music."""
    O = OLDER[slug]; V = O[mode]; W, H = SIZE[mode]; f = REPO / slug / 'promo' / f"facebook-{V['file']}.mp4"; src = TMP / f'older-{f.name}'; TMP.mkdir(exist_ok=True)
    src.write_bytes(subprocess.run(['git', '-C', str(REPO), 'show', f"{O['commit']}:{slug}/promo/{f.name}"], capture_output=True, check=True).stdout)
    seconds = float(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=duration', '-of', 'csv=p=0', str(src)])); t, top, high, text = V['hook']
    px = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t), '-i', str(src), '-frames:v', '1', '-vf', 'crop=2:2:4:4,format=rgb24', '-f', 'rawvideo', '-'], capture_output=True).stdout[:3]; bg = '#%02x%02x%02x' % tuple(px); ink = '#14181b' if sum(px) > 480 else '#ffffff'
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--force-color-profile=srgb']); p = b.new_page(viewport={'width': W, 'height': H}); p.set_content(f"<style>{FONTS}body{{margin:0;background:transparent}}div{{position:absolute;left:64px;top:{200 if mode == 'reel' else 54}px;height:{320 if mode == 'reel' else 246}px;display:flex;align-items:flex-end;font:600 {160 if mode == 'reel' else 124}px/.98 Promo;letter-spacing:-.015em;white-space:nowrap;color:{ink}}}</style><div><span>{text}</span></div>"); p.evaluate('document.fonts.ready'); p.wait_for_timeout(200)
        p.evaluate(f'()=>{{const s=document.querySelector("span"),d=s.parentElement,w=s.offsetWidth;if(w>{W - 120})d.style.fontSize={160 if mode == "reel" else 124}*{W - 120}/w+"px"}}'); png = TMP / f'older-{slug}-{mode}.png'; p.screenshot(path=str(png), omit_background=True); b.close()
    y = 560 if mode == 'reel' else 330; hook = TMP / f'older-{slug}-{mode}-hook.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-t', '2', '-i', str(src), '-i', str(png), '-filter_complex', f"color=0x{bg[1:]}:s={W}x{H}:r={FPS}:d=2[c];[0:v]crop={W}:{high}:0:{top}[v];[c][v]overlay=0:{y}:shortest=1[a];[a][1:v]overlay=0:0,format=yuv420p[o]", '-map', '[o]', *ENC, str(hook)], check=True)
    wav = TMP / f'older-{slug}-{mode}.wav'
    if O.get('own_music'):
        import numpy as np; raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(src), '-f', 'f32le', '-ac', '2', '-ar', '48000', '-'], capture_output=True, check=True).stdout; music.make(wav, seconds + 2, seconds + 2, original=np.frombuffer(raw, 'f4').reshape(-1, 2).astype(float), **O['music'])
    else: music.make(wav, seconds + 2, seconds + 2 - V.get('end', 4), [2 + c for c in V.get('cuts', [])], **O['music'])
    part = TMP / f.name
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(hook), '-i', str(src), '-i', str(wav), '-filter_complex', f'[0:v]setsar=1[a];[1:v]fps={FPS},setsar=1[b];[a][b]concat=n=2:v=1[v]', '-map', '[v]', '-map', '2:a', *ENC, '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', str(part)], check=True)
    f.write_bytes(part.read_bytes()); gif(f, mode == 'reel'); print(f, flush=True)


def languages(b, slug):
    L = LESSONS[slug]; shots = []; C = L['language_page']
    for l in ('en', 'es', 'pt', 'tl'):
        p = b.new_page(viewport={'width': 470, 'height': 500}, device_scale_factor=2); p.route('**/*', lambda r: r.continue_() if r.request.url.startswith(('file:', 'data:', 'blob:')) else r.abort())
        p.goto(f"file://{REPO}/{slug}/{slug}.html#{C['at']}"); p.wait_for_timeout(400); p.select_option(C['select'], l); p.wait_for_timeout(500)
        p.evaluate('([q,o])=>scrollTo({top:document.querySelector(q).getBoundingClientRect().top+scrollY-o,behavior:"instant"})', [C['top'], C.get('off', 70)]); p.wait_for_timeout(200)
        shots.append(base64.b64encode(p.screenshot()).decode()); p.close()
    p = b.new_page(viewport={'width': 1080, 'height': 1350})
    p.set_content(f"<style>{FONTS}body{{margin:0;background:{L['bg']};color:{L['ink']};font-family:Promo;font-weight:600}}h1{{margin:62px 64px 40px;font-size:98px;line-height:1.02;letter-spacing:-.015em;font-weight:600}}div{{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin:0 50px}}img{{width:100%;display:block;border-radius:14px}}</style><h1>Learn it in<br>your language.</h1><div>{''.join(f'<img src=data:image/png;base64,{s}>' for s in shots)}</div>"); p.wait_for_timeout(300)
    return p.screenshot()


def pictures(slug, out=None):
    L = LESSONS[slug]; out = out or REPO / slug / 'promo'; out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--force-color-profile=srgb']); n = 0
        for n, (name, mode, k, t, title, foot) in enumerate(L['pictures'], 1):
            sc = dict(L[mode]['scenes'][k] if mode != 'own' else k)
            if foot: sc['foot'] = foot
            s = Scene(b, slug, sc, 'pic')
            for _ in range(int(t * FPS)): s.step(draw=False)
            s.sc = dict(sc, caps=[[0, title]]); s.step(hold=True)
            if n: print(slug, name, s.log[-1])
            s.p.wait_for_timeout(100); s.p.screenshot(path=str(out / f'facebook-{n}-{name}.png')); s.p.close()
        if 'language_page' in L: (out / f'facebook-{n + 1}-four-languages.png').write_bytes(languages(b, slug))
        b.close()


def stills(slug, only=None):
    TMP.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--force-color-profile=srgb'])
        for mode in ('reel', 'feed'):
            for n, sc in enumerate(LESSONS[slug][mode]['scenes']):
                if only and f'{mode}{n}' not in only: continue
                s = Scene(b, slug, sc, mode); caps = sc['caps']; marks = [(caps[i + 1][0] if i + 1 < len(caps) else sc['dur']) - .35 for i in range(len(caps))]
                for i in range(round(sc['dur'] * FPS)):
                    t = i / FPS; hit = [m for m in marks if abs(m - t) < .5 / FPS]; s.step(draw=bool(hit))
                    if hit: print(slug, mode, n, round(t, 1), re.sub('<br>', ' ', sc['caps'][marks.index(hit[0])][1]), s.log[-1], flush=True); s.shot(path=str(TMP / f'still-{slug}-{mode}-{n}-{marks.index(hit[0])}.jpg'), type='jpeg', quality=85)
                s.p.close()
        b.close()


if __name__ == '__main__':
    job, slug, *rest = sys.argv[1:]
    {'stills': lambda: stills(slug, rest), 'pictures': lambda: pictures(slug), 'video': lambda: video(slug, rest[0]), 'showcase': lambda: showcase(slug), 'older': lambda: older(slug, rest[0])}[job]()
