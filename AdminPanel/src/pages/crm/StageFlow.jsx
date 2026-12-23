import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { FIRST_ARROW, NEXT_ARROW, stageColor } from "./pipelineStages";
import { useLeadOptions } from "./useLeadOptions";

const LATER = { bg: "#e5e7eb", fg: "#6b7280" };

// The stages from New to Won as chevrons. The stages the lead has reached are
// coloured, the current one is bold and the rest are grey (a lost lead is all grey).
// Each chevron is a button that moves the lead to that stage.
export default function StageFlow({ current, onPick, disabled, height, fontSize }) {
  const { lists } = useLeadOptions();
  const stages = lists.stages.map((s, i) => ({ ...s, color: stageColor(s.value, i) })).filter((s) => s.value !== "lost");
  const at = stages.findIndex((s) => s.value === current);
  return (
    <Box component="ol" aria-label="Pipeline stages" sx={{ display: "flex", m: 0, p: 0, listStyle: "none", minWidth: stages.length * 104 }}>
      {stages.map((s, i) => {
        const reached = i <= at;
        const here = i === at;
        const chevron = {
          width: "100%",
          height,
          px: 2.5,
          display: "grid",
          placeItems: "center",
          fontSize,
          fontWeight: here ? 800 : 500,
          whiteSpace: "nowrap",
          color: reached ? "#fff" : LATER.fg,
          bgcolor: reached ? s.color : LATER.bg,
          clipPath: i === 0 ? FIRST_ARROW : NEXT_ARROW,
        };
        return (
          <Box component="li" key={s.value} sx={{ flex: 1, minWidth: 0, ml: i ? "-8px" : 0 }} aria-current={here ? "step" : undefined}>
            <ButtonBase
              disabled={disabled || here}
              onClick={() => onPick(s.value)}
              title={here ? `${s.label} (current stage)` : `Move to ${s.label}`}
              sx={{ ...chevron, "&:hover": { filter: "brightness(0.95)" }, "&.Mui-disabled": { color: chevron.color } }}
            >
              {s.label}
            </ButtonBase>
          </Box>
        );
      })}
    </Box>
  );
}
