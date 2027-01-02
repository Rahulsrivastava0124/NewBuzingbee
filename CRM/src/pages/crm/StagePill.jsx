import Box from "@mui/material/Box";
import { stageColor } from "./pipelineStages";
import { useLeadOptions } from "./useLeadOptions";

// Coloured stage label with a dot, as in the lead list and the side panel
export default function StagePill({ stage, sx }) {
  const { stages, lists, stageOf } = useLeadOptions();
  const color = lists.stages.find((s) => s.value === stageOf(stage))?.color || stageColor(stage, 0);
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.75,
        px: 1,
        py: 0.25,
        borderRadius: 0.75,
        fontSize: 13,
        fontWeight: 500,
        lineHeight: "22px",
        whiteSpace: "nowrap",
        color: `color-mix(in srgb, ${color} 68%, var(--mix-ink))`,
        bgcolor: `color-mix(in srgb, ${color} 13%, var(--mix-bg))`,
        "&::before": { content: '""', width: 6, height: 6, borderRadius: "50%", bgcolor: color },
        ...sx,
      }}
    >
      {stages[stage] || stage}
    </Box>
  );
}
