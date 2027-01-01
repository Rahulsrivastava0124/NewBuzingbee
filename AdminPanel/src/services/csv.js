// Small CSV helper for exports (RFC 4180 quoting; Excel-friendly).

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
