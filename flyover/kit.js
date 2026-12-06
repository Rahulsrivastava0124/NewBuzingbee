// Shared by the film engine (film.js) and the per-site choreography (sites/<name>/film.js).

export const W = 1920, H = 1080, FOCAL = 1880, DEG = Math.PI / 180;
export const INK = '#12141c', GREY = '#8b8b92', SLATE = '#5b5f6b';

// ── math ───────────────────────────────────────────────────────────────────
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const sstep = (a, b, x) => ease((x - a) / (b - a));
export const easeQuad = (x) => { x = clamp(x); return x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x); };
export const easeCubic = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - 4 * (1 - x) ** 3; };
export const easeOut = (x) => 1 - (1 - clamp(x)) ** 3;
export const I = (x) => x * x * x - 0.5 * x * x * x * x;   // ∫₀ˣ smoothstep

// Cubic Hermite through keys [{t, ...values}] with Catmull-Rom tangents, flat at the ends.
export function track(keys, t, fields) {
  if (t <= keys[0].t) return pick(keys[0], fields);
  const n = keys.length;
  if (t >= keys[n - 1].t) return pick(keys[n - 1], fields);
  let i = 0;
  while (keys[i + 1].t < t) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
  const h = k2.t - k1.t, u = (t - k1.t) / h;
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const out = {};
  for (const f of fields) {
    const m1 = i === 0 ? 0 : (k2[f] - k0[f]) / (k2.t - k0.t);
    const m2 = i + 2 >= n ? 0 : (k3[f] - k1[f]) / (k3.t - k1.t);
    out[f] = h00 * k1[f] + h10 * h * m1 + h01 * k2[f] + h11 * h * m2;
  }
  return out;
}
const pick = (k, fields) => Object.fromEntries(fields.map((f) => [f, k[f]]));

// a word (or letter, or image) rising 16 px out of a 12 px blur in 0.34 s, and leaving the same way
export function wordFx(t, tIn, tOut) {
  const p = easeOut((t - tIn) / 0.34);
  let dy = 16 * (1 - p), blur = 12 * (1 - p), alpha = p;
  if (tOut != null && t > tOut) {
    const q = clamp((t - tOut) / 0.3), qe = q * q;
    dy -= 16 * qe; blur += 12 * qe; alpha *= 1 - qe;
  }
  return { dy, blur, alpha };
}
