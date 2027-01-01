// Small Chromium driver with no packages. Run scripts that use it through with_browser.py.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir, homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const base = join(homedir(), 'AppData/Local/ms-playwright');
  if (existsSync(base)) for (const d of readdirSync(base).filter(x => x.startsWith('chromium_headless_shell')))
    for (const s of readdirSync(join(base, d))) for (const n of ['headless_shell.exe', 'chrome-headless-shell.exe']) {
      const p = join(base, d, s, n); if (existsSync(p)) return p;
    }
  return 'C:/Program Files/Google/Chrome/Application/chrome.exe';
}
const wait = ms => new Promise(r => setTimeout(r, ms));

/** withPage(file, async page => {...}, {width, height, mobile, reducedMotion}) */
export async function withPage(file, fn, { width = 1280, height = 900, mobile = false, reducedMotion = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'lesson-cdp-'));
  const proc = spawn(findChrome(), ['--headless', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${dir}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const exited = new Promise(r => proc.once('exit', r));
  let ws;
  try {
    const url = await new Promise((ok, no) => {
      let s = ''; const t = setTimeout(() => no(new Error('browser did not start: ' + s.slice(-300))), 20000);
      proc.once('error', no);
      proc.stderr.on('data', d => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) { clearTimeout(t); ok(m[0]); } });
    });
    const port = new URL(url).port;
    const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
    let id = 0; const pending = new Map(), errors = []; let loaded;
    const load = new Promise(r => loaded = r);
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.id) { const p = pending.get(m.id); pending.delete(m.id); if (!p) return; m.error ? p.no(new Error(m.error.message)) : p.ok(m.result); return; }
      if (m.method === 'Page.loadEventFired') loaded();
      if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text + ' ' + (m.params.entry.url || ''));
    };
    const send = (method, params = {}) => new Promise((ok, no) => {
      const i = ++id, t = setTimeout(() => { pending.delete(i); no(new Error(method + ' got no answer in 30 s')); }, 30000);
      pending.set(i, { ok: v => { clearTimeout(t); ok(v); }, no: e => { clearTimeout(t); no(e); } });
      if (ws.readyState !== 1) return pending.get(i).no(new Error('the browser closed'));
      ws.send(JSON.stringify({ id: i, method, params }));
    });
    ws.onclose = () => { for (const p of pending.values()) p.no(new Error('the browser closed')); pending.clear(); };
    await Promise.all([send('Page.enable'), send('Runtime.enable'), send('Log.enable')]);
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    if (reducedMotion) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await send('Page.navigate', { url: pathToFileURL(resolve(file)).href });
    await Promise.race([load, wait(20000).then(() => { throw new Error('page did not load'); })]);
    const page = {
      send, wait, errors, // errors: uncaught exceptions, console.error and failed loads
      /** Evaluate an expression, or a function with JSON arguments, in the page. */
      async eval(f, ...args) {
        const expression = typeof f === 'function' ? `(${f})(...${JSON.stringify(args)})` : f;
        const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
        return r.result.value;
      },
      /** Screenshot the viewport, or {clip:{x,y,width,height}} in page pixels. */
      async shot(out, { clip } = {}) {
        const r = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { scale: 1, ...clip }, captureBeyondViewport: true } : {}) });
        writeFileSync(out, Buffer.from(r.data, 'base64'));
      },
      async click(x, y) { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); },
      async key(key, code = key, keyCode = 0) { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: keyCode }); },
    };
    return await fn(page);
  } finally {
    try { ws?.close(); } catch {}
    proc.kill(); await Promise.race([exited, wait(5000)]);
    try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  }
}
