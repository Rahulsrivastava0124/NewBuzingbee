import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Divider from "@mui/material/Divider";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { DndContext, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, horizontalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { ArrowLeft, ArrowRight, BadgeCheck, CalendarCheck, CircleX, EllipsisVertical, FileText, Flag, Handshake, PhoneCall, Plus, RotateCcw, Trash2, Trophy, UserPlus, UsersRound } from "lucide-react";
import { FIRST_ARROW, LAST_ARROW, NEXT_ARROW, inOrder } from "./pipelineStages";
import { store, stored } from "./stored";
import { useLeadOptions } from "./useLeadOptions";

const ICONS = { "": UsersRound, new: UserPlus, contacted: PhoneCall, negotiation: Handshake, won: Trophy, lost: CircleX };
const MILESTONE_ICONS = { qualified: BadgeCheck, meeting: CalendarCheck, proposal: FileText };
// A stage's icon, in the stage's colour on a small white tile; the company's own stages, which
// could be anything, get a flag
export function StageIcon({ stage }) {
  const Icon = ICONS[stage.value] || MILESTONE_ICONS[stage.milestone] || Flag;
  return (
    <Box component="span" sx={{ flex: "none", width: 24, height: 24, display: "grid", placeItems: "center", borderRadius: 0.75, bgcolor: "#fff", color: stage.color }}>
      <Icon size={15} aria-hidden />
    </Box>
  );
}

const KEY = "crm.stageArrows";
const DEFAULT = { order: [], hidden: [] };

function Arrow({ stage: s, on, first, last, onPick, onMenu }) {
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: s.value || "all", disabled: !s.value });
  return (
    <Box
      ref={setNodeRef}
      role="presentation"
      {...listeners}
      sx={{
        position: "relative",
        zIndex: isDragging ? 1 : 0,
        display: "flex",
        alignItems: "center",
        flex: "1 0 auto",
        height: 38,
        ml: first ? 0 : "-8px",
        // a light wash of the stage's colour, filled with it once chosen
        color: on ? "#fff" : `color-mix(in srgb, ${s.color} 82%, #000)`,
        bgcolor: on ? s.color : `color-mix(in srgb, ${s.color} ${isDragging ? 26 : 12}%, #fff)`,
        clipPath: first ? FIRST_ARROW : last ? LAST_ARROW : NEXT_ARROW,
        userSelect: "none",
        WebkitTouchCallout: "none",
        // sideways only
        transform: transform ? `translateX(${Math.round(transform.x)}px)` : undefined,
        transition: [transition, "background-color 200ms, color 200ms"].filter(Boolean).join(", "),
        "&:hover": { filter: "brightness(0.95)" },
      }}
    >
      <ButtonBase
        role="tab"
        aria-selected={on}
        onClick={() => onPick(s.value)}
        sx={{
          flex: 1,
          height: "100%",
          pl: first ? 1.5 : 2.25,
          gap: 0.625,
          fontSize: 13,
          fontWeight: on ? 700 : 600,
          whiteSpace: "nowrap",
          cursor: isDragging ? "grabbing" : "pointer",
          "&.Mui-focusVisible": { textDecoration: "underline" },
        }}
      >
        <StageIcon stage={s} />
        {s.label}
        <Box component="span" sx={{ fontWeight: 700, opacity: on ? 1 : 0.75 }}>
          {s.n}
        </Box>
      </ButtonBase>
      <ButtonBase
        aria-label={`Change the ${s.label} arrow`}
        aria-haspopup="menu"
        onClick={(e) => onMenu(e.currentTarget)}
        // in the arrow's tip, which is empty anyway: eight arrows fit beside each other
        sx={{ width: 18, height: "100%", flex: "none", opacity: 0.7, "&:hover, &.Mui-focusVisible": { opacity: 1, bgcolor: on ? "rgba(255,255,255,.2)" : "rgba(0,0,0,.1)" } }}
      >
        <EllipsisVertical size={14} aria-hidden />
      </ButtonBase>
    </Box>
  );
}

// Which leads the list shows, as the same arrows a lead's own stages have: every lead, then every
// stage with how many are in it. The chosen one is filled with the stage's colour. Each person
// drags the arrows to their own order and takes away the ones they don't use (its three dots);
// that changes this row only, never the stages or the leads. Pressing the chosen arrow again shows every lead.
export default function StageFilter({ value, onChange, leads }) {
  const { lists, stageOf } = useLeadOptions();
  const [saved, setSaved] = useState(() => stored(KEY, DEFAULT, (v) => Array.isArray(v?.order) && Array.isArray(v?.hidden)));
  const [menu, setMenu] = useState(null); // { el, stage }
  const save = (change) => {
    const next = { ...saved, ...change };
    setSaved(next);
    store(KEY, next);
  };
  const stages = inOrder(lists.stages, saved.order).map((s) => ({ ...s, n: leads.filter((l) => stageOf(l.stage) === s.value).length }));
  const hidden = stages.filter((s) => saved.hidden.includes(s.value));
  // a link from another page can choose a stage that was taken away: it shows while it's chosen
  const shown = stages.filter((s) => !hidden.includes(s) || s.value === value);
  const all = { value: "", label: "Leads", color: "#2b1b17", n: leads.length };
  // "Leads" can go too: the list shows every lead whenever no arrow is chosen
  if (saved.hidden.includes("")) hidden.unshift(all);
  const items = hidden.includes(all) ? shown : [all, ...shown];

  // `values`: the shown stages in their new order; the ones taken away keep their place among them
  const reorder = (from, to) => {
    const values = arrayMove(shown, from, to).map((s) => s.value);
    save({ order: stages.map((s) => (shown.includes(s) ? values.shift() : s.value)) });
  };
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // press and hold on touch, so a swipe still scrolls the row
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
  );

  // where the row is wider than the screen it scrolls: keep the chosen one in view
  const row = useRef(null);
  useEffect(() => {
    const on = row.current.querySelector("[aria-selected=true]")?.parentElement;
    if (on) row.current.scrollLeft = on.offsetLeft - (row.current.clientWidth - on.offsetWidth) / 2;
  }, [value]);

  const at = menu?.stage.value ? shown.findIndex((s) => s.value === menu.stage.value) : -1;
  const act = (fn) => () => {
    setMenu(null);
    fn();
  };
  const item = (Icon, label, fn, props) => (
    <MenuItem dense key={label} onClick={act(fn)} {...props}>
      <ListItemIcon>
        <Icon size={16} />
      </ListItemIcon>
      <ListItemText primary={label} />
    </MenuItem>
  );
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        const [from, to] = [active, over].map((x) => shown.findIndex((s) => s.value === x?.id));
        if (to >= 0 && from !== to) reorder(from, to);
      }}
    >
      <Box ref={row} role="tablist" aria-label="Stages" sx={{ position: "relative", display: "flex", flex: 1, minWidth: 0, overflowX: "auto", scrollbarWidth: "none" }}>
        <SortableContext items={items.map((s) => s.value || "all")} strategy={horizontalListSortingStrategy}>
          {items.map((s, i) => (
            <Arrow
              key={s.value}
              stage={s}
              on={s.value === value}
              first={i === 0}
              last={i === items.length - 1}
              onPick={(v) => onChange(v === value ? "" : v)}
              onMenu={(el) => setMenu({ el, stage: s })}
            />
          ))}
        </SortableContext>
      </Box>
      <Menu anchorEl={menu?.el} open={Boolean(menu)} onClose={() => setMenu(null)}>
        {at >= 0 && [
          item(ArrowLeft, "Move left", () => reorder(at, at - 1), { disabled: at === 0 }),
          item(ArrowRight, "Move right", () => reorder(at, at + 1), { disabled: at === shown.length - 1 }),
        ]}
        {menu &&
          item(
            Trash2,
            "Remove",
            () => {
              save({ hidden: [...saved.hidden, menu.stage.value] });
              if (menu.stage.value === value) onChange("");
            },
            // the last one stays: its menu is the way back
            { disabled: items.length === 1, sx: { color: "error.main", "& .MuiListItemIcon-root": { color: "inherit" } } },
          )}
        {hidden.length > 0 && <Divider />}
        {hidden.map((s) => item(Plus, `Show ${s.label}`, () => save({ hidden: saved.hidden.filter((v) => v !== s.value) })))}
        {(saved.order.length > 0 || hidden.length > 0) && [<Divider key="line" />, item(RotateCcw, "Reset to default", () => save(DEFAULT))]}
      </Menu>
    </DndContext>
  );
}
