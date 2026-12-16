// A live-play check: loads the game as a player does, clicks to start, lets the clock run a
// few seconds, clicks the picture once, and reports page errors plus the round's state.
//   node tools/live-check.mjs [--out shots/live.png]

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const out = arg('out', join(root, 'shots/live.png'));
const port = 8100 + Math.floor(Math.random() * 150);
const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
// A free debugging port: another Chrome (a stray one from an earlier run) may hold the first
// one tried, and driving that page would photograph someone else's project.
async function freePort() {
  for (let i = 0; i < 40; i += 1) {
    const p = 9300 + Math.floor(Math.random() * 900);
    try {
      await fetch(`http://127.0.0.1:${p}/json/version`, { signal: AbortSignal.timeout(250) });
    } catch {
      return p;
    }
  }
  throw new Error('no free debugging port');
}
const debugPort = await freePort();
const profile = mkdtempSync(join(tmpdir(), 'twin-live-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(port)], { stdio: 'ignore' });
await sleep(800);
const child = spawn(chrome, ['--headless=new', `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1024,640', 'about:blank'], { stdio: 'ignore' });

let ws;
try {
  let targets = [];
  for (let i = 0; i < 100 && !targets.length; i += 1) {
    try {
      targets = (await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()).filter((t) => t.type === 'page');
    } catch {
      await sleep(150);
    }
  }
  ws = await new Promise((resolve, reject) => {
    const sock = new WebSocket(targets[0].webSocketDebuggerUrl);
    sock.addEventListener('open', () => resolve(sock));
    sock.addEventListener('error', reject);
  });
  let id = 0;
  const waiting = new Map();
  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && waiting.has(msg.id)) {
      waiting.get(msg.id)(msg.result);
      waiting.delete(msg.id);
    }
  });
  const send = (method, params = {}) => new Promise((resolve) => {
    id += 1;
    waiting.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value;
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 640, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://localhost:${port}/` });
  await sleep(900);
  const click = async (x, y) => {
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  };
  const mine = await evaluate('document.title.includes("Twin Lantern Ports")');
  if (!mine) throw new Error(`the page on port ${debugPort} is not Twin Lantern Ports: ${await evaluate('document.title')}`);
  await click(512, 320); // start the run
  await sleep(2500);
  await click(300, 300); // one click into the left picture, usually a miss
  await sleep(600);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  const errors = await evaluate('window.__errors || []');
  const status = await evaluate('document.getElementById("status").textContent');
  console.log(`live screenshot: ${out}`);
  console.log(`status line: ${status}`);
  console.log(errors.length ? `page errors: ${errors.join(' | ')}` : 'no page errors');
  if (errors.length) process.exitCode = 1;
} finally {
  ws?.close();
  child.kill();
  server.kill();
  await sleep(400);
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {
    // a locked profile file stays in the temp folder
  }
}
