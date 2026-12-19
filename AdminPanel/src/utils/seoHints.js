// Length and format checks for SEO fields in the blog and case study forms.
// They warn (red helper text) but never block saving.
const LABEL_PREFIX = /^\s*(meta\s+)?(title|description|seo\s+title)\s*:/i;

// returns MUI TextField props: { helperText, error }
export const seoHint = (value = "", max, idealMin = 0) => {
  const text = String(value);
  const n = text.trim().length;
  if (LABEL_PREFIX.test(text)) {
    return {
      error: true,
      helperText: `${n} / ${max} · remove the "${text.match(LABEL_PREFIX)[0].trim()}" label: it shows in Google as typed`,
    };
  }
  if (n > max) {
    return { error: true, helperText: `${n} / ${max} · too long: Google cuts it off after about ${max} characters` };
  }
  if (n > 0 && n < idealMin) {
    return { error: false, helperText: `${n} / ${max} · a little short: aim for ${idealMin}–${max}` };
  }
  return { error: false, helperText: `${n} / ${max}` };
};
