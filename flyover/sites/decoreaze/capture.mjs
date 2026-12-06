// Decoreaze (decoreaze.com): which pieces of the page lift, the cost calculator, the logo.
export default {
  url: 'https://decoreaze.com/',
  rewind: ['btn-shine', 'wa-pulse'],     // button shine and chat pulse at their start
  assets: { wordmark: 'https://decoreaze.com/logo.webp' },   // the mark is cut from the logo

  // runs in the page
  mark() {
    const { mark, rect } = window.__fly;
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
    // carousels hold copies past the right edge: only the cards on screen
    const shown = (els) => els.filter((el) => el.getBoundingClientRect().right <= innerWidth - 40);
    const header = $('header.nav'), hero = $('section.hero');

    mark($('a.btn-green', hero), 'hero-btn', 'button');
    mark($('a.btn-gold-outline', hero), 'hero-btn2', 'button');
    mark($('img', hero), 'hero-photo', 'photo');
    mark($('a.nav-cta', header), 'hero-chip-cta', 'chip');
    mark($('a.brand', header), 'hero-chip-logo', 'chip');

    // a card's label flies off as a chip: it takes its strip of the photo (and the card's shade) with it
    const labelChip = (card) => {
      const foot = $('.wwd-card-foot', card), img = $('img', card);
      const cb = card.getBoundingClientRect(), fb = foot.getBoundingClientRect();
      const s = Math.max(cb.width / img.naturalWidth, cb.height / img.naturalHeight);
      const dw = img.naturalWidth * s, dh = img.naturalHeight * s, ox = cb.left - fb.left, oy = cb.top - fb.top;
      foot.style.background = `${getComputedStyle(card, '::after').backgroundImage} ${ox}px ${oy}px / ${cb.width}px ${cb.height}px no-repeat, `
        + `url("${img.currentSrc}") ${ox + (cb.width - dw) / 2}px ${oy + (cb.height - dh) / 2}px / ${dw}px ${dh}px no-repeat`;
      foot.style.borderRadius = getComputedStyle(card).borderRadius;
      return foot;
    };
    const wwd = $('#solutions');
    const cards = shown($$('a.wwd-card', wwd));
    cards.forEach((el, i) => mark(el, `card-${i + 1}`, 'photo'));
    mark(labelChip(cards[1]), 'chip-left', 'flychip');
    mark(labelChip(cards[cards.length - 2]), 'chip-right', 'flychip');

    const why = $('#why-decoreaze');
    mark($('img', why), 'why-photo', 'photo');
    $$('ul.why-features > li', why).forEach((el, i) => mark(el, `why-feat-${i + 1}`, 'feature'));
    shown($$('a.project-card', $('#projects'))).forEach((el, i) => mark(el, `proj-${i + 1}`, 'card'));
    $$('li.how-step', $('#how-it-works')).forEach((el, i) => mark(el, `step-${i + 1}`, 'card'));
    $$('li.story-card', $('#client-stories')).forEach((el, i) => mark(el, i === 1 ? 'testimonial' : `story-${i + 1}`, i === 1 ? 'testimonial' : 'card'));
    shown($$('a.article', $('#journal'))).forEach((el, i) => mark(el, `post-${i + 1}`, 'card'));
    mark($('a.btn', $('#calculator')), 'calc-btn', 'button');
    mark($('form.contact-form', $('#contact')), 'contact-form', 'card');
    mark($('img.faq-img', $('#faq')), 'faq-photo', 'photo');
    $$('a.btn', $('#get-started')).forEach((el, i) => mark(el, `cta-btn-${i + 1}`, 'button'));

    const footer = $('footer.footer');
    const title = (sel) => rect($(sel + ' h1, ' + sel + ' h2'));
    const anchors = {
      heroTitle: title('section.hero'), heroPhoto: rect($('img', hero)),
      s2Title: title('#solutions'), whyTitle: title('#why-decoreaze'), projectsTitle: title('#projects'),
      howTitle: title('#how-it-works'), storiesTitle: title('#client-stories'), journalTitle: title('#journal'),
      calcTitle: title('#calculator'), contactTitle: title('#contact'), faqTitle: title('#faq'), ctaTitle: title('#get-started'),
      footerTitle: rect($('img', footer) || footer),
    };
    const sections = [...$$('section').filter((s) => !s.parentElement.closest('section, dialog')), footer]
      .map((s) => ({ label: s.id || s.className.split(' ')[0], ...rect(s) }));
    return { anchors, sections };
  },

  // the cost calculator dialog behind "Estimate & Plan", at its first step
  async onboarding(page) {
    await page.evaluate(() => document.querySelector('dialog.estimator').showModal());
    await page.waitForTimeout(1200);
    await page.evaluate(() => document.activeElement?.blur());     // no focus ring on the close button
    return 'dialog.estimator .est-card';
  },
};
