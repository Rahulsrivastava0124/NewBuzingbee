import { useEffect, useRef } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { FIRST_ARROW, LAST_ARROW, NEXT_ARROW, stageColor } from "./pipelineStages";
import { useLeadOptions } from "./useLeadOptions";

// Which leads the list shows, as the same arrows a lead's own stages have: "All leads", then
// every stage with how many are in it. The chosen one is filled with the stage's colour.
export default function StageFilter({ value, onChange, leads }) {
  const { lists } = useLeadOptions();
  const items = [
    { value: "", label: "All leads", color: "text.primary", n: leads.length },
    ...lists.stages.map((s, i) => ({ ...s, color: stageColor(s.value, i), n: leads.filter((l) => l.stage === s.value).length })),
  ];
  // where the row is wider than the screen it scrolls: keep the chosen one in view
  const row = useRef(null);
  useEffect(() => {
    const on = row.current.querySelector("[aria-selected=true]");
    if (on) row.current.scrollLeft = on.offsetLeft - (row.current.clientWidth - on.offsetWidth) / 2;
  }, [value]);
  return (
    <Box ref={row} role="tablist" aria-label="Stages" sx={{ position: "relative", display: "flex", flex: 1, minWidth: 0, overflowX: "auto", scrollbarWidth: "none" }}>
      {items.map((s, i) => {
        const on = s.value === value;
        return (
          <ButtonBase
            key={s.value}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(s.value)}
            sx={{
              flex: "1 0 auto",
              ml: i ? "-8px" : 0,
              pl: i ? 2.5 : 1.5,
              pr: 2,
              height: 38,
              gap: 0.75,
              fontSize: 13,
              fontWeight: on ? 700 : 500,
              whiteSpace: "nowrap",
              color: on ? "#fff" : "#4b5563",
              bgcolor: on ? s.color : "#e5e7eb",
              clipPath: i === 0 ? FIRST_ARROW : i === items.length - 1 ? LAST_ARROW : NEXT_ARROW,
              transition: "background-color 200ms, color 200ms",
              "&:hover": { filter: "brightness(0.95)" },
              "&.Mui-focusVisible": { textDecoration: "underline" },
            }}
          >
            {s.label}
            <Box
              component="span"
              sx={{ minWidth: 20, px: 0.625, borderRadius: 0.75, fontSize: 12, fontWeight: 700, lineHeight: "20px", color: "text.primary", bgcolor: "#fff" }}
            >
              {s.n}
            </Box>
          </ButtonBase>
        );
      })}
    </Box>
  );
}
