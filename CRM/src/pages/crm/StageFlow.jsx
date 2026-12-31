import { useEffect, useRef } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { FIRST_ARROW, NEXT_ARROW } from "./pipelineStages";
import { useLeadOptions } from "./useLeadOptions";

// The edge of an arrow (FIRST_ARROW, NEXT_ARROW) as dots, a pixel inside it so none is cut off.
// It is as wide as the arrow without its 14px tip, which is drawn past the end
const Dots = ({ first, height: h, color }) => (
  <Box
    component="svg"
    aria-hidden
    sx={{ position: "absolute", top: 0, left: 0, width: "calc(100% - 14px)", height: h, overflow: "visible", fill: "none", stroke: color, strokeWidth: 1.6, strokeLinecap: "round", strokeDasharray: "0.1 3.9" }}
  >
    <path d={first ? `M1 1V${h - 1}` : `M2.2 1L15.3 ${h / 2}L2.2 ${h - 1}`} />
    <line x1={first ? 1 : 2.2} x2="100%" y1="1" y2="1" />
    <line x1={first ? 1 : 2.2} x2="100%" y1={h - 1} y2={h - 1} />
    <svg x="100%" overflow="visible">
      <path d={`M-.4 1L12.7 ${h / 2}L-.4 ${h - 1}`} />
    </svg>
  </Box>
);

// The stages as arrows, Lost at the end. The ones the lead has reached are filled with their
// colour, the current one is bold; the others are blank, with a dotted edge in their colour.
// Each arrow is a button that moves the lead to that stage (Lost asks for the reason first).
export default function StageFlow({ current, onPick, disabled, height, fontSize }) {
  const { lists, stageOf, words } = useLeadOptions();
  const stages = [...lists.stages.filter((s) => s.value !== "lost"), ...lists.stages.filter((s) => s.value === "lost")];
  const stage = stageOf(current);
  const at = stages.findIndex((s) => s.value === stage);

  // where the arrows are wider than the screen they scroll: keep the current one in view
  const row = useRef(null);
  useEffect(() => {
    const on = row.current.querySelector("[aria-current]");
    if (on) row.current.scrollLeft = on.offsetLeft - (row.current.clientWidth - on.offsetWidth) / 2;
  }, [stage]);

  return (
    <Box component="ol" ref={row} aria-label="Pipeline stages" sx={{ position: "relative", display: "flex", m: 0, p: 0, listStyle: "none", overflowX: "auto", scrollbarWidth: "none" }}>
      {stages.map((s, i) => {
        const here = i === at;
        // a lost lead went through none of the others for certain
        const reached = here || (i < at && stage !== "lost");
        const color = reached ? "#fff" : `color-mix(in srgb, ${s.color} 82%, #000)`;
        return (
          <Box component="li" key={s.value} sx={{ flex: "1 0 auto", ml: i ? "-8px" : 0 }} aria-current={here ? "step" : undefined}>
            <ButtonBase
              disabled={disabled || here}
              onClick={() => onPick(s.value)}
              title={here ? `${s.label} (current stage)` : s.value === "lost" ? words.lose : `Move to ${s.label}`}
              sx={{
                width: "100%",
                height,
                px: 2.25,
                fontSize,
                fontWeight: here ? 800 : reached ? 500 : 600,
                whiteSpace: "nowrap",
                color,
                bgcolor: reached ? s.color : `color-mix(in srgb, ${s.color} 5%, #fff)`,
                clipPath: i === 0 ? FIRST_ARROW : NEXT_ARROW,
                "&:hover": { filter: "brightness(0.95)" },
                "&.Mui-focusVisible": { textDecoration: "underline" },
                "&.Mui-disabled": { color },
              }}
            >
              {!reached && <Dots first={i === 0} height={height} color={s.color} />}
              {s.label}
            </ButtonBase>
          </Box>
        );
      })}
    </Box>
  );
}
