import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import FormHelperText from "@mui/material/FormHelperText";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { FileUp, Plus, Trash2 } from "lucide-react";
import TextField, { Hint } from "../../components/TextField";
import { BUTTON, FILE } from "./templateKinds";

// One part of the form: its name, a short hint, and how much of it is used
export function Part({ title, hint, count, most, action, children }) {
  return (
    <Box component="section">
      <Stack direction="row" sx={{ mb: children ? 1.25 : 0, justifyContent: "space-between", alignItems: action ? "center" : "baseline", gap: 1.5 }}>
        <Box>
          <Typography component="h3" sx={{ fontSize: 15.5, fontWeight: 500 }}>{title}</Typography>
          {hint && <Typography color="textSecondary" sx={{ fontSize: 13.5 }}>{hint}</Typography>}
        </Box>
        {most && <Typography color="textSecondary" sx={{ flexShrink: 0, fontSize: 13 }}>{`${count} of ${most.toLocaleString("en-IN")}`}</Typography>}
        {action}
      </Stack>
      {children}
    </Box>
  );
}

// A photo, video or PDF. value: { file, url, name }
export function FilePick({ type, value, error, hint = "", onChange }) {
  const [wrong, setWrong] = useState("");
  const { accept, mb, what, hint: limit } = FILE[type];
  const choose = (e) => {
    const [file] = e.target.files;
    e.target.value = ""; // the same one can be chosen again
    if (!file) return;
    if (!accept.split(",").includes(file.type) || file.size > mb * 1024 * 1024) return setWrong(`This one can't be used. ${limit}`);
    setWrong("");
    return onChange({ file, url: URL.createObjectURL(file), name: file.name });
  };
  return (
    <Box>
      <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
        <Button component="label" variant="outlined" startIcon={<FileUp />} sx={{ flexShrink: 0 }}>
          {value ? "Change it" : what}
          <input type="file" accept={accept} hidden onChange={choose} />
        </Button>
        <Hint>{[limit, hint].filter(Boolean).join(". ")}</Hint>
        {value && <Typography noWrap sx={{ minWidth: 0, fontSize: 14 }}>{value.name}</Typography>}
      </Stack>
      {(wrong || error) && <FormHelperText error sx={{ mx: 0 }}>{wrong || error}</FormHelperText>}
    </Box>
  );
}

// What one button says and opens. most: Meta's limit for its words
export function ButtonFields({ button: b, error, most = 40, onChange }) {
  const field = (key, props) => <TextField required value={b[key] || ""} onChange={(e) => onChange({ [key]: e.target.value })} error={Boolean(error)} {...props} />;
  return (
    <>
      <Stack direction={{ xs: "column", sm: "row" }} sx={{ gap: 1.5 }}>
        {BUTTON[b.type].card && field("text", { label: "It says", slotProps: { htmlInput: { maxLength: most } } })}
        {b.type === "URL" && field("url", { label: "Website", type: "url", placeholder: "https://" })}
        {b.type === "PHONE_NUMBER" && field("phone", { label: "Phone number", type: "tel" })}
        {b.type === "COPY_CODE" && field("code", { label: "Offer code", placeholder: "NEW10", slotProps: { htmlInput: { maxLength: 20 } } })}
      </Stack>
      {error && <FormHelperText error>{error}</FormHelperText>}
    </>
  );
}

// The cards of a carousel, one open at a time. Meta wants them all built the same, so the kind of file
// and of buttons is chosen once. cards: [{ body, buttons, file }]
const ON_A_CARD = Object.entries(BUTTON).filter(([, b]) => b.card);
export function Cards({ cards, media, at, fields, onAt, onChange, onMedia }) {
  const card = cards[at];
  const set = (change) => onChange(cards.with(at, { ...card, ...change }));
  const types = card.buttons.map((b) => b.type);
  const setType = (i, type) => onChange(cards.map((c) => ({ ...c, buttons: type ? c.buttons.toSpliced(i, 1, { text: "", ...c.buttons[i], type }) : c.buttons.toSpliced(i, 1) })));
  const wrong = (n) => Object.keys(fields).some((key) => key.startsWith(`card${n}.`));
  return (
    <Part title="Cards" hint="The customer swipes through them. All are built the same." count={cards.length} most={10}>
      <Stack spacing={2} sx={{ pt: 0.75 }}>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(3, minmax(0, 1fr))" }, gap: 1.5 }}>
          <TextField select label="On top of each" value={media} onChange={(e) => onMedia(e.target.value)}>
            <MenuItem value="IMAGE">Photo</MenuItem>
            <MenuItem value="VIDEO">Video</MenuItem>
          </TextField>
          {[0, 1].map((i) => (
            <TextField key={i} select label={i ? "Second button" : "First button"} value={types[i] || ""} onChange={(e) => setType(i, e.target.value)} slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}>
              {i === 1 && <MenuItem value="">None</MenuItem>}
              {ON_A_CARD.map(([type, { label }]) => (
                <MenuItem key={type} value={type}>{label}</MenuItem>
              ))}
            </TextField>
          ))}
        </Box>
        {fields.cards && <FormHelperText error>{fields.cards}</FormHelperText>}
        <Box sx={{ borderRadius: 1.5, border: "1px solid", borderColor: "divider", p: { xs: 1.5, sm: 2 } }}>
          <Stack direction="row" sx={{ mb: 2, alignItems: "center", flexWrap: "wrap", gap: 1 }}>
            <ToggleButtonGroup exclusive value={at} onChange={(_, to) => to !== null && onAt(to)} aria-label="Card">
              {cards.map((_, n) => (
                <ToggleButton key={n} value={n} aria-label={`Card ${n + 1}`} sx={{ minWidth: 36, px: 1, ...(wrong(n) && { "&, &.Mui-selected": { color: "error.main" } }) }}>
                  {n + 1}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
            {cards.length < 10 && (
              <Button
                size="small"
                startIcon={<Plus />}
                onClick={() => {
                  onChange([...cards, { body: "", buttons: card.buttons.map(({ type, text }) => ({ type, text })) }]);
                  onAt(cards.length);
                }}
              >
                Add a card
              </Button>
            )}
            {cards.length > 2 && (
              <Tooltip title="Remove this card">
                <IconButton
                  size="small"
                  color="error"
                  aria-label={`Remove card ${at + 1}`}
                  onClick={() => {
                    onAt(Math.max(0, at - 1));
                    onChange(cards.toSpliced(at, 1));
                  }}
                  sx={{ ml: "auto" }}
                >
                  <Trash2 size={16} />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
          <Stack key={at} spacing={2}>
            <FilePick type={media} value={card.file} error={fields[`card${at}.file`]} onChange={(file) => set({ file })} />
            <TextField
              label="Words on the card (optional)"
              multiline
              minRows={2}
              value={card.body}
              onChange={(e) => set({ body: e.target.value })}
              error={Boolean(fields[`card${at}.body`])}
              helperText={fields[`card${at}.body`] || "160 letters at most. Write on every card, or on none"}
              slotProps={{ htmlInput: { maxLength: 160 } }}
            />
            {card.buttons.map((b, i) => (
              <Box key={i}>
                <Typography color="textSecondary" sx={{ mb: 1, fontSize: 14 }}>{BUTTON[b.type].label}</Typography>
                <ButtonFields button={b} most={25} error={fields[`card${at}.button${i}`]} onChange={(change) => set({ buttons: card.buttons.with(i, { ...b, ...change }) })} />
              </Box>
            ))}
          </Stack>
        </Box>
      </Stack>
    </Part>
  );
}
