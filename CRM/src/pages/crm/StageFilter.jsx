import { useCallback, useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { DndContext, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, horizontalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { ArrowLeft, ArrowRight, BadgeCheck, CalendarCheck, CalendarDays, ChevronLeft, ChevronRight, CircleX, EllipsisVertical, EyeOff, FileText, Flag, Handshake, ListFilter, ListPlus, Pencil, PhoneCall, Plus, RotateCcw, Trash2, Trophy, UserCheck, UserPlus, UsersRound } from "lucide-react";
import { useFeedback } from "../../components/Feedback";
import ArrowDialog from "./ArrowDialog";
import { FIRST_ARROW, LAST_ARROW, NEXT_ARROW, arrowTest } from "./pipelineStages";
import { useLeadOptions } from "./useLeadOptions";
import useWheelSlide from "./useWheelSlide";

const ICONS = { "": UsersRound, new: UserPlus, contacted: PhoneCall, negotiation: Handshake, won: Trophy, lost: CircleX };
const MILESTONE_ICONS = { qualified: BadgeCheck, meeting: CalendarCheck, proposal: FileText };
const OWN_ICONS = { "": ListFilter, assigned: UserCheck, added: CalendarDays, followUp: CalendarDays, contacted: CalendarDays };
// A stage's icon, in the stage's colour on a small white tile; the company's own stages, which
// could be anything, get a flag. big: as tall as two lines of text
export function StageIcon({ stage, big }) {
  const Icon = (stage.own && OWN_ICONS[stage.date]) || ICONS[stage.value] || MILESTONE_ICONS[stage.milestone] || Flag;
  return (
    <Box component="span" sx={{ flex: "none", width: big ? 40 : 24, height: big ? 40 : 24, display: "grid", placeItems: "center", borderRadius: big ? 1 : 0.75, bgcolor: "background.paper", color: stage.color }}>
      <Icon size={big ? 22 : 15} aria-hidden />
    </Box>
  );
}

// At an end of the row that has more stages behind it: they fade out, and a press brings them
function More({ side, onClick }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <Box sx={{ position: "absolute", zIndex: 2, top: 0, bottom: 0, [side]: 0, width: 56, display: "flex", alignItems: "center", justifyContent: side === "left" ? "flex-start" : "flex-end", background: `linear-gradient(to ${side}, transparent, var(--mui-palette-background-paper) 65%)`, pointerEvents: "none" }}>
      {/* the keyboard goes through the stages themselves */}
      <ButtonBase tabIndex={-1} aria-label={side === "left" ? "Stages before" : "More stages"} onClick={onClick} sx={{ width: 32, height: 32, borderRadius: "50%", border: 1, borderColor: "divider", bgcolor: "background.paper", color: "text.primary", pointerEvents: "auto", "&:hover": { bgcolor: "var(--soft)" } }}>
        <Icon size={18} />
      </ButtonBase>
    </Box>
  );
}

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
        height: 40,
        ml: first ? 0 : "-8px",
        // a light wash of the stage's colour, filled with it once chosen
        color: on ? "#fff" : `color-mix(in srgb, ${s.color} 82%, var(--mix-ink))`,
        bgcolor: on ? s.color : `color-mix(in srgb, ${s.color} ${isDragging ? 26 : 12}%, var(--mix-bg))`,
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
          fontWeight: 500,
          whiteSpace: "nowrap",
          cursor: isDragging ? "grabbing" : "pointer",
          "&.Mui-focusVisible": { textDecoration: "underline" },
        }}
      >
        <StageIcon stage={s} />
        {s.label}
        {/* how many, on a white tile like the icon's */}
        <Box component="span" sx={{ minWidth: 20, px: 0.625, borderRadius: 0.75, bgcolor: "background.paper", color: `color-mix(in srgb, ${s.color} 68%, var(--mix-ink))`, fontSize: 12, lineHeight: "20px", textAlign: "center" }}>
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

// The three dots of an arrow, or of a column on the board: move it, take it away, bring back what was taken away.
// menu: { el, stage } or null; shown, hidden: stages in and out of the row; last: only one is left, it stays (its menu is
// the way back); before: runs before others come back; onEdit: opens the dialog for an arrow of their own, {} for a new one; onDelete: takes an arrow of their own away for good, after asking
export function StageMenu({ menu, onClose, arrows, shown, hidden, last, onMove, onRemove, before, onEdit, onDelete, away = "Not in the row" }) {
  const at = menu?.stage.value ? shown.findIndex((s) => s.value === menu.stage.value) : -1;
  const item = (Icon, label, fn, props) => (
    <MenuItem
      dense
      key={label}
      onClick={() => {
        onClose();
        fn();
      }}
      {...props}
    >
      <ListItemIcon>
        <Icon size={16} />
      </ListItemIcon>
      <ListItemText primary={label} />
    </MenuItem>
  );
  return (
    <Menu anchorEl={menu?.el} open={Boolean(menu)} onClose={onClose}>
      {at >= 0 && [
        item(ArrowLeft, "Move left", () => onMove(at, at - 1), { disabled: at === 0 }),
        item(ArrowRight, "Move right", () => onMove(at, at + 1), { disabled: at === shown.length - 1 }),
      ]}
      {menu?.stage.own && item(Pencil, "Edit", () => onEdit(menu.stage))}
      {menu && item(EyeOff, "Hide", () => onRemove(menu.stage.value), { disabled: last })}
      {menu?.stage.own && item(Trash2, "Delete", () => onDelete(menu.stage), { disabled: last, sx: { color: "error.main", "& .MuiListItemIcon-root": { color: "inherit" } } })}
      {hidden.length > 0 && [
        <Divider key="line" />,
        <Typography key="title" role="presentation" sx={{ px: 2, pt: 0.5, pb: 0.25, fontSize: 12.5, fontWeight: 500, color: "text.secondary" }}>
          {away}
        </Typography>,
      ]}
      {/* only what isn't in the row; the menu stays open, to add several */}
      {hidden.map((s) => (
        <MenuItem dense key={`stage ${s.value}`} onClick={() => (before?.(), arrows.add(s.value))} onKeyDown={(e) => s.own && e.key === "Delete" && onDelete(s)}>
          {/* its tile is 24px: in line with the icons above */}
          <ListItemIcon sx={{ ml: "-4px", mr: "4px" }}>
            <StageIcon stage={s} />
          </ListItemIcon>
          <ListItemText primary={s.label} sx={{ mr: 3 }} />
          <Stack component="span" direction="row" sx={{ alignItems: "center", gap: 0.25, fontSize: 13, fontWeight: 500, color: "info.main" }}>
            <Plus size={15} aria-hidden />
            Add
          </Stack>
          {/* as wide on a stage, which can't be deleted here: every Add in one line. By keyboard: the Delete key */}
          {onDelete && (
            <IconButton
              size="small"
              tabIndex={-1}
              aria-label={`Delete ${s.label}`}
              title="Delete"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(s);
              }}
              sx={{ ml: 1, mr: -0.75, color: "error.main", visibility: s.own ? "visible" : "hidden" }}
            >
              <Trash2 size={15} />
            </IconButton>
          )}
        </MenuItem>
      ))}
      {(onEdit || arrows.changed) && <Divider />}
      {onEdit && item(Plus, "Create your own", () => onEdit({}))}
      {arrows.canShowAll && item(ListPlus, "Show all stages", () => (before?.(), arrows.showAll()))}
      {arrows.changed && item(RotateCcw, "Reset to default", arrows.reset)}
    </Menu>
  );
}

// Which leads the list shows, as the same arrows a lead's own stages have: every lead, then every
// stage with how many are in it. The chosen one is filled with the stage's colour. Each person
// drags the arrows to their own order (the board's columns follow it) and takes away the ones they don't use or adds them back (its three dots);
// that changes this row only, never the stages or the leads. They can also make arrows of their own (today's leads...).
// Pressing the chosen arrow again shows every lead, or the first arrow once "Leads" is taken away.
// arrows: useStageArrows()
export default function StageFilter({ value, onChange, leads, arrows }) {
  const { stageOf } = useLeadOptions();
  const { confirm } = useFeedback();
  const [menu, setMenu] = useState(null); // { el, stage }
  const [editing, setEditing] = useState(null); // the arrow in the dialog, {} for a new one
  const stages = arrows.stages.map((s) => ({ ...s, n: leads.filter(arrowTest(s, stageOf)).length }));
  const hidden = stages.filter((s) => arrows.hidden.includes(s.value));
  // a link from another page can choose a stage that was taken away: it shows while it's chosen
  const shown = stages.filter((s) => !hidden.includes(s) || s.value === value);
  const all = { value: "", label: "Leads", color: "var(--all-leads)", n: leads.length };
  // "Leads" can go too; it shows while a link from another page asks for every lead
  if (arrows.hidden.includes("")) hidden.unshift(all);
  const items = hidden.includes(all) && value ? shown : [all, ...shown];

  // without "Leads" the first arrow is open by itself: a new order must not open another one
  const stay = () => arrows.first && value && onChange(value);
  const remove = async (arrow) => {
    if (!(await confirm({ title: `Delete ${arrow.label}?`, message: "Only this arrow goes. Its leads stay as they are.", confirmLabel: "Delete" }))) return;
    setEditing(null);
    arrows.drop(arrow.value);
    if (arrow.value === value) onChange("");
  };
  const reorder = (from, to) => {
    stay();
    arrows.move(shown, from, to);
  };
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // press and hold on touch, so a swipe still scrolls the row
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
  );

  // where the row is wider than the screen it scrolls, by wheel, swipe or the buttons at its ends
  const row = useRef(null);
  const [more, setMore] = useState({ left: false, right: false });
  const look = useCallback(() => {
    const { scrollLeft, clientWidth, scrollWidth } = row.current;
    const now = { left: scrollLeft > 2, right: scrollLeft + clientWidth < scrollWidth - 2 };
    setMore((was) => (was.left === now.left && was.right === now.right ? was : now));
  }, []);
  const slide = (way) => row.current.scrollBy({ left: way * row.current.clientWidth * 0.6, behavior: "smooth" });
  useWheelSlide(row, more.left || more.right);
  // the chosen one in view: once it is chosen, once the counts are in, and when the screen changes its width
  const showChosen = useCallback(() => {
    const on = row.current.querySelector("[aria-selected=true]")?.parentElement;
    if (on) row.current.scrollTo({ left: on.offsetLeft - (row.current.clientWidth - on.offsetWidth) / 2, behavior: "instant" });
    look();
  }, [look]);
  const counted = leads.length > 0;
  useEffect(showChosen, [showChosen, value, counted]);
  useEffect(() => {
    const watch = new ResizeObserver(showChosen);
    watch.observe(row.current);
    return () => watch.disconnect();
  }, [showChosen]);
  // an arrow added, renamed or taken away makes the row longer or shorter, but doesn't move it
  const names = items.map((s) => s.label).join();
  useEffect(look, [look, names]);

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        const [from, to] = [active, over].map((x) => shown.findIndex((s) => s.value === x?.id));
        if (to >= 0 && from !== to) reorder(from, to);
      }}
    >
      <Box sx={{ position: "relative", display: "flex", flex: 1, minWidth: 0 }}>
        <Box ref={row} role="tablist" aria-label="Stages" onScroll={look} sx={{ position: "relative", display: "flex", flex: 1, minWidth: 0, overflowX: "auto", scrollbarWidth: "none" }}>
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
        {more.left && <More side="left" onClick={() => slide(-1)} />}
        {more.right && <More side="right" onClick={() => slide(1)} />}
      </Box>
      <StageMenu
        menu={menu}
        onClose={() => setMenu(null)}
        arrows={arrows}
        shown={shown}
        hidden={hidden}
        last={items.length === 1}
        onMove={reorder}
        onRemove={(v) => {
          arrows.remove(v);
          if (v === value) onChange("");
        }}
        before={stay}
        onEdit={setEditing}
        onDelete={remove}
      />
      {editing && (
        <ArrowDialog
          arrow={editing}
          leads={leads}
          onClose={() => setEditing(null)}
          onSave={(arrow) => {
            setEditing(null);
            arrows.put(arrow);
            onChange(arrow.value);
          }}
          onDelete={() => remove(editing)}
        />
      )}
    </DndContext>
  );
}
