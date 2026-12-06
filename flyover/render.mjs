// Render a site's film on the real GPU (its capture in capture/<site>, its choreography in sites/<site>).
//   node render.mjs <site> --stills 0,1.6,2.5,5,6.5,9.3,11   PNG stills → out/<site>/stills
//   node render.mjs <site> --preview                          30 fps, 4 subframes → out/<site>/preview-30fps.mp4
//   node render.mjs <site>                                    60 fps, 16 subframes → out/<site>/<site>-flyover.mp4
// Options: --fps N  --sub N  --out file  --from T --to T  --audio track.mp3
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { launch } from './lib/browser.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i < 0 ? def : args[i + 1]; };
const has = (name) => args.includes('--' + name);
const SITE = args[0];
if (!SITE || SITE.startsWith('--') || !fs.existsSync(path.join(HERE, 'sites', SITE, 'film.js'))) {
  console.error('usage: node render.mjs <site> [--stills t1,t2,...] [--preview]   (sites: ' + fs.readdirSync(path.join(HERE, 'sites')).join(', ') + ')');
  process.exit(1);
}
const OUT = path.join(HERE, 'out', SITE);

const ROUTES = [
  ['/fonts/', path.join(HERE, 'node_modules/@fontsource/roboto/files/')],
  ['/capture/', path.join(HERE, 'capture/')],
  ['/', HERE + path.sep],
];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };

async function openFilm() {
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text().slice(0, 300)); });
  page.on('pageerror', (e) => console.log('[page error]', e.message.slice(0, 1500)));
  await page.route('http://film.local/**', async (route) => {
    const p = decodeURIComponent(new URL(route.request().url()).pathname);
    for (const [prefix, dir] of ROUTES) {
      if (!p.startsWith(prefix)) continue;
      const file = path.join(dir, p.slice(prefix.length) || 'film.html');
      if (!fs.existsSync(file)) break;
      return route.fulfill({ body: fs.readFileSync(file), contentType: TYPES[path.extname(file)] || 'application/octet-stream' });
    }
    return route.fulfill({ status: 404, body: 'not found ' + p });
  });
  await page.goto(`http://film.local/film.html?site=${SITE}`);
  const info = await page.evaluate(() => window.film.ready);
  console.log('film ready', info);
  return { browser, page };
}

const frame = (page, t, sub) => page.evaluate(async ([t, sub]) => { window.film.seek(t, sub); return window.film.pngDataURL(); }, [t, sub]);
const png = (dataURL) => Buffer.from(dataURL.slice(dataURL.indexOf(',') + 1), 'base64');

const { browser, page } = await openFilm();
try {
  if (has('stills')) {
    const times = (opt('stills', '0,1.6,2.5,5,6.5,9.3,11')).split(',').map(Number);
    const sub = +opt('sub', 16);
    fs.mkdirSync(path.join(OUT, 'stills'), { recursive: true });
    for (const t of times) {
      const t0 = Date.now();
      const file = path.join(OUT, `stills/still-${t.toFixed(2)}s.png`);
      fs.writeFileSync(file, png(await frame(page, t, sub)));
      console.log(`still ${t}s  ${Date.now() - t0} ms`);
    }
  } else {
    const preview = has('preview');
    const fps = +opt('fps', preview ? 30 : 60), sub = +opt('sub', preview ? 4 : 16);
    const from = +opt('from', 0), to = +opt('to', 14.5);
    const out = path.resolve(OUT, opt('out', preview ? 'preview-30fps.mp4' : `${SITE}-flyover.mp4`));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const audio = opt('audio', null);
    const ff = spawn(ffmpegInstaller.path, [
      '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'png', '-framerate', String(fps), '-i', '-',
      ...(audio ? ['-i', audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '256k', '-shortest'] : []),
      '-c:v', 'libx264', '-preset', preview ? 'veryfast' : 'slow', '-crf', preview ? '20' : '14',
      '-pix_fmt', 'yuv420p', '-vf', 'scale=out_color_matrix=bt709:out_range=tv',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-movflags', '+faststart', out,
    ], { stdio: ['pipe', 'inherit', 'inherit'] });
    const n = Math.round((to - from) * fps);
    const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      const buf = png(await frame(page, from + i / fps, sub));
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % 30 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    }
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
    console.log('wrote', out, `${((Date.now() - t0) / 1000).toFixed(0)} s`);
  }
} finally {
  await browser.close();
}
