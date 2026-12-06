// Shared Playwright launch: the user's installed Chrome, new headless mode, real GPU.
import { chromium } from 'playwright';

export const GPU_ARGS = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'];

export async function launch() {
  return chromium.launch({ channel: 'chrome', headless: true, args: GPU_ARGS });
}

// Runs in the page before any site script.
// - Timers of 2.5 s or more never fire, so cycling content (hero word, hero scenes,
//   offer bar, popup auto-open) stays on its first state.
// - requestAnimationFrame can be frozen once the page has settled (window.__frozen).
// - Only the exact query "(prefers-reduced-motion: reduce)" reports true: the site's own
//   scripts then show their finished states (About text filled and not pinned, ribbon
//   static, lanyards hanging still), while framer-motion (which asks
//   "(prefers-reduced-motion)") still plays the hero animation normally.
export const FREEZE_SCRIPT = `(() => {
  const st = window.setTimeout, si = window.setInterval, raf = window.requestAnimationFrame;
  window.__frozen = false;
  window.setTimeout = function (fn, ms, ...a) { return (+ms || 0) >= 2500 ? 0 : st.call(window, fn, ms, ...a); };
  window.setInterval = function (fn, ms, ...a) { return (+ms || 0) >= 2500 ? 0 : si.call(window, fn, ms, ...a); };
  window.requestAnimationFrame = function (cb) {
    return raf.call(window, (t) => { if (!window.__frozen) cb(t); });
  };
  const mm = window.matchMedia.bind(window);
  window.matchMedia = function (q) {
    if (String(q).replace(/\\s+/g, '') === '(prefers-reduced-motion:reduce)') {
      return { matches: true, media: q, onchange: null, addEventListener() {}, removeEventListener() {},
        addListener() {}, removeListener() {}, dispatchEvent() { return false; } };
    }
    return mm(q);
  };
})();`;
