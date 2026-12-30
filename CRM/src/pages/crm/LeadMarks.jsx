import Box from "@mui/material/Box";
import Tooltip from "@mui/material/Tooltip";
import { BadgeCheck, Flame } from "lucide-react";

// Beside a lead's name: a fire when it came today and its interest level is High, a tick when the person proved
// their number with a WhatsApp code on the website
export default function LeadMarks({ lead, size = 17 }) {
  const hot = lead.interest === "high" && new Date(lead.createdAt).toDateString() === new Date().toDateString();
  if (!hot && !lead.phoneVerified) return null;
  return (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, flexShrink: 0 }}>
      {hot && (
        <Tooltip title="New today, high interest">
          <Flame size={size} color="#ea580c" fill="#fb923c" role="img" aria-label="New today, high interest" />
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
