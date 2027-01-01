import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import MenuItem from "@mui/material/MenuItem";
import TextField from "../../components/TextField";
import { FormDialog } from "../../components/parts";
import { crmAPI } from "../../services/api";
import { prettyPhone } from "../crm/labels";
import Bubble from "./Bubble";
import { fill } from "./words";

// One approved template to one person, its blanks filled in. Without `template` it is chosen here;
// to: { phone, name } when it is known who gets it
export default function SendDialog({ template = null, to, onClose, onDone }) {
  const [t, setT] = useState(template);
  const [choices, setChoices] = useState(null);
  const [failed, setFailed] = useState("");
  const [phone, setPhone] = useState(to?.phone || "");
  const [header, setHeader] = useState({});
  const [body, setBody] = useState({});
  const [error, setError] = useState("");
  useEffect(() => {
    if (!template) crmAPI.templates().then((r) => setChoices(r.templates.filter((x) => x.status === "APPROVED" && !x.cannotSend)), (e) => setFailed(e.message));
  }, [template]);
  const full = t && phone.trim() && t.headerVars.every((v) => header[v]?.trim()) && t.bodyVars.every((v) => body[v]?.trim());
  const blanks = (vars, values, set, where) =>
    vars.map((v) => <TextField key={where + v} label={t.kind === "CODE" ? "The code" : `What goes in {{${v}}}${where && " of the heading"}`} required value={values[v] || ""} onChange={(e) => set({ ...values, [v]: e.target.value })} slotProps={{ htmlInput: { maxLength: t.kind === "CODE" ? 15 : 500 } }} />);
  return (
    <FormDialog
      title={template ? `Send ${template.name}` : to ? `Template to ${to.name}` : "New chat"}
      save="Send"
      busyLabel="Sending..."
      disabled={!full}
      onClose={onClose}
      onSave={async () => {
        try {
          await crmAPI.sendWhatsApp({ templateId: t.id, phone, header, body });
        } catch (e) {
          setError(e.data?.fields?.phone || "");
          throw e;
        }
        await onDone();
      }}
    >
      {failed && <Alert severity="error">{failed}</Alert>}
      {!to && <TextField
        label="Customer's mobile number"
        type="tel"
        autoFocus
        required
        value={phone}
        onChange={(e) => {
          setPhone(e.target.value);
          setError("");
        }}
        error={Boolean(error)}
        helperText={error}
      />}
      {choices?.length === 0 && <Alert severity="info">No approved template yet. Make one on the Templates page first.</Alert>}
      {choices?.length > 0 && (
        <TextField
          select
          label="Template"
          required
          value={t?.id || ""}
          onChange={(e) => {
            setT(choices.find((x) => x.id === e.target.value));
            setHeader({});
            setBody({});
          }}
        >
          {choices.map((x) => (
            <MenuItem key={x.id} value={x.id}>
              {x.main ? x.name : `${x.name} (${prettyPhone(x.phones[0])})`}
            </MenuItem>
          ))}
        </TextField>
      )}
      {t && !t.main && <Alert severity="info">{`This template goes from ${prettyPhone(t.phones[0])}, not your main number.`}</Alert>}
      {t && blanks(t.headerVars, header, setHeader, "heading")}
      {t && blanks(t.bodyVars, body, setBody, "")}
      {t && <Bubble media={t.media} header={fill(t.header, header)} body={fill(t.body, body)} footer={t.footer} buttons={t.buttons} cards={t.cards} />}
      {t?.category === "MARKETING" && <Alert severity="info">Send offers only to people who agreed to get them. If they complain, Meta can stop your number.</Alert>}
    </FormDialog>
  );
}
