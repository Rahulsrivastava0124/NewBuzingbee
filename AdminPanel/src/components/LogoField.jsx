import { useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { useFeedback } from "./Feedback";

const TYPES = ["image/png", "image/jpeg", "image/webp"];

// A company's logo with the buttons to add, replace and remove it. Saved at once.
export default function LogoField({ url, hint, onUpload, onRemove }) {
  const { notify, confirm } = useFeedback();
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);

  const save = async (work, message) => {
    setBusy(true);
    try {
      await work();
      notify(message, "success");
    } catch (e) {
      notify(e.message, "error");
    } finally {
      setBusy(false);
    }
  };
  const pick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return undefined;
    if (!TYPES.includes(file.type)) return notify("Logo must be a PNG, JPG or WebP image", "error");
    if (file.size > 2 * 1024 * 1024) return notify("Logo must be 2 MB or smaller", "error");
    return save(() => onUpload(file), "Logo updated");
  };
  const remove = async () => {
    if (await confirm({ title: "Remove the logo?", message: "It goes from everywhere it shows. You can upload one again.", confirmLabel: "Remove" })) save(onRemove, "Logo removed");
  };

  return (
    <Stack direction="row" sx={{ flexWrap: "wrap", gap: 2, alignItems: "center" }}>
      {/* on white, as it is shown everywhere */}
      <Box sx={{ width: 160, height: 80, p: 1, flexShrink: 0, display: "grid", placeItems: "center", border: 1, borderColor: "divider", borderRadius: 1.5, bgcolor: "#fff", overflow: "hidden" }}>
        {url ? (
          <Box component="img" src={url} alt="Company logo" sx={{ maxWidth: "100%", maxHeight: 62, objectFit: "contain" }} />
        ) : (
          <ImagePlus size={28} color="var(--mui-palette-text-disabled)" />
        )}
      </Box>
      <Stack spacing={1} sx={{ flex: "1 1 220px" }}>
        <input ref={fileRef} type="file" accept={TYPES.join(",")} aria-label="Logo file" hidden onChange={pick} />
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" startIcon={<Upload />} disabled={busy} onClick={() => fileRef.current?.click()}>
            {busy ? "Saving..." : url ? "Replace logo" : "Upload logo"}
          </Button>
          {url && (
            <Button color="error" startIcon={<Trash2 />} disabled={busy} onClick={remove}>
              Remove
            </Button>
          )}
        </Stack>
        <Typography variant="caption" color="text.secondary">
          PNG, JPG or WebP, up to 2 MB. {hint}
        </Typography>
      </Stack>
    </Stack>
  );
}
