// BuzingBee (buzingbee.com): what lifts when, the onboarding popup, the end card and logo.
import { ease, easeQuad, INK } from '../../kit.js';

const SVC_Z = [118, 104, 126, 112, 130, 100];

export default {
  brand: 'BuzingBee',
  lines: ['Marketing that performs.', 'Automation that never sleeps.'],
  startY: 440,                  // the camera starts centred on the top half of the hero
  tilesBeside: 'hero-btn2',     // the four logo tiles start in a row beside this piece

  // the free-audit popup grows out of the hero button, floats over the hero's empty lower
  // half, and stands at the hero card's right edge at the end
  onboarding: {
    from: 'hero-btn',
    float: { x: 575, y: 790, z: 110, phi: 38, s: 0.55 },
    end: { x: 1468, y: 560, z: 60, phi: 8, s: 0.86 },
  },

  lockup: { type: 'typed', parts: [['Buzing', INK], ['Bee', '#fdb905']], tagline: 'DIGITAL MARKETING & AI' },

  // lift (z), stand-up angle (phi, degrees) and drift (dx, dy) of each captured piece at time t;
  // the engine settles everything back onto the page during the rise
  pieceMotion(L, t, { passing }) {
    const m = { z: 0, phi: 0, dx: 0, dy: 0 };
    const cy = L.y + L.h / 2;
    const id = L.id;
    let e;
    if (id === 'hero-btn') m.z = 26 * ease((t - 0.1) / 0.8);
    else if (id === 'hero-btn2') m.z = 20 * ease((t - 0.25) / 0.8);
    else if (id.startsWith('hero-feat')) {
      const i = +id.slice(-1) - 1;
      e = ease((t - 0.2 - 0.08 * i) / 0.8); m.z = 24 * e; m.phi = 12 * e;
    } else if (id.startsWith('hero-chip')) {
      // the hero's chips rise to 60–80 px and stand up 30° (0.1–1.35 s)
      const [t0, z] = { 'hero-chip-leads': [0.1, 70], 'hero-chip-roi': [0.25, 64], 'hero-chip-growth': [0.35, 78] }[id];
      e = ease((t - t0) / 1.0); m.z = z * e; m.phi = 30 * e;
    } else if (L.role === 'brand') {
      e = passing(cy, t, 620, 140); m.z = 34 * e; m.phi = 20 * e;
    } else if (id.startsWith('svc-') && L.role === 'photo') {
      // the second section's main pieces lift to 100–130 px and stand up 46° (1.35–2.7 s)
      const i = +id.slice(-1) - 1, row = Math.floor(i / 3), col = i % 3;
      e = ease((t - (1.35 + 0.42 * row + 0.12 * col)) / 0.95); m.z = SVC_Z[i] * e; m.phi = 46 * e;
    } else if (id === 'chip-business' || id === 'chip-growth') {
      // two chips fly up to ~200 px, stand up 54° and pass the left and right edges at 2.5 s
      m.z = (id === 'chip-business' ? 200 : 196) * ease((t - 1.5) / 0.9);
      m.phi = 54 * ease((t - 1.5) / 0.8);
      m.dx = id === 'chip-business' ? -175 * Math.max(0, (t - 1.55) / 0.95) ** 1.6 : 1260 * easeQuad((t - 1.5) / 1.25);
    } else if (id === 'svc-btn') { m.z = 24 * passing(cy, t); }
    else if (id === 'ribbon') { e = passing(cy, t, 650, 150); m.z = 30 * e; m.phi = 8 * e; }
    else if (id.startsWith('tag-')) { e = passing(cy, t, 720, 160); m.z = (id === 'tag-1' ? 40 : 34) * e; m.phi = 30 * e; }
    else if (id === 'testimonial') {
      // rises from 22 to 112 px and stands up 30° (5.45–6.3 s)
      e = ease((t - 5.45) / 0.85);
      m.z = 22 * passing(cy, t, 760, 300) + 90 * e; m.phi = 30 * e;
    } else if (id.startsWith('badge-')) { e = passing(cy, t, 700, 180); m.z = (id === 'badge-1' ? 36 : 30) * e; m.phi = 22 * e; }
    else if (id.startsWith('proj-')) {
      const i = +id.slice(-1) - 1;
      e = passing(cy, t, 640, 150); m.z = [28, 34, 30, 24][i] * e; m.phi = 18 * e;
    }
    return m;
  },
};
