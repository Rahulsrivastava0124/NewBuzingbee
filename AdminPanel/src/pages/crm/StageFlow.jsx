import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { stageColor } from "./pipelineStages";
import { useLeadOptions } from "./useLeadOptions";

const FIRST = "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%)";
const NEXT = "polygon(0 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 0 100%, 14px 50%)";
const LATER = { bg: "#e5e7eb", fg: "#6b7280" };

// The stages from New to Won as chevrons. With `current`, the stages the lead has
// reached are coloured, the current one is bold and the rest are grey (a lost lead
// is all grey); without it every stage has its colour. With `onPick`, each chevron
// is a button that moves the lead to that stage.
export default function StageFlow({ current, onPick, disabled, height = 40, fontSize = 13.5 }) {
  const { lists } = useLeadOptions();
  const stages = lists.stages.map((s, i) => ({ ...s, color: stageColor(s.value, i) })).filter((s) => s.value !== "lost");
  const at = current ? stages.findIndex((s) => s.value === current) : stages.length;
  return (
    <Box component="ol" aria-label="Pipeline stages" sx={{ display: "flex", m: 0, p: 0, listStyle: "none", minWidth: stages.length * 104 }}>
      {stages.map((s, i) => {
        const reached = i <= at;
        const here = current && i === at;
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
          clipPath: i === 0 ? FIRST : NEXT,
        };
        return (
          <Box component="li" key={s.value} sx={{ flex: 1, minWidth: 0, ml: i ? "-8px" : 0 }} aria-current={here ? "step" : undefined}>
            {onPick ? (
              <ButtonBase
                disabled={disabled || here}
                onClick={() => onPick(s.value)}
                title={here ? `${s.label} (current stage)` : `Move to ${s.label}`}
                sx={{ ...chevron, "&:hover": { filter: "brightness(0.95)" }, "&.Mui-disabled": { color: chevron.color } }}
              >
                {s.label}
              </ButtonBase>
            ) : (
              <Box sx={chevron}>{s.label}</Box>
            )}
          </Box>
        );
      })}
    </Box>
  );
}
