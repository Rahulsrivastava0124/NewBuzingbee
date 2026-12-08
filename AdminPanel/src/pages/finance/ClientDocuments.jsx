import { Suspense, lazy, useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { FileText, Image as ImageIcon, UploadCloud, X } from "lucide-react";
import { financeAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { fmtDate } from "./format";

const PDF = ["application/pdf"];
const IMAGES = ["image/png", "image/jpeg", "image/webp"];
const MAX_MB = 8;
// every slot and file card has the same portrait frame (like a page), so the row lines up
const FRAME = "3 / 4";

// One slot per kind of file, matching the server's rules (clientController DOC_RULES):
// `types` is all the picker offers and accepts; `single` slots hold one file each
// eslint-disable-next-line react-refresh/only-export-components
export const DOC_KINDS = [
  { kind: "agreement", label: "Signed agreement", help: "The agreement signed by the client", types: PDF, typeText: "PDF only", single: true },
  { kind: "proposal", label: "Final proposal", help: "The proposal the client accepted", types: PDF, typeText: "PDF only", single: true },
  { kind: "image", label: "Logo / image", help: "Company logo", types: IMAGES, typeText: "PNG, JPEG or WebP", single: true },
  { kind: "other", label: "Other files", help: "Anything else to keep with this client", types: [...PDF, ...IMAGES], typeText: "PDF or image", single: false },
];

const sizeText = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

// pdf.js is big: it loads only once a card or preview needs it
const PdfThumb = lazy(() => import("../../components/FilePreview").then((m) => ({ default: m.PdfThumb })));
const PreviewDialog = lazy(() => import("../../components/FilePreview").then((m) => ({ default: m.PreviewDialog })));

// One file as a card filling its slot: a large preview (photo, or the PDF's first page),
// a remove button in the corner and a "Click to open" bar; clicking opens the full preview.
// A saved file is fetched with the signed-in request; one not uploaded yet reads from this computer.
function FileCard({ file, clientId, docId, name, meta, mimetype, contain, onRemove, removing }) {
  const { notify } = useFeedback();
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const isPdf = mimetype === "application/pdf";

  useEffect(() => {
    let live = true;
    let made = "";
    (file ? Promise.resolve(file) : financeAPI.clients.getDocument(clientId, docId))
      .then((blob) => {
        if (!live) return;
        made = URL.createObjectURL(blob);
        setUrl(made);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [file, clientId, docId]);

  const show = () => (url ? setOpen(true) : notify(failed ? "This file could not be loaded" : "Still loading the file...", failed ? "error" : "info"));

  return (
    <Box sx={{ mb: 1.25 }}>
      <Box
        role="button"
        tabIndex={0}
        aria-label={`Preview ${name}`}
        onClick={show}
        onKeyDown={(e) => {
          if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            show();
          }
        }}
        sx={{
          position: "relative",
          aspectRatio: FRAME,
          overflow: "hidden",
          borderRadius: 1.5,
          border: 1,
          borderColor: "divider",
          bgcolor: "#f3f4f6",
          cursor: "pointer",
          outline: "none",
          "&:hover, &:focus-visible": { borderColor: "primary.main" },
          "&:hover .open-bar, &:focus-visible .open-bar": { bgcolor: "rgba(17,24,39,0.85)" },
          // the PDF page is drawn wider than the card; scale it to fit, top of the page showing
          "& .react-pdf__Page, & canvas": { width: "100% !important", height: "auto !important" },
        }}
      >
        {!url ? (
          <Stack sx={{ height: "100%", alignItems: "center", justifyContent: "center", color: failed ? "error.main" : "text.disabled" }}>
            {failed ? <Typography sx={{ fontSize: 13 }}>Could not load</Typography> : isPdf ? <FileText size={30} strokeWidth={1.5} /> : <ImageIcon size={30} strokeWidth={1.5} />}
          </Stack>
        ) : isPdf ? (
          <Suspense fallback={null}>
            <PdfThumb url={url} width={320} />
          </Suspense>
        ) : (
          <Box component="img" src={url} alt="" sx={{ width: "100%", height: "100%", objectFit: contain ? "contain" : "cover", display: "block", p: contain ? 1.5 : 0, boxSizing: "border-box" }} />
        )}

        <Tooltip title="Remove">
          <IconButton
            size="small"
            aria-label={`Remove ${name}`}
            disabled={removing}
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            sx={{ position: "absolute", top: 8, right: 8, bgcolor: "#fff", color: "error.main", boxShadow: 1, "&:hover": { bgcolor: "#fff5f5" } }}
          >
            <X size={16} />
          </IconButton>
        </Tooltip>
        <Box
          className="open-bar"
          sx={{ position: "absolute", left: 0, right: 0, bottom: 0, py: 0.75, textAlign: "center", color: "#fff", fontSize: 12.5, fontWeight: 600, bgcolor: "rgba(17,24,39,0.7)", transition: "background-color .15s" }}
        >
          Click to open
        </Box>
      </Box>
      <Typography noWrap title={name} sx={{ mt: 0.75, fontSize: 13, fontWeight: 600 }}>
        {name}
      </Typography>
      <Typography variant="caption" color="text.secondary" component="div">
        {meta}
      </Typography>

      {open && (
        <Suspense fallback={null}>
          <PreviewDialog open onClose={() => setOpen(false)} url={url} name={name} isPdf={isPdf} />
        </Suspense>
      )}
    </Box>
  );
}

// Files kept with a client. With a clientId they upload and delete right away;
// without one (a client not saved yet) they wait in `pending` until the form saves.
// compact: empty slots are a short "add" strip instead of a full-size frame (client view page)
export default function ClientDocuments({ clientId, documents = [], onDocuments, pending = [], onPending, compact = false }) {
  const { notify, confirm } = useFeedback();
  const inputs = useRef({});
  const [busy, setBusy] = useState("");

  const [over, setOver] = useState("");

  const pick = async (slot, chosen) => {
    const ok = [];
    const has = documents.some((d) => d.kind === slot.kind) || pending.some((p) => p.kind === slot.kind);
    if (slot.single && has) {
      notify(`Remove the current ${slot.label.toLowerCase()} first, then add the new one`, "error");
      return;
    }
    // a one-file slot takes the first file dropped
    for (const file of slot.single ? chosen.slice(0, 1) : chosen) {
      if (!slot.types.includes(file.type)) notify(`${file.name}: ${slot.label} must be ${slot.typeText.replace(" only", "")}`, "error");
      else if (file.size > MAX_MB * 1048576) notify(`${file.name} is over ${MAX_MB} MB`, "error");
      else ok.push(file);
    }
    if (!ok.length) return;
    if (!clientId) {
      onPending([...pending, ...ok.map((file) => ({ kind: slot.kind, file, key: `${file.name}-${file.size}-${Math.random()}` }))]);
      return;
    }
    setBusy(slot.kind);
    try {
      let latest = documents;
      for (const file of ok) latest = (await financeAPI.clients.uploadDocument(clientId, file, slot.kind)).documents;
      onDocuments(latest);
      notify(ok.length > 1 ? `${ok.length} files uploaded` : "File uploaded", "success");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusy("");
    }
  };

  const remove = async (doc) => {
    const yes = await confirm({ title: "Remove file?", message: `Remove ${doc.filename}? This cannot be undone.`, confirmLabel: "Remove" });
    if (!yes) return;
    setBusy(doc._id);
    try {
      onDocuments((await financeAPI.clients.removeDocument(clientId, doc._id)).documents);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusy("");
    }
  };

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: compact ? "repeat(auto-fill, minmax(140px, 1fr))" : "repeat(auto-fill, minmax(190px, 240px))",
        gap: 2,
        alignItems: "start",
      }}
    >
      {DOC_KINDS.map((slot) => {
        const saved = documents.filter((d) => d.kind === slot.kind);
        const waiting = pending.filter((p) => p.kind === slot.kind);
        const empty = !saved.length && !waiting.length;
        const uploading = busy === slot.kind;
        const choose = () => !uploading && inputs.current[slot.kind]?.click();
        return (
          <Box key={slot.kind} sx={{ minWidth: 0 }}>
            <Typography
              component="div"
              title={slot.help}
              sx={{ fontSize: 11.5, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "text.secondary", mb: 0.75 }}
            >
              {slot.label}
            </Typography>
            <input
              hidden
              multiple={!slot.single}
              type="file"
              accept={slot.types.join(",")}
              ref={(el) => (inputs.current[slot.kind] = el)}
              onChange={(e) => {
                const files = [...(e.target.files || [])];
                e.target.value = ""; // lets the same file be picked again after removing it
                pick(slot, files);
              }}
              aria-label={`Upload ${slot.label}`}
            />
            {saved.map((d) => (
              <FileCard
                key={d._id}
                clientId={clientId}
                docId={d._id}
                name={d.filename}
                mimetype={d.mimetype}
                contain={slot.kind === "image"}
                meta={`${sizeText(d.size || 0)} · ${fmtDate(d.uploadedAt)}`}
                onRemove={() => remove(d)}
                removing={busy === d._id}
              />
            ))}
            {waiting.map((p) => (
              <FileCard
                key={p.key}
                file={p.file}
                name={p.file.name}
                mimetype={p.file.type}
                contain={slot.kind === "image"}
                meta={`${sizeText(p.file.size)} · uploads on save`}
                onRemove={() => onPending(pending.filter((x) => x.key !== p.key))}
              />
            ))}
            {(empty || !slot.single) && (
            <Box
              role="button"
              tabIndex={0}
              aria-label={`Upload ${slot.label}`}
              aria-busy={uploading}
              onClick={choose}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                choose();
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(slot.kind);
              }}
              onDragLeave={() => setOver("")}
              onDrop={(e) => {
                e.preventDefault();
                setOver("");
                if (!uploading) pick(slot, [...e.dataTransfer.files]);
              }}
              sx={{
                ...(empty && !compact ? { aspectRatio: FRAME } : { minHeight: compact && empty ? 84 : 64 }),
                p: 1.5,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                gap: 0.75,
                color: "text.secondary",
                border: "1px dashed",
                borderColor: over === slot.kind ? "primary.main" : "grey.300",
                bgcolor: over === slot.kind ? "#fffaf0" : "transparent",
                borderRadius: 1.5,
                cursor: uploading ? "progress" : "pointer",
                outline: "none",
                transition: "border-color .15s, background-color .15s",
                "&:hover, &:focus-visible": { borderColor: "primary.main" },
                "&:focus-visible": { boxShadow: "0 0 0 3px rgba(245,166,35,0.25)" },
              }}
            >
              <UploadCloud size={empty ? 22 : 18} strokeWidth={1.75} />
              <Typography sx={{ fontSize: 13 }}>
                {uploading
                  ? "Uploading..."
                  : empty
                    ? compact
                      ? "Add file"
                      : "Drop a file here, or click to choose"
                    : "Drop or click to add more"}
              </Typography>
              {empty && (
                <Typography variant="caption" color="text.disabled">
                  {slot.typeText} · up to {MAX_MB} MB
                </Typography>
              )}
            </Box>
            )}
          </Box>
        );
      })}
    </Box>
  );
}
