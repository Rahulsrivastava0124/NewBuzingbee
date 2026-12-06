// Capture a landing page for the fly-over film. What lifts, the onboarding screen and the logo
// come from the site module, sites/<site>/capture.mjs.
//   capture/<site>/page.png          full page, 1440 CSS px wide at device scale 2, lifted pieces hidden
//   capture/<site>/layers/<id>.png   each lifted piece alone on transparent, 28 px padding
//   capture/<site>/onboarding.png    the onboarding screen, alone on transparent
//   capture/<site>/<asset>.<ext>     the logo files the end card uses
//   capture/<site>/layers.json       page size, every piece's page rect and a few camera anchors (CSS px)
// Usage: node capture.mjs <site> [outDir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, FREEZE_SCRIPT } from './lib/browser.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = process.argv[2];
if (!SITE || !fs.existsSync(path.join(HERE, `sites/${SITE}/capture.mjs`))) {
  console.error('usage: node capture.mjs <site> [outDir]   (sites: ' + fs.readdirSync(path.join(HERE, 'sites')).join(', ') + ')');
  process.exit(1);
}
const site = (await import(`./sites/${SITE}/capture.mjs`)).default;
const OUT = path.resolve(HERE, process.argv[3] || `capture/${SITE}`);
const PAD = 28, W = 1440, VH = 900, DPR = 2;

const SOLO_CSS = `
  html.__solo, html.__solo body { background: transparent !important; }
  html.__solo * { visibility: hidden !important; }
  html.__solo [data-solo], html.__solo [data-solo] * { visibility: visible !important; }
  html.__solo [data-solo] [data-layer], html.__solo [data-solo] [data-layer] * { visibility: hidden !important; }
  html.__solo clipPath *, html.__solo mask * { visibility: visible !important; }   /* hidden shapes clip everything */
  html.__solo [data-solo][data-bg] { background: #fff !important; }
  html.__solo ::backdrop { background: transparent !important; }
  [data-solo] { box-shadow: none !important; }
  html.__base [data-layer] { visibility: hidden !important; }
`;

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'layers'), { recursive: true });
const browser = await launch();

async function openPage() {
  const ctx = await browser.newContext({ viewport: { width: W, height: VH }, deviceScaleFactor: DPR, colorScheme: 'light' });
  await ctx.addInitScript(FREEZE_SCRIPT);
  const page = await ctx.newPage();
  page.on('crash', () => console.log('renderer crashed'));
  page.on('console', (m) => { if (m.type() === 'error') console.log('page error:', m.text().slice(0, 160)); });
  await page.goto(site.url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  console.log('loaded');
  await page.addStyleTag({ content: SOLO_CSS });
  return page;
}

async function solo(page, sel, clip, file, viewport = false) {
  await page.evaluate((sel) => {
    document.querySelector(sel).setAttribute('data-solo', '');
    document.documentElement.classList.add('__solo');
  }, sel);
  await page.screenshot({ path: file, fullPage: !viewport, clip: { x: clip.x, y: clip.y, width: clip.w, height: clip.h }, omitBackground: true });
  await page.evaluate((sel) => {
    document.querySelector(sel).removeAttribute('data-solo');
    document.documentElement.classList.remove('__solo');
  }, sel);
}

// ── the page ────────────────────────────────────────────────────────────────
const page = await openPage();

// scroll to the bottom once so lazy images and in-view animations finish
// (carousel and marquee copies off to the side never scroll into view: load them eagerly)
const H0 = await page.evaluate(() => {
  document.querySelectorAll('img[loading="lazy"]').forEach((i) => { i.loading = 'eager'; });
  return document.documentElement.scrollHeight;
});
for (let y = 0; y <= H0 + VH; y += 360) {
  await page.evaluate((y) => window.scrollTo(0, y), y);
  await page.waitForTimeout(80);
}
await page.waitForTimeout(1500);
const pending = await page.evaluate(() => Promise.race([
  Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.addEventListener('load', r); i.addEventListener('error', r); })))),
  new Promise((r) => setTimeout(r, 2000)),
]).then(() => [...document.images].filter((i) => !i.complete).map((i) => i.src)));
if (pending.length) console.log('images still loading:', pending);
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(600);

// let the site's own intro finish, then freeze every animation: looping ones paused (those the
// site names back at their start), the rest finished
await site.settle?.(page);
await page.evaluate((rewind) => {
  window.__frozen = true;
  for (const a of document.getAnimations()) {
    if (rewind.includes(a.animationName)) { a.pause(); a.currentTime = 0; continue; }
    if (a.effect?.getComputedTiming?.().iterations === Infinity) a.pause();
    else { try { a.finish(); } catch { a.pause(); } }
  }
}, site.rewind || []);

// pin viewport-relative sizes, hide floating widgets (chat buttons, scroll bars)
await page.evaluate(() => {
  for (const el of document.querySelectorAll('body *')) {
    const cls = typeof el.className === 'string' ? el.className : '';
    const cs = getComputedStyle(el);
    if (/screen|vh|svh|dvh/.test(cls)) {
      if (parseFloat(cs.minHeight) > 0) el.style.minHeight = cs.minHeight;
      el.style.fontSize = cs.fontSize;
    }
    if (cs.position === 'fixed' && !el.closest('header')) el.style.display = 'none';
  }
  document.documentElement.style.overflowX = 'hidden';
  window.scrollTo(0, 0);
});
await page.waitForTimeout(200);

// mark the pieces that lift: the site module calls window.__fly.mark(el, id, role, bg) for each
// and returns { anchors, sections } (sections[0] is the hero: it becomes the end card)
await page.evaluate(() => {
  const rect = (el) => { const b = el.getBoundingClientRect(); return { x: b.x + scrollX, y: b.y + scrollY, w: b.width, h: b.height }; };
  const layers = [];
  window.__fly = {
    rect, layers,
    mark(el, id, role, bg = false) {
      if (!el) return;
      el.setAttribute('data-layer', id);
      if (bg) el.setAttribute('data-bg', '');
      layers.push({ id, role, ...rect(el) });
    },
  };
});
const info = await page.evaluate(site.mark);
info.layers = await page.evaluate(() => window.__fly.layers);
info.height = await page.evaluate(() => document.documentElement.scrollHeight);
const H = info.height;
console.log('page height', H, 'layers', info.layers.length);

// base page: every lifted piece hidden (layout kept)
await page.evaluate(() => document.documentElement.classList.add('__base'));
await page.screenshot({ path: path.join(OUT, 'page.png'), fullPage: true, clip: { x: 0, y: 0, width: W, height: H } });
await page.evaluate(() => document.documentElement.classList.remove('__base'));

// each piece alone, transparent, 28 px padding (clamped to the page)
for (const L of info.layers) {
  const x0 = Math.max(0, Math.floor(L.x - PAD)), y0 = Math.max(0, Math.floor(L.y - PAD));
  const x1 = Math.min(W, Math.ceil(L.x + L.w + PAD)), y1 = Math.min(H, Math.ceil(L.y + L.h + PAD));
  L.clip = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  L.file = `layers/${L.id}.png`;
  await solo(page, `[data-layer="${L.id}"]`, L.clip, path.join(OUT, L.file));
}

// ── the onboarding screen, from a fresh load: the site module opens it and names its panel ──
const p2 = await openPage();
const sel = await site.onboarding(p2);
await p2.waitForTimeout(300);
const ob = await p2.evaluate((sel) => { const b = document.querySelector(sel).getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }, sel);
ob.clip = { x: Math.floor(ob.x - PAD), y: Math.floor(ob.y - PAD), w: Math.ceil(ob.w + 2 * PAD), h: Math.ceil(ob.h + 2 * PAD) };
ob.file = 'onboarding.png';
await solo(p2, sel, ob.clip, path.join(OUT, ob.file), true);

// ── logo files, as the site serves them (or from a local path) ──────────────
const assets = {};
for (const [key, src] of Object.entries(site.assets)) {
  const file = key + path.extname(new URL(src, 'file:///').pathname);
  if (/^https?:/.test(src)) {
    const r = await p2.request.get(src);
    if (!r.ok()) throw new Error(`asset ${src}: HTTP ${r.status()}`);
    fs.writeFileSync(path.join(OUT, file), await r.body());
  } else fs.copyFileSync(path.resolve(HERE, src), path.join(OUT, file));
  assets[key] = file;
}

fs.writeFileSync(path.join(OUT, 'layers.json'), JSON.stringify({
  url: site.url, width: W, height: H, dpr: DPR, pad: PAD, page: 'page.png',
  anchors: info.anchors, sections: info.sections, layers: info.layers, onboarding: ob, assets,
}, null, 1));
await browser.close();
console.log('done:', info.layers.map((l) => l.id).join(' '));
