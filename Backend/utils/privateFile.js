// Uploaded files that only signed-in people may open (client agreements, a telecaller's
// Aadhaar card): never a public link, never kept by the browser.
const cleanFilename = (name) =>
  String(name || "document")
    .replace(/[^\w.\- ]+/g, "_")
    .slice(0, 120) || "document";

const sendPrivateFile = (res, { filename, mimetype, data }) => {
  res.set({
    "Content-Type": mimetype,
    "Content-Length": data.length,
    "Content-Disposition": `inline; filename="${cleanFilename(filename)}"`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  return res.send(data);
};

module.exports = { cleanFilename, sendPrivateFile };
