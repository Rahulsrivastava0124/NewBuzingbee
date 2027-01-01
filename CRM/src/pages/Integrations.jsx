import { useCallback, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Code, Copy, Pencil, Plus, Trash2, X } from "lucide-react";
import DataTable from "../components/DataTable";
import { useFeedback } from "../components/Feedback";
import { LoadingState, TableToolbar } from "../components/common";
import { crmAPI } from "../services/api";
import { fmtDate } from "../utils/format";
import FormBuilder from "./integrations/FormBuilder";

const NEW = {
  name: "",
  source: "website",
  industry: "",
  title: "Contact us",
  description: "",
  button: "Send",
  thanks: "Thank you. We will call you soon.",
  color: "#f5a623",
  on: true,
  fields: [
    { ref: "name", label: "Name", type: "text", required: true },
    { ref: "phone", label: "Mobile number", type: "phone", required: true },
  ],
};

// the same fields, for a website that draws its own form
const safe = (v) => String(v).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const INPUT = { phone: "tel", email: "email", number: "number", date: "date" };
const plainField = (f) => {
  const attrs = `name="${safe(f.ref)}"${f.required ? " required" : ""}`;
  if (f.type === "long") return `  <textarea ${attrs} placeholder="${safe(f.label)}"></textarea>`;
  if (f.type !== "select") return `  <input ${attrs} type="${INPUT[f.type] || "text"}" placeholder="${safe(f.label)}">`;
  const list = f.options.map((o) => `    <option value="${safe(o.value)}">${safe(o.label)}</option>`).join("\n");
  return `  <select ${attrs}>\n    <option value="">${safe(f.label)}</option>\n${list}\n  </select>`;
};
const plainHtml = ({ url, fields, button }) => [`<form action="${url}" method="post">`, ...fields.map(plainField), `  <button type="submit">${safe(button)}</button>`, "</form>"].join("\n");

// what the text of each kind says
const WORDS = {
  form: { title: "Website forms", hint: "Make a form, put it on your website, and each entry comes into Leads by itself.", add: "New form", count: "forms", one: "Form", emptyTitle: "No forms yet", emptyText: "Make your first form and copy its code to your website." },
  api: { title: "Lead APIs", hint: "Give your software or a partner an address to send leads to. They come into Leads by themselves.", add: "New API", count: "APIs", one: "API", emptyTitle: "No APIs yet", emptyText: "Make one for each place leads come from." },
};
const apiWays = (form) => {
  const body = JSON.stringify(Object.fromEntries(form.fields.map((f) => [f.param, f.options?.[0]?.value ?? (f.ref === "phone" ? "9876543210" : f.label)])), null, 2);
  return [
    ["Address", "Send a POST request here. Keep it private: anyone who has it can add leads.", form.url],
    ["What to send", `JSON or form fields. Needed: ${form.fields.filter((f) => f.required).map((f) => f.param).join(", ")}.`, body],
    ["Try it", "Run this in a terminal. It adds a test lead.", `curl -X POST '${form.url}' -H 'Content-Type: application/json' -d '${body.replace(/'/g, "'\\''")}'`],
  ];
};

function GetCode({ form, onClose }) {
  const { notify } = useFeedback();
  const copy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      notify("Copied", "success");
    } catch {
      notify("Could not copy. Select the text and copy it", "error");
    }
  };
  const ways = form.kind === "api" ? apiWays(form) : [
    ["Put the form inside a page", "Paste this where the form should show.", `<iframe src="${form.url}" title="Contact form" style="width:100%;max-width:450px;height:560px;border:0"></iframe>`],
    ["Share it as a link", "For a button, a bio or a message.", form.url],
    ["Use your own design", "Keep these names, style it as you like.", plainHtml(form)],
  ];
  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        {form.name}
        <IconButton onClick={onClose} aria-label="Close">
          <X size={18} />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2.5}>
          {!form.on && <Alert severity="warning">This is off. Turn it on from Edit to take entries.</Alert>}
          {ways.map(([title, hint, code]) => (
            <Box key={title}>
              <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                <Box>
                  <Typography sx={{ fontWeight: 500 }}>{title}</Typography>
                  <Typography color="text.secondary" sx={{ fontSize: 14 }}>
                    {hint}
                  </Typography>
                </Box>
                <Button variant="outlined" startIcon={<Copy size={16} />} onClick={() => copy(code)} sx={{ flexShrink: 0 }}>
                  Copy
                </Button>
              </Stack>
              <Box component="pre" sx={{ m: 0, mt: 1, p: 1.5, maxHeight: 140, overflow: "auto", borderRadius: 1, bgcolor: "action.hover", fontSize: 12.5, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {code}
              </Box>
            </Box>
          ))}
          {form.kind !== "api" && (
            <Button href={form.url} target="_blank" rel="noopener noreferrer" sx={{ alignSelf: "flex-start" }}>
              Open the form and try it
            </Button>
          )}
        </Stack>
      </DialogContent>
    </Dialog>
  );
}

// Ways for leads to come in by themselves: forms for their website, and APIs
export default function Integrations({ kind }) {
  const words = WORDS[kind];
  const { confirm, notify } = useFeedback();
  const [forms, setForms] = useState(null);
  const [options, setOptions] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [code, setCode] = useState(null);
  const load = useCallback(
    () =>
      crmAPI.forms().then(
        (d) => {
          const { forms: all, ...rest } = d;
          setForms(all.filter((f) => f.kind === kind));
          setOptions(rest);
          setError("");
        },
        (e) => setError(e.message),
      ),
    [kind],
  );
  useEffect(() => {
    load();
  }, [load]);

  const remove = async (f) => {
    if (!(await confirm({ title: `Delete ${f.name}?`, message: "It stops taking entries at once. Leads already received stay. This can't be undone.", confirmLabel: "Delete" }))) return;
    try {
      await crmAPI.deleteForm(f.id);
      await load();
      notify("Deleted", "success");
    } catch (e) {
      notify(e.message, "error");
    }
  };

  if (!forms) return error ? <Alert severity="error">{error}</Alert> : <LoadingState />;
  const columns = [
    { key: "name", label: words.one, mobile: "title", value: (f) => f.name },
    { key: "source", label: "Source", value: (f) => options.sources.find((x) => x.value === f.source)?.label || "Website" },
    { key: "industry", label: "Industry", value: (f) => f.industry, render: (f) => f.industry || "None" },
    { key: "received", label: "Entries", align: "right", value: (f) => f.received },
    { key: "lastAt", label: "Last entry", value: (f) => f.lastAt || "", render: (f) => (f.lastAt ? fmtDate(f.lastAt) : "None yet") },
    { key: "on", label: "Status", value: (f) => (f.on ? 1 : 0), render: (f) => <Chip size="small" color={f.on ? "success" : "default"} label={f.on ? "On" : "Off"} /> },
  ];
  const action = (label, Icon, onClick, color) => (
    <Tooltip title={label}>
      <IconButton size="small" color={color} onClick={onClick} aria-label={label}>
        <Icon size={18} />
      </IconButton>
    </Tooltip>
  );
  return (
    <>
      {error && <Alert severity="error" sx={{ mb: 1.5 }}>{error}</Alert>}
      <DataTable
        rows={forms}
        columns={columns}
        getRowId={(f) => f.id}
        countLabel={words.count}
        toolbar={
          <TableToolbar
            title={words.title}
            hint={words.hint}
            action={
              <Button variant="contained" startIcon={<Plus />} onClick={() => setEditing({ ...NEW, kind, ...(kind === "api" && { title: "" }) })}>
                {words.add}
              </Button>
            }
          />
        }
        empty={{ icon: <Code />, title: words.emptyTitle, text: words.emptyText }}
        actions={(f) => (
          <>
            <Button size="small" variant="outlined" startIcon={<Code size={16} />} onClick={() => setCode(f)}>
              {kind === "api" ? "How to send" : "Get code"}
            </Button>
            {action("Edit", Pencil, () => setEditing(f))}
            {action("Delete", Trash2, () => remove(f), "error")}
          </>
        )}
      />
      {editing && <FormBuilder form={editing} {...options} onClose={() => setEditing(null)} onDone={load} />}
      {code && <GetCode form={code} onClose={() => setCode(null)} />}
    </>
  );
}
