const mongoose = require("mongoose");

// The bytes of a file uploaded on a client (agreement, proposal, ...). Its _id is the
// id of the matching entry in Client.documents. Private: served only through the
// signed-in GET /finance/clients/:id/documents/:docId route, never from /uploads.
const clientDocumentSchema = new mongoose.Schema(
  {
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client", required: true, index: true },
    data: { type: Buffer, required: true },
    mimetype: { type: String, required: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("ClientDocument", clientDocumentSchema);
