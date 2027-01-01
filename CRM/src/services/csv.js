// Small CSV helpers for exports and imports (RFC 4180 quoting; Excel-friendly).

const BOM = String.fromCharCode(0xfeff); // byte-order mark
// Excel runs a cell starting with = + - @ as a formula, and names come from public forms: an ' keeps
// it as text. Plain numbers and phones (+91 ...) are left as they are
const safe = (text) => (/^[=+\-@\t\r]/.test(text) && !/^[+-]?[\d\s.()-]+$/.test(text) ? `'${text}` : text);
const cell = (value) => `"${safe(String(value ?? "")).replace(/"/g, '""')}"`;

// Downloads rows (first row = headers) as a .csv file. The BOM makes Excel read UTF-8 (₹, names).
export function downloadCsv(filename, rows) {
  const csv = rows.map((row) => row.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([BOM, csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Parses CSV text into objects keyed by the header row. Handles quoted cells with
// commas, quotes and line breaks, CRLF line ends, a BOM, and blank lines.
export function parseCsv(text) {
  const lines = [];
  let row = [];
  let value = "";
  let quoted = false;
  const src = text.startsWith(BOM) ? text.slice(1) : text;
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        value += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else value += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(value);
      value = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i += 1;
      row.push(value);
      lines.push(row);
      row = [];
      value = "";
    } else value += ch;
  }
  if (value || row.length) {
    row.push(value);
    lines.push(row);
  }
  const filled = lines.filter((r) => r.some((c) => c.trim()));
  if (!filled.length) return { headers: [], rows: [] };
  const headers = filled[0].map((h) => h.trim());
  const rows = filled.slice(1).map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? ""]).filter(([h]) => h)));
  return { headers: headers.filter(Boolean), rows };
}
