// BuzingBee (buzingbee.com): which pieces of the page lift, the free-audit popup, the logo.
export default {
  url: 'https://buzingbee.com/',
  rewind: ['marquee'],                  // the brand strip stays at its start
  assets: { logo: '../BuzingBee/public/android-chrome-512x512.png' },

  // the hero builds a growth story: wait until its last card, "Ad ROI", has been fully shown for 0.3 s
  async settle(page) {
    await page.waitForFunction(() => {
      const el = [...document.querySelectorAll('main section div')].find((d) => String(d.className).includes('top-[42%]') && d.textContent.includes('Ad ROI'));
      if (!el || +getComputedStyle(el).opacity < 0.999) { window.__shownAt = 0; return false; }
      window.__shownAt ||= performance.now();
      return performance.now() - window.__shownAt > 300;
    }, null, { polling: 30, timeout: 40000 });
  },

  // runs in the page
  mark() {
    const { mark, rect } = window.__fly;
    const main = document.querySelector('main');
    const [hero, s2, ribbon, about, team, work] = main.querySelectorAll(':scope > section');
    const divWith = (root, cls, text) => [...root.querySelectorAll('div')].find((d) => String(d.className).includes(cls) && d.textContent.includes(text));

    mark(hero.querySelector('button.btn-honey'), 'hero-btn', 'button');
    mark(hero.querySelector('a.btn-light'), 'hero-btn2', 'button');
    [...(hero.querySelector('div.mt-14')?.children || [])].forEach((el, i) => mark(el, `hero-feat-${i + 1}`, 'feature'));
    mark(divWith(hero, 'bg-[#12141c]', 'Growth'), 'hero-chip-growth', 'chip');
    mark(divWith(hero, 'top-[8%]', 'Monthly Leads'), 'hero-chip-leads', 'chip');
    mark(divWith(hero, 'top-[42%]', 'Ad ROI'), 'hero-chip-roi', 'chip');

    const strip = s2.querySelector('.marquee')?.parentElement;
    const stripRight = strip ? strip.getBoundingClientRect().right : innerWidth;
    [...s2.querySelectorAll('.marquee > ul:first-child > li')]
      .filter((li) => li.getBoundingClientRect().right <= stripRight - 30)
      .forEach((li, i) => mark(li, `brand-${i + 1}`, 'brand'));
    [...s2.querySelectorAll('ul.grid > li')].forEach((li, i) => mark(li, `svc-${i + 1}`, 'photo', true));
    const chips = s2.querySelectorAll('h2 span.rounded-lg');
    mark(chips[0], 'chip-business', 'flychip');
    mark(chips[1], 'chip-growth', 'flychip');
    mark(s2.querySelector('a.btn-honey'), 'svc-btn', 'button');

    mark(ribbon.querySelector('svg'), 'ribbon', 'ribbon');
    [...about.querySelectorAll('[data-tag]')].forEach((el, i) => mark(el, `tag-${i + 1}`, 'chip'));
    [...team.querySelectorAll('canvas')].forEach((el, i) => mark(el, i === 1 ? 'testimonial' : `badge-${i + 1}`, i === 1 ? 'testimonial' : 'photo'));
    [...work.querySelectorAll('article')].filter((a) => a.getBoundingClientRect().left < 1440 - 120)
      .forEach((a, i) => mark(a, `proj-${i + 1}`, 'card'));

    const footer = document.querySelector('footer');
    const anchors = {
      heroMockup: rect(hero.querySelector('svg[aria-label^="Growth"]') || hero.querySelector('h1')),
      heroTitle: rect(hero.querySelector('h1')),
      stripLabel: rect(s2.querySelector('p')),
      s2Title: rect(s2.querySelector('h2')),
      aboutText: rect(about.querySelector('p')),
      teamTitle: rect(team.querySelector('h2')),
      workTitle: rect(work.querySelector('h2')),
      footerTitle: rect(footer.querySelector('img') || footer),
    };
    const sections = [...main.querySelectorAll(':scope > section'), footer].map((s) => ({ label: s.getAttribute('aria-label') || s.id || s.tagName.toLowerCase(), ...rect(s) }));
    return { anchors, sections };
  },

  // the free-audit popup; the Cloudflare check box would read as noise in the film
  async onboarding(page) {
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('open-audit-popup', { detail: {} })));
    await page.waitForTimeout(1500);
    await page.evaluate(() => {
      const h3 = [...document.querySelectorAll('h3')].find((h) => h.textContent.includes('Get Your Free Audit'));
      const panel = h3.closest('div.rounded-2xl');
      panel.setAttribute('data-onboarding', '');
      panel.querySelectorAll('iframe').forEach((f) => f.closest('div').style.setProperty('display', 'none', 'important'));
    });
    return '[data-onboarding]';
  },
};
