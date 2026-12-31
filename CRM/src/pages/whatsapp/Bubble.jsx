import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ExternalLink, Phone, Reply } from "lucide-react";

const ICON = { URL: ExternalLink, PHONE_NUMBER: Phone, QUICK_REPLY: Reply };

// A template as the customer's phone will show it
export default function Bubble({ header, body, footer, buttons = [] }) {
  return (
    <Box sx={{ p: 2, borderRadius: 1.5, bgcolor: "#efeae2", alignSelf: "flex-start", width: "100%" }}>
      <Box sx={{ maxWidth: 320, borderRadius: 1, bgcolor: "#fff", overflow: "hidden" }}>
        <Stack spacing={0.75} sx={{ p: 1.5, overflowWrap: "anywhere" }}>
          {header && <Typography sx={{ fontSize: 15, fontWeight: 600 }}>{header}</Typography>}
          <Typography color={body ? "textPrimary" : "textSecondary"} sx={{ fontSize: 14.5, whiteSpace: "pre-wrap" }}>
            {body || "Your message shows here"}
          </Typography>
          {footer && (
            <Typography color="textSecondary" sx={{ fontSize: 13 }}>
              {footer}
            </Typography>
          )}
        </Stack>
        {buttons.map((b, i) => {
          const Icon = ICON[b.type];
          return (
            <Box key={i}>
              <Divider />
              <Stack direction="row" sx={{ alignItems: "center", justifyContent: "center", gap: 1, minHeight: 40, px: 1.5, color: "#0369a1", fontSize: 14, fontWeight: 500 }}>
                {Icon && <Icon size={16} />}
                {b.text || "Button"}
              </Stack>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
