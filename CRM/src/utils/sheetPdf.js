// A sheet drawn on the page as an A4 PDF. The page is a sharp picture of the sheet, so it looks the
// same everywhere; over it lie its words, unseen, so they can be searched, selected and copied, and its links.
const WIDE = 794; // A4 at 96 dots an inch
const TALL = 1123;
const MM = 210 / WIDE;

// Where each word and link of the sheet stands, in px from its corner
const readSheet = (el) => {
  const doc = el.ownerDocument;
  const o = el.getBoundingClientRect();
  const place = (r) => ({ x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height });
  const words = [];
  const range = doc.createRange();
  const walk = doc.createTreeWalker(el, 4); // 4: text only
  while (walk.nextNode()) {
    const node = walk.currentNode;
    const size = parseFloat(doc.defaultView.getComputedStyle(node.parentElement).fontSize);
    for (const m of node.data.matchAll(/\S+/g)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const at = place(range.getBoundingClientRect());
      // ponytail: the PDF's own font has Latin letters only; words in another script stay picture
      const text = m[0].replace(/₹/g, "Rs.");
      if (at.w && /^[\x20-\x7e]+$/.test(text)) words.push({ ...at, text, size });
    }
  }
  const links = [...el.querySelectorAll("a[href]")].map((a) => ({ ...place(a.getBoundingClientRect()), url: a.href }));
  return { words, links };
};

export async function sheetPdf(el, { name, title }) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import("html2canvas-pro"), import("jspdf")]);
  let read;
  const canvas = await html2canvas(el, {
    scale: 3,
    backgroundColor: "#ffffff",
    windowWidth: 1200, // drawn as on a computer, also when it is made on a phone
    onclone: (_, sheet) => {
      Object.assign(sheet.style, { width: `${WIDE}px`, maxWidth: "none", minHeight: `${TALL}px`, padding: "48px", border: "0", borderRadius: "0" });
      read = readSheet(sheet);
    },
  });
  // always one A4 page: a longer sheet is drawn a little smaller
  const fit = Math.min(1, (297 * canvas.width) / (canvas.height * 210));
  const k = MM * fit;
  const left = (210 - 210 * fit) / 2;
  const pdf = new jsPDF({ unit: "mm", format: "a4", compress: true });
  pdf.setProperties({ title, author: "BuzingBee" });
  pdf.addImage(canvas.toDataURL("image/jpeg", 0.92), "JPEG", left, 0, 210 * fit, ((canvas.height * 210) / canvas.width) * fit);
  for (const { x, y, w, h, text, size } of read.words) {
    pdf.setFontSize(size * 0.75 * fit);
    // with the space after it, so copied words stay apart
    pdf.text(`${text} `, left + x * k, (y + h * 0.78) * k, { renderingMode: "invisible", horizontalScale: (w * k) / pdf.getTextWidth(text) });
  }
  for (const { x, y, w, h, url } of read.links) pdf.link(left + x * k, y * k, w * k, h * k, { url });
  pdf.save(name);
}
