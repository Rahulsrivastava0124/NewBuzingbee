import { useState } from "react";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Building2, CalendarClock, CircleCheck, Phone, UserRound } from "lucide-react";
import { fmtDate } from "../../utils/format";
import { TEMPERATURES } from "./labels";
import useDialOnPhone from "./useDialOnPhone";
import { FIRST_ARROW, LAST_ARROW, NEXT_ARROW, inr } from "./pipelineStages";
import { StageIcon } from "./StageFilter";
import LeadMarks from "./LeadMarks";
import { useLeadOptions } from "./useLeadOptions";

const TEMP_TONES = {
  hot: { fg: "#dc2626", bg: "#fee2e2" },
  warm: { fg: "#b45309", bg: "#fef3c7" },
  cold: { fg: "#1d4ed8", bg: "#dbeafe" },
  "not-qualified": { fg: "#4b5563", bg: "#e5e7eb" },
};

const pill = (tone) => ({
  px: 1,
  borderRadius: 0.75,
  fontSize: 11.5,
  fontWeight: 700,
  lineHeight: "20px",
  whiteSpace: "nowrap",
  color: tone.fg,
  bgcolor: tone.bg,
});

const meta = { display: "flex", alignItems: "center", gap: 0.75, color: "text.secondary", fontSize: 12.5, minWidth: 0 };

// Mouse and touch sensors start a drag only on these events; stopping them on the
// Call button keeps a tap on it from picking the card up
const keepFromDrag = {
  onMouseDown: (e) => e.stopPropagation(),
  onTouchStart: (e) => e.stopPropagation(),
  onKeyDown: (e) => e.stopPropagation(),
};

function LeadCard({ lead, overlay }) {
  const { words } = useLeadOptions();
  const dial = useDialOnPhone();
  const temp = TEMP_TONES[lead.temperature];
  const late = lead.nextFollowUpAt && new Date(lead.nextFollowUpAt) < new Date();
  const canCall = Boolean(lead.phone) && !lead.doNotContact;
  return (
    <Box
      sx={{
        p: 1.5,
        bgcolor: "background.paper",
        borderRadius: 1.5,
        border: 1,
        borderColor: "divider",
        boxShadow: overlay ? "0 12px 28px rgba(17,24,39,0.22)" : "0 1px 2px rgba(17,24,39,0.06)",
        transform: overlay ? "rotate(2deg)" : "none",
        display: "grid",
        // minmax(0, …): a long name is cut off with "…" instead of widening the
        // card and pushing the Call button out into the next column
        gridTemplateColumns: "minmax(0, 1fr)",
        overflow: "hidden",
        gap: 0.75,
      }}
    >
      {/* Name and industry, with the temperature (or the won check) on the right */}
      <Stack direction="row" sx={{ alignItems: "flex-start", justifyContent: "space-between", gap: 1 }}>
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" sx={{ alignItems: "center", gap: 0.75 }}>
            <Typography sx={{ fontWeight: 700, fontSize: 14.5, lineHeight: 1.3 }} noWrap title={lead.businessName}>
              {lead.businessName}
            </Typography>
            <LeadMarks lead={lead} size={15} />
          </Stack>
          {lead.industry && (
            <Box sx={meta}>
              <Building2 size={13} />
              <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {lead.industry}
              </Box>
            </Box>
          )}
        </Box>
        {lead.stage === "won" ? (
          <Box aria-label="Won" sx={{ display: "grid", placeItems: "center", flex: "none", width: 24, height: 24, borderRadius: "50%", bgcolor: "#dcfce7", color: "#16a34a" }}>
            <CircleCheck size={15} />
          </Box>
        ) : (
          temp && <Box sx={{ ...pill(temp), flex: "none" }}>{TEMPERATURES[lead.temperature]}</Box>
        )}
      </Stack>

      <Stack direction="row" sx={{ alignItems: "flex-end", justifyContent: "space-between", gap: 1 }}>
        <Box sx={{ display: "grid", gap: 0.25, minWidth: 0 }}>
          <Box sx={meta}>
            <UserRound size={13} style={{ flex: "none" }} />
            <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {lead.owner?.username || "Unassigned"}
            </Box>
          </Box>
          {lead.stage === "won" ? (
            <Box sx={{ ...meta, color: "#15803d", fontWeight: 600 }}>
              <CircleCheck size={13} />
              {words.won}
            </Box>
          ) : (
            lead.nextFollowUpAt && (
              <Box sx={{ ...meta, ...(late && { color: "error.main", fontWeight: 600 }) }}>
                <CalendarClock size={13} />
                Follow-up: {fmtDate(lead.nextFollowUpAt)}
              </Box>
            )
          )}
        </Box>
        {/* a plain button (no tooltip popper): one per card, inside the card */}
        <IconButton
          size="small"
          color="success"
          disabled={!canCall}
          aria-label={`Call ${lead.businessName}`}
          title={canCall ? `Call ${lead.businessName}` : lead.doNotContact ? "Do not contact" : "No phone number"}
          onClick={(e) => dial(lead, e)}
          {...keepFromDrag}
          sx={{ flex: "none", bgcolor: canCall ? "#ecfdf5" : "transparent", "&:hover": { bgcolor: "#d1fae5" } }}
        >
          <Phone size={15} />
        </IconButton>
      </Stack>
    </Box>
  );
}

function SortableCard({ lead, onOpen, fixed, ...card }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: lead._id,
    data: { stage: lead.stage, lead },
    disabled: fixed, // someone who can only look
  });
  return (
    <Box
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      aria-label={fixed ? lead.businessName : `${lead.businessName}, draggable`}
      onClick={() => onOpen(lead)}
      onKeyDown={(e) => {
        // Space picks the card up (the keyboard sensor); Enter opens the lead
        if (e.key === "Enter" && !isDragging) onOpen(lead);
        listeners?.onKeyDown?.(e);
      }}
      sx={{
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.35 : 1,
        cursor: fixed ? "pointer" : "grab",
        borderRadius: 1.5,
        outline: "none",
        "&:focus-visible": { boxShadow: (t) => `0 0 0 2px ${t.palette.primary.main}` },
      }}
    >
      <LeadCard lead={lead} {...card} />
    </Box>
  );
}

function Column({ column, first, last, children }) {
  const { setNodeRef, isOver } = useDroppable({ id: `stage:${column.value}`, data: { stage: column.value } });
  return (
    <Box
      component="section"
      aria-label={`${column.label}, ${column.leads.length} lead${column.leads.length === 1 ? "" : "s"}`}
      sx={{ width: { xs: 262, md: 276 }, flex: "none", display: "flex", flexDirection: "column" }}
    >
      {/* The header is an arrow into the next stage: only its 14px tip goes past the column,
          so its straight edges line up with the column on both sides */}
      <Box
        sx={{
          pl: first ? 1.5 : 3.25,
          pr: 2.5,
          py: 1.25,
          mr: last ? 0 : "-14px",
          clipPath: first ? FIRST_ARROW : last ? LAST_ARROW : NEXT_ARROW,
          bgcolor: column.color,
          color: "#fff",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <StageIcon stage={column} />
          <Typography sx={{ fontWeight: 700, fontSize: 14.5 }} noWrap>
            {column.label} ({column.leads.length})
          </Typography>
        </Box>
        <Typography sx={{ fontWeight: 700, fontSize: 14, opacity: 0.95 }}>{inr(column.total)}</Typography>
      </Box>
      <Box
        ref={setNodeRef}
        sx={{
          flex: 1,
          p: 1,
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr)",
          alignContent: "start",
          gap: 1,
          // the cards scroll inside the column; the header stays put
          minHeight: 0,
          overflowY: "auto",
          // only up/down stays in the column: a sideways swipe over the cards slides the board
          overscrollBehaviorY: "contain",
          borderRadius: "0 0 12px 12px",
          bgcolor: "#f3f4f6",
          outline: isOver ? `2px dashed ${column.color}` : "2px dashed transparent",
          outlineOffset: -4,
          transition: "outline-color 120ms",
        }}
      >
        {children}
        {column.leads.length === 0 && (
          <Typography variant="body2" color="text.disabled" sx={{ textAlign: "center", py: 3 }}>
            Drop a lead here
          </Typography>
        )}
      </Box>
    </Box>
  );
}

// Keyboard: Left/Right jump to the stage column beside this one, Up/Down move
// within the column
const columnKeys = (event, args) => {
  if (event.code !== "ArrowRight" && event.code !== "ArrowLeft") return sortableKeyboardCoordinates(event, args);
  event.preventDefault();
  const { collisionRect, droppableRects, droppableContainers } = args.context;
  if (!collisionRect) return undefined;
  const cols = droppableContainers
    .getEnabled()
    .filter((c) => String(c.id).startsWith("stage:"))
    .map((c) => droppableRects.get(c.id))
    .filter(Boolean)
    .sort((a, b) => a.left - b.left);
  const x = collisionRect.left + collisionRect.width / 2;
  const target = event.code === "ArrowRight" ? cols.find((r) => r.left > x) : cols.findLast((r) => r.right < x);
  // same height: a sideways move lets the sensor scroll the board instead of the card
  return target ? { x: target.left + (target.width - collisionRect.width) / 2, y: collisionRect.top } : undefined;
};

// Mouse: hold a header or an empty part of a column and drag to slide the board
// (touch and trackpads swipe it; dragging a card moves the card)
const slideBoard = (e) => {
  const { target, currentTarget: board, nativeEvent: at } = e;
  if (e.pointerType !== "mouse" || e.button !== 0 || target.closest("button, [role=button]")) return;
  // a press on a scrollbar is the browser's
  if (at.offsetX > target.clientWidth || at.offsetY > target.clientHeight) return;
  e.preventDefault(); // no text selection
  const from = e.clientX + board.scrollLeft;
  const move = (ev) => (board.scrollLeft = from - ev.clientX);
  const stop = new AbortController();
  const { signal } = stop;
  window.addEventListener("pointermove", move, { signal });
  for (const end of ["pointerup", "pointercancel", "blur"]) window.addEventListener(end, () => stop.abort(), { signal });
};

// columns: [{ value, label, color, leads, total }] (Lost is left out by the page); onMove(lead, stage) when a card
// is dropped on another column
export default function PipelineBoard({ columns, onMove, onOpen }) {
  const [active, setActive] = useState(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // press and hold on touch, so a swipe still scrolls the board
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: columnKeys,
      scrollBehavior: "auto",
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );
  const labelOf = (stage) => columns.find((c) => c.value === stage)?.label || stage;
  const name = (e) => e.active.data.current?.lead?.businessName || "Lead";
  const overStage = (over) => over?.data.current?.stage;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      // the board scrolls sideways while a card moves, so keep the columns measured
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragStart={(e) => setActive(e.active.data.current.lead)}
      onDragCancel={() => setActive(null)}
      onDragEnd={({ active: a, over }) => {
        setActive(null);
        const lead = a.data.current?.lead;
        const to = overStage(over);
        if (lead && to && to !== lead.stage) onMove(lead, to);
      }}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            "Press Space to pick up the lead. Use the arrow keys to move it to another stage, then press Space to drop it or Escape to cancel. Press Enter to open the lead.",
        },
        announcements: {
          onDragStart: (e) => `Picked up ${name(e)}.`,
          onDragOver: (e) => (overStage(e.over) ? `${name(e)} is over ${labelOf(overStage(e.over))}.` : `${name(e)} is not over a stage.`),
          onDragEnd: (e) => (overStage(e.over) ? `${name(e)} dropped in ${labelOf(overStage(e.over))}.` : `${name(e)} dropped.`),
          onDragCancel: (e) => `Moving ${name(e)} was cancelled.`,
        },
      }}
    >
      <Box
        onPointerDown={slideBoard}
        // As tall as the page leaves it, however few the leads. contain: sliding past the end
        // doesn't send the browser back a page
        sx={{ flex: "1 1 0", minHeight: 0, display: "flex", gap: 1.5, overflowX: "auto", overscrollBehaviorX: "contain", alignItems: "stretch", cursor: "grab", userSelect: "none" }}
      >
        {columns.map((column, i) => (
          <Column key={column.value} column={column} first={i === 0} last={i === columns.length - 1}>
            <SortableContext id={column.value} items={column.leads.map((l) => l._id)} strategy={verticalListSortingStrategy}>
              {column.leads.map((lead) => (
                <SortableCard
                  fixed={!onMove}
                  key={lead._id}
                  lead={lead}
                  onOpen={onOpen}
                />
              ))}
            </SortableContext>
          </Column>
        ))}
      </Box>
      <DragOverlay dropAnimation={null}>
        {active && <LeadCard lead={active} overlay />}
      </DragOverlay>
    </DndContext>
  );
}
