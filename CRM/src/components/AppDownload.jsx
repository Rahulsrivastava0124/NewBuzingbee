import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Popover from "@mui/material/Popover";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Copy, Download } from "lucide-react";
import { useFeedback } from "./Feedback";

// Always the newest build: `npm run app:upload` in Backend replaces the file behind it
const APP_URL = "https://api.buzingbee.com/app";
// The app is for Android only, so an iPhone gets the QR code and link to pass on, like a computer
const ON_ANDROID = /Android/i.test(navigator.userAgent);

// The telecallers' app behind one button: an Android phone downloads it straight away.
// `iconOnly`: no room for the words, so they come up beside it until the box opens
export default function AppDownload({ iconOnly, sx }) {
  const { notify } = useFeedback();
  const [anchor, setAnchor] = useState(null);
  const [qr, setQr] = useState("");

  const open = (e) => {
    setAnchor(e.currentTarget);
    if (!qr) {
      import("qrcode")
        .then(({ default: QRCode }) => QRCode.toDataURL(APP_URL, { margin: 1, width: 400 }))
        .then(setQr, () => {});
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(APP_URL);
      notify("App link copied", "success");
      setAnchor(null);
    } catch {
      notify("Copy failed; select the link and copy it", "error");
    }
  };

  return (
    <>
      <Tooltip title={iconOnly && !anchor ? "App download" : ""} placement="right">
        <Button
          color="inherit"
          aria-label="App download"
          sx={[{ minWidth: 40, minHeight: 40, px: 1.25, gap: 1, flexShrink: 0, whiteSpace: "nowrap" }, sx]}
          {...(ON_ANDROID ? { href: APP_URL } : { onClick: open, "aria-haspopup": "dialog" })}
        >
          <Download size={19} />
          {!iconOnly && <span className="label">App download</span>}
        </Button>
      </Tooltip>
      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        // it sits at the foot of the sidebar: the code opens beside it
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "bottom", horizontal: "left" }}
        slotProps={{ paper: { role: "dialog", "aria-label": "App download", sx: { p: 2.5, width: 272, textAlign: "center" } } }}
      >
        <Typography sx={{ fontWeight: 500 }}>Scan with an Android phone</Typography>
        <Box sx={{ width: 180, height: 180, mx: "auto", my: 1.5 }}>
          {qr && <Box component="img" src={qr} alt="QR code of the app link" sx={{ width: 180, height: 180 }} />}
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5, userSelect: "all", overflowWrap: "anywhere" }}>
          {APP_URL}
        </Typography>
        <Button fullWidth variant="contained" startIcon={<Copy size={16} />} onClick={copy}>
          Copy link
        </Button>
      </Popover>
    </>
  );
}
