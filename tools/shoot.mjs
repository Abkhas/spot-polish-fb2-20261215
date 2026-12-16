// Take the game's screenshots from its own code: starts serve.ts on a free port, opens each
// staged scene in headless Chrome and saves a PNG.
//   node tools/shoot.mjs [--only name,name] [--out dir]

import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const outDir = arg('out', join(root, 'shots'));
const only = arg('only', '');
const port = 8100 + Math.floor(Math.random() * 150);
const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const SCENES = [
  { name: 'title', query: '?shot=title&seed=7' },
  { name: 'play', query: '?shot=play&seed=7' },
  { name: 'mark', query: '?shot=mark&seed=7' },
  { name: 'hint', query: '?shot=hint&seed=7' },
  { name: 'roundend', query: '?shot=roundend&seed=7' },
  { name: 'finale', query: '?shot=finale&seed=7' },
].filter((s) => !only || only.split(',').includes(s.name));

mkdirSync(outDir, { recursive: true });
const server = spawn(process.execPath, [join(root, 'serve.ts'), '--port', String(port)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 900));

try {
  for (const scene of SCENES) {
    const file = join(outDir, `${scene.name}.png`);
    const run = spawn(process.execPath, [join(root, 'tools/cdp.mjs'), '--chrome', chrome, '--url', `http://localhost:${port}/${scene.query}`, '--out', file], { stdio: 'inherit' });
    const code = await new Promise((r) => run.on('exit', r));
    if (code !== 0) throw new Error(`${scene.name}: chrome driver exited ${code}`);
  }
} finally {
  server.kill();
}
