import Box from "@mui/material/Box";
import { stageTone } from "./labels";
import { useLeadOptions } from "./useLeadOptions";

// Coloured stage label with a dot, as in the lead list and the side panel
export default function StagePill({ stage, sx }) {
  const { stages, lists } = useLeadOptions();
  const tone = stageTone(stage, lists.stages);
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.75,
        px: 1,
        py: 0.25,
        borderRadius: 1,
        fontSize: 13,
        fontWeight: 600,
        lineHeight: "22px",
        whiteSpace: "nowrap",
        color: tone.fg,
        bgcolor: tone.bg,
        "&::before": { content: '""', width: 6, height: 6, borderRadius: "50%", bgcolor: "currentColor" },
        ...sx,
      }}
    >
      {stages[stage] || stage}
    </Box>
  );
}
