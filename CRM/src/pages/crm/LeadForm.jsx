import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import DialogActions from "@mui/material/DialogActions";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import TextField from "../../components/TextField";
import { leadAPI } from "../../services/api";
import { Modal } from "../../components/Modal";
import { BUDGET_TYPES, YES_WHERE } from "./labels";
import { CustomInput, LeadInput } from "./LeadInputs";
import { toForm, toLead } from "./leadFormData";
import { useLeadOptions } from "./useLeadOptions";
import DateField from "../../components/DateField";
import { byKind } from "./people";

// Same two-column grid as the Add/Edit user dialogs
const FORM_GRID = {
  display: "grid",
  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
  minWidth: { sm: 560 },
  columnGap: 2,
  rowGap: 2.5,
  pt: 1,
};
const FULL = { gridColumn: "1 / -1" };

const options = (labels) =>
  Object.entries(labels).map(([v, l]) => (
    <MenuItem key={v} value={v}>
      {l}
    </MenuItem>
  ));

const Section = ({ children }) => (
  <Typography variant="overline" color="text.secondary" sx={{ ...FULL, mb: -1.5, mt: 1 }}>
    {children}
  </Typography>
);

/**
 * Create (no lead._id) or edit a lead. `lead` may carry prefilled values, e.g. from an enquiry.
 * owners: users to assign; canAssign: managers pick the owner, team members own what they add.
 */
export default function LeadForm({ lead, owners = [], canAssign, onClose, onSaved }) {
  const editing = Boolean(lead?._id);
  const [form, setForm] = useState(() => toForm(lead));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const { sources, lostReasons, lists, words, builtin, shows, byService } = useLeadOptions();
  const fields = lists.fields.filter((f) => !f.archived || form.custom[f.value] !== undefined);
  const setCustom = (key) => (value) => setForm((f) => ({ ...f, custom: { ...f.custom, [key]: value } }));
  // a new lead starts on the first source in the list (Settings → CRM lists). The company's own
  // list comes in after the built-in one, and may not have what was picked from that.
  useEffect(() => {
    if (!form.source || (!editing && !sources[form.source])) setForm((f) => ({ ...f, source: Object.keys(sources)[0] || "" }));
  }, [sources, form.source, editing]);
  const input = (name, props) => <LeadInput name={name} form={form} set={set} {...props} />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.temperature === "not-qualified" && !form.disqualifyReason.trim()) {
      setError("Give a reason for marking the lead not qualified");
      return;
    }
    if (form.stage === "lost" && !form.lostReason) {
      setError(`${words.why} Choose a reason`);
      return;
    }
    const { owner, ...rest } = form;
    const body = { ...toLead(rest, lists.fields), ...(canAssign && owner ? { owner } : {}) };
    setSaving(true);
    try {
      const res = editing ? await leadAPI.update(lead._id, body) : await leadAPI.create(body);
      onSaved(res.lead);
    } catch (err) {
      setError(err.message || "Could not save the lead");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal wide busy={saving} title={editing ? `Edit ${lead.leadId}` : "New lead"} onClose={onClose}>
      <Box component="form" onSubmit={submit}>
        <Box sx={FORM_GRID}>
          {input("businessName", { autoFocus: true })}
          {input("contactPerson")}
          {input("phone")}
          {input("email")}
          {input("source")}
          {input("industry")}
          {input("services", { sx: FULL })}
          {canAssign && (
            <TextField select label="Sales owner" value={form.owner} onChange={set("owner")} sx={FULL} helperText={form.owner ? " " : byService ? "Left empty, it goes by service, or to you" : "Defaults to you"}>
              {byKind(owners, (u) => (
                <MenuItem key={u._id} value={u._id}>
                  {u.username}
                </MenuItem>
              ))}
            </TextField>
          )}

          <Section>Qualification</Section>
          {input("temperature")}
          {input("stage")}
          {form.temperature === "not-qualified" && (
            <TextField label="Why not qualified?" required value={form.disqualifyReason} onChange={set("disqualifyReason")} sx={FULL} />
          )}
          {form.stage === "lost" && (
            <TextField select label={words.reason} required value={form.lostReason} onChange={set("lostReason")} sx={FULL}>
              {options(lostReasons)}
            </TextField>
          )}
          {shows("budget", form.budgetAmount) && (
            <TextField select label={`${builtin("budget").label} type`} value={form.budgetType} onChange={set("budgetType")}>
              {options(BUDGET_TYPES)}
            </TextField>
          )}
          {input("budget")}
          {input("proposalValue")}
          {input("interest")}

          <Section>Follow-up</Section>
          <DateField label="Last contact" value={form.lastContactAt} onChange={set("lastContactAt")} />
          {input("nextFollowUpAt", { helperText: "Leave blank to follow the cadence" })}
          {input("meetingAt")}
          {input("nextAction")}

          {fields.length > 0 && (
            <>
              <Section>More details</Section>
              {fields.map((f) => (
                <CustomInput key={f.value} field={f} value={form.custom[f.value]} onChange={setCustom(f.value)} />
              ))}
            </>
          )}

          <Section>Handover</Section>
          {input("currentMarketing")}
          {input("decisionMaker")}
          {input("mainProblem", { multiline: true, minRows: 2, sx: FULL })}
          <TextField select label="WhatsApp offers" value={form.offers} onChange={set("offers")} sx={FULL} helperText="Only people who said yes get your campaigns">
            {options({ "": "Not asked yet", ...YES_WHERE, ...(form.offers && !YES_WHERE[form.offers] && { [form.offers]: form.offers }) })}
          </TextField>
          <FormControlLabel
            sx={FULL}
            control={<Switch checked={form.doNotContact} onChange={(e) => setForm({ ...form, doNotContact: e.target.checked })} />}
            label="Do not contact (stops follow-ups)"
          />
          {error && (
            <Alert severity="error" sx={FULL}>
              {error}
            </Alert>
          )}
        </Box>
        <DialogActions sx={{ px: 0, pt: 3, pb: 0 }}>
          <Button color="inherit" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? "Saving..." : editing ? "Save changes" : "Create lead"}
          </Button>
        </DialogActions>
      </Box>
    </Modal>
  );
}
