// The role screen's rows come from the server (Backend/utils/permissions.js) as
// menu = { groups: [{ label, rows: [{ key, label, hint, actions }] }], needs: { "leads.delete": ["leads.read"] } }
export const keysOf = (rows) => rows.flatMap((r) => r.actions.map((a) => `${r.key}.${a}`));
export const allKeys = (menu) => menu.groups.flatMap((g) => keysOf(g.rows));

// Ticking one ticks what it is no use without; unticking takes what is no use without it.
// The server does the same when it saves.
export const toggle = (needs, value, keys, on) => {
  const out = new Set(value);
  if (on) {
    keys.forEach((k) => out.add(k));
    for (const k of out) (needs[k] || []).forEach((n) => out.add(n)); // a Set also visits what is added meanwhile
    return out;
  }
  keys.forEach((k) => out.delete(k));
  let size;
  do {
    size = out.size;
    for (const k of out) if ((needs[k] || []).some((n) => !out.has(n))) out.delete(k);
  } while (out.size < size);
  return out;
};

// What a role covers, for a list: [{ label: "Leads", on: 8, all: 10 }], without what it doesn't
export const covered = (menu, permissions) =>
  menu.groups
    .map((g) => {
      const keys = keysOf(g.rows);
      return { label: g.label, on: keys.filter((k) => permissions.includes(k)).length, all: keys.length };
    })
    .filter((g) => g.on);
