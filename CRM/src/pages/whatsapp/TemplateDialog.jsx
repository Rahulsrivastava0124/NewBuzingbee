import { useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormHelperText from "@mui/material/FormHelperText";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Plus, Trash2 } from "lucide-react";
import { FormDialog } from "../../components/parts";
import { crmAPI } from "../../services/api";
import Bubble from "./Bubble";
import { CATEGORY, fill, LANGUAGE, varsIn } from "./words";

const EMPTY = { name: "", category: "UTILITY", language: "en", header: "", body: "", footer: "", examples: [], buttons: [] };
const HINT = {
  UTILITY: "About something they asked for: an enquiry, order, visit or payment",
  MARKETING: "Offers and news. Send only to people who agreed to get them",
};
const BUTTON = { QUICK_REPLY: "Reply", URL: "Open a website", PHONE_NUMBER: "Call a number" };

// A new template. Meta approves it before it can be sent, so the form asks for what Meta asks.
export default function TemplateDialog({ start, categories, languages, onClose, onDone }) {
  const [form, setForm] = useState({ ...EMPTY, ...start });
  const [fields, setFields] = useState({});
  const box = useRef(null);
  const put = (change) => {
    setForm({ ...form, ...change });
    setFields({});
  };
  const bind = (key) => ({ value: form[key], onChange: (e) => put({ [key]: e.target.value }), error: Boolean(fields[key]), helperText: fields[key] });
  const vars = varsIn(form.body);
  const setButton = (i, change) => put({ buttons: form.buttons.map((b, at) => (at === i ? { ...b, ...change } : b)) });

  // the next blank, where the cursor is
  const addBlank = () => {
    const { selectionStart: from, selectionEnd: to } = box.current;
    const blank = `{{${vars.length + 1}}}`;
    put({ body: form.body.slice(0, from) + blank + form.body.slice(to) });
    requestAnimationFrame(() => {
      box.current?.focus();
      box.current?.setSelectionRange(from + blank.length, from + blank.length);
    });
  };

  return (
    <FormDialog
      title="New template"
      save="Send for approval"
      busyLabel="Sending..."
      width="md"
      onClose={onClose}
      onSave={async () => {
        try {
          await crmAPI.createTemplate({ ...form, examples: form.examples.slice(0, vars.length) });
        } catch (e) {
          setFields(e.data?.fields || {});
          throw e;
        }
        await onDone();
      }}
    >
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) 320px" }, gap: 3 }}>
        <Stack spacing={2.5}>
          <TextField label="Name" required autoFocus {...bind("name")} helperText={fields.name || "Only you see it. English letters, like visit_reminder"} />
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "1fr 1fr" }, gap: 2.5 }}>
            <TextField select label="Type" required {...bind("category")} helperText={fields.category || HINT[form.category]}>
              {categories.map((c) => (
                <MenuItem key={c} value={c}>
                  {CATEGORY[c] || c}
                </MenuItem>
              ))}
            </TextField>
            <TextField select label="Language" required {...bind("language")}>
              {languages.map((l) => (
                <MenuItem key={l} value={l}>
                  {LANGUAGE[l] || l}
                </MenuItem>
              ))}
            </TextField>
          </Box>
          <TextField label="Heading (optional)" {...bind("header")} slotProps={{ htmlInput: { maxLength: 60 } }} />
          <Box>
            <TextField label="Message" required multiline minRows={4} maxRows={10} inputRef={box} {...bind("body")} slotProps={{ htmlInput: { maxLength: 1024 } }} />
            <Stack direction="row" sx={{ mt: 1, alignItems: "center", justifyContent: "space-between", gap: 1.5 }}>
              <Typography color="textSecondary" sx={{ fontSize: 13 }}>
                A blank is filled in when you send, like the customer&apos;s name.
              </Typography>
              <Button size="small" variant="outlined" startIcon={<Plus />} onClick={addBlank} sx={{ flexShrink: 0 }}>
                Add a blank
              </Button>
            </Stack>
          </Box>
          {vars.map((v, i) => (
            <TextField
              key={v}
              label={`Example for {{${v}}}`}
              required
              value={form.examples[i] || ""}
              onChange={(e) => put({ examples: vars.map((_, at) => (at === i ? e.target.value : form.examples[at] || "")) })}
              error={Boolean(fields[`example${i}`])}
              helperText={fields[`example${i}`] || (i === 0 ? "Meta reads these when it checks the template. Don't use a real customer's details" : undefined)}
            />
          ))}
          <TextField label="Small line at the end (optional)" {...bind("footer")} slotProps={{ htmlInput: { maxLength: 60 } }} />
          {form.buttons.map((b, i) => (
            <Box key={i}>
              <Stack direction={{ xs: "column", sm: "row" }} sx={{ gap: 1.5 }}>
                <TextField select label="Button" value={b.type} onChange={(e) => setButton(i, { type: e.target.value })} sx={{ maxWidth: { sm: 170 } }}>
                  {Object.entries(BUTTON).map(([type, label]) => (
                    <MenuItem key={type} value={type}>
                      {label}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField label="It says" required value={b.text} onChange={(e) => setButton(i, { text: e.target.value })} slotProps={{ htmlInput: { maxLength: 40 } }} />
                {b.type === "URL" && <TextField label="Website" type="url" required placeholder="https://" value={b.url || ""} onChange={(e) => setButton(i, { url: e.target.value })} />}
                {b.type === "PHONE_NUMBER" && <TextField label="Phone number" type="tel" required value={b.phone || ""} onChange={(e) => setButton(i, { phone: e.target.value })} />}
                <IconButton color="error" aria-label={`Remove button ${i + 1}`} onClick={() => put({ buttons: form.buttons.filter((_, at) => at !== i) })} sx={{ width: 40, height: 40, flexShrink: 0, alignSelf: { xs: "flex-end", sm: "auto" } }}>
                  <Trash2 size={18} />
                </IconButton>
              </Stack>
              {fields[`button${i}`] && <FormHelperText error>{fields[`button${i}`]}</FormHelperText>}
            </Box>
          ))}
          {fields.buttons && <FormHelperText error>{fields.buttons}</FormHelperText>}
          {form.buttons.length < 3 && (
            <Button variant="outlined" startIcon={<Plus />} onClick={() => put({ buttons: [...form.buttons, { type: "QUICK_REPLY", text: "" }] })} sx={{ alignSelf: "flex-start" }}>
              Add a button
            </Button>
          )}
        </Stack>
        <Bubble header={form.header} body={fill(form.body, Object.fromEntries(vars.map((v, i) => [v, form.examples[i]])))} footer={form.footer} buttons={form.buttons} />
      </Box>
    </FormDialog>
  );
}
