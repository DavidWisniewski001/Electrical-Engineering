// Makes the promo pictures and videos in ../../promo. Needs ffmpeg, Chrome, and playwright-core, @fontsource/archivo and
// @fontsource/stix-two-text installed in the folder named by TOOLS. Run: TOOLS=/path/to/folder node make.mjs pictures|reel|feed|frames
// The videos come out silent. Then run python3 sound.py to add the music.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { spawn, execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { A, B } from "../bench.mjs";
import { ISO_CSS } from "../kit/iso-kit.mjs";
const require = createRequire(join(process.env.TOOLS || process.cwd(), "x.js")), { chromium } = require("playwright-core"), PLAN = createRequire(import.meta.url)("./plan.cjs");
const here = (f) => readFileSync(new URL(f, import.meta.url), "utf8"), OUT = fileURLToPath(new URL("../../promo/", import.meta.url)), LESSON = fileURLToPath(new URL("../../signals-and-systems.html", import.meta.url)); mkdirSync(OUT, { recursive: true });
const face = (pkg, w, st = "normal") => `@font-face{font-family:"${pkg === "archivo" ? "Archivo" : "STIX Two Text"}";font-weight:${w};font-style:${st};src:url(data:font/woff2;base64,${readFileSync(join(require.resolve(`@fontsource/${pkg}/package.json`), `../files/${pkg}-latin-${w}-${st}.woff2`)).toString("base64")})}`;
const FONTS = [400, 500, 600, 700].map((w) => face("archivo", w)).join("") + face("stix-two-text", 400, "italic") + face("stix-two-text", 400);
const lessonCss = here("../build.mjs").match(/\.iso-line\.wt\{[\s\S]*?\.ink-in\{[^\n]*/)[0];
const size = { reel: [1080, 1920], feed: [1080, 1350], pictures: [1080, 1350] };
const page = (mode, shots = []) => `<!DOCTYPE html><meta charset="utf-8"><style>${ISO_CSS}${FONTS}
:root{--ink:#1b1b2f;--in:#cf0a4b;--out:#0070b8;--soft:#575a70;--rule:#d8dae6;--paper:#f7fbff;--card:#fff}*{box-sizing:border-box}body{margin:0;background:#1d1d56;color:#fff;font-family:Archivo,Inter,sans-serif}
#stage{position:relative;width:${size[mode][0]}px;height:${size[mode][1]}px;overflow:hidden}#stage>*{position:absolute;visibility:hidden}.i{color:var(--in)}.o{color:var(--out)}
.iso{--anatomy-paper:var(--card);--anatomy-card:var(--card);background:none}.iso svg{display:block;width:100%;height:auto;margin:0}${lessonCss}.ink{stroke-width:3.2!important}.needle{stroke-width:3!important}
#title{left:72px;right:60px;font-weight:700;font-size:92px;line-height:1.04;letter-spacing:-.022em;text-wrap:balance}#stat,#sound{--in:#ff7096;--out:#58c0f5}#card{color:var(--ink);left:60px;width:960px;background:#fff;border-radius:18px;padding:0}#card svg{display:block;font-family:inherit}#stat{left:72px;right:60px;display:flex;gap:56px}#stat small{display:block;font-size:34px;font-weight:500}#stat b{font-size:84px;line-height:1.1;font-variant-numeric:tabular-nums;letter-spacing:-.02em}
#end{inset:0;padding:0 72px;display:flex;flex-direction:column;justify-content:center}#end h1{margin:0;font-size:96px;line-height:1.02;letter-spacing:-.025em}#end p{margin:34px 0 0;font-size:44px;line-height:1.3;font-weight:500}#end .l{display:flex;gap:14px;margin-top:56px}#end .l span{border:3px solid #fff;border-radius:9px;padding:12px 20px;font-size:35px;font-weight:600}#end .u{font-size:39px;font-weight:600;margin-top:60px}#foot{left:72px;right:72px;font-size:42px;font-weight:600;line-height:1.25;text-wrap:balance}#sound{right:60px;display:flex;gap:28px;font-size:38px;font-weight:600}#langs4{left:60px;width:960px;display:grid;grid-template-columns:1fr 1fr;gap:20px}#langs4 img{width:100%;display:block;border-radius:14px;border:3px solid #fff}
.reel #title{top:270px}.reel #figA{left:-110px;width:1300px;top:510px}.reel #figB{left:-125px;width:1330px;top:540px}.reel #card{top:560px;padding:40px 0 30px}.reel #stat{top:1395px}.reel #end{padding-bottom:180px}
.feed #title{top:70px;font-size:80px}.feed #card{top:285px;padding:50px 0 34px}.feed #sound{top:1185px;left:72px;right:auto}
.pic #title{top:70px;font-size:96px}.pic #figA{left:-110px;width:1300px;top:340px}.pic #figB{left:-110px;width:1300px;top:350px}.pic #foot{top:1210px}.p3 #title{font-size:88px}.p3 #card{top:440px;padding:56px 0 40px}.key{display:grid;gap:10px;padding:34px 30px 0;font-size:40px;font-weight:600}.p4 #title{font-size:88px}.p4 #card{top:310px;padding:14px 24px}.row{display:grid;grid-template-columns:150px 1fr;grid-template-rows:auto auto;align-items:center;border-bottom:3px solid var(--rule)}.row:last-child{border:0}.row b{font-size:96px;line-height:.9;align-self:end}.row small{font-size:32px;font-weight:600;align-self:start}.row svg{grid-column:2;grid-row:1/3;width:100%;height:225px}.p5 #title{font-size:104px}.p5 #langs4{top:330px}
</style><body class="${mode}"><div id="stage"><div id="figA" class="iso" data-theme="light">${A.svg}</div><div id="figB" class="iso" data-theme="light">${B.svg}</div><div id="card"></div><div id="title"></div><div id="stat"></div><div id="foot"></div><div id="sound"></div><div id="langs4">${shots.map((s) => `<img src="${s}">`).join("")}</div>
<div id="end"><h1>Signals and systems,<br>from zero</h1><p>Pictures first, then the calculus.<br>Free, and it works offline.</p><div class="l"><span>English</span><span>Español</span><span>Português</span><span>Tagalog</span></div><div class="u">github.com/DavidWisniewski001/<br>Electrical-Engineering</div></div></div>
<script>{${here("../kit/iso-kit.mjs").replace(/^export /gm, "").replaceAll("</script", "<\\/script")}
const MODE="${mode}",FA=${JSON.stringify({ ...A, svg: 0 })},FB=${JSON.stringify({ ...B, svg: 0 })};
${here("plan.cjs")}
${here("film.js")}}</script>`;
const browser = await chromium.launch({ executablePath: process.env.CHROME || "/usr/bin/google-chrome", args: ["--force-color-profile=srgb"] });
async function open(mode, shots) { const p = await browser.newPage({ viewport: { width: size[mode][0], height: size[mode][1] } }), f = join(tmpdir(), `signals-${mode}.html`); p.on("pageerror", (e) => { console.error(e); process.exit(1); }); writeFileSync(f, page(mode, shots)); await p.goto(pathToFileURL(f).href); await p.evaluate(() => Promise.all([...document.fonts].map((x) => x.load()))); return p; }
// The lesson itself, in each language, for the languages picture
async function lessonShots() { const out = []; for (const l of ["en", "es", "pt", "tl"]) { const p = await browser.newPage({ viewport: { width: 390, height: 385 }, deviceScaleFactor: 2.4 }); await p.route(/^https?:/, (r) => r.abort()); await p.goto(pathToFileURL(LESSON).href + "?lang=" + l); await p.addStyleTag({ content: FONTS + "#langs{margin-bottom:4px!important}" }); await p.evaluate(() => Promise.all([...document.fonts].map((x) => x.load()))); await p.waitForTimeout(300); out.push("data:image/png;base64," + (await p.screenshot()).toString("base64")); await p.close(); } return out; }
const NAMES = ["a-crank-draws-a-wave", "red-in-blue-out", "a-wave-that-isnt-there", "square-from-smooth", "four-languages"], VIDEO = { reel: "facebook-reel-signals-from-zero", feed: "facebook-video-hear-a-square-wave" };
const [job, ...times] = process.argv.slice(2);
if (job === "pictures") { const p = await open("pictures", await lessonShots()); for (let n = 1; n <= 5; n++) { await p.evaluate((k) => picture(k), n); await p.screenshot({ path: `${OUT}facebook-${n}-${NAMES[n - 1]}.png` }); } }
else if (job === "frames") { const [mode, ...ts] = times, p = await open(mode); for (const t of ts) { await p.evaluate((x) => seek(x), +t); await p.screenshot({ path: join(tmpdir(), `frame-${mode}-${t}.png`) }); } }
else { const p = await open(job), len = job === "reel" ? PLAN.reel.len : PLAN.feed.len, file = OUT + VIDEO[job] + ".mp4", tmp = file.replace(".mp4", ".part.mp4");
  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", "30", "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart", tmp], { stdio: ["pipe", "inherit", "inherit"] }), done = new Promise((r) => ff.on("close", r));
  for (let i = 0; i < Math.round(len * 30); i++) { await p.evaluate((t) => seek(t), i / 30); if (!ff.stdin.write(await p.screenshot({ type: "jpeg", quality: 92 }))) await new Promise((r) => ff.stdin.once("drain", r)); }
  ff.stdin.end(); if (await done) process.exit(1); renameSync(tmp, file);
  const [w, fps] = job === "reel" ? [320, 10] : [400, 10]; execFileSync("ffmpeg", ["-v", "error", "-y", "-i", file, "-filter_complex", `fps=${fps},scale=${w}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=64[p];[b][p]paletteuse=dither=none`, OUT + VIDEO[job].replace("facebook-", "preview-") + ".gif"]); }
await browser.close();
