import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Download, FileText, ImageOff, X } from "lucide-react";
import { crmAPI } from "../../services/api";

const saveAs = (url, name) => Object.assign(document.createElement("a"), { href: url, download: name }).click();

// A photo in a chat is fetched as it comes into sight, and opens large when pressed
function Photo({ id, name }) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [large, setLarge] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    let made = "";
    let gone = false;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      crmAPI.chatFile(id).then(
        (blob) => !gone && setUrl((made = URL.createObjectURL(blob))),
        (e) => !gone && setError(e.message),
      );
    });
    seen.observe(box.current);
    return () => {
      gone = true;
      seen.disconnect();
      if (made) URL.revokeObjectURL(made);
    };
  }, [id]);
  const look = { display: "grid", placeItems: "center", width: 240, maxWidth: "100%", borderRadius: 0.75, overflow: "hidden", bgcolor: "rgba(11,20,26,.06)" };
  if (error) {
    return (
      <Stack sx={{ alignItems: "center", gap: 0.5, width: 240, maxWidth: "100%", p: 2, borderRadius: 0.75, bgcolor: "rgba(11,20,26,.06)", color: "text.secondary", textAlign: "center" }}>
        <ImageOff size={24} />
        <Typography sx={{ fontSize: 13 }}>{error}</Typography>
      </Stack>
    );
  }
  return (
    <>
      <ButtonBase ref={box} onClick={() => url && setLarge(true)} aria-label={`Open ${name}`} sx={{ ...look, minHeight: 160 }}>
        {url ? <Box component="img" src={url} alt={name} sx={{ display: "block", width: "100%", maxHeight: 280, objectFit: "cover" }} /> : <CircularProgress size={24} />}
      </ButtonBase>
      <Dialog open={large} onClose={() => setLarge(false)} maxWidth="md">
        <Stack direction="row" sx={{ alignItems: "center", gap: 1, pl: 2, pr: 1, py: 0.5 }}>
          <Typography noWrap sx={{ flex: 1, fontSize: 14.5 }}>{name}</Typography>
          <IconButton onClick={() => saveAs(url, name)} aria-label="Download">
            <Download size={18} />
          </IconButton>
          <IconButton onClick={() => setLarge(false)} aria-label="Close">
            <X size={18} />
          </IconButton>
        </Stack>
        <Box component="img" src={url} alt={name} sx={{ display: "block", maxWidth: "100%", maxHeight: "80dvh", minWidth: 280 }} />
      </Dialog>
    </>
  );
}

// A PDF or other file: its name, saved when pressed
function Document({ id, name }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async () => {
    setBusy(true);
    setError("");
    try {
      const url = URL.createObjectURL(await crmAPI.chatFile(id));
      saveAs(url, name);
      setTimeout(URL.revokeObjectURL, 60000, url);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <ButtonBase onClick={save} disabled={busy} aria-label={`Download ${name}`} sx={{ display: "flex", justifyContent: "flex-start", gap: 1, width: 240, maxWidth: "100%", p: 1.25, borderRadius: 0.75, bgcolor: "rgba(11,20,26,.06)", textAlign: "left" }}>
        <FileText size={22} style={{ flexShrink: 0 }} />
        <Typography noWrap sx={{ flex: 1, minWidth: 0, fontSize: 14 }}>{name}</Typography>
        {busy ? <CircularProgress size={16} /> : <Download size={16} style={{ flexShrink: 0 }} />}
      </ButtonBase>
      {error && <Typography color="error" sx={{ mt: 0.25, fontSize: 13 }}>{error}</Typography>}
    </>
  );
}

export default function ChatFile({ id, file }) {
  // a photo has no name of its own; saved, it still needs its ending
  if (file.mime?.startsWith("image/")) return <Photo id={id} name={file.name || `photo.${file.mime === "image/png" ? "png" : "jpg"}`} />;
  return <Document id={id} name={file.name || (file.mime === "application/pdf" ? "file.pdf" : "file")} />;
}
