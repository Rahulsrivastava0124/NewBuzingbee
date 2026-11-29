// Builds the team ID-badge images (card-front-<slug>.webp, card-back-<slug>.webp, band.png) used by the Lanyard in components/about/TeamSection.tsx.
// Run from the BuzingBee folder: npm run badges:build
// Inputs: public/team/<slug>-sketch.webp, public/buzingbee-logo-v2-88.webp. Output: public/lanyard/.
// To add a person: put their sketch in public/team/, add them to PEOPLE below and to TeamSection.
import sharp from "sharp";
const out = "public/lanyard";
const W = 640, H = 900;
const font = "font-family='Segoe UI, Arial, sans-serif'";

const PEOPLE = [
  { slug: "rahul-kumar", name: "RAHUL KUMAR", role: "DEVELOPMENT HEAD", photo: "public/team/rahul-kumar-sketch.webp" },
  // these two photos have a thin rounded outline at the edge: trim it off
  { slug: "ritik-modak", name: "RITIK MODAK", role: "BUSINESS STRATEGY", photo: "public/team/ritik-modak-sketch.webp", inset: 14 },
  { slug: "anshu-kumar", name: "ANSHU KUMAR", role: "MARKETING & OPERATIONS", photo: "public/team/anshu-kumar-sketch.webp", inset: 14 },
];

// faded one-tone logo for the top-left corner
const logoRaw = await sharp("public/buzingbee-logo-v2-88.webp").resize({ width: 230 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < logoRaw.data.length; i += 4) {
  logoRaw.data[i] = logoRaw.data[i + 1] = logoRaw.data[i + 2] = 20;
  logoRaw.data[i + 3] = Math.round(logoRaw.data[i + 3] * 0.22);
}
const fadedLogo = await sharp(logoRaw.data, { raw: logoRaw.info }).png().toBuffer();

const hex = (cx, cy, r, fill, op) => {
  const p = [...Array(6)].map((_, i) => { const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
  return `<polygon points="${p}" fill="${fill}" opacity="${op}"/>`;
};
let comb = ""; const r = 40, w = Math.sqrt(3) * r;
for (let y = 0; y < 17; y++) for (let x = -1; x < 12; x++) comb += hex(x * w + (y % 2 ? w / 2 : 0), y * r * 1.5, r * 0.92, "#fff", 0.14);
const esc = (s) => s.replace(/&/g, "&amp;");

for (const p of PEOPLE) {
  // FRONT
  let src = sharp(p.photo);
  const meta = await src.metadata();
  if (p.inset) {
    src = sharp(await src.extract({ left: p.inset, top: p.inset, width: meta.width - p.inset * 2, height: meta.height - p.inset * 2 }).toBuffer());
  }
  const m = await src.metadata();
  const patch = await src.clone().extract({ left: Math.round(m.width * 0.82), top: Math.round(m.height * 0.04), width: 60, height: 60 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const avg = (c) => { let t = 0; for (let i = c; i < patch.data.length; i += patch.info.channels) t += patch.data[i]; return Math.round(t / (patch.data.length / patch.info.channels)); };
  const paper = patch.info.channels >= 3 ? { r: avg(0), g: avg(1), b: avg(2) } : { r: avg(0), g: avg(0), b: avg(0) };
  // full card width, so the shirt runs to the card edges; soft fade only at the top
  const PW = W, PH = Math.round((PW * m.height) / m.width);
  const inner = await src.clone().resize(PW, PH).ensureAlpha().png().toBuffer();
  const topFade = `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}">
    <defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.1" stop-color="#fff"/>
    </linearGradient></defs><rect width="${PW}" height="${PH}" fill="url(#t)"/></svg>`;
  const photo = await sharp(inner).composite([{ input: Buffer.from(topFade), blend: "dest-in" }]).png().toBuffer();
  const top = Math.max(H - PH, 0);
  const nameSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <text x="320" y="${H - 48}" text-anchor="middle" ${font} font-size="38" font-weight="500" letter-spacing="4" fill="#ffffff">${esc(p.name)}</text>
  </svg>`;
  await sharp({ create: { width: W, height: H, channels: 3, background: paper } })
    .composite([
      { input: PH > H ? await sharp(photo).extract({ left: 0, top: PH - H, width: W, height: H }).toBuffer() : photo, left: 0, top },
      { input: fadedLogo, left: 28, top: 30 },
      { input: Buffer.from(nameSvg) },
    ])
    .webp({ quality: 90 }).toFile(`${out}/card-front-${p.slug}.webp`);

  // BACK: honeycomb, tagline, role
  const roleSize = p.role.length > 18 ? 26 : 30;
  const back = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="#fdb905"/>${comb}
    <text x="320" y="470" text-anchor="middle" ${font} font-size="70" font-weight="800" fill="#141414">We build</text>
    <text x="320" y="550" text-anchor="middle" ${font} font-size="70" font-weight="800" fill="#141414">growth.</text>
    <text x="320" y="${H - 90}" text-anchor="middle" ${font} font-size="${roleSize}" font-weight="700" letter-spacing="5" fill="#141414">${esc(p.role)}</text>
  </svg>`;
  await sharp(Buffer.from(back)).webp({ quality: 90 }).toFile(`${out}/card-back-${p.slug}.webp`);
  console.log("built", p.slug);
}

// One tile is longer than the visible strap, so a single word shows. The tile starts at the clip
// (image right = bottom of strap), so the word is placed to sit midway between strap top and clip.
const SW = 520, SH = 128, WORD_X = 279; // strap tile
const strapSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SW}" height="${SH}">
  <rect width="${SW}" height="${SH}" fill="#111111"/>
  <rect y="8" width="${SW}" height="3" fill="#fdb905"/><rect y="${SH - 11}" width="${SW}" height="3" fill="#fdb905"/>
  <text x="${WORD_X}" y="${SH / 2 - 7}" text-anchor="middle" dominant-baseline="central" ${font} font-size="46" font-weight="700" letter-spacing="2" fill="#ffffff">buzingbee</text>
</svg>`;
await sharp(Buffer.from(strapSvg)).png().toFile(`${out}/band.png`);
console.log("built strap");
