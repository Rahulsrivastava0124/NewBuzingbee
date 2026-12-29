import { useEffect, useState } from "react";
import QRCode from "qrcode";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { Copy, Download, Send } from "lucide-react";
import { mobileAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { PageHeader } from "../../components/common";

// Always the newest build: `npm run app:upload` in Backend replaces the file behind it
const APP_URL = "https://api.buzingbee.com/app";
const STEPS = [
  "Open the link on the phone and download the file.",
  "If an older BuzingBee app (1.0.1 or before) is on the phone, uninstall it first.",
  "Open the file. If the phone asks, allow installing from this source.",
  "Sign in with your mobile number.",
];
const MESSAGE = `Install the BuzingBee app (Android): ${APP_URL}\n\n${STEPS.map((s, i) => `${i + 1}. ${s}`).join("\n")}`;

// The field app: download it, or send the link to a telecaller
export default function MobileApp() {
  const { notify } = useFeedback();
  const [qr, setQr] = useState("");
  const [version, setVersion] = useState("");

  useEffect(() => {
    QRCode.toDataURL(APP_URL, { margin: 1, width: 360 }).then(setQr, () => {});
    mobileAPI.appVersion().then((r) => setVersion(r.version || ""), () => {});
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(APP_URL);
      notify("App link copied", "success");
    } catch {
      notify("Copy failed; select the link and copy it", "error");
    }
  };

  return (
    <Box>
      <PageHeader
        title="Mobile app"
        subtitle={`The BuzingBee app for telecallers. Android phones only.${version ? ` Latest version: ${version}` : ""}`}
      />
      <Paper sx={{ p: { xs: 2.5, sm: 4 }, maxWidth: 860 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={4} sx={{ alignItems: { xs: "stretch", sm: "flex-start" } }}>
          <Box sx={{ width: 180, flexShrink: 0, alignSelf: { xs: "center", sm: "flex-start" }, textAlign: "center" }}>
            <Box sx={{ height: 180 }}>
              {qr && <Box component="img" src={qr} alt="QR code of the app link" sx={{ width: 180, height: 180, borderRadius: 1 }} />}
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Scan with the phone's camera
            </Typography>
          </Box>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography sx={{ fontWeight: 600, wordBreak: "break-all", userSelect: "all" }}>{APP_URL}</Typography>
            <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", gap: 1, mt: 2 }}>
              <Button variant="contained" startIcon={<Download size={16} />} href={APP_URL}>
                Download
              </Button>
              <Button variant="outlined" startIcon={<Copy size={16} />} onClick={copy}>
                Copy link
              </Button>
              <Button
                variant="outlined"
                startIcon={<Send size={16} />}
                href={`https://wa.me/?text=${encodeURIComponent(MESSAGE)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Share on WhatsApp
              </Button>
            </Stack>
            <Typography sx={{ fontWeight: 600, mt: 3 }}>How to install</Typography>
            <Box component="ol" sx={{ pl: 2.5, my: 1, color: "text.secondary", "& li": { mb: 0.5 } }}>
              {STEPS.map((s) => (
                <Typography key={s} component="li" variant="body2">
                  {s}
                </Typography>
              ))}
            </Box>
            <Typography variant="body2" color="text.secondary">
              After that, the app itself tells them when a new version is ready.
            </Typography>
          </Box>
        </Stack>
      </Paper>
    </Box>
  );
}
