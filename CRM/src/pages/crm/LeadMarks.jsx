import Box from "@mui/material/Box";
import Tooltip from "@mui/material/Tooltip";
import { BadgeCheck, Flame } from "lucide-react";

// Beside a lead's name: a fire until someone contacts it, a tick when the person proved
// their number with a WhatsApp code on the website
export default function LeadMarks({ lead, size = 17 }) {
  const fresh = lead.stage === "new";
  if (!fresh && !lead.phoneVerified) return null;
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, flexShrink: 0 }}>
      {fresh && (
        <Tooltip title="New lead">
          <Flame size={size} color="#ea580c" fill="#fb923c" role="img" aria-label="New lead" />
        </Tooltip>
      )}
      {lead.phoneVerified && (
        <Tooltip title="WhatsApp number verified">
          <BadgeCheck size={size + 1} color="#fff" fill="#16a34a" role="img" aria-label="WhatsApp number verified" />
        </Tooltip>
      )}
    </Box>
  );
}
