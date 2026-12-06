// Decoreaze (decoreaze.com): what lifts when, the cost calculator, the end card and logo.
// The page is long (8631 px), so sections pass on their own beat rather than the reference
// clock: each lift is keyed to when the camera reaches its piece.
import { ease } from '../../kit.js';

const CARD_Z = [116, 104, 128, 110, 122];

export default {
  brand: 'Decoreaze',
  lines: ['Design. Plan. Build.', 'All in one place.'],
  startY: 440,                  // centred on the top half of the hero, the photo sharp
  tilesBeside: 'hero-btn2',     // the four logo tiles start as a 2×2 cluster beside "Estimate & Plan"
  tileStart(b) {
    const x = b.x + b.w + 34, y = b.y + b.h / 2 - 20;
    return [[x, y], [x + 40, y], [x, y + 40], [x + 40, y + 40]];      // A C / B D
  },

  // the cost calculator grows out of "Estimate & Plan", floats over the hero's empty lower
  // left, and stands at the hero card's right edge at the end
  onboarding: {
    from: 'hero-btn2',
    float: { x: 380, y: 820, z: 110, phi: 38, s: 0.5 },
    end: { x: 1468, y: 560, z: 60, phi: 8, s: 0.62 },
  },

  lockup: { type: 'wordmark', height: 200 },   // the site's own logo, its mark 200 px tall

  // lift (z), stand-up angle (phi, degrees) and drift (dx, dy) of each captured piece at time t;
  // the engine settles everything back onto the page during the rise
  pieceMotion(L, t, { passing }) {
    const m = { z: 0, phi: 0, dx: 0, dy: 0 };
    const cy = L.y + L.h / 2;
    const id = L.id;
    const n = +id.slice(id.lastIndexOf('-') + 1) - 1;   // index of numbered pieces
    let e;
    if (id === 'hero-btn') m.z = 26 * ease((t - 0.1) / 0.8);
    else if (id === 'hero-btn2') m.z = 20 * ease((t - 0.25) / 0.8);
    else if (id === 'hero-photo') m.z = 16 * ease((t - 0.15) / 0.9);
    else if (id === 'hero-chip-cta' || id === 'hero-chip-logo') {
      // the header's button and logo rise to 60–80 px and stand up 30° (0.1–1.35 s)
      const [t0, z] = id === 'hero-chip-cta' ? [0.1, 74] : [0.25, 62];
      e = ease((t - t0) / 1.0); m.z = z * e; m.phi = 30 * e;
    } else if (id.startsWith('card-')) {
      // the second section's photos lift to 100–130 px and stand up 46° (1.35–2.7 s), from the middle out
      e = ease((t - (1.35 + 0.12 * Math.abs(n - 2))) / 0.95); m.z = CARD_Z[n] * e; m.phi = 46 * e;
    } else if (id === 'chip-left' || id === 'chip-right') {
      // two cards' labels fly up to ~200 px, stand up 54°, ride along with the camera for a
      // moment and slide out past the frame's left and right edges at 2.5 s
      const side = id === 'chip-left' ? -1 : 1;
      m.z = 200 * ease((t - 1.25) / 0.95);
      m.phi = 54 * ease((t - 1.25) / 0.85);
      m.dx = side * 455 * Math.max(0, (t - 1.3) / 1.2) ** 2.4;
      m.dy = 800 * ease((t - 1.3) / 1.2);
    } else if (id === 'why-photo') { e = passing(cy, t, 620, 140); m.z = 34 * e; m.phi = 18 * e; }
    else if (id.startsWith('why-feat-')) { e = passing(cy, t, 660 - 30 * (n % 2), 170); m.z = 22 * e; m.phi = 12 * e; }
    else if (id.startsWith('proj-')) { e = passing(cy, t, 640, 150); m.z = [30, 36, 28][n] * e; m.phi = 18 * e; }
    else if (id.startsWith('step-')) { e = passing(cy, t, 660 - 20 * n, 160); m.z = [24, 28, 26, 30][n] * e; m.phi = 14 * e; }
    else if (id === 'testimonial') {
      // rises from 22 to 112 px and stands up 30° as the camera passes it
      e = passing(cy, t, 500, -300);
      m.z = 22 * passing(cy, t, 900, 500) + 90 * e; m.phi = 30 * e;
    } else if (id.startsWith('story-')) { e = passing(cy, t, 700, 180); m.z = 30 * e; m.phi = 18 * e; }
    else if (id.startsWith('post-')) { e = passing(cy, t, 640, 150); m.z = [32, 26, 30][n] * e; m.phi = 20 * e; }
    else if (id === 'calc-btn') m.z = 24 * passing(cy, t);
    else if (id === 'contact-form') { e = passing(cy, t, 680, 160); m.z = 30 * e; m.phi = 14 * e; }
    else if (id === 'faq-photo') { e = passing(cy, t, 660, 150); m.z = 32 * e; m.phi = 18 * e; }
    else if (id.startsWith('cta-btn-')) m.z = (n ? 22 : 26) * passing(cy, t, 600, 150);
    return m;
  },
};
