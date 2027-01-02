import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import LinearProgress from "@mui/material/LinearProgress";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import TextField from "../../components/TextField";
import { SearchField, TableToolbar } from "../../components/common";
import { FormDialog } from "../../components/parts";
import { crmAPI } from "../../services/api";
import { filterSelect } from "../crm/filters";
import { prettyPhone } from "../crm/labels";
import Bubble from "./Bubble";
import { STARTERS, TOPIC } from "./starters";
import { CATEGORY, fill, LANGUAGE, plain, varsIn } from "./words";

const shown = (t) => ({ header: t.header, footer: t.footer, body: fill(t.body, Object.fromEntries(varsIn(t.body).map((v, i) => [v, t.examples[i]]))), buttons: t.buttons });

// One of them, made theirs: a name, and where its buttons go. Meta's words stay as they are
function UseReady({ ready, numbers, onClose, onDone }) {
  const [form, setForm] = useState({ numberId: numbers[0].id, name: ready.name, buttons: ready.buttons.map(({ type, text }) => ({ type, text })) });
  const [fields, setFields] = useState({});
  const put = (change) => {
    setForm((now) => ({ ...now, ...change }));
    setFields({});
  };
  return (
    <FormDialog
      title="Use this template"
      save="Create template"
      busyLabel="Creating..."
      width="sm"
      onClose={onClose}
      onSave={async () => {
        try {
          await crmAPI.createReady({ ...form, ready: ready.name, language: ready.language });
        } catch (e) {
          setFields(e.data?.fields || {});
          throw e;
        }
        await onDone();
      }}
    >
      {numbers.length > 1 && (
        <TextField select label="WhatsApp number" required value={form.numberId} onChange={(e) => put({ numberId: e.target.value })} error={Boolean(fields.numberId)} helperText={fields.numberId}>
          {numbers.map((n) => (
            <MenuItem key={n.id} value={n.id}>{prettyPhone(n.phone)}</MenuItem>
          ))}
        </TextField>
      )}
      <TextField label="Name" required value={form.name} onChange={(e) => put({ name: e.target.value })} error={Boolean(fields.name || fields.ready)} helperText={fields.name || fields.ready || "Only you see it. English letters, like visit_reminder"} />
      {form.buttons.map(
        (b, i) =>
          b.type !== "QUICK_REPLY" && (
            <TextField
              key={i}
              required
              label={b.type === "URL" ? `Website for "${b.text}"` : `Phone number for "${b.text}"`}
              type={b.type === "URL" ? "url" : "tel"}
              placeholder={b.type === "URL" ? "https://" : undefined}
              value={b.url || b.phone || ""}
              onChange={(e) => put({ buttons: form.buttons.with(i, { ...b, [b.type === "URL" ? "url" : "phone"]: e.target.value }) })}
              error={Boolean(fields[`button${i}`])}
              helperText={fields[`button${i}`]}
            />
          ),
      )}
      <Bubble {...shown(ready)} />
    </FormDialog>
  );
}

// Meta keeps its English ones as English (US)
const AT_META = { en: "en_US" };
const MADE_BY = { BUZINGBEE: "BuzingBee", META: "Meta" };
const PAGE = 24;
const OURS = STARTERS.map(({ topic, form }) => ({ id: `${form.name}-${form.language}`, by: "BUZINGBEE", topic, form, ...form }));
const title = (t) => t.name.replace(/_\d+$/, "").replaceAll("_", " ");
// The choices of a filter: only what the list has
const has = (rows, key, label) => Object.fromEntries([...new Set(rows.map((t) => t[key]).filter(Boolean))].map((v) => [v, label[v] || plain(v)]));

// Ready templates to start from: ours, which open in the New template form (onStart), and the ones of Meta's own
// template library, which Meta has checked already
export default function TemplateLibrary({ numbers, languages, onStart, onDone }) {
  const [filters, setFilters] = useState({ category: "", topic: "", by: "", language: "en", search: "" });
  const [most, setMost] = useState(PAGE);
  const [got, setGot] = useState({}); // Meta's: { language, rows } or { language, error }
  const [using, setUsing] = useState(null);
  const { category, topic, by, language, search } = filters;
  const put = (key) => (value) => {
    setFilters((now) => ({ ...now, [key]: value }));
    setMost(PAGE);
  };
  useEffect(() => {
    let on = true;
    crmAPI.readyTemplates(AT_META[language] || language).then((r) => on && setGot({ language, rows: r.templates }), (e) => on && setGot({ language, error: e.message }));
    return () => {
      on = false;
    };
  }, [language]);
  const loading = got.language !== language;
  const rows = [...OURS.filter((t) => t.language === language), ...((!loading && got.rows) || []).map((t) => ({ ...t, by: "META", category: "UTILITY" }))];
  const words = search.trim().toLowerCase();
  const found = rows.filter(
    (t) => (!category || t.category === category) && (!topic || t.topic === topic) && (!by || t.by === by) && (!words || `${title(t)} ${t.header} ${t.body} ${TOPIC[t.topic] || ""}`.toLowerCase().includes(words)),
  );
  return (
    <Paper sx={{ overflow: "hidden" }}>
      <Box sx={{ py: { xs: 1.5, sm: 2 }, px: "10px" }}>
        <TableToolbar>
          {filterSelect("Category", category, put("category"), { MARKETING: CATEGORY.MARKETING, UTILITY: CATEGORY.UTILITY }, 140)}
          {filterSelect("Topic", topic, put("topic"), { ...has(rows, "topic", TOPIC), ...(topic && { [topic]: TOPIC[topic] || plain(topic) }) }, 160)}
          {filterSelect("Made by", by, put("by"), MADE_BY, 140)}
          {filterSelect("Language", language, put("language"), Object.fromEntries(languages.filter((l) => !/^en_/.test(l)).map((l) => [l, LANGUAGE[l] || l])), 140, null)}
          <SearchField value={search} onChange={put("search")} placeholder="Search the library..." />
        </TableToolbar>
      </Box>
      <Divider />
      <Box sx={{ height: 3 }}>{loading && <LinearProgress aria-label="Getting Meta's templates" sx={{ height: 3 }} />}</Box>
      <Box sx={{ p: { xs: 1.5, sm: 2 } }}>
        {!loading && got.error && <Alert severity="warning" sx={{ mb: 2 }}>{`Meta's own templates did not come: ${got.error}`}</Alert>}
        {!found.length && !loading && (
          <Stack sx={{ alignItems: "center", py: 8, textAlign: "center" }}>
            <Typography sx={{ fontWeight: 500 }}>No template found</Typography>
            <Typography color="textSecondary" sx={{ fontSize: 14 }}>{rows.length ? "Try another word or filter." : "There is none in this language yet. Try English or Hindi."}</Typography>
          </Stack>
        )}
        <Box component="ul" sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 290px), 1fr))", gap: 2, m: 0, p: 0, listStyle: "none" }}>
          {found.slice(0, most).map((t) => (
            <Box key={`${t.by}-${t.id}`} component="li" sx={{ display: "flex", flexDirection: "column", height: 360, border: "1px solid", borderColor: "divider", borderRadius: 1.5, overflow: "hidden" }}>
              <Stack direction="row" sx={{ alignItems: "flex-start", justifyContent: "space-between", gap: 1, p: 1.5 }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography noWrap title={title(t)} sx={{ fontSize: 15, fontWeight: 500, "&::first-letter": { textTransform: "uppercase" } }}>{title(t)}</Typography>
                  <Typography noWrap color="textSecondary" sx={{ fontSize: 13 }}>{[CATEGORY[t.category], t.topic && (TOPIC[t.topic] || plain(t.topic))].filter(Boolean).join(", ")}</Typography>
                </Box>
                <Button size="small" variant="outlined" aria-label={`Use ${title(t)}`} onClick={() => (t.form ? onStart(t.form) : setUsing(t))}>Use</Button>
              </Stack>
              {/* every card the same height; a long message scrolls in its own */}
              <Box tabIndex={0} role="group" aria-label={`Message of ${title(t)}`} sx={{ flex: 1, minHeight: 0, overflowY: "auto", bgcolor: "var(--chat)", "& > div": { borderRadius: 0 } }}>
                <Bubble {...shown(t)} />
              </Box>
              <Box sx={{ px: 1.5, py: 1 }}>
                <Chip size="small" color={t.by === "META" ? "success" : "default"} label={t.by === "META" ? "By Meta, usually no wait" : "By BuzingBee, Meta checks it"} />
              </Box>
            </Box>
          ))}
        </Box>
        {found.length > 0 && (
          <Stack direction="row" sx={{ mt: 2, alignItems: "center", justifyContent: "space-between", gap: 2 }}>
            <Typography color="textSecondary" sx={{ fontSize: 14 }}>{`Showing ${Math.min(most, found.length)} of ${found.length} templates`}</Typography>
            {found.length > most && <Button variant="outlined" onClick={() => setMost(most + PAGE)}>Show more</Button>}
          </Stack>
        )}
      </Box>
      {using && <UseReady ready={using} numbers={numbers} onClose={() => setUsing(null)} onDone={onDone} />}
    </Paper>
  );
}
