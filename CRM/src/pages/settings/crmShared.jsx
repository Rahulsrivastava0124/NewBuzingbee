import { useCallback, useEffect, useState } from "react";
import { useBlocker } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Eye, EyeOff, GripVertical, Lock, Plus, Save, Trash2 } from "lucide-react";
import { leadAPI } from "../../services/api";
import { useFeedback } from "../../components/Feedback";
import { setLeadOptions } from "../crm/useLeadOptions";

// What of each list a lead uses, to say "3 leads" and offer to remove only what none has
const USED = {
  sources: (l) => [l.source],
  industries: (l) => [l.industry],
  stages: (l) => [l.stage],
  lostReasons: (l) => [l.lostReason],
  products: (l) => l.services || [],
  fields: (l) => Object.keys(l.custom || {}),
};

// Loads the CRM lists, lets a page edit some of them (`names`), and saves only those.
// counts: { list: { value: how many leads have it } }. Leaving with unsaved changes asks first.
// eslint-disable-next-line react-refresh/only-export-components
export function useCrmLists(names) {
  const { notify, confirm } = useFeedback();
  const [lists, setLists] = useState(null);
  const [saved, setSaved] = useState(null);
  const [locked, setLocked] = useState({});
  const [counts, setCounts] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    leadAPI
      .options()
      .then((res) => {
        const mine = Object.fromEntries(names.map((n) => [n, res.options[n] || []]));
        setLists(mine);
        setSaved(mine);
        setLocked(res.locked || {});
      })
      .catch((e) => setError(e.message || "Could not load the lists"));
    const counted = names.filter((n) => USED[n]);
    if (!counted.length) return;
    leadAPI
      .getAll()
      .then((res) => {
        const c = Object.fromEntries(counted.map((n) => [n, {}]));
        for (const l of res.leads || []) for (const n of counted) for (const v of USED[n](l)) if (v) c[n][v] = (c[n][v] || 0) + 1;
        setCounts(c);
      })
      .catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const set = useCallback((name, items) => {
    setError("");
    setLists((l) => ({ ...l, [name]: items }));
  }, []);

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await leadAPI.saveOptions(lists);
      const mine = Object.fromEntries(names.map((n) => [n, res.options[n]]));
      setLists(mine);
      setSaved(mine);
      setLeadOptions(res.options);
      notify("Saved", "success");
    } catch (e) {
      setError(e.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };
  const dirty = JSON.stringify(lists) !== JSON.stringify(saved);
  const reset = () => {
    setError("");
    setLists(saved);
  };

  // another page of the CRM, or the browser's back button
  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    confirm({ title: "Leave without saving?", message: "The changes on this page will be lost.", confirmLabel: "Leave" }).then((yes) => (yes ? blocker.proceed() : blocker.reset()));
  }, [blocker, confirm]);
  // a reload, or closing the tab
  useEffect(() => {
    if (!dirty) return;
    const ask = (e) => e.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);

  return { lists, set, locked, counts, save, saving, error, dirty, reset };
}

// Until it is saved: the server gives a new one its own
const newValue = () => `tmp-${crypto.randomUUID()}`;

// eslint-disable-next-line react-refresh/only-export-components
export const leadCount = (n) => (n ? `${n} lead${n === 1 ? "" : "s"}` : "Not used yet");

// A list's card: its name and count, then ruled lines from edge to edge
export function Card({ title, count, help, onToggle, open = true, children }) {
  const head = (
    <Box sx={{ minWidth: 0 }}>
      <Typography component="h2" sx={{ fontSize: 16, fontWeight: 600 }}>
        {title}
        <Box component="span" sx={{ ml: 1, color: "text.secondary", fontWeight: 400, fontSize: 14 }}>
          {count}
        </Box>
      </Typography>
      {help && (
        <Typography variant="body2" color="text.secondary">
          {help}
        </Typography>
      )}
    </Box>
  );
  return (
    <Paper sx={{ overflow: "hidden" }}>
      {onToggle ? (
        <ButtonBase onClick={onToggle} aria-expanded={open} sx={{ width: "100%", px: 2, py: 1.5, justifyContent: "space-between", textAlign: "left", "&.Mui-focusVisible": { bgcolor: "action.hover" } }}>
          {head}
          <Box component="span" sx={{ fontSize: 14, fontWeight: 600, color: "info.main" }}>
            {open ? "Close" : "Show"}
          </Box>
        </ButtonBase>
      ) : (
        <Box sx={{ px: 2, py: 1.5 }}>{head}</Box>
      )}
      {open && children}
    </Paper>
  );
}

const LINE = { alignItems: "center", minHeight: 56, px: 2, py: 0.75, borderTop: 1, borderColor: "divider" };

// One line of a list. With onLabel its name is typed over right there.
// icon: before the name; note: under it; extra: a choice beside it (its own line on a phone); children: the buttons
export function Row({ label, onLabel, icon, note, faded, extra, children, grip, rootProps, sx }) {
  return (
    <Stack direction="row" {...rootProps} sx={{ ...LINE, bgcolor: "background.paper", flexWrap: { xs: "wrap", sm: "nowrap" }, columnGap: 1.25, ...sx }}>
      {grip}
      {icon}
      <Box sx={{ flex: "1 1 0", minWidth: 110, opacity: faded ? 0.55 : 1 }}>
        {onLabel ? (
          <InputBase
            fullWidth
            autoFocus={!label}
            value={label}
            placeholder="Name"
            onChange={(e) => onLabel(e.target.value)}
            inputProps={{ "aria-label": `Name of ${label || "the new one"}`, maxLength: 60 }}
            sx={{ mx: -0.75, px: 0.75, width: "calc(100% + 12px)", borderRadius: 0.75, fontSize: 15, fontWeight: 500, "& input": { py: 0.25, textOverflow: "ellipsis" }, "&:hover": { bgcolor: "action.hover" }, "&.Mui-focused": { bgcolor: "action.hover", boxShadow: "inset 0 -2px var(--mui-palette-primary-main)" } }}
          />
        ) : (
          <Typography sx={{ fontSize: 15, fontWeight: 500 }}>{label}</Typography>
        )}
        {note && (
          <Typography color="text.secondary" sx={{ fontSize: 13, lineHeight: 1.4 }}>
            {note}
          </Typography>
        )}
      </Box>
      {extra && <Box sx={{ minWidth: 0, order: { xs: 3, sm: 0 }, flex: { xs: "1 0 100%", sm: "0 0 200px" }, pb: { xs: 0.5, sm: 0 } }}>{extra}</Box>}
      <Stack direction="row" sx={{ alignItems: "center", flexShrink: 0 }}>
        {children}
      </Stack>
    </Stack>
  );
}

export function RowButton({ title, onClick, disabled, children }) {
  return (
    <Tooltip title={title}>
      <span>
        <IconButton onClick={onClick} disabled={disabled} aria-label={title} sx={{ width: 36, height: 36 }}>
          {children}
        </IconButton>
      </span>
    </Tooltip>
  );
}

function SortableRow({ id, ...props }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <Row
      {...props}
      rootProps={{ ref: setNodeRef }}
      sx={{
        position: "relative",
        zIndex: isDragging ? 1 : 0,
        boxShadow: isDragging ? "0 6px 20px rgba(43, 27, 23, 0.16)" : undefined,
        transform: transform ? `translateY(${Math.round(transform.y)}px)` : undefined, // up and down only
        transition,
      }}
      grip={
        <ButtonBase
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Move ${props.label}`}
          sx={{ width: 24, height: 36, ml: -1, flexShrink: 0, borderRadius: 0.75, color: "text.secondary", cursor: isDragging ? "grabbing" : "grab", touchAction: "none", "&:hover, &.Mui-focusVisible": { bgcolor: "action.hover" } }}
        >
          <GripVertical size={16} />
        </ButtonBase>
      }
    />
  );
}

// Lines dragged into order by their dots, or with space and the arrow keys. row: (item) => what
// its Row shows; fixed: not now (a search hides some of them)
export function SortableRows({ items, onChange, row, fixed }) {
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  if (fixed) return items.map((o) => <Row key={o.value} {...row(o)} />);
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        const at = (id) => items.findIndex((o) => o.value === id);
        if (over && over.id !== active.id) onChange(arrayMove(items, at(active.id), at(over.id)));
      }}
    >
      <SortableContext items={items.map((o) => o.value)} strategy={verticalListSortingStrategy}>
        {items.map((o) => (
          <SortableRow key={o.value} id={o.value} {...row(o)} />
        ))}
      </SortableContext>
    </DndContext>
  );
}

// The lines of one list, named and changed right there, and a box to add one.
//   items, onChange: the list; add: the empty box's text, `fresh`: what a new one starts with
//   locked: values the CRM itself needs; counts: { value: leads } where a used one can't go
//   canHide: may leave the choices while its leads keep it; icon, extra, note: (item) => shown in its line
//   listed: also offer what leads have that isn't in the list
export function OptionRows({ items, onChange, add, fresh, locked = [], counts, canHide, icon, extra, note, listed }) {
  const { notify } = useFeedback();
  const [draft, setDraft] = useState("");
  const update = (value, changes) => onChange(items.map((o) => (o.value === value ? { ...o, ...changes } : o)));
  const has = (label) => items.some((o) => o.label.trim().toLowerCase() === label.toLowerCase());
  const append = (label) => onChange([...items, { value: newValue(), label, ...fresh }]);
  const submit = (e) => {
    e.preventDefault();
    const label = draft.trim();
    if (!label) return;
    if (has(label)) return notify(`"${label}" is already in the list`, "error");
    append(label);
    setDraft("");
  };
  const missing = listed && counts ? Object.keys(counts).filter((v) => !items.some((o) => o.value === v) && !has(v)) : [];
  return (
    <>
      <SortableRows
        items={items}
        onChange={onChange}
        row={(o) => {
          const used = counts?.[o.value] || 0;
          return {
            label: o.label,
            onLabel: (label) => update(o.value, { label }),
            note: [o.archived && "Hidden", counts && leadCount(used), note?.(o)].filter(Boolean).join(", "),
            icon: icon?.(o),
            extra: extra?.(o, (changes) => update(o.value, changes)),
            faded: o.archived,
            children: (
              <>
                {canHide && !locked.includes(o.value) && (
                  <RowButton title={o.archived ? `Show ${o.label} again` : `Hide ${o.label} from the choices`} onClick={() => update(o.value, { archived: !o.archived })}>
                    {o.archived ? <Eye size={17} /> : <EyeOff size={17} />}
                  </RowButton>
                )}
                {locked.includes(o.value) ? (
                  <LockedMark />
                ) : (
                  <RowButton title={used ? `${leadCount(used)} with this: ${canHide ? "hide it instead" : "change them first"}` : `Remove ${o.label}`} disabled={used > 0} onClick={() => onChange(items.filter((x) => x.value !== o.value))}>
                    <Trash2 size={17} />
                  </RowButton>
                )}
              </>
            ),
          };
        }}
      />
      {missing.length > 0 && (
        <Stack direction="row" sx={{ ...LINE, flexWrap: "wrap", gap: 1, py: 1.5 }}>
          <Typography color="text.secondary" sx={{ fontSize: 13 }}>
            On leads, not in this list:
          </Typography>
          {missing.map((v) => (
            <Button key={v} size="small" variant="outlined" startIcon={<Plus size={14} />} onClick={() => append(v)} title={`Add ${v} to the list`}>
              {v} ({counts[v]})
            </Button>
          ))}
        </Stack>
      )}
      <Stack component="form" direction="row" spacing={1} onSubmit={submit} sx={LINE}>
        <TextField placeholder={add} value={draft} onChange={(e) => setDraft(e.target.value)} slotProps={{ htmlInput: { maxLength: 60, "aria-label": add } }} />
        <Button type="submit" variant="outlined" startIcon={<Plus size={16} />} disabled={!draft.trim()} sx={{ height: 40, flexShrink: 0 }}>
          Add
        </Button>
      </Stack>
    </>
  );
}

// Where the bin would be, on one the CRM can't do without
export const LockedMark = () => (
  <Tooltip title="The CRM needs this one: it can be renamed, not removed">
    <Box component="span" tabIndex={0} role="img" aria-label="Can be renamed, not removed" sx={{ width: 36, height: 36, display: "grid", placeItems: "center", color: "text.disabled" }}>
      <Lock size={15} />
    </Box>
  </Tooltip>
);

// Comes up at the bottom of the screen once something changed
export function SaveBar({ dirty, saving, error, onSave, onReset }) {
  if (!dirty) return error ? <Alert severity="error">{error}</Alert> : null;
  return (
    <Paper sx={{ position: "sticky", bottom: 0, zIndex: 2, mt: 1.5, p: 1.25, boxShadow: "0 6px 24px rgba(43, 27, 23, 0.14)" }}>
      {error && (
        <Alert severity="error" sx={{ mb: 1.25 }}>
          {error}
        </Alert>
      )}
      <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "flex-end" }}>
        <Typography sx={{ mr: "auto !important", pl: 0.75, fontSize: 14, fontWeight: 500 }}>Unsaved changes</Typography>
        <Button variant="outlined" onClick={onReset} disabled={saving}>
          Discard
        </Button>
        <Button variant="contained" startIcon={<Save size={16} />} onClick={onSave} disabled={saving}>
          {saving ? "Saving..." : "Save"}
        </Button>
      </Stack>
    </Paper>
  );
}
