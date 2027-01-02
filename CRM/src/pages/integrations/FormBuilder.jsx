import { useEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import ListSubheader from "@mui/material/ListSubheader";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import TextField from "../../components/TextField";
import { useFeedback } from "../../components/Feedback";
import { crmAPI } from "../../services/api";
import { splitChoices } from "../../utils/choices";

const FIXED = ["name", "phone"]; // always asked
const OWN = { text: "Short answer", long: "Long answer", select: "Choose from a list", email: "Email", number: "Number", date: "Date" };
// what the server puts where these are left empty (Backend/services/webForms.js)
const EMPTY = { button: "Send", thanks: "Thank you. We will call you soon." };
const isOwn = (ref) => ref.startsWith("q_");
const slug = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
// the name an API sends a question under (the server works out the same)
const paramOf = (f) => (isOwn(f.ref) ? slug(f.label) || f.ref : f.ref.replace("custom.", ""));
const toEdit = (f) => ({ ref: f.ref, label: f.label, required: f.required, type: f.type, choices: (f.options || []).map((o) => o.label).join("\n") });

function Field({ field, error, choicesError, onChange, onRemove }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: field.ref });
  const fixed = FIXED.includes(field.ref);
  return (
    <Box ref={setNodeRef} sx={{ p: 1.25, border: 1, borderColor: "divider", borderRadius: 1.5, bgcolor: "background.paper", position: "relative", zIndex: isDragging ? 1 : 0, transform: CSS.Translate.toString(transform), transition }}>
      <Stack direction="row" sx={{ alignItems: "center", gap: 0.5 }}>
        <IconButton size="small" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={`Move ${field.label || "question"}`} sx={{ cursor: "grab", touchAction: "none" }}>
          <GripVertical size={16} />
        </IconButton>
        <TextField size="small" fullWidth label={fixed ? "Always asked" : isOwn(field.ref) ? OWN[field.type] : "Question"} value={field.label} onChange={(e) => onChange({ label: e.target.value })} error={Boolean(error)} helperText={error} slotProps={{ htmlInput: { maxLength: 60 } }} />
        {/* a lead can't be without a name and a number */}
        {!fixed && (
          <IconButton size="small" color="error" onClick={onRemove} aria-label={`Remove ${field.label || "question"}`}>
            <Trash2 size={16} />
          </IconButton>
        )}
      </Stack>
      {isOwn(field.ref) && field.type === "select" && (
        <Box sx={{ pl: 4.5, pr: 4.5, pt: 1.5 }}>
          <TextField size="small" fullWidth multiline minRows={2} label="Choices" placeholder="Morning, Evening" error={Boolean(choicesError)} helperText={choicesError} slotProps={{ inputLabel: { shrink: true } }} value={field.choices} onChange={(e) => onChange({ choices: e.target.value })} />
        </Box>
      )}
      {!fixed && <FormControlLabel sx={{ ml: 3.5 }} label={<Typography sx={{ fontSize: 14 }}>Must be filled</Typography>} control={<Checkbox size="small" checked={field.required} onChange={(e) => onChange({ required: e.target.checked })} />} />}
    </Box>
  );
}

// what their server would send
function Sample({ values }) {
  const body = Object.fromEntries(values.fields.map((f) => [paramOf(f), f.ref === "phone" ? "9876543210" : f.label || "..."]));
  return (
    <Box sx={{ position: { md: "sticky" }, top: 0, p: 2, border: 1, borderColor: "divider", borderRadius: 1.5, bgcolor: "var(--soft)" }}>
      <Typography sx={{ fontWeight: 500, mb: 1 }}>What to send</Typography>
      <Box component="pre" sx={{ m: 0, fontSize: 12.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
        {JSON.stringify(body, null, 2)}
      </Box>
    </Box>
  );
}

// What the website will show, and it can be filled in to see how it goes. Nothing is sent or saved.
// (the real page is Backend/services/webForms.js)
const INPUT = { phone: "tel", email: "email", number: "number", date: "date" };
const BOX = { display: "block", boxSizing: "border-box", width: "100%", mt: 0.5, px: 1.5, py: 1.25, font: "inherit", fontSize: 14, color: "text.primary", bgcolor: "background.paper", border: "1px solid var(--line-strong)", borderRadius: 1 };

function Preview({ values }) {
  const [typed, setTyped] = useState({});
  const [note, setNote] = useState(""); // what is missing
  const [sent, setSent] = useState(false);
  const send = () => {
    const said = (f) => (typed[f.ref] || "").trim();
    const digits = (typed.phone || "").replace(/\D/g, "").length;
    const missing = values.fields.find((f) => f.required && !said(f));
    const email = values.fields.find((f) => f.type === "email" && said(f) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(said(f)));
    const wrong = missing ? `Please fill "${missing.label || "Question"}"` : digits < 10 || digits > 15 ? "Please write your 10 digit mobile number" : email ? `Please check "${email.label || "Question"}"` : "";
    setNote(wrong);
    setSent(!wrong);
  };
  const again = () => {
    setTyped({});
    setSent(false);
  };
  const control = (f) => {
    const props = {
      value: typed[f.ref] || "",
      onChange: (e) => {
        setTyped({ ...typed, [f.ref]: e.target.value });
        setNote("");
      },
      sx: BOX,
    };
    if (f.type === "long") return <Box component="textarea" rows={3} {...props} />;
    if (f.type === "select")
      return (
        <Box component="select" {...props}>
          <option value="">Choose</option>
          {splitChoices(f.choices).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Box>
      );
    // Enter here must not save the form being built
    return <Box component="input" type={INPUT[f.type] || "text"} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} {...props} />;
  };
  return (
    <Box data-mui-color-scheme="light" sx={{ color: "text.primary", position: { md: "sticky" }, top: 0, p: 2, border: 1, borderColor: "divider", borderRadius: 1.5, bgcolor: "var(--soft)" }}>
      {sent ? (
        <>
          <Typography sx={{ fontSize: 20, fontWeight: 500, mb: 1.5 }}>{values.thanks || EMPTY.thanks}</Typography>
          <Button variant="outlined" onClick={again}>
            Fill again
          </Button>
        </>
      ) : (
        <>
          {values.title && <Typography sx={{ fontSize: 20, fontWeight: 500, mb: 1.5 }}>{values.title}</Typography>}
          {values.description && <Typography color="text.secondary" sx={{ fontSize: 14, mb: 2, whiteSpace: "pre-line" }}>{values.description}</Typography>}
          {note && (
            <Typography role="alert" color="error" sx={{ fontSize: 14, mb: 1.5 }}>
              {note}
            </Typography>
          )}
          {values.fields.map((f) => (
            <Box component="label" key={f.ref} sx={{ display: "block", mb: 1.5, fontSize: 14 }}>
              {f.label || "Question"}
              {f.required && " *"}
              {control(f)}
            </Box>
          ))}
          <ButtonBase onClick={send} sx={{ width: "100%", py: 1.25, borderRadius: 1, bgcolor: values.color, fontWeight: 500, fontSize: 15 }}>
            {values.button || EMPTY.button}
          </ButtonBase>
        </>
      )}
    </Box>
  );
}

// choices: what can be asked ({ ref, label, type }); sources, industries and templates: from the server
export default function FormBuilder({ form, choices, sources, industries, onClose, onDone }) {
  const api = form.kind === "api";
  const { notify } = useFeedback();
  const [values, setValues] = useState(() => ({ ...form, fields: form.fields.map(toEdit) }));
  const [errors, setErrors] = useState({});
  const [adding, setAdding] = useState(null); // where the menu opens
  const [busy, setBusy] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  // only what was changed stops being wrong; the questions count by place, so all of them when they move
  const set = (change, place) => {
    setValues((v) => ({ ...v, ...change }));
    setErrors((now) => Object.fromEntries(Object.entries(now).filter(([key]) => !(place || Object.keys(change)).some((k) => key === k || key.startsWith(`${k}.`)))));
  };
  const put = (key) => (e) => set({ [key]: e.target.value });
  // a save that found something wrong goes to the first of it
  const paper = useRef(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (tries) paper.current?.querySelector("[aria-invalid=true]:not([aria-hidden])")?.focus();
  }, [tries]);
  const source = sources.some((x) => x.value === values.source) ? values.source : "";
  const text = (key, label, max, placeholder) => <TextField label={label} value={values[key]} onChange={put(key)} error={Boolean(errors[key])} helperText={errors[key]} placeholder={placeholder} fullWidth slotProps={{ inputLabel: { shrink: true }, htmlInput: { maxLength: max } }} />;
  const fields = values.fields;
  const left = choices.filter((c) => c.ref.startsWith("custom.") && !fields.some((f) => f.ref === c.ref));
  const add = (field) => {
    set({ fields: [...fields, { required: false, choices: "", ...field }] });
    setAdding(null);
  };
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = { ...values, source, fields: fields.map(({ choices: list, ...f }) => ({ ...f, options: splitChoices(list) })) };
    try {
      await (form.id ? crmAPI.updateForm(form.id, body) : crmAPI.createForm(body));
      await onDone();
      onClose();
    } catch (err) {
      const wrong = err.data?.fields;
      setErrors(wrong || {});
      if (wrong) setTries((n) => n + 1);
      else notify(err.message, "error");
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth="md" fullWidth slotProps={{ paper: { ref: paper, component: "form", onSubmit: save, noValidate: true } }}>
      <DialogTitle>{`${form.id ? "Edit" : "New"} ${api ? "API" : "form"}`}</DialogTitle>
      <DialogContent>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 340px)" }, gap: 3, alignItems: "start", pt: 1 }}>
          <Stack spacing={2.5}>
            {text("name", api ? "API name" : "Form name", 60, api ? "Like Justdial. Only you see it" : "Like Home page. Only you see it")}
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
              <TextField select label="Lead source" value={source} onChange={put("source")} error={Boolean(errors.source)} helperText={errors.source} fullWidth>
                {sources.map((x) => (
                  <MenuItem key={x.value} value={x.value}>
                    {x.label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField select label="Industry" value={values.industry} onChange={put("industry")} fullWidth>
                <MenuItem value="">None</MenuItem>
                {[...new Set([...industries, values.industry].filter(Boolean))].map((x) => (
                  <MenuItem key={x} value={x}>
                    {x}
                  </MenuItem>
                ))}
              </TextField>
            </Box>
            {!api && text("title", "Heading on the form", 80, "Get a free quote")}
            {!api && <TextField label="Line under the heading" value={values.description} onChange={put("description")} fullWidth multiline maxRows={3} slotProps={{ htmlInput: { maxLength: 300 } }} />}
            <Box>
              <Typography sx={{ fontWeight: 500, mb: 1 }}>Questions</Typography>
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={({ active, over }) => {
                  if (!over || active.id === over.id) return;
                  const at = (id) => fields.findIndex((f) => f.ref === id);
                  set({ fields: arrayMove(fields, at(active.id), at(over.id)) });
                }}
              >
                <SortableContext items={fields.map((f) => f.ref)} strategy={verticalListSortingStrategy}>
                  <Stack spacing={1}>
                    {fields.map((f, i) => (
                      <Field
                        key={f.ref}
                        field={f}
                        error={errors[`fields.${i}`]}
                        choicesError={errors[`fields.${i}.choices`]}
                        onChange={(change) => set({ fields: fields.map((x) => (x.ref === f.ref ? { ...x, ...change } : x)) }, [`fields.${i}`])}
                        onRemove={() => set({ fields: fields.filter((x) => x.ref !== f.ref) })}
                      />
                    ))}
                  </Stack>
                </SortableContext>
              </DndContext>
              <Button variant="outlined" startIcon={<Plus size={16} />} onClick={(e) => setAdding(e.currentTarget)} disabled={fields.length >= 20} sx={{ mt: 1 }}>
                Add question
              </Button>
              <Menu anchorEl={adding} open={Boolean(adding)} onClose={() => setAdding(null)}>
                {Object.entries(OWN).map(([type, label]) => (
                  <MenuItem key={type} onClick={() => add({ ref: `q_${Date.now().toString(36).slice(-8)}`, label: "", type })}>
                    {label}
                  </MenuItem>
                ))}
                {left.length > 0 && <ListSubheader>Your lead fields</ListSubheader>}
                {left.map((c) => (
                  <MenuItem key={c.ref} onClick={() => add({ ref: c.ref, label: c.label, type: c.type, choices: (c.options || []).join("\n") })}>
                    {c.label}
                  </MenuItem>
                ))}
              </Menu>
            </Box>
            {!api && text("button", "Button words", 30, EMPTY.button)}
            {!api && text("thanks", "Shown after sending", 200, EMPTY.thanks)}
            {!api && <TextField type="color" label="Button colour" value={values.color} onChange={put("color")} fullWidth />}
            {form.id && <FormControlLabel label="Taking entries" control={<Switch checked={values.on} onChange={(e) => set({ on: e.target.checked })} />} />}
          </Stack>
          {api ? <Sample values={values} /> : <Preview values={values} />}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button color="inherit" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" disabled={busy}>
          {busy ? "Saving..." : "Save"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
