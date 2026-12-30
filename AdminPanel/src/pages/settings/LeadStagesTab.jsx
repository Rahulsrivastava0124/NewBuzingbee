import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import InputBase from "@mui/material/InputBase";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { CircleCheck, CircleX, Flag, Plus, Trash2 } from "lucide-react";
import { LoadingState } from "../../components/common";
import { Card, MoveButtons, SaveBar, leadCount, move, useCrmLists } from "./crmShared";

const FIXED = ["new", "won", "lost"];
// What each weekly target counts
const MILESTONES = { "": "Not tracked", qualified: "Qualified leads", meeting: "Meetings booked", proposal: "Proposals sent" };

// One stage or reason: name you can type over, lead count, extra controls on the right
function Row({ value, label, onLabel, count, tone, children, before }) {
  return (
    <Stack
      direction="row"
      spacing={1}
      useFlexGap
      sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0, px: 1.25, py: 0.5, border: 1, borderColor: tone?.border || "divider", bgcolor: tone?.bg, borderRadius: 1.5 }}
    >
      {before}
      <InputBase
        value={label}
        onChange={(e) => onLabel(e.target.value)}
        inputProps={{ "aria-label": `Name of ${label || value}`, maxLength: 60 }}
        sx={{ flex: "1 1 0", minWidth: 80, fontSize: 15, fontWeight: 500 }}
      />
      {count !== undefined && (
        <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
          {leadCount(count)}
        </Typography>
      )}
      {children && (
        <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", ml: "auto" }}>
          {children}
        </Stack>
      )}
    </Stack>
  );
}

function AddRow({ placeholder, onAdd }) {
  const [draft, setDraft] = useState("");
  const add = () => {
    if (draft.trim()) onAdd(draft.trim());
    setDraft("");
  };
  return (
    <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
      <TextField
        size="small"
        fullWidth
        placeholder={placeholder}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
        slotProps={{ htmlInput: { maxLength: 60, "aria-label": placeholder } }}
      />
      <Button variant="outlined" startIcon={<Plus size={16} />} onClick={add} disabled={!draft.trim()}>
        Add
      </Button>
    </Stack>
  );
}

// Settings → Lead stages: the stage new leads start in, the active pipeline (order,
// names, which stage each weekly target counts), Won/Lost and the lost reasons
export default function LeadStagesTab() {
  const { lists, set, locked, counts, save, saving, error, dirty, reset } = useCrmLists(["stages", "lostReasons"], (l) => [
    l.stage,
    l.lostReason && `reason:${l.lostReason}`,
  ]);
  if (!lists) return error ? <SaveBar error={error} /> : <LoadingState />;

  const stages = lists.stages;
  const byValue = (v) => stages.find((s) => s.value === v);
  const active = stages.filter((s) => !FIXED.includes(s.value));
  const setActive = (next) => set("stages", [byValue("new"), ...next, byValue("won"), byValue("lost")]);
  const rename = (value, label) => set("stages", stages.map((s) => (s.value === value ? { ...s, label } : s)));
  const setMilestone = (value, milestone) =>
    set(
      "stages",
      // a target counts one stage: picking it here clears it elsewhere
      stages.map((s) => (s.value === value ? { ...s, milestone } : milestone && s.milestone === milestone ? { ...s, milestone: "" } : s)),
    );
  const tracked = active.filter((s) => s.milestone).length;
  const reasons = lists.lostReasons;

  return (
    <Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "repeat(3, minmax(0, 1fr))" }, gap: 2, alignItems: "start" }}>
        <Card title="Initial stage" help="New leads start in this stage.">
          <Row value="new" label={byValue("new").label} onLabel={(v) => rename("new", v)} count={counts.new || 0} tone={{ bg: "#fff7ed", border: "#fed7aa" }}>
            <Typography variant="caption" sx={{ px: 0.75, borderRadius: 0.75, bgcolor: "#ffedd5", color: "#9a3412", fontWeight: 600 }}>
              Default
            </Typography>
          </Row>
        </Card>

        <Card
          title="Active stages"
          count={active.length}
          help="The pipeline your team works through, in order. Contacted is set on a lead's first call or message."
        >
          <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", mb: 1 }}>
            <Flag size={14} color="#7c3aed" />
            <Typography variant="caption" sx={{ fontWeight: 600, color: "text.secondary", letterSpacing: 0.4 }}>
              Weekly targets track {tracked} of 3
            </Typography>
          </Stack>
          <Stack spacing={1}>
            {active.map((s, i) => {
              const isLocked = (locked.stages || []).includes(s.value);
              const used = counts[s.value] || 0;
              return (
                <Row
                  key={s.value}
                  value={s.value}
                  label={s.label}
                  onLabel={(v) => rename(s.value, v)}
                  count={used}
                  before={<MoveButtons index={i} count={active.length} label={s.label} onMove={(by) => setActive(move(active, i, by))} />}
                >
                  <TextField
                    select
                    size="small"
                    variant="standard"
                    value={s.milestone || ""}
                    onChange={(e) => setMilestone(s.value, e.target.value)}
                    slotProps={{
                      htmlInput: { "aria-label": `Weekly target counted at ${s.label}` },
                      input: { disableUnderline: true },
                      select: { displayEmpty: true },
                    }}
                    sx={{ flex: "0 0 auto", width: 130, "& .MuiSelect-select": { py: 0.25, fontSize: 12, color: s.milestone ? "#7c3aed" : "text.disabled" } }}
                  >
                    {Object.entries(MILESTONES).map(([v, l]) => (
                      <MenuItem key={v} value={v} dense>
                        {l}
                      </MenuItem>
                    ))}
                  </TextField>
                  <Tooltip title={isLocked ? "Used by the system; can be renamed, not removed" : used ? "Move its leads to another stage first" : "Remove"}>
                    <span>
                      <IconButton
                        size="small"
                        disabled={isLocked || used > 0}
                        onClick={() => setActive(active.filter((x) => x.value !== s.value))}
                        aria-label={`Remove ${s.label}`}
                      >
                        <Trash2 size={15} />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Row>
              );
            })}
          </Stack>
          <AddRow placeholder="Add a stage" onAdd={(label) => !stages.some((s) => s.label.toLowerCase() === label.toLowerCase()) && setActive([...active, { value: `tmp-${Date.now()}`, label, milestone: "" }])} />
        </Card>

        <Card title="Closed stages" help="Won and Lost leave the active pipeline.">
          <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", mb: 0.75, color: "success.main" }}>
            <CircleCheck size={14} />
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              Won
            </Typography>
          </Stack>
          <Row value="won" label={byValue("won").label} onLabel={(v) => rename("won", v)} count={counts.won || 0} tone={{ bg: "#f0fdf4", border: "#bbf7d0" }} />
          <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", mb: 0.75, mt: 2, color: "error.main" }}>
            <CircleX size={14} />
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              Lost
            </Typography>
          </Stack>
          <Row value="lost" label={byValue("lost").label} onLabel={(v) => rename("lost", v)} count={counts.lost || 0} tone={{ bg: "#fef2f2", border: "#fecaca" }} />

          <Box sx={{ mt: 2, p: 1.5, border: 1, borderColor: "divider", borderRadius: 1.5 }}>
            <Typography variant="caption" sx={{ fontWeight: 600, color: "text.secondary", letterSpacing: 0.4 }}>
              Reasons for lost leads ({reasons.length})
            </Typography>
            <Stack spacing={0.75} sx={{ mt: 1 }}>
              {reasons.map((r, i) => {
                const isLocked = (locked.lostReasons || []).includes(r.value);
                const used = counts[`reason:${r.value}`] || 0;
                return (
                  <Row
                    key={r.value || `new-${i}`}
                    value={r.value}
                    label={r.label}
                    onLabel={(v) => set("lostReasons", reasons.map((x, k) => (k === i ? { ...x, label: v } : x)))}
                    before={<MoveButtons index={i} count={reasons.length} label={r.label} onMove={(by) => set("lostReasons", move(reasons, i, by))} />}
                  >
                    <Tooltip title={isLocked ? "Used by the system; can be renamed, not removed" : used ? `Used by ${leadCount(used)}` : "Remove"}>
                      <span>
                        <IconButton
                          size="small"
                          disabled={isLocked || used > 0}
                          onClick={() => set("lostReasons", reasons.filter((_, k) => k !== i))}
                          aria-label={`Remove ${r.label}`}
                        >
                          <Trash2 size={15} />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Row>
                );
              })}
            </Stack>
            <AddRow
              placeholder="Add a reason"
              onAdd={(label) => !reasons.some((r) => r.label.toLowerCase() === label.toLowerCase()) && set("lostReasons", [...reasons, { label }])}
            />
          </Box>
        </Card>
      </Box>
      <SaveBar dirty={dirty} saving={saving} error={error} onSave={save} onReset={reset} />
    </Box>
  );
}
