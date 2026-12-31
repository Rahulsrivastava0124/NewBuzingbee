// A choice about how a page looks (columns, stage arrows), remembered on this computer
export const stored = (key, fallback, ok) => {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return ok(v) ? v : fallback;
  } catch {
    return fallback;
  }
};
export const store = (key, v) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    // private mode: the choice just isn't remembered
  }
};
