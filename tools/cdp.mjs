// A small headless Chrome driver over the DevTools protocol (Node 22, standard library only):
// loads a page, waits for window.__shotReady, and saves a PNG. Used to take the game's
// screenshots from its own code.
//
//   node tools/cdp.mjs --chrome <chrome.exe> --url <url> --out <file.png> [--width 1024] [--height 640]

import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
function arg(name, fallback) {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
}

const chrome = arg('chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe');
const url = arg('url', 'http://localhost:8080/');
const out = arg('out', 'shot.png');
const width = Number(arg('width', '1024'));
const height = Number(arg('height', '640'));

// A port nothing answers on: a stray Chrome from another run may hold one of the first ports
// tried, and connecting to it would drive (and photograph) someone else's page.
async function freePort() {
  for (let i = 0; i < 60; i += 1) {
    const p = 9300 + Math.floor(Math.random() * 900);
    try {
      await fetch(`http://127.0.0.1:${p}/json/version`, { signal: AbortSignal.timeout(250) });
    } catch {
      return p;
    }
  }
  throw new Error('no free debugging port');
}
const port = await freePort();
const profile = mkdtempSync(join(tmpdir(), 'twin-lantern-'));

const child = spawn(chrome, [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  `--window-size=${width},${height}`,
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function listTargets() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) return res.json();
    } catch {
      // not up yet
    }
    await sleep(150);
  }
  throw new Error('chrome did not answer on its debugging port');
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    ws.addEventListener('open', () => resolve(ws));
    ws.addEventListener('error', reject);
  });
}

function sender(ws) {
  let id = 0;
  const waiting = new Map();
  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && waiting.has(msg.id)) {
      const { resolve, reject } = waiting.get(msg.id);
      waiting.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  });
  return (method, params = {}) => new Promise((resolve, reject) => {
    id += 1;
    waiting.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

try {
  const targets = await listTargets();
  const page = targets.find((t) => t.type === 'page');
  // Our own Chrome opens on about:blank; any other page means we reached a browser we did not start.
  if (page.url !== 'about:blank') throw new Error(`the browser on port ${port} is not ours (page ${page.url})`);
  const ws = await connect(page.webSocketDebuggerUrl);
  const send = sender(ws);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  // Wait for the page to stage its scene.
  for (let i = 0; i < 120; i += 1) {
    const probe = await send('Runtime.evaluate', { expression: 'Boolean(window.__shotReady)', returnByValue: true });
    if (probe.result.value === true) break;
    await sleep(200);
  }
  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  const errors = await send('Runtime.evaluate', { expression: 'window.__errors || []', returnByValue: true });
  if (errors.result.value && errors.result.value.length) console.error('page errors:', errors.result.value);
  ws.close();
  console.log(`wrote ${out}`);
} finally {
  child.kill();
  await sleep(400);
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {
    // a locked profile file stays in the temp folder
  }
}
