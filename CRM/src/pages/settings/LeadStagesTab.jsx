import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import TextField from "../../components/TextField";
import { LoadingState } from "../../components/common";
import { StageIcon } from "../crm/StageFilter";
import { stageColor } from "../crm/pipelineStages";
import { Card, LockedMark, OptionRows, Row, SaveBar, leadCount, useCrmLists } from "./crmShared";

const FIXED = ["new", "won", "lost"];
// Which stage the reports count as each step. "Meeting booked" is also where a call that books a
// meeting moves the lead, and what telecallers see under that name
const STEPS = { "": "Not a report step", qualified: "Counts as qualified", meeting: "Counts as meeting", proposal: "Counts as proposal" };

// CRM settings → Lead stages: the stages in the order of the arrows, in their colours, and why a
// lead is lost. New is always first; Won and Lost close the lead.
export default function LeadStagesTab() {
  const { lists, set, move, moved, locked, counts, save, ...bar } = useCrmLists(["stages", "lostReasons"]);
  if (!lists) return bar.error ? <SaveBar error={bar.error} /> : <LoadingState />;

  const stages = lists.stages;
  const byValue = (v) => stages.find((s) => s.value === v);
  const between = stages.filter((s) => !FIXED.includes(s.value));
  const setBetween = (next) => set("stages", [byValue("new"), ...next, byValue("won"), byValue("lost")]);
  // one stage per step: choosing it here takes it from the stage that had it
  const setStep = (value, milestone) =>
    setBetween(between.map((s) => (s.value === value ? { ...s, milestone } : milestone && s.milestone === milestone ? { ...s, milestone: "" } : s)));
  const used = counts.stages || {};
  const icon = (s) => {
    const color = stageColor(s.value, stages.indexOf(s));
    return (
      <Box component="span" sx={{ display: "flex", "& > span": { width: 32, height: 32, borderRadius: 1, bgcolor: `color-mix(in srgb, ${color} 12%, var(--mix-bg))` } }}>
        <StageIcon stage={{ ...s, color }} />
      </Box>
    );
  };
  const fixed = (value, note) => {
    const s = byValue(value);
    return (
      // the empty place of the dots, so the icons line up
      <Row grip={<Box sx={{ width: 24, ml: -1, flexShrink: 0 }} />} label={s.label} onLabel={(label) => set("stages", stages.map((x) => (x.value === value ? { ...x, label } : x)))} icon={icon(s)} note={`${leadCount(used[value])}. ${note}`}>
        <LockedMark />
      </Row>
    );
  };

  return (
    <Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1.5fr) minmax(0, 1fr)" }, gap: 1.5, alignItems: "start" }}>
        <Card title="Stages" count={stages.length} help="In the order your team works through them">
          {fixed("new", "Every new lead starts here")}
          <OptionRows
            items={between}
            onChange={setBetween}
            add="Add a stage"
            addLast
            fresh={{ milestone: "" }}
            locked={locked.stages}
            counts={used}
            moved={moved.stages}
            onMove={(value, to) => move("stages", value, to)}
            icon={icon}
            note={(s) => s.value === "contacted" && "set by the first call or message"}
            extra={(s) =>
              s.value !== "contacted" && (
                <TextField select value={s.milestone || ""} onChange={(e) => setStep(s.value, e.target.value)} slotProps={{ select: { displayEmpty: true, inputProps: { "aria-label": `${s.label} in reports` } } }} sx={{ "& .MuiSelect-select": { fontSize: 14, color: s.milestone ? "text.primary" : "text.secondary" } }}>
                  {Object.entries(STEPS).map(([v, l]) => (
                    <MenuItem key={v} value={v} dense>
                      {l}
                    </MenuItem>
                  ))}
                </TextField>
              )
            }
          />
          {fixed("won", "Closes the lead")}
          {fixed("lost", "Closes the lead, with a reason")}
        </Card>
        <Card title="Reasons for lost leads" count={lists.lostReasons.length} help="Asked whenever a lead is moved to Lost">
          <OptionRows items={lists.lostReasons} onChange={(items) => set("lostReasons", items)} add="Add a reason" locked={locked.lostReasons} counts={counts.lostReasons || {}} moved={moved.lostReasons} onMove={(value, to) => move("lostReasons", value, to)} />
        </Card>
      </Box>
      <SaveBar {...bar} onSave={save} onReset={bar.reset} />
    </Box>
  );
}
