// Identifies an image from its first bytes, ignoring whatever MIME type the
// client claimed. Returns "image/png" | "image/jpeg" | "image/webp" | "image/gif"
// or null when the content is not a recognised raster image.
const sniffImageType = (buffer) => {
  if (!buffer || buffer.length < 12) return null;

  const startsWith = (...bytes) => bytes.every((b, i) => buffer[i] === b);

  if (startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (startsWith(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (startsWith(0x47, 0x49, 0x46, 0x38)) return "image/gif";
  // RIFF....WEBP
  if (
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
};

// Invoices: PNG, JPEG or WebP from the above, or a PDF ("%PDF-")
const sniffInvoiceType = (buffer) => {
  if (buffer && buffer.length >= 5 && buffer.toString("ascii", 0, 5) === "%PDF-") {
    return "application/pdf";
  }
  const image = sniffImageType(buffer);
  return image && image !== "image/gif" ? image : null;
};

// What the top of a WhatsApp template can hold: a JPG, PNG, PDF or MP4 video
const sniffTemplateFile = (buffer) => {
  if (buffer?.length >= 12 && buffer.toString("ascii", 4, 8) === "ftyp" && buffer.toString("ascii", 8, 10) !== "qt") return "video/mp4";
  const type = sniffInvoiceType(buffer);
  return type === "image/webp" ? null : type;
};

module.exports = { sniffImageType, sniffInvoiceType, sniffTemplateFile };
