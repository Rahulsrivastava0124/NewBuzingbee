// Fly-over film engine: a captured landing page as a 3D film. Every frame is a pure function
// of time: seek(t) renders t. No timers, no CSS transitions. What lifts when, the onboarding
// screen and the end card come from the site module, sites/<site>/film.js (film.html?site=<site>).
//
// World: page px. X right, Y down the page, Z up off the page. The page lies on the
// floor at z = 0. The camera looks up the page (towards smaller Y), tilted off straight down.
import {
  W, H, FOCAL, DEG, INK, GREY, SLATE, clamp, mix, ease, sstep, easeQuad, easeCubic, easeOut, I, track, wordFx,
} from './kit.js';

const SITE = new URLSearchParams(location.search).get('site') || 'buzingbee';
const DATA = `capture/${SITE}/`;
const T_END = 14.5;
const SHUTTER = 0.7 / 60;                       // 16 subframes across 0.7 of a frame
const FLOOR_MID = [0xf9, 0xfb, 0xfb].map((v) => v / 255);
const FLOOR_EDGE = [0xf2, 0xf3, 0xf6].map((v) => v / 255);
const SHADOW_RGB = [0x1a, 0x21, 0x33].map((v) => v / 255);
const NEAR_K = 75, FAR_K = 6, MAX_COC = 120;

// ── scene data (filled in init) ──────────────────────────────────────────────
let S, PW, PH, CFG, Y0, CRUISE, D_END, D_CARD, PIN_K, HERO_BOTTOM, LOCKUP, TILE_KEYS;
let RISE_TOT, RISE_V;

// ── the glide: one speed curve, integrated ───────────────────────────────────
// speed as a share of cruise: 0 → 0.5 by 0.6 s, 0.5 to 1.25 s, 1.0 by 1.6 s, 1.0 to 7.3 s, 0.12 by 8.3 s
function glideS(t) {
  if (t <= 0) return 0;
  if (t <= 0.6) return 0.3 * I(t / 0.6);
  if (t <= 1.25) return 0.15 + 0.5 * (t - 0.6);
  if (t <= 1.6) return 0.475 + 0.5 * (t - 1.25) + 0.175 * I((t - 1.25) / 0.35);
  if (t <= 7.3) return 0.7375 + (t - 1.6);
  if (t <= 8.3) { const x = t - 7.3; return 6.4375 + x - 0.88 * I(x); }
  return 6.9975 + 0.12 * (t - 8.3);
}
const glideY = (t) => Y0 + CRUISE * glideS(t);

// rise: log zoom-out with a trapezoid speed: up 7.75–8.35, even 8.35–8.95, down to a stop at 9.25
function rise(t) {
  if (t <= 7.75) return 0;
  if (t <= 8.35) return RISE_V * 0.6 * I((t - 7.75) / 0.6);
  if (t <= 8.95) return RISE_V * (0.3 + (t - 8.35));
  if (t <= 9.25) { const x = (t - 8.95) / 0.3; return RISE_V * (0.9 + 0.3 * (x - I(x))); }
  return RISE_TOT;
}

const CARD_TOP = 283;
const PAN_START = 12.55, PAN_DUR = 0.7, PAN_DIST = 1250;

function camera(t) {
  const th = 56 * DEG * (1 - sstep(8.15, 8.95, t));
  let D, Ly;
  if (t < 9.25) {
    D = (1360 + 340 * sstep(0, 7.75, t)) * Math.exp(rise(t));
    Ly = glideY(t);
    if (t > 8.3) {
      // hand the glide over to a camera that holds the page's bottom edge 42 px above the frame bottom
      const d = PIN_K * D / (Math.cos(th) + PIN_K * Math.sin(th));
      Ly = mix(Ly, PH - d, sstep(8.3, 8.65, t));
    }
  } else if (t < 9.47) {
    const u = (t - 9.25) / 0.22;                       // overhead: whole page centred, creeping 3.5% closer
    D = D_END * Math.exp(Math.log(0.965) * u * u);
    Ly = PH / 2;
  } else {
    const D47 = D_END * 0.965;
    if (t < 9.97) D = Math.exp(mix(Math.log(D47), Math.log(D_CARD), easeQuad((t - 9.47) / 0.5)));
    else D = D_CARD * (1 - 0.02 * ease((t - 9.97) / (T_END - 9.97)));
    // dive: the page's top edge pinned to the frame top, then dropping to y 283
    const top0 = H / 2 - FOCAL * (PH / 2) / D47;
    const yTop = mix(top0, CARD_TOP, sstep(9.62, 9.97, t));
    Ly = (H / 2 - yTop) * (t < 9.97 ? D : D_CARD) / FOCAL;
    Ly -= PAN_DIST * easeCubic((t - PAN_START) / PAN_DUR);   // end: glide up the page, card slides away
  }
  const s = Math.sin(th), c = Math.cos(th);
  return {
    t, th, D, Lx: PW / 2, Ly,
    pos: [PW / 2, Ly + D * s, D * c],
    R: [1, 0, 0], U: [0, -c, s], F: [0, -s, -c],
  };
}

// screen ↔ world for the straight-down end camera: [x, y, z, view depth]
function worldFromScreen(cam, sx, sy, z) {
  const depth = cam.pos[2] - z;
  return [cam.Lx + (sx - W / 2) * depth / FOCAL, cam.Ly + (sy - H / 2) * depth / FOCAL, z, depth];
}
// the point at height z seen at screen (sx, sy), for any camera: [x, y, z, view depth]
function worldOnPlane(cam, sx, sy, z) {
  const a = (sx - W / 2) / FOCAL, b = -(sy - H / 2) / FOCAL;
  const dir = [0, 1, 2].map((i) => cam.F[i] + a * cam.R[i] + b * cam.U[i]);
  const k = (z - cam.pos[2]) / dir[2];
  return [cam.pos[0] + k * dir[0], cam.pos[1] + k * dir[1], z, k];
}
function project(cam, P) {
  const d = [P[0] - cam.pos[0], P[1] - cam.pos[1], P[2] - cam.pos[2]];
  const zc = d[0] * cam.F[0] + d[1] * cam.F[1] + d[2] * cam.F[2];
  const xc = d[0] * cam.R[0] + d[1] * cam.R[1] + d[2] * cam.R[2];
  const yc = d[0] * cam.U[0] + d[1] * cam.U[1] + d[2] * cam.U[2];
  return [W / 2 + FOCAL * xc / zc, H / 2 - FOCAL * yc / zc, zc];
}
// world point at a given screen position and view depth (any camera)
function worldAt(cam, sx, sy, depth) {
  const xc = (sx - W / 2) * depth / FOCAL, yc = -(sy - H / 2) * depth / FOCAL;
  return [0, 1, 2].map((i) => cam.pos[i] + cam.F[i] * depth + cam.R[i] * xc + cam.U[i] * yc);
}

// ── what lifts, when ────────────────────────────────────────────────────────
// p = 0 while a piece sits low in the frame, 1 once it nears the middle (camera passing it)
const passing = (cy, t, a = 600, b = 120) => ease((a - (cy - glideY(t))) / (a - b));

function pieceMotion(L, t) {
  const m = S.pieceMotion(L, t, { passing, glideY, heroBottom: HERO_BOTTOM });
  // everything settles back onto the page during the rise
  const settle = 1 - sstep(7.95, 8.85, t);
  m.z *= settle; m.phi *= settle; m.dx *= settle; m.dy *= settle;
  // the hero lands as a card with a little depth left in it
  if (L.y + L.h < HERO_BOTTOM) {
    const k = sstep(9.55, 9.97, t);
    m.z += (L.role === 'chip' ? 18 : L.role === 'button' ? 10 : 6) * k;
    m.phi += (L.role === 'chip' ? 6 : 0) * k;
  }
  return m;
}

// the onboarding screen grows out of a hero button, floats over the hero, and stands beside
// the hero card at the end (where, how high and how big: the site module)
function onboardingMotion(t) {
  const { from, float: f, end: e } = S.onboarding;
  const btn = CFG.layers.find((l) => l.id === from);
  const bx = btn.x + btn.w / 2, by = btn.y + btn.h / 2;
  const k1 = easeOut((t - 0.35) / 1.0);
  let x = mix(bx, f.x, k1), y = mix(by, f.y, k1), z = mix(2, f.z, ease((t - 0.35) / 1.0));
  let phi = f.phi * ease((t - 0.4) / 0.95), s = mix(0.05, f.s, k1);
  const settle = sstep(7.95, 8.85, t);
  z = mix(z, 40, settle); phi = mix(phi, 10, settle);
  const k2 = easeCubic((t - 9.45) / 0.52);
  x = mix(x, e.x, k2); y = mix(y, e.y, k2); z = mix(z, e.z, k2); phi = mix(phi, e.phi, k2); s = mix(s, e.s, k2);
  return { x, y, z, phi, s, alpha: t < 0.35 ? 0 : 1 };
}

// ── four logo tiles ─────────────────────────────────────────────────────────
// They start in a row beside a hero piece and lift to hang two at each top corner of the frame
// at 1.35 s (placed on screen, so any page works), trail the camera 300 px down the page and
// drift out of the top. A and C come back for the overhead strip and sit on the card's top
// corners; B and D park off screen, D drifts past the left edge near the lens at 5.4 s, and
// both come back as the end card's soft blurs. C becomes the logo.
const TILE_FIELDS = ['x', 'y', 'z', 's', 'phi'];
const PARK_L = { x: -9000, y: 2500, z: 400, s: 150, phi: 0 }, PARK_R = { x: 10400, y: 2500, z: 400, s: 150, phi: 0 };
const TILE_CORNERS = {      // at 1.35 s: screen centre and size, height, stand-up angle, later outward drift
  A: { sx: 178, sy: 168, size: 185, z: 110, phi: 50, drift: -5 },
  C: { sx: 1740, sy: 160, size: 196, z: 120, phi: 50, drift: 5 },
  B: { sx: 368, sy: 78, size: 124, z: 150, phi: 52, drift: -6 },
  D: { sx: 1572, sy: 74, size: 128, z: 160, phi: 52, drift: 5 },
};
const TILE_LATER = {        // page-relative: around the page's top corners, then on the card's
  A: [
    { t: 8.6, x: -70, y: 30, z: 100, s: 150, phi: 10 },
    { t: 9.25, x: -40, y: 40, z: 140, s: 150, phi: 0 },
    { t: 9.97, x: 24, y: 122, z: 300, s: 150, phi: 0 },
    { t: 12.5, x: 30, y: 128, z: 300, s: 150, phi: 0 },
  ],
  C: [
    { t: 8.6, x: 1510, y: 30, z: 100, s: 160, phi: 10 },
    { t: 9.25, x: 1480, y: 40, z: 110, s: 160, phi: 0 },
    { t: 9.97, x: 1493, y: 78, z: 40, s: 160, phi: 0 },
    { t: 12.5, x: 1489, y: 82, z: 40, s: 160, phi: 0 },
  ],
  B: [{ t: 4.4, ...PARK_L }],
  D: [{ t: 4.4, ...PARK_R }],
};
function tileKeys() {
  const btn = CFG.layers.find((l) => l.id === S.tilesBeside);
  const start = S.tileStart ? S.tileStart(btn) : [0, 1, 2, 3].map((i) => [btn.x + btn.w + 40 + 40 * i, btn.y + btn.h / 2]);
  const cam = camera(1.35);
  const keys = {};
  ['A', 'C', 'B', 'D'].forEach((n, i) => {
    const c = TILE_CORNERS[n];
    const P = worldOnPlane(cam, c.sx, c.sy, c.z);
    const s = c.size * P[3] / FOCAL;
    const k = { z: c.z, s, phi: c.phi };
    keys[n] = [
      { t: 0.1, x: start[i][0], y: start[i][1], z: 0, s: 32, phi: 0 },
      { t: 1.35, x: P[0], y: P[1], ...k },
      { t: 2.4, x: P[0], y: P[1] + 300, ...k },
      { t: 3.2, x: P[0] + c.drift, y: P[1] + 410, ...k },
      ...TILE_LATER[n],
    ];
  });
  return keys;
}
// camera-relative paths: screen position + view depth (size in page px)
const TILE_SCREEN = {
  // D drifts past the left edge, close to the lens and blurred, at 5.4 s
  D1: { from: 4.55, to: 6.25, keys: [
    { t: 4.55, sx: 560, sy: 1700, depth: 560, s: 150, phi: 50 },
    { t: 4.95, sx: 330, sy: 1150, depth: 520, s: 150, phi: 50 },
    { t: 5.4, sx: 0, sy: 760, depth: 470, s: 150, phi: 50 },
    { t: 5.85, sx: -420, sy: 470, depth: 430, s: 150, phi: 50 },
    { t: 6.25, sx: -1000, sy: 300, depth: 420, s: 150, phi: 50 },
  ] },
  // two huge soft blurs drift in at the bottom corners of the end card
  B2: { from: 9.75, to: 12.5, keys: [
    { t: 9.75, sx: -760, sy: 1720, depth: 420, s: 180, phi: 0 },
    { t: 10.9, sx: 150, sy: 1005, depth: 709, s: 180, phi: 0 },
    { t: 12.5, sx: 168, sy: 991, depth: 709, s: 180, phi: 0 },
  ] },
  D2: { from: 9.75, to: 12.5, keys: [
    { t: 9.75, sx: 2680, sy: 1720, depth: 420, s: 180, phi: 0 },
    { t: 10.9, sx: 1770, sy: 1005, depth: 709, s: 180, phi: 0 },
    { t: 12.5, sx: 1754, sy: 993, depth: 709, s: 180, phi: 0 },
  ] },
};
function screenTrack(def, t, cam) {
  const k = track(def.keys, t, ['sx', 'sy', 'depth', 's', 'phi']);
  const P = worldAt(cam, k.sx, k.sy, k.depth);
  return { x: P[0], y: P[1], z: P[2], s: k.s, phi: k.phi };
}
function tileMotion(name, t, cam) {
  if (name === 'D' && t >= TILE_SCREEN.D1.from && t <= TILE_SCREEN.D1.to) return screenTrack(TILE_SCREEN.D1, t, cam);
  for (const [n, def] of [['B', TILE_SCREEN.B2], ['D', TILE_SCREEN.D2]]) {
    if (name !== n || t < def.from) continue;
    // from 12.5 s the blurs stay put in the world, so the end glide carries them away
    return t <= def.to ? screenTrack(def, t, cam) : screenTrack(def, def.to, camera(def.to));
  }
  const m = track(TILE_KEYS[name], t, TILE_FIELDS);
  if (name === 'C' && t > PAN_START) {
    // the crisp tile becomes the logo: it flies to the lockup while the card slides away;
    // with a wordmark lockup its white tile then fades and the mark settles onto the floor
    const k = easeCubic((t - PAN_START) / PAN_DUR);
    const p0 = project(cam, [m.x, m.y, m.z]);
    const size0 = m.s * FOCAL / p0[2];
    const sx = mix(p0[0], LOCKUP.tileX, k), sy = mix(p0[1], LOCKUP.tileY, k);
    const size = mix(size0, LOCKUP.tileSize, k);
    const bare = S.lockup.type === 'wordmark' ? sstep(13.15, 13.5, t) : 0;
    const z = m.z * (1 - 0.95 * bare);
    const P = worldFromScreen(cam, sx, sy, z);
    return { x: P[0], y: P[1], z, s: size * P[3] / FOCAL, phi: 0, bare };
  }
  return m;
}


// ── GL helpers ──────────────────────────────────────────────────────────────
let gl, canvas, aniso;
const VS_HEAD = `#version 300 es
precision highp float;
layout(location=0) in vec2 aCorner;
uniform vec3 uCamPos, uCamR, uCamU, uCamF;
uniform float uFocal;
uniform vec2 uRes;
vec4 projectP(vec3 P, out float zc) {
  vec3 d = P - uCamPos;
  zc = dot(d, uCamF);
  return vec4(2.0 * uFocal * dot(d, uCamR) / uRes.x, 2.0 * uFocal * dot(d, uCamU) / uRes.y, zc - 20.0, zc);
}
`;
const FS_HEAD = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec3 uFloorMid, uFloorEdge, uShadowRGB;
layout(location=0) out vec4 oColor;
layout(location=1) out vec4 oDepth;
vec3 floorCol(vec2 sp) {
  vec2 q = (sp - uRes * 0.5) / (uRes * 0.5);
  return mix(uFloorMid, uFloorEdge, smoothstep(0.0, 1.0, clamp(length(q) / 1.41421, 0.0, 1.0)));
}
float sdRR(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
// how much the page darkens the floor at p: a soft wide shadow plus a tight contact line
float pageShade(vec2 p, vec4 rect, float r) {
  vec2 c = (rect.xy + rect.zw) * 0.5, b = (rect.zw - rect.xy) * 0.5;
  float wide = 1.0 - smoothstep(-50.0, 80.0, sdRR(p - c - vec2(0.0, 22.0), b, r));
  float contact = 1.0 - smoothstep(-4.0, 9.0, sdRR(p - c - vec2(0.0, 3.0), b, r));
  return 0.11 * wide + 0.05 * contact;
}
// the floor colour the page fades into below the hero: what is there once that part is gone
vec2 screenPos() { return vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y); }
vec3 hazeCol(vec2 p, vec4 hero, float r) { return mix(floorCol(screenPos()), uShadowRGB, pageShade(p, hero, r)); }
`;

const SHADERS = {
  floor: [`#version 300 es
layout(location=0) in vec2 aCorner;
void main() { gl_Position = vec4(aCorner * 4.0 - 1.0, 0.0, 1.0); }`,
  FS_HEAD + `
uniform vec3 uCamPos, uCamR, uCamU, uCamF;
uniform float uFocal, uMaskR, uHaze;
uniform vec4 uMask, uHero;
void main() {
  vec2 sp = screenPos();
  vec3 dir = uCamF + ((sp.x - uRes.x * 0.5) / uFocal) * uCamR - ((sp.y - uRes.y * 0.5) / uFocal) * uCamU;
  vec3 col = floorCol(sp);
  float depth = 60000.0;
  if (dir.z < -1e-5) {
    float s = -uCamPos.z / dir.z;
    vec3 P = uCamPos + s * dir;
    depth = s;
    // as the page below the hero fades out, so does its shadow: only the hero's stays
    col = mix(col, uShadowRGB, mix(pageShade(P.xy, uMask, uMaskR), pageShade(P.xy, uHero, uMaskR), uHaze));
  }
  oColor = vec4(col, 1.0);
  oDepth = vec4(depth, 0.0, 0.0, 1.0);
}`],

  page: [VS_HEAD + `
uniform vec4 uRect;
out vec2 vPage; out float vDepth;
void main() {
  vec2 p = mix(uRect.xy, uRect.zw, aCorner);
  vPage = p;
  float zc; gl_Position = projectP(vec3(p, 0.0), zc); vDepth = zc;
}`,
  FS_HEAD + `
uniform sampler2D uTex;
uniform vec2 uPageSize;
uniform vec4 uMask, uHero;
uniform float uMaskR, uHeroBottom, uHaze, uCut;
in vec2 vPage; in float vDepth;
void main() {
  vec2 c = (uMask.xy + uMask.zw) * 0.5, b = (uMask.zw - uMask.xy) * 0.5;
  float sd = sdRR(vPage - c, b, uMaskR);
  float cov = clamp(0.5 - sd / max(fwidth(sd), 1e-4), 0.0, 1.0);
  vec4 tex = texture(uTex, vPage / uPageSize);
  float below = smoothstep(uHeroBottom, uHeroBottom + 24.0, vPage.y);
  vec3 col = mix(tex.rgb, hazeCol(vPage, uHero, uMaskR), below * uHaze);
  float a = cov * (1.0 - below * uCut);
  oColor = vec4(col * a, a);
  oDepth = vec4(vDepth * a, 0.0, 0.0, a);
}`],

  piece: [VS_HEAD + `
uniform vec3 uCenter;
uniform vec2 uQuad, uOff;
uniform float uPhi, uScale;
out vec2 vUV, vWorld; out float vDepth;
void main() {
  vec2 l = ((aCorner - 0.5) * uQuad + uOff) * uScale;
  vec3 P = vec3(uCenter.x + l.x, uCenter.y + l.y * cos(uPhi), uCenter.z - l.y * sin(uPhi));
  vUV = aCorner; vWorld = P.xy;
  float zc; gl_Position = projectP(P, zc); vDepth = zc;
}`,
  FS_HEAD + `
uniform sampler2D uTex, uTex2;
uniform float uHaze, uAlpha, uMaskR, uMix;
uniform vec4 uHero;
in vec2 vUV, vWorld; in float vDepth;
void main() {
  vec4 c = mix(texture(uTex, vUV), texture(uTex2, vUV), uMix);
  vec3 rgb = mix(c.rgb, hazeCol(vWorld, uHero, uMaskR) * c.a, uHaze);
  float a = c.a * uAlpha;
  oColor = vec4(rgb * uAlpha, a);
  oDepth = vec4(vDepth * a, 0.0, 0.0, a);
}`],

  shadow: [VS_HEAD + `
uniform vec3 uCenter;
uniform vec2 uQuad, uOff;
uniform float uPhi, uScale, uMargin;
out vec2 vUV; out float vDepth;
void main() {
  vec2 lc = (aCorner - 0.5) * (uQuad + 2.0 * uMargin / uScale);
  vUV = lc / uQuad + 0.5;
  vec2 l = (lc + uOff) * uScale;
  vec3 P = vec3(uCenter.x + l.x, uCenter.y + l.y * cos(uPhi), uCenter.z - l.y * sin(uPhi));
  float h = max(P.z, 0.0);
  vec3 S = vec3(P.x + 0.10 * h, P.y + 4.0 + 0.36 * h, 0.0);
  float zc; gl_Position = projectP(S, zc); vDepth = zc;
}`,
  FS_HEAD + `
uniform sampler2D uTex, uTex2;
uniform vec2 uBlurUV;
uniform float uLod, uOpacity, uMix, uRot;
in vec2 vUV; in float vDepth;
void main() {
  float a = 0.0;
  for (int i = 0; i < 24; i++) {
    float r = sqrt((float(i) + 0.5) / 24.0);
    float ang = float(i) * 2.39996323 + uRot;     // the disc turns between subframes
    vec2 s = vUV + r * vec2(cos(ang), sin(ang)) * uBlurUV;
    float inside = step(0.0, s.x) * step(s.x, 1.0) * step(0.0, s.y) * step(s.y, 1.0);
    a += mix(textureLod(uTex, s, uLod).a, textureLod(uTex2, s, uLod).a, uMix) * inside;
  }
  a *= uOpacity / 24.0;
  oColor = vec4(uShadowRGB * a, a);
  oDepth = vec4(vDepth * a, 0.0, 0.0, a);
}`],

  nearmax: [`#version 300 es
layout(location=0) in vec2 aCorner;
void main() { gl_Position = vec4(aCorner * 4.0 - 1.0, 0.0, 1.0); }`, `#version 300 es
precision highp float;
uniform sampler2D uDepth;
uniform float uFocus, uNearK, uMaxCoc;
out vec4 o;
void main() {
  ivec2 base = ivec2(gl_FragCoord.xy) * 8;
  ivec2 lim = textureSize(uDepth, 0) - 1;
  float m = 0.0;
  for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) {
    float d = texelFetch(uDepth, min(base + ivec2(x, y), lim), 0).r;
    if (d < uFocus) m = max(m, min(uMaxCoc, uNearK * (uFocus - d) / max(d, 1.0)));
  }
  o = vec4(m);
}`],

  dilate: [`#version 300 es
layout(location=0) in vec2 aCorner;
void main() { gl_Position = vec4(aCorner * 4.0 - 1.0, 0.0, 1.0); }`, `#version 300 es
precision highp float;
uniform sampler2D uSrc;
uniform ivec2 uDir;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), lim = textureSize(uSrc, 0) - 1;
  float m = 0.0;
  for (int i = -16; i <= 16; i++) {
    float c = texelFetch(uSrc, clamp(p + uDir * i, ivec2(0), lim), 0).r;
    m = max(m, c - float(max(abs(i) - 1, 0)) * 8.0);   // a tile only reaches as far as its blur
  }
  o = vec4(m);
}`],

  dof: [`#version 300 es
layout(location=0) in vec2 aCorner;
void main() { gl_Position = vec4(aCorner * 4.0 - 1.0, 0.0, 1.0); }`, `#version 300 es
precision highp float;
uniform sampler2D uColor, uDepth, uNear;
uniform float uFocus, uNearK, uFarK, uMaxCoc, uWeight, uRot;
uniform vec2 uRes;
out vec4 o;
float cocOf(float d) {
  return d < uFocus ? -min(uMaxCoc, uNearK * (uFocus - d) / max(d, 1.0)) : min(uMaxCoc, uFarK * (d - uFocus) / max(d, 1.0));
}
void main() {
  ivec2 ip = ivec2(gl_FragCoord.xy);
  vec2 px = gl_FragCoord.xy;
  float ac = abs(cocOf(texelFetch(uDepth, ip, 0).r));
  float R = max(ac, texture(uNear, px / uRes).r);
  vec4 center = texelFetch(uColor, ip, 0);
  if (R < 0.75) { o = center * uWeight; return; }
  // each tap reads a mip level matched to the blur; one level finer than the tap spacing, as the
  // disc turns between subframes and their sum fills the gaps (coarse mips would show as blocks)
  float lod = max(0.0, log2(R * 0.3) - 1.0);
  vec4 acc = center; float wsum = 1.0;
  for (int i = 0; i < 40; i++) {            // golden-angle disc
    float r = R * sqrt((float(i) + 0.5) / 40.0);
    float ang = float(i) * 2.39996323 + uRot;
    vec2 uv = (px + r * vec2(cos(ang), sin(ang))) / uRes;
    float cs = cocOf(textureLod(uDepth, uv, 0.0).r);
    // in front of focus: spreads over whatever it covers; behind: only inside this pixel's own blur
    float w = cs < 0.0 ? clamp(-cs - r + 1.0, 0.0, 1.0) : clamp(min(cs, ac) - r + 1.0, 0.0, 1.0);
    acc += textureLod(uColor, uv, lod) * w; wsum += w;
  }
  o = acc / wsum * uWeight;
}`],

  final: [`#version 300 es
layout(location=0) in vec2 aCorner;
void main() { gl_Position = vec4(aCorner * 4.0 - 1.0, 0.0, 1.0); }`, `#version 300 es
precision highp float;
uniform sampler2D uAccum, uOverlay;
uniform float uUseOverlay;
uniform vec2 uRes;
out vec4 o;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 c = texture(uAccum, uv);
  if (uUseOverlay > 0.5) { vec4 ov = texture(uOverlay, vec2(uv.x, 1.0 - uv.y)); c.rgb = ov.rgb + c.rgb * (1.0 - ov.a); }
  vec2 g = gl_FragCoord.xy;
  vec3 n = vec3(hash(g), hash(g + 17.31), hash(g + 43.17)) - 0.5;
  o = vec4(c.rgb + n / 255.0, 1.0);
}`],
};

function compile(vsSrc, fsSrc) {
  const mk = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src);
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fsSrc));
  gl.bindAttribLocation(p, 0, 'aCorner');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name); }
  return { p, u };
}

function setU(prog, name, v) {
  const loc = prog.u[name];
  if (loc == null) return;
  if (typeof v === 'number') gl.uniform1f(loc, v);
  else if (v.length === 2) gl.uniform2fv(loc, v);
  else if (v.length === 3) gl.uniform3fv(loc, v);
  else gl.uniform4fv(loc, v);
}

function texFromBitmap(bmp) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 16);
  return { tex, w: bmp.width, h: bmp.height };
}

function target(w, h, fmt, { levels = 1, filter = gl.LINEAR } = {}) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texStorage2D(gl.TEXTURE_2D, levels, fmt, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}
function fbo(...texs) {
  const f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  texs.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
  gl.drawBuffers(texs.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  const st = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  if (st !== gl.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer incomplete ' + st);
  return f;
}

async function bitmap(url, premultiply = true) {
  const blob = await (await fetch(url)).blob();
  const opts = { premultiplyAlpha: premultiply ? 'premultiply' : 'none', colorSpaceConversion: 'none' };
  const bmp = await createImageBitmap(blob, opts);
  // a long page can be taller than the GPU's largest texture: scale it down to fit
  const k = gl.getParameter(gl.MAX_TEXTURE_SIZE) / Math.max(bmp.width, bmp.height);
  if (k >= 1) return bmp;
  return createImageBitmap(bmp, { ...opts, resizeWidth: Math.floor(bmp.width * k), resizeHeight: Math.floor(bmp.height * k), resizeQuality: 'high' });
}

// ── state ───────────────────────────────────────────────────────────────────
let P = {}, T = {}, quadVAO, triVAO, sceneColor, sceneDepth, sceneFB, nearA, nearB, nearFBA, nearFBB, accum, accumFB;
let pageTex, pieces = [], onbTex, tileTex, bareTex, markImg, overlay, octx, overlayTex;

async function init() {
  canvas = document.getElementById('film');
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('EXT_color_buffer_float missing');
  aniso = gl.getExtension('EXT_texture_filter_anisotropic');

  S = (await import(`./sites/${SITE}/film.js`)).default;
  CFG = await (await fetch(DATA + 'layers.json')).json();
  PW = CFG.width; PH = CFG.height;
  HERO_BOTTOM = CFG.sections[0].y + CFG.sections[0].h;      // sections[0] is the hero: it becomes the end card
  const a = CFG.anchors;
  Y0 = S.startY;                                              // start: centred on the top half of the hero
  CRUISE = (a.footerTitle.y + a.footerTitle.h / 2 - Y0) / glideS(8.0);   // footer title sharp at 8.0 s
  D_END = FOCAL * PH / (H - 2 * 42);
  D_CARD = FOCAL * PW / 1018;                                 // hero lands 1018 px wide
  PIN_K = (H / 2 - 42) / FOCAL;
  RISE_TOT = Math.log(D_END / 1700); RISE_V = RISE_TOT / 1.05;
  TILE_KEYS = tileKeys();

  for (const [name, [vs, fs]] of Object.entries(SHADERS)) P[name] = compile(vs, fs);

  // geometry: unit quad (strip) and a full-screen triangle
  const mkVAO = (data) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    return vao;
  };
  quadVAO = mkVAO([0, 0, 1, 0, 0, 1, 1, 1]);
  triVAO = mkVAO([0, 0, 1, 0, 0, 1]);

  const levels = Math.floor(Math.log2(W)) + 1;
  sceneColor = target(W, H, gl.RGBA16F, { levels });
  sceneDepth = target(W, H, gl.RGBA16F, { filter: gl.NEAREST });
  sceneFB = fbo(sceneColor, sceneDepth);
  nearA = target(W / 8, H / 8, gl.R16F); nearB = target(W / 8, H / 8, gl.R16F);
  nearFBA = fbo(nearA); nearFBB = fbo(nearB);
  accum = target(W, H, gl.RGBA16F); accumFB = fbo(accum);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // fonts
  const faces = [['500', 'normal', 'roboto-latin-500-normal'], ['700', 'normal', 'roboto-latin-700-normal'],
    ['400', 'italic', 'roboto-latin-400-italic'], ['300', 'italic', 'roboto-latin-300-italic']];
  await Promise.all(faces.map(async ([weight, style, file]) => {
    const f = new FontFace('Roboto', `url(fonts/${file}.woff2)`, { weight, style });
    await f.load(); document.fonts.add(f);
  }));

  // textures
  const wordmark = S.lockup.type === 'wordmark';
  const [pageBmp, onbBmp, markBmp, wordBmp, ...layerBmps] = await Promise.all([
    bitmap(DATA + CFG.page, false), bitmap(DATA + CFG.onboarding.file),
    CFG.assets.logo ? bitmap(DATA + CFG.assets.logo) : null,
    wordmark ? bitmap(DATA + CFG.assets.wordmark) : null,
    ...CFG.layers.map((l) => bitmap(DATA + l.file)),
  ]);
  pageTex = texFromBitmap(pageBmp);
  onbTex = texFromBitmap(onbBmp);
  pieces = CFG.layers.map((L, i) => ({ L, tex: texFromBitmap(layerBmps[i]) }));
  markImg = markBmp || await cutMark(wordBmp);      // no separate logo mark: cut it from the logo
  tileTex = texFromBitmap(await makeTileBitmap(markImg, true));
  bareTex = wordmark ? texFromBitmap(await makeTileBitmap(markImg, false)) : tileTex;

  overlay = document.createElement('canvas'); overlay.width = W; overlay.height = H;
  octx = overlay.getContext('2d');
  overlayTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, overlayTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  LOCKUP = wordmark ? layoutWordmark(markImg, wordBmp) : layoutTyped();
  return { cruise: CRUISE, dEnd: D_END, dCard: D_CARD, pageH: PH };
}

// a logo tile: white rounded square with the logo mark inside (texture 512 px, tile 464 px);
// without the plate, the bare mark in the same place
const TILE_TEX = 512, TILE_BODY = 464, MARK = TILE_BODY * 0.8;
const MARK_X = (TILE_TEX - MARK) / 2, MARK_Y = (TILE_TEX - MARK) / 2 + 4;
async function makeTileBitmap(mark, plate) {
  const c = new OffscreenCanvas(TILE_TEX, TILE_TEX), x = c.getContext('2d');
  if (plate) {
    const m = (TILE_TEX - TILE_BODY) / 2, r = TILE_BODY * 0.24;
    x.beginPath(); x.roundRect(m, m, TILE_BODY, TILE_BODY, r);
    x.fillStyle = '#ffffff'; x.fill();
    x.lineWidth = 2; x.strokeStyle = 'rgba(18,20,28,0.06)'; x.stroke();
  }
  x.drawImage(mark, MARK_X, MARK_Y, MARK, MARK);
  return createImageBitmap(c, { premultiplyAlpha: 'premultiply' });
}

// ── per-frame scene description ─────────────────────────────────────────────
function maskAt(t) {
  const k = sstep(9.55, 9.9, t);
  return { rect: [0, 0, PW, mix(PH, HERO_BOTTOM, k)], r: mix(24, 38 * PW / 1018, sstep(9.47, 9.97, t)) };
}
function hazeAt(t) { return { haze: sstep(9.5, 9.8, t), cut: sstep(9.8, 9.86, t) }; }

function drawables(t, cam) {
  const out = [];
  const { haze, cut } = hazeAt(t);
  for (const pc of pieces) {
    const L = pc.L, m = pieceMotion(L, t);
    const below = L.y > HERO_BOTTOM - 4;
    out.push({
      tex: pc.tex, quad: [L.clip.w, L.clip.h],
      off: [L.clip.x + L.clip.w / 2 - (L.x + L.w / 2), L.clip.y + L.clip.h / 2 - (L.y + L.h / 2)],
      cx: L.x + L.w / 2 + m.dx, cy: L.y + L.h / 2 + m.dy, z: m.z, phi: m.phi * DEG, scale: 1,
      haze: below ? haze : 0, alpha: below ? 1 - cut : 1, rect: [L.w, L.h],
    });
  }
  const om = onboardingMotion(t), ob = CFG.onboarding;
  if (om.alpha > 0) out.push({
    tex: onbTex, quad: [ob.clip.w, ob.clip.h],
    off: [ob.clip.x + ob.clip.w / 2 - (ob.x + ob.w / 2), ob.clip.y + ob.clip.h / 2 - (ob.y + ob.h / 2)],
    cx: om.x, cy: om.y, z: om.z, phi: om.phi * DEG, scale: om.s, haze: 0, alpha: 1, rect: [ob.w, ob.h],
  });
  for (const name of ['A', 'B', 'C', 'D']) {
    const m = tileMotion(name, t, cam);
    const q = m.s * TILE_TEX / TILE_BODY;
    out.push({
      tex: tileTex, tex2: bareTex, mix: m.bare || 0, quad: [q, q], off: [0, 0],
      cx: m.x, cy: m.y, z: m.z, phi: m.phi * DEG, scale: 1, haze: 0, alpha: 1, rect: [m.s, m.s],
    });
  }
  out.sort((a, b) => a.z - b.z);                  // lowest first, no depth buffer
  return out;
}

// focus on whatever crosses the middle of the frame
function focusRaw(t) {
  const cam = camera(t);
  let f = cam.D;
  const [cxw, cyw, czw] = cam.pos, s = Math.sin(cam.th), c = Math.cos(cam.th);
  for (const d of drawables(t, cam)) {
    if (d.z < 12 || d.tex === tileTex) continue;
    const tp = Math.tan(d.phi);
    const dist = (czw - d.z + tp * (cyw - d.cy)) / (c + tp * s);
    if (!(dist > 0 && dist < f)) continue;
    const u = cxw - d.cx;
    const v = (cyw - dist * s - d.cy) / Math.cos(d.phi);
    if (Math.abs(u) < d.rect[0] * d.scale * 0.42 && Math.abs(v) < d.rect[1] * d.scale * 0.42) f = dist;
  }
  return f;
}
function focusAt(t) {
  // smoothed as a share of the camera distance, so fast zooms never leave the focus behind
  let sum = 0;
  for (let k = 0; k < 8; k++) { const tk = Math.max(0, t - 0.025 * k); sum += focusRaw(tk) / camera(tk).D; }
  return camera(t).D * sum / 8;
}

// ── rendering ───────────────────────────────────────────────────────────────
function camUniforms(prog, cam) {
  setU(prog, 'uCamPos', cam.pos); setU(prog, 'uCamR', cam.R); setU(prog, 'uCamU', cam.U); setU(prog, 'uCamF', cam.F);
  setU(prog, 'uFocal', FOCAL); setU(prog, 'uRes', [W, H]);
  setU(prog, 'uFloorMid', FLOOR_MID); setU(prog, 'uFloorEdge', FLOOR_EDGE); setU(prog, 'uShadowRGB', SHADOW_RGB);
}
function bindTex(prog, name, tex, unit) {
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex);
  if (prog.u[name] != null) gl.uniform1i(prog.u[name], unit);
}

function renderScene(t, rot) {
  const cam = camera(t);
  const mask = maskAt(t), { haze, cut } = hazeAt(t), heroRect = [0, 0, PW, HERO_BOTTOM];
  gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFB);
  gl.viewport(0, 0, W, H);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // floor with the page's soft shadow
  let pr = P.floor; gl.useProgram(pr.p); camUniforms(pr, cam);
  setU(pr, 'uMask', mask.rect); setU(pr, 'uMaskR', mask.r); setU(pr, 'uHero', heroRect); setU(pr, 'uHaze', haze);
  gl.bindVertexArray(triVAO); gl.drawArrays(gl.TRIANGLES, 0, 3);

  // the page
  pr = P.page; gl.useProgram(pr.p); camUniforms(pr, cam);
  bindTex(pr, 'uTex', pageTex.tex, 0);
  setU(pr, 'uRect', mask.rect); setU(pr, 'uMask', mask.rect); setU(pr, 'uMaskR', mask.r); setU(pr, 'uHero', heroRect);
  setU(pr, 'uPageSize', [PW, PH]); setU(pr, 'uHeroBottom', HERO_BOTTOM); setU(pr, 'uHaze', haze); setU(pr, 'uCut', cut);
  gl.bindVertexArray(quadVAO); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  // lifted pieces, each with its shadow on whatever is under it
  for (const d of drawables(t, cam)) {
    if (d.alpha <= 0.001) continue;
    if (d.z > 0.5) {
      const blur = 7 + 0.5 * d.z;
      const texPerPage = d.tex.w / (d.quad[0] * d.scale);
      pr = P.shadow; gl.useProgram(pr.p); camUniforms(pr, cam);
      bindTex(pr, 'uTex', d.tex.tex, 0); bindTex(pr, 'uTex2', (d.tex2 || d.tex).tex, 1); setU(pr, 'uMix', d.mix || 0);
      setU(pr, 'uCenter', [d.cx, d.cy, d.z]); setU(pr, 'uQuad', d.quad); setU(pr, 'uOff', d.off);
      setU(pr, 'uPhi', d.phi); setU(pr, 'uScale', d.scale); setU(pr, 'uMargin', blur);
      setU(pr, 'uBlurUV', [blur / (d.quad[0] * d.scale), blur / (d.quad[1] * d.scale)]);
      setU(pr, 'uLod', Math.max(0, Math.log2(blur * texPerPage * 0.45) - 1.5)); setU(pr, 'uRot', rot);
      setU(pr, 'uOpacity', 0.26 * d.alpha * (1 - d.haze) * clamp(d.z / 6));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    pr = P.piece; gl.useProgram(pr.p); camUniforms(pr, cam);
    bindTex(pr, 'uTex', d.tex.tex, 0); bindTex(pr, 'uTex2', (d.tex2 || d.tex).tex, 1); setU(pr, 'uMix', d.mix || 0);
    setU(pr, 'uCenter', [d.cx, d.cy, d.z]); setU(pr, 'uQuad', d.quad); setU(pr, 'uOff', d.off);
    setU(pr, 'uPhi', d.phi); setU(pr, 'uScale', d.scale); setU(pr, 'uHaze', d.haze); setU(pr, 'uAlpha', d.alpha);
    setU(pr, 'uHero', heroRect); setU(pr, 'uMaskR', mask.r);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, sceneColor);
  gl.generateMipmap(gl.TEXTURE_2D);
}

function renderDOF(t, weight, rot) {
  const focus = focusAt(t);
  // near-field blur reach, in 8 px tiles, dilated
  let pr = P.nearmax; gl.useProgram(pr.p);
  gl.bindFramebuffer(gl.FRAMEBUFFER, nearFBA); gl.viewport(0, 0, W / 8, H / 8);
  bindTex(pr, 'uDepth', sceneDepth, 0);
  setU(pr, 'uFocus', focus); setU(pr, 'uNearK', NEAR_K); setU(pr, 'uMaxCoc', MAX_COC);
  gl.bindVertexArray(triVAO); gl.drawArrays(gl.TRIANGLES, 0, 3);
  pr = P.dilate; gl.useProgram(pr.p);
  gl.bindFramebuffer(gl.FRAMEBUFFER, nearFBB); bindTex(pr, 'uSrc', nearA, 0); gl.uniform2i(pr.u.uDir, 1, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, nearFBA); bindTex(pr, 'uSrc', nearB, 0); gl.uniform2i(pr.u.uDir, 0, 1);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  // gather into the accumulation buffer
  pr = P.dof; gl.useProgram(pr.p);
  gl.bindFramebuffer(gl.FRAMEBUFFER, accumFB); gl.viewport(0, 0, W, H);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  bindTex(pr, 'uColor', sceneColor, 0); bindTex(pr, 'uDepth', sceneDepth, 1); bindTex(pr, 'uNear', nearA, 2);
  setU(pr, 'uFocus', focus); setU(pr, 'uNearK', NEAR_K); setU(pr, 'uFarK', FAR_K); setU(pr, 'uMaxCoc', MAX_COC);
  setU(pr, 'uWeight', weight); setU(pr, 'uRes', [W, H]); setU(pr, 'uRot', rot);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.disable(gl.BLEND);
}

// ── end card type (2D overlay) ──────────────────────────────────────────────
// typed lockup: the tile, and beside it the brand name typed letter by letter over its tagline
function layoutTyped() {
  octx.font = '700 118px Roboto'; octx.letterSpacing = '-2px';
  const textW = octx.measureText(S.lockup.parts.map((p) => p[0]).join('')).width;
  const tileSize = 150, gap = 34, total = tileSize + gap + textW;
  const left = W / 2 - total / 2;
  return { tileX: left + tileSize / 2, tileY: H / 2, tileSize, textX: left + tileSize + gap, base1: H / 2 + 22, base2: H / 2 + 66 };
}

// wordmark lockup: the site's own logo image, its mark on the left. The tile lands exactly where
// that mark sits and loses its plate; the wordmark beside it comes in glyph by glyph, then its
// second row (the tagline) as one
function opaque(bmp) {
  const c = new OffscreenCanvas(bmp.width, bmp.height), x = c.getContext('2d');
  x.drawImage(bmp, 0, 0);
  const d = x.getImageData(0, 0, bmp.width, bmp.height).data;
  return (px, py) => d[(py * bmp.width + px) * 4 + 3] > 40;
}
function runs(n, filled) {
  const out = [];
  let s = -1;
  for (let i = 0; i <= n; i++) {
    const f = i < n && filled(i);
    if (f && s < 0) s = i;
    if (!f && s >= 0) { out.push([s, i]); s = -1; }       // [start, end)
  }
  return out;
}
const anyIn = (lo, hi, f) => { for (let i = lo; i < hi; i++) if (f(i)) return true; return false; };
// the logo's mark (its first column of ink) on a transparent square
async function cutMark(word) {
  const o = opaque(word);
  const [x0, x1] = runs(word.width, (x) => anyIn(0, word.height, (y) => o(x, y)))[0];
  const rows = runs(word.height, (y) => anyIn(x0, x1, (x) => o(x, y)));
  const y0 = rows[0][0], y1 = rows[rows.length - 1][1];
  const side = Math.ceil(Math.max(x1 - x0, y1 - y0) * 1.08);
  const c = new OffscreenCanvas(side, side);
  c.getContext('2d').drawImage(word, x0, y0, x1 - x0, y1 - y0, (side - (x1 - x0)) / 2, (side - (y1 - y0)) / 2, x1 - x0, y1 - y0);
  return createImageBitmap(c, { premultiplyAlpha: 'premultiply' });
}
function layoutWordmark(mark, word) {
  const ww = word.width, wh = word.height, wo = opaque(word);
  const cols = runs(ww, (x) => anyIn(0, wh, (y) => wo(x, y)));
  const dCol = cols[0], restX = [cols[1][0], cols[cols.length - 1][1]];          // the mark, the wordmark
  const dRows = runs(wh, (y) => anyIn(dCol[0], dCol[1], (x) => wo(x, y)));
  const dRow = [dRows[0][0], dRows[dRows.length - 1][1]];
  const rows = runs(wh, (y) => anyIn(restX[0], restX[1], (x) => wo(x, y)));
  const glyphs = runs(restX[1] - restX[0], (i) => anyIn(rows[0][0], rows[0][1], (y) => wo(restX[0] + i, y)))
    .map(([a, b]) => [a + restX[0], b + restX[0]]);
  // place the whole logo centred, its mark S.lockup.height px tall
  const k = (S.lockup.height || 200) / (dRow[1] - dRow[0]);
  const top0 = Math.min(dRow[0], rows[0][0]), bottom0 = Math.max(dRow[1], rows[rows.length - 1][1]);
  const left = W / 2 - (restX[1] - dCol[0]) * k / 2, top = H / 2 - (bottom0 - top0) * k / 2;
  const X = (px) => left + (px - dCol[0]) * k, Y = (py) => top + (py - top0) * k;
  // the tile whose mark covers the logo's mark: mark image drawn at MARK_X/Y, MARK px square
  const mo = opaque(mark);
  const mc = runs(mark.width, (x) => anyIn(0, mark.height, (y) => mo(x, y)));
  const mr = runs(mark.height, (y) => anyIn(0, mark.width, (x) => mo(x, y)));
  const mx0 = mc[0][0], my0 = mr[0][0], my1 = mr[mr.length - 1][1];
  const tileSize = (dRow[1] - dRow[0]) * k * TILE_BODY * mark.height / ((my1 - my0) * MARK);
  const perTex = tileSize / TILE_BODY;
  const tileX = X(dCol[0]) - (MARK_X + mx0 * MARK / mark.width - TILE_TEX / 2) * perTex;
  const tileY = Y(dRow[0]) - (MARK_Y + my0 * MARK / mark.height - TILE_TEX / 2) * perTex;
  const piece = (x0, x1, y0, y1) => {
    const pad = 3;
    const sx = Math.max(0, x0 - pad), sy = Math.max(0, y0 - pad), sw = Math.min(ww, x1 + pad) - sx, sh = Math.min(wh, y1 + pad) - sy;
    return { src: [sx, sy, sw, sh], dst: [X(sx), Y(sy), sw * k, sh * k] };
  };
  return {
    tileX, tileY, tileSize, image: word,
    glyphs: glyphs.map(([a, b], i) => piece(a, b, rows[0][0], rows[0][1])),
    rows: rows.slice(1).map(([a, b]) => piece(restX[0], restX[1], a, b)),
  };
}

function withFx(fx, draw) {
  if (fx.alpha <= 0.002) return;
  octx.save();
  octx.globalAlpha = fx.alpha; octx.filter = fx.blur > 0.05 ? `blur(${fx.blur.toFixed(2)}px)` : 'none';
  draw(fx.dy);
  octx.restore();
}
function drawWords(text, font, spacing, color, baseline, t, t0, step, tOut, outStep) {
  octx.font = font; octx.letterSpacing = spacing;
  const words = text.split(' ');
  const space = octx.measureText(' ').width;
  const widths = words.map((w) => octx.measureText(w).width);
  let x = W / 2 - (widths.reduce((a, b) => a + b, 0) + space * (words.length - 1)) / 2;
  words.forEach((w, i) => {
    const x0 = x;
    withFx(wordFx(t, t0 + i * step, tOut + i * outStep), (dy) => { octx.fillStyle = color; octx.fillText(w, x0, baseline + dy); });
    x += widths[i] + space;
  });
}

function drawOverlay(t) {
  octx.clearRect(0, 0, W, H);
  if (t < 9.98) return false;
  octx.textBaseline = 'alphabetic';
  // badge pill: logo + brand, 21 px, at y 44
  const bA = ease((t - 10.02) / 0.3) * (1 - ease((t - 12.45) / 0.3));
  if (bA > 0.002) {
    octx.save();
    octx.font = '500 21px Roboto'; octx.letterSpacing = '0px';
    const tw = octx.measureText(S.brand).width;
    const h = 46, icon = 30, pw = 14 + icon + 10 + tw + 20, x = W / 2 - pw / 2, y = 44;
    octx.globalAlpha = bA;
    octx.shadowColor = 'rgba(26,33,51,0.10)'; octx.shadowBlur = 18; octx.shadowOffsetY = 4;
    octx.beginPath(); octx.roundRect(x, y, pw, h, h / 2); octx.fillStyle = '#ffffff'; octx.fill();
    octx.shadowColor = 'transparent';
    octx.lineWidth = 1; octx.strokeStyle = 'rgba(18,20,28,0.07)'; octx.stroke();
    octx.drawImage(markImg, x + 14, y + (h - icon) / 2, icon, icon);
    octx.fillStyle = INK; octx.fillText(S.brand, x + 14 + icon + 10, y + h / 2 + 7.5);
    octx.restore();
  }
  // two-line title: statement, then the italic tail
  drawWords(S.lines[0], '500 74px Roboto', '-1.6px', INK, 172, t, 10.12, 0.06, 12.42, 0.03);
  drawWords(S.lines[1], 'italic 300 82px Roboto', '-1.2px', GREY, 252, t, 10.36, 0.05, 12.48, 0.03);
  if (t > 13.1) (S.lockup.type === 'wordmark' ? drawWordmark : drawTyped)(t);
  return true;
}

// the brand name letter by letter beside the tile that flew in, then the tagline
function drawTyped(t) {
  octx.font = '700 118px Roboto'; octx.letterSpacing = '-2px';
  let x = LOCKUP.textX;
  const letters = S.lockup.parts.flatMap(([text, col]) => [...text].map((ch) => [ch, col]));
  letters.forEach(([ch, col], i) => {
    const x0 = x;
    withFx(wordFx(t, 13.2 + i * 0.035, null), (dy) => { octx.fillStyle = col; octx.fillText(ch, x0, LOCKUP.base1 + dy); });
    x += octx.measureText(ch).width;
  });
  octx.font = '500 21px Roboto'; octx.letterSpacing = '6.5px';
  withFx(wordFx(t, 13.58, null), (dy) => { octx.fillStyle = SLATE; octx.fillText(S.lockup.tagline, LOCKUP.textX + 4, LOCKUP.base2 + dy); });
}

// the logo's own wordmark beside its mark: glyph by glyph, then the second row
function drawWordmark(t) {
  const L = LOCKUP;
  const draw = (p) => (dy) => octx.drawImage(L.image, ...p.src, p.dst[0], p.dst[1] + dy, p.dst[2], p.dst[3]);
  L.glyphs.forEach((g, i) => withFx(wordFx(t, 13.3 + i * 0.04, null), draw(g)));
  L.rows.forEach((r, i) => withFx(wordFx(t, 13.3 + L.glyphs.length * 0.04 + 0.06 + i * 0.08, null), draw(r)));
}

// ── public: render time t ───────────────────────────────────────────────────
function seek(t, subframes = 16) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, accumFB);
  gl.viewport(0, 0, W, H);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  for (let k = 0; k < subframes; k++) {
    const ts = clamp(t + ((k + 0.5) / subframes - 0.5) * SHUTTER * (subframes > 1 ? 1 : 0), 0, T_END);
    const rot = (k + 0.5) / subframes * 2.39996323;          // turns the sampling discs between subframes
    renderScene(ts, rot);
    renderDOF(ts, 1 / subframes, rot);
  }
  const useOverlay = drawOverlay(t);
  if (useOverlay) {
    gl.bindTexture(gl.TEXTURE_2D, overlayTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, overlay);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, W, H);
  const pr = P.final; gl.useProgram(pr.p);
  bindTex(pr, 'uAccum', accum, 0); bindTex(pr, 'uOverlay', overlayTex, 1);
  setU(pr, 'uUseOverlay', useOverlay ? 1 : 0); setU(pr, 'uRes', [W, H]);
  gl.bindVertexArray(triVAO); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

async function pngDataURL() {
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
  return new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
}

// numbers for the optical-flow check: page speed and distance along the flight
function probe(t) { const c = camera(t); return { Ly: c.Ly, D: c.D, th: c.th / DEG, focus: focusAt(t) }; }

// where a piece (layer id, tile A–D or 'onboarding') is on screen at time t: [x, y, view depth]
function where(id, t) {
  const cam = camera(t);
  let P;
  if (id === 'onboarding') { const m = onboardingMotion(t); P = [m.x, m.y, m.z]; }
  else if (TILE_KEYS[id]) { const m = tileMotion(id, t, cam); P = [m.x, m.y, m.z]; }
  else { const L = CFG.layers.find((l) => l.id === id), m = pieceMotion(L, t); P = [L.x + L.w / 2 + m.dx, L.y + L.h / 2 + m.dy, m.z]; }
  return project(cam, P);
}

window.film = { ready: init(), seek, pngDataURL, probe, where, duration: T_END };
