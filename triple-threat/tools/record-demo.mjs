/**
 * Films the demo video. Plays tools/demo/show.js in a real browser one
 * sixtieth of a second at a time, keeps every picture, renders the soundtrack
 * with the game's own sound code and joins the two.
 *
 *   npm run demo                                   dist/triple-threat-demo.mp4
 *   npm run demo -- --stills shots --every 10      only pictures, for a quick look
 *
 *   --from 0 --to 9999   part of the show, in ticks      --width 1920   picture width
 *   --lanes 4            browsers filming side by side   --work folder  where pictures wait
 *
 * Needs ffmpeg and Playwright: npm install --no-save playwright && npx playwright install chromium
 */
import { execFile, execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, promisify } from 'node:util';

const run = promisify(execFile), root = fileURLToPath(new URL('..', import.meta.url));
const { values } = parseArgs({ options: { from: { type: 'string', default: '0' }, to: { type: 'string', default: '99999' }, every: { type: 'string', default: '1' }, width: { type: 'string', default: '1920' }, lanes: { type: 'string', default: '4' }, stills: { type: 'string' }, work: { type: 'string' }, out: { type: 'string', default: path.join(root, 'dist/triple-threat-demo.mp4') } } });
const [from, to, every, width, lanes] = ['from', 'to', 'every', 'width', 'lanes'].map(k => Number(values[k])), height = Math.round(width * 9 / 16);

async function browser() {
  for (const base of [import.meta.url, `${execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim()}/`]) {
    try { return createRequire(base)('playwright').chromium; } catch { /* look in the next place */ }
  }
  throw new Error('Playwright is missing: npm install --no-save playwright && npx playwright install chromium');
}

/** Serves the game, and takes in what the browsers send. */
function studio(folder) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
  const server = createServer(async (request, reply) => {
    try {
      const { pathname } = new URL(request.url, 'http://studio');
      if (request.method === 'POST') {
        const parts = []; for await (const part of request) parts.push(part);
        await writeFile(path.join(folder, path.basename(pathname)), Buffer.concat(parts));
        reply.end(); return;
      }
      const file = path.join(root, pathname);
      if (!file.startsWith(root)) throw new Error('outside');
      const data = await readFile(file);
      reply.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' }).end(data);
    } catch { reply.writeHead(404).end(); }
  });
  return new Promise(done => server.listen(0, '127.0.0.1', () => done({ url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })));
}

/** One browser with the show loaded and the game's own clock stopped. */
async function lane(chromium, url) {
  const app = await chromium.launch(), page = await app.newPage({ viewport: { width, height } }), trouble = [];
  page.on('pageerror', e => trouble.push(e.message)); page.on('console', m => { if (m.type() === 'error') trouble.push(m.text()); });
  await page.addInitScript(() => {
    globalThis.requestAnimationFrame = () => 0;
    let s = 20; Math.random = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }; // the same show every time
  });
  await page.goto(`${url}/index.html`);
  await page.waitForFunction('globalThis.game?.screen', null, { polling: 50 }); // not by animation frame: there are none
  await page.evaluate(async () => { globalThis.show = await (await import('/tools/demo/show.js')).Show.open(game); });
  return { app, page, trouble };
}

const chromium = await browser(), work = values.stills ? path.resolve(values.stills) : values.work ? path.resolve(values.work) : await mkdtemp(path.join(os.tmpdir(), 'demo-'));
await mkdir(work, { recursive: true });
const set = await studio(work), began = Date.now(), all = [];
try {
  // a first run without drawing: how long is it, and what is heard?
  const first = await lane(chromium, set.url); all.push(first);
  const { ticks, log, marks } = await first.page.evaluate(async () => {
    const marks = []; let was = null;
    while (await show.step()) { const now = game.screen.constructor.name + (game.screen.setup ? `:${game.screen.setup.stage}` : ''); if (now !== was) marks.push([show.t, now]); was = now; }
    return { ticks: show.t, log: game.sound.log, marks };
  });
  await first.app.close(); all.pop();
  console.log(`${ticks} ticks, ${(ticks / 60).toFixed(1)} s, ${log.length} sounds\n${marks.map(([t, name]) => `  ${String(t).padStart(5)}  ${name}`).join('\n')}`);

  const wanted = []; for (let t = from; t < Math.min(to, ticks); t += every) wanted.push(t);
  const share = Math.ceil(wanted.length / lanes);
  await Promise.all(Array.from({ length: Math.min(lanes, Math.ceil(wanted.length / share)) }, async (_, i) => {
    const mine = wanted.slice(i * share, (i + 1) * share), one = await lane(chromium, set.url); all.push(one);
    await one.page.evaluate(async ([list, step]) => {
      const last = list.at(-1), first = list[0]; let sending = Promise.resolve();
      while (show.t <= last && await show.step()) {
        const t = show.t - 1;
        if (t < first || (t - first) % step) continue;
        await show.draw();
        const blob = await new Promise(done => game.canvas.toBlob(done, 'image/jpeg', 0.95));
        await sending; // one picture may still be on its way while the next is drawn
        sending = fetch(`/${String(t).padStart(5, '0')}.jpg`, { method: 'POST', body: blob });
      }
      await sending;
    }, [mine, every]);
    if (one.trouble.length) throw new Error(one.trouble.join('\n'));
    await one.app.close();
  }));
  console.log(`${wanted.length} pictures after ${((Date.now() - began) / 1000).toFixed(0)} s in ${work}`);

  if (!values.stills) {
    const booth = await lane(chromium, set.url); all.push(booth);
    await booth.page.evaluate(async ([log, seconds]) => {
      const { soundtrack } = await import('/tools/demo/show.js'), sound = await soundtrack(game.options, log, seconds), n = sound.length, out = new Float32Array(n * 2);
      for (const c of [0, 1]) { const d = sound.getChannelData(c); for (let i = 0; i < n; i++) out[i * 2 + c] = d[i]; }
      await fetch('/sound.f32', { method: 'POST', body: out.buffer });
    }, [log, ticks / 60]);
    if (booth.trouble.length) throw new Error(booth.trouble.join('\n'));
    const raw = ['-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', path.join(work, 'sound.f32')];
    const { stderr } = await run('ffmpeg', ['-hide_banner', ...raw, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { maxBuffer: 1 << 26 });
    const loud = Number(stderr.slice(stderr.lastIndexOf('Summary')).match(/I:\s+(-?[\d.]+) LUFS/)[1]), gain = Math.min(12, -14 - loud), long = Math.min(to, ticks) / 60;
    console.log(`sound: ${loud} LUFS, turned ${gain >= 0 ? 'up' : 'down'} by ${Math.abs(gain).toFixed(1)} dB`);
    await mkdir(path.dirname(values.out), { recursive: true });
    await run('ffmpeg', ['-hide_banner', '-y', '-framerate', String(60 / every), '-start_number', String(from), '-i', path.join(work, '%05d.jpg'), ...raw,
      '-vf', `scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,fade=t=out:st=${(long - 0.45).toFixed(2)}:d=0.45`,
      // limited at four times the rate, so that peaks between two samples are caught as well
      '-af', `volume=${gain.toFixed(2)}dB,aresample=192000,alimiter=limit=0.8:level=false,aresample=48000,afade=t=out:st=${(long - 0.9).toFixed(2)}:d=0.9`,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-profile:v', 'high', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', values.out], { maxBuffer: 1 << 26 });
    console.log(`${values.out} after ${((Date.now() - began) / 1000).toFixed(0)} s`);
    if (!values.work) await rm(work, { recursive: true, force: true });
  }
} finally {
  await Promise.allSettled(all.map(l => l.app.close()));
  set.close();
}
