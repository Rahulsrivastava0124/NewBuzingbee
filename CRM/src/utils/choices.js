// A list of choices as typed: one on each line, or with commas between. A comma inside a number
// ("10,000") stays. The server does the same (Backend/services/webForms.js)
export const splitChoices = (text) => [...new Set(text.split(/\n|(?<!\d),|,(?!\d)/).map((c) => c.trim()).filter(Boolean))];
