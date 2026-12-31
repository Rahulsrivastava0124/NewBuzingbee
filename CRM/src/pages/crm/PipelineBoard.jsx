import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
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
  closestCenter,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, horizontalListSortingStrategy, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Building2, CalendarClock, CircleCheck, EllipsisVertical, Phone, UserRound } from "lucide-react";
import { fmtDate } from "../../utils/format";
import { TEMPERATURES } from "./labels";
import useDialOnPhone from "./useDialOnPhone";
import { FIRST_ARROW, LAST_ARROW, NEXT_ARROW, inr } from "./pipelineStages";
import { StageIcon, StageMenu } from "./StageFilter";
import LeadMarks from "./LeadMarks";
import { namesOf } from "./people";
import { useLeadOptions } from "./useLeadOptions";
import useStageArrows from "./useStageArrows";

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
  fontWeight: 500,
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
  const { words, shows } = useLeadOptions();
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
            <Typography sx={{ fontWeight: 500, fontSize: 14.5, lineHeight: 1.3 }} noWrap title={lead.businessName}>
              {lead.businessName}
            </Typography>
            <LeadMarks lead={lead} size={15} />
          </Stack>
          {lead.industry && shows("industry", lead.industry) && (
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
              {namesOf(lead) || "Unassigned"}
            </Box>
          </Box>
          {lead.stage === "won" ? (
            <Box sx={{ ...meta, color: "#15803d", fontWeight: 500 }}>
              <CircleCheck size={13} />
              {words.won}
            </Box>
          ) : (
            lead.nextFollowUpAt && lead.stage !== "lost" && (
              <Box sx={{ ...meta, ...(late && { color: "error.main", fontWeight: 500 }) }}>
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

// The header is an arrow into the next stage: only its 14px tip goes past the column, so its
// straight edges line up with the column on both sides. It is also what the column is dragged by.
// onMenu: its three dots, as on the table's arrows
function ColumnHead({ column, first, last, onMenu, ...props }) {
  return (
    <Box
      {...props}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        pl: first ? 1.5 : 3.25,
        pr: last ? 1 : 2.25,
        py: 1.25,
        mr: last ? 0 : "-14px",
        clipPath: first ? FIRST_ARROW : last ? LAST_ARROW : NEXT_ARROW,
        bgcolor: column.color,
        color: "#fff",
        cursor: "grab",
        outline: "none",
        WebkitTouchCallout: "none",
        "&:focus-visible": { textDecoration: "underline" },
      }}
    >
      <StageIcon stage={column} big />
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={{ fontWeight: 500, fontSize: 14.5, lineHeight: "20px" }} noWrap>
          {column.label} ({column.leads.length})
        </Typography>
        <Typography sx={{ fontWeight: 500, fontSize: 14, lineHeight: "20px", opacity: 0.95 }} noWrap>
          {inr(column.total)}
        </Typography>
      </Box>
      {onMenu && (
        <ButtonBase
          {...keepFromDrag}
          onClick={(e) => onMenu(e.currentTarget)}
          aria-label={`Change the ${column.label} column`}
          aria-haspopup="menu"
          sx={{ flex: "none", width: 28, height: 40, ml: -0.5, borderRadius: 1, opacity: 0.85, "&:hover, &.Mui-focusVisible": { opacity: 1, bgcolor: "rgba(255,255,255,.2)" } }}
        >
          <EllipsisVertical size={18} aria-hidden />
        </ButtonBase>
      )}
    </Box>
  );
}

const cardList = {
  flex: 1,
  p: 1,
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  alignContent: "start",
  gap: 1,
  minHeight: 0,
  borderRadius: "0 0 12px 12px",
  bgcolor: "#f3f4f6",
};

function Column({ column, first, last, onMenu, children }) {
  const { setNodeRef: setListRef, isOver } = useDroppable({ id: `stage:${column.value}`, data: { stage: column.value } });
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: `column:${column.value}`,
    data: { stage: column.value, column },
  });
  const count = `${column.leads.length} lead${column.leads.length === 1 ? "" : "s"}`;
  return (
    <Box
      component="section"
      ref={setNodeRef}
      aria-label={`${column.label}, ${count}`}
      sx={{
        width: { xs: 262, md: 276 },
        flex: "none",
        display: "flex",
        flexDirection: "column",
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.35 : 1,
      }}
    >
      <ColumnHead
        column={column}
        first={first}
        last={last}
        onMenu={onMenu}
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={`${column.label}, ${count}, ${inr(column.total)}, draggable`}
      />
      <Box
        ref={setListRef}
        data-cards
        sx={{
          ...cardList,
          // the cards scroll inside the column; the header stays put
          overflowY: "auto",
          // only up/down stays in the column: a sideways swipe over the cards slides the board
          overscrollBehaviorY: "none",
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

const isColumn = (x) => String(x.id).startsWith("column:");
// A column only trades places with columns; a card only lands on cards and in the columns' lists
const collide = (args) => {
  const moving = isColumn(args.active);
  const droppableContainers = args.droppableContainers.filter((c) => isColumn(c) === moving);
  return (moving ? closestCenter : closestCorners)({ ...args, droppableContainers });
};

// Keyboard: Left/Right jump to the stage column beside this one, Up/Down move a card
// within its column
const columnKeys = (event, args) => {
  const moving = isColumn({ id: args.active });
  if (event.code !== "ArrowRight" && event.code !== "ArrowLeft") return moving ? undefined : sortableKeyboardCoordinates(event, args);
  event.preventDefault();
  const { collisionRect, droppableRects, droppableContainers } = args.context;
  if (!collisionRect) return undefined;
  const cols = droppableContainers
    .getEnabled()
    .filter((c) => String(c.id).startsWith(moving ? "column:" : "stage:"))
    .map((c) => droppableRects.get(c.id))
    .filter(Boolean)
    .sort((a, b) => a.left - b.left);
  const x = collisionRect.left + collisionRect.width / 2;
  const target = event.code === "ArrowRight" ? cols.find((r) => r.left > x) : cols.findLast((r) => r.right < x);
  // same height: a sideways move lets the sensor scroll the board instead of the card
  return target ? { x: target.left + (target.width - collisionRect.width) / 2, y: collisionRect.top } : undefined;
};

// Mouse: hold an empty part of a column and drag to slide the board (touch and trackpads
// swipe it; dragging a card or a header moves the card or the column)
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

// Mouse wheel: slides the board left and right. Over a column with more cards than fit it scrolls
// those. A sideways swipe already slides it, Ctrl+wheel is the zoom
const wheelBoard = (e) => {
  const board = e.currentTarget;
  const cards = e.target.closest("[data-cards]");
  if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY) || (cards && cards.scrollHeight > cards.clientHeight + 1)) return;
  e.preventDefault(); // at its end too, or the browser pulls the whole board up or down
  board.scrollLeft += e.deltaY * (e.deltaMode ? 32 : 1); // some browsers count in lines
};

// columns: [{ value, label, color, leads, total }]; onMove(lead, stage) when a card
// is dropped on another column. The columns stand in each person's own order, without the ones
// they took away, see useStageArrows
export default function PipelineBoard({ columns: given, onMove, onOpen }) {
  const [active, setActive] = useState(null); // { lead } or { column }
  const [menu, setMenu] = useState(null); // { el, stage }
  // not onWheel: React's can't stop the page from scrolling along
  const board = useRef(null);
  useEffect(() => {
    const el = board.current;
    el.addEventListener("wheel", wheelBoard, { passive: false });
    return () => el.removeEventListener("wheel", wheelBoard);
  }, []);
  const arrows = useStageArrows(true);
  const all = arrows.stages.flatMap((s) => given.filter((c) => c.value === s.value));
  const hidden = all.filter((c) => arrows.hidden.includes(c.value));
  // never an empty board: the way back is in a column's menu
  const columns = hidden.length < all.length ? all.filter((c) => !hidden.includes(c)) : all;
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
  const name = (e) => (isColumn(e.active) ? labelOf(e.active.data.current?.stage) : e.active.data.current?.lead?.businessName || "Lead");
  const overStage = (over) => over?.data.current?.stage;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collide}
      // the board scrolls sideways while a card moves, so keep the columns measured
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragStart={(e) => setActive(e.active.data.current)}
      onDragCancel={() => setActive(null)}
      onDragEnd={({ active: a, over }) => {
        setActive(null);
        if (isColumn(a)) {
          const [from, to] = [a, over].map((x) => columns.findIndex((c) => c.value === x?.data.current?.stage));
          if (to >= 0 && from !== to) arrows.move(columns, from, to);
          return;
        }
        const lead = a.data.current?.lead;
        const to = overStage(over);
        if (lead && to && to !== lead.stage) onMove(lead, to);
      }}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            "Press Space to pick up the lead or the stage. Use the arrow keys to move it, then press Space to drop it or Escape to cancel. Press Enter to open a lead.",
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
        ref={board}
        onPointerDown={slideBoard}
        // As tall as the page leaves it, however few the leads. none: sliding past the end
        // doesn't send the browser back a page or pull the board out of its place
        sx={{ flex: "1 1 0", minHeight: 0, display: "flex", gap: 1.5, overflowX: "auto", overflowY: "hidden", overscrollBehavior: "none", alignItems: "stretch", cursor: "grab", userSelect: "none" }}
      >
        <SortableContext items={columns.map((c) => `column:${c.value}`)} strategy={horizontalListSortingStrategy}>
          {columns.map((column, i) => (
            <Column key={column.value} column={column} first={i === 0} last={i === columns.length - 1} onMenu={(el) => setMenu({ el, stage: column })}>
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
        </SortableContext>
      </Box>
      <DragOverlay dropAnimation={null}>
        {active?.lead && <LeadCard lead={active.lead} overlay />}
        {active?.column && (
          <Box sx={{ height: "100%", display: "flex", flexDirection: "column", transform: "rotate(1.5deg)", filter: "drop-shadow(0 12px 20px rgba(17,24,39,.22))" }}>
            <ColumnHead column={active.column} first={columns[0].value === active.stage} last={columns.at(-1).value === active.stage} />
            {/* as many cards as fit on a screen */}
            <Box sx={{ ...cardList, overflow: "hidden" }}>
              {active.column.leads.slice(0, 10).map((lead) => (
                // the box keeps a card at its full height
                <Box key={lead._id}>
                  <LeadCard lead={lead} />
                </Box>
              ))}
            </Box>
          </Box>
        )}
      </DragOverlay>
      <StageMenu
        menu={menu}
        onClose={() => setMenu(null)}
        arrows={arrows}
        shown={columns}
        hidden={hidden}
        last={columns.length === 1}
        onMove={(from, to) => arrows.move(columns, from, to)}
        onRemove={arrows.remove}
        away="Not on the board"
      />
    </DndContext>
  );
}
