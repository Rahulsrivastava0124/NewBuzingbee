import { useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { FileText, Trash2, UploadCloud } from "lucide-react";
import { mobileAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import useMay from "../../utils/useMay";

// The same limits as the server (telecallerController DOC_LIMITS, uploadDocument)
const TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
const MAX_MB = 8;
const KINDS = [
  { kind: "aadhaar", label: "Aadhaar card", hint: "Front and back", max: 2 },
  { kind: "other", label: "Additional documents", hint: "PAN card, bank passbook, marksheet, photo", max: 10 },
];
const sizeText = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

// The papers kept for a telecaller. With an id they upload and go right away; for a new
// telecaller they wait in `pending` ([{ key, kind, file }]) until the form is saved.
export default function TelecallerDocuments({ id, documents = [], onDocuments, pending = [], onPending }) {
  const { notify, confirm } = useFeedback();
  const inputs = useRef({});
  const may = useMay();
  const [busy, setBusy] = useState("");

  const add = async ({ kind, label, max }, chosen, have) => {
    const files = chosen.filter((f) => {
      const wrong = !TYPES.includes(f.type) ? "must be a PDF or a photo (JPEG, PNG or WebP)" : f.size > MAX_MB * 1048576 ? `is over ${MAX_MB} MB` : "";
      if (wrong) notify(`${f.name} ${wrong}`, "error");
      return !wrong;
    });
    const fits = files.slice(0, max - have);
    if (fits.length < files.length) notify(`${label}: up to ${max} files`, "error");
    if (!fits.length) return;
    if (!id) return onPending([...pending, ...fits.map((file) => ({ key: crypto.randomUUID?.() || `${file.name}${Math.random()}`, kind, file }))]);
    setBusy(kind);
    try {
      for (const file of fits) onDocuments((await mobileAPI.addTelecallerDocument(id, kind, file)).documents);
      notify(fits.length > 1 ? `${fits.length} files added` : "File added", "success");
    } catch (err) {
      notify(err.message || "Could not add the file", "error");
    } finally {
      setBusy("");
    }
  };

  const remove = async (f) => {
    if (!f.id) return onPending(pending.filter((p) => p.key !== f.key));
    if (!(await confirm({ title: "Remove file", message: `Remove ${f.name}? It can't be brought back.`, confirmLabel: "Remove" }))) return;
    try {
      onDocuments((await mobileAPI.removeTelecallerDocument(id, f.id)).documents);
    } catch (err) {
      notify(err.message || "Could not remove the file", "error");
    }
  };

  // Opened in a new tab. The tab must open with the click, or the browser blocks it
  const view = async (f) => {
    const tab = window.open("", "_blank");
    try {
      const url = URL.createObjectURL(f.file || (await mobileAPI.telecallerDocument(id, f.id)));
      if (tab) tab.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      tab?.close();
      notify(err.message || "Could not open the file", "error");
    }
  };

  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 2, alignItems: "start" }}>
      {KINDS.map((k) => {
        const files = [
          ...documents.filter((d) => d.kind === k.kind).map((d) => ({ key: d.id, id: d.id, name: d.filename, size: d.size })),
          ...pending.filter((p) => p.kind === k.kind).map((p) => ({ key: p.key, file: p.file, name: p.file.name, size: p.file.size })),
        ];
        return (
          <Box key={k.kind} role="group" aria-label={k.label} sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 500, fontSize: 15 }}>{k.label}</Typography>
            <Typography color="text.secondary" sx={{ fontSize: 14, mb: 1.25 }}>
              {k.hint}
            </Typography>
            <Stack spacing={1}>
              {files.map((f) => (
                <Stack key={f.key} direction="row" sx={{ alignItems: "center", border: 1, borderColor: "divider", borderRadius: 1.5, pr: 0.5 }}>
                  <Button
                    color="inherit"
                    onClick={() => view(f)}
                    aria-label={`Open ${f.name}`}
                    startIcon={<FileText size={18} />}
                    sx={{ flex: 1, minWidth: 0, justifyContent: "flex-start", textAlign: "left", py: 1, px: 1.5, fontWeight: 400 }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography noWrap sx={{ fontSize: 14.5, fontWeight: 500 }}>
                        {f.name}
                      </Typography>
                      <Typography color="text.secondary" sx={{ fontSize: 13 }}>
                        {sizeText(f.size)}
                        {f.file && ", not saved yet"}
                      </Typography>
                    </Box>
                  </Button>
                  {(!f.id || may("papers.delete")) && (
                    <Tooltip title="Remove">
                      <IconButton size="small" aria-label={`Remove ${f.name}`} onClick={() => remove(f)}>
                        <Trash2 size={17} />
                      </IconButton>
                    </Tooltip>
                  )}
                </Stack>
              ))}
              {!files.length && !may("papers.create") && <Typography sx={{ fontSize: 14.5 }}>Nothing added yet</Typography>}
              {files.length < k.max && may("papers.create") && (
                <Button
                  variant="outlined"
                  color="inherit"
                  fullWidth
                  startIcon={<UploadCloud size={18} />}
                  disabled={Boolean(busy)}
                  onClick={() => inputs.current[k.kind].click()}
                  sx={{ borderStyle: "dashed", borderColor: "grey.400", color: "text.secondary", py: 1.25 }}
                >
                  {busy === k.kind ? "Uploading..." : files.length ? "Add another file" : "Add PDF or photo"}
                </Button>
              )}
            </Stack>
            <input
              hidden
              multiple
              type="file"
              accept={TYPES.join(",")}
              aria-label={`Add ${k.label}`}
              ref={(el) => {
                inputs.current[k.kind] = el;
              }}
              onChange={(e) => {
                const chosen = [...e.target.files];
                e.target.value = ""; // the same file can be picked again after removing it
                add(k, chosen, files.length);
              }}
            />
          </Box>
        );
      })}
    </Box>
  );
}
