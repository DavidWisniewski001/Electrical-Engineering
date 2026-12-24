/* Films the promo videos and pictures into ../../promo.
   node film/film.mjs reel | video | pictures        needs ffmpeg and the playwright package
   node film/film.mjs check reel 2,6,12              saves single frames to /tmp to look at */
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "../build.mjs";
const here = dirname(fileURLToPath(import.meta.url)), out = join(here, "../../promo"), [cmd, ...rest] = process.argv.slice(2);
const { chromium } = createRequire(process.env.PLAYWRIGHT ? process.env.PLAYWRIGHT + "/" : import.meta.url)("playwright");
mkdirSync(out, { recursive: true });
const file = `/tmp/film-${process.pid}.html`; writeFileSync(file, build("\n" + readFileSync(join(here, "film.js"), "utf8")));
const browser = await chromium.launch({ channel: "chrome" });
async function open(name, height) { const page = await browser.newPage({ viewport: { width: 540, height }, deviceScaleFactor: 2 }); page.on("pageerror", (e) => console.log("page error:", e.message)); await page.addInitScript(() => { window.requestAnimationFrame = () => 0; }); await page.goto(pathToFileURL(file).href); const secs = await page.evaluate((n) => window.start(n), name); await page.waitForTimeout(300); return { page, secs }; }
const H = { reel: 960, video: 675 }, NAME = { reel: "facebook-reel-time-a-twist", video: "facebook-video-plc-reading" };
if (cmd === "pictures") for (const [i, n] of [[1, "time-a-twist"], [2, "six-sensors"], [3, "plc-reading"], [4, "cut-the-power"]]) { const { page } = await open("pic" + i, 675); await page.screenshot({ path: join(out, `facebook-${i}-${n}.png`) }); await page.close(); }
else if (cmd === "check") { const { page } = await open(rest[0], H[rest[0]]); for (const t of rest[1].split(",")) { await page.evaluate((s) => window.F.draw(s), +t); await page.screenshot({ path: `/tmp/look/${rest[0]}-${t}.png` }); } }
else {
  const { page, secs } = await open(cmd, H[cmd]), tmp = join(out, NAME[cmd] + ".part.mp4");
  const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-", "-vf", "scale=out_range=tv,format=yuv420p", "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-movflags", "+faststart", tmp], { stdio: ["pipe", "inherit", "inherit"] });
  for (let i = 0; i < Math.round(secs * 30); i++) { await page.evaluate((t) => window.F.draw(t), i / 30); const b = await page.screenshot({ type: "jpeg", quality: 92 }); if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once("drain", r)); }
  ff.stdin.end(); const code = await new Promise((r) => ff.on("close", r)); if (code) process.exit(code); renameSync(tmp, join(out, NAME[cmd] + ".mp4"));
}
await browser.close();
