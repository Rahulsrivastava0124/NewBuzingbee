import { useState } from "react";
import Button from "@mui/material/Button";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { Copy, Download, Send, Smartphone } from "lucide-react";
import { useFeedback } from "../../components/Feedback";

// The link always gives the newest build: `npm run app:upload` in Backend replaces the file
const APP_URL = "https://pub-c140e4fa124a41a6b58ef5638192bafc.r2.dev/app/BuzingBee.apk";
const MESSAGE = `Install the BuzingBee app (Android): ${APP_URL}

1. Open the link and download the file.
2. Open the file. If your phone asks, allow installing from this source.
3. Sign in with your mobile number.`;

// Field app: download it here, or send the link to a telecaller
export default function GetApp() {
  const { notify } = useFeedback();
  const [anchor, setAnchor] = useState(null);
  const close = () => setAnchor(null);

  const copy = async () => {
    close();
    try {
      await navigator.clipboard.writeText(APP_URL);
      notify("App link copied", "success");
    } catch {
      notify("Copy failed. Use Share on WhatsApp instead", "error");
    }
  };

  return (
    <>
      <Button
        variant="outlined"
        startIcon={<Smartphone size={16} />}
        aria-haspopup="menu"
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{ whiteSpace: "nowrap", flexShrink: 0 }}
      >
        Get the app
      </Button>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={close}>
        <MenuItem component="a" href={APP_URL} onClick={close}>
          <ListItemIcon>
            <Download size={16} />
          </ListItemIcon>
          Download (Android)
        </MenuItem>
        <MenuItem onClick={copy}>
          <ListItemIcon>
            <Copy size={16} />
          </ListItemIcon>
          Copy link
        </MenuItem>
        <MenuItem
          component="a"
          href={`https://wa.me/?text=${encodeURIComponent(MESSAGE)}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={close}
        >
          <ListItemIcon>
            <Send size={16} />
          </ListItemIcon>
          Share on WhatsApp
        </MenuItem>
      </Menu>
    </>
  );
}
