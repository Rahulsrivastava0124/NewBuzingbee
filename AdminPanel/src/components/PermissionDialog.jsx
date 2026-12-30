import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { ChevronDown, X } from "lucide-react";
import { useFeedback } from "./Feedback";
import { allKeys, keysOf, toggle } from "../utils/permissions";

const ACTIONS = [
  ["create", "Create"],
  ["read", "Read"],
  ["update", "Update"],
  ["delete", "Delete"],
];
// Name and five ticks side by side; on phones the name goes above its ticks
const GRID = { display: "grid", gridTemplateColumns: { xs: "repeat(5, 1fr)", sm: "minmax(0, 1fr) repeat(5, 72px)" }, alignItems: "center" };
const NAME = { gridColumn: { xs: "1 / -1", sm: "auto" }, minWidth: 0 };
const everything = () => true;

function Tick({ label, keys, value, may, onToggle }) {
  const mine = keys.filter(may);
  const on = mine.filter((k) => value.has(k)).length;
  return (
    <Checkbox
      size="small"
      checked={on > 0 && on === mine.length}
      indeterminate={on > 0 && on < mine.length}
      disabled={!mine.length}
      onChange={() => onToggle(mine, on < mine.length)}
      slotProps={{ input: { "aria-label": label } }}
      sx={{ p: 0.75, "&.Mui-checked, &.MuiCheckbox-indeterminate": { color: "text.primary" } }}
    />
  );
}

function Table({ menu, value, may, onToggle }) {
  const [closed, setClosed] = useState([]);
  const cell = { role: "cell", sx: { textAlign: "center" } };
  return (
    <Box role="table" aria-label="Permissions" sx={{ border: 1, borderColor: "divider", borderRadius: 1.5 }}>
      <Box
        role="row"
        sx={{ ...GRID, position: "sticky", top: 0, zIndex: 1, bgcolor: "background.paper", borderBottom: 1, borderColor: "divider", borderRadius: "12px 12px 0 0", px: 1, py: 1.25, fontSize: 14, fontWeight: 600 }}
      >
        <Box role="columnheader" sx={{ pl: 1, display: { xs: "none", sm: "block" } }}>
          Menu
        </Box>
        {[...ACTIONS, ["all", "All"]].map(([key, label]) => (
          <Box key={key} role="columnheader" sx={{ textAlign: "center" }}>
            {label}
          </Box>
        ))}
      </Box>
      {menu.groups.map((g) => {
        const keys = keysOf(g.rows);
        const open = !closed.includes(g.label);
        return (
          <Box key={g.label} role="rowgroup" sx={{ "&:not(:last-child)": { borderBottom: 1, borderColor: "divider" } }}>
            <Box role="row" sx={{ ...GRID, bgcolor: "action.hover", px: 1 }}>
              <ButtonBase
                role="rowheader"
                aria-expanded={open}
                onClick={() => setClosed(open ? [...closed, g.label] : closed.filter((l) => l !== g.label))}
                sx={{ gridColumn: { xs: "1 / span 4", sm: "1 / span 5" }, justifyContent: "flex-start", gap: 1, minHeight: 44, px: 1, borderRadius: 1, fontSize: 15, fontWeight: 600 }}
              >
                <Box component={ChevronDown} size={18} sx={{ transition: "transform 160ms", transform: open ? "none" : "rotate(-90deg)" }} />
                {g.label}
                <Box component="span" sx={{ fontWeight: 400, color: "text.secondary" }}>
                  ({keys.filter((k) => value.has(k)).length}/{keys.length})
                </Box>
              </ButtonBase>
              <Box {...cell}>
                <Tick label={`Everything in ${g.label}`} keys={keys} value={value} may={may} onToggle={onToggle} />
              </Box>
            </Box>
            {open &&
              g.rows.map((r) => (
                <Box key={r.key} role="row" sx={{ ...GRID, px: 1, py: { xs: 1, sm: 0.5 }, borderTop: 1, borderColor: "divider" }}>
                  <Box role="rowheader" sx={{ ...NAME, px: 1 }}>
                    <Typography sx={{ fontSize: 15, fontWeight: 500, lineHeight: 1.35 }}>{r.label}</Typography>
                    <Typography color="text.secondary" sx={{ fontSize: 13, lineHeight: 1.35 }}>
                      {r.hint}
                    </Typography>
                  </Box>
                  {ACTIONS.map(([action, label]) => (
                    <Box key={action} {...cell}>
                      {r.actions.includes(action) ? (
                        <Tick label={`${label}: ${r.label}`} keys={[`${r.key}.${action}`]} value={value} may={may} onToggle={onToggle} />
                      ) : (
                        <Box component="span" aria-label="Not possible here" role="img" sx={{ color: "text.disabled" }}>
                          –
                        </Box>
                      )}
                    </Box>
                  ))}
                  <Box {...cell}>
                    <Tick label={`Everything: ${r.label}`} keys={keysOf([r])} value={value} may={may} onToggle={onToggle} />
                  </Box>
                </Box>
              ))}
          </Box>
        );
      })}
    </Box>
  );
}

// What a role, or one person, may do. `role`: { name, portal, permissions }; without a
// `portals` list only the permissions are asked (for one person). `may`: what the person
// using it can give, when that isn't everything.
export default function PermissionDialog({ title, text, role, portals, menu, may = everything, save, extra, onSave, onClose }) {
  const { notify } = useFeedback();
  const [form, setForm] = useState({ name: role.name || "", portal: role.portal || "team" });
  const [value, setValue] = useState(() => new Set(role.permissions));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const total = allKeys(menu);
  const count = total.filter((k) => value.has(k)).length;

  const submit = async (e) => {
    e.preventDefault();
    if (portals && !form.name.trim()) return setError("Name the role");
    setBusy(true);
    try {
      await onSave({ ...form, permissions: [...value] });
      return onClose();
    } catch (err) {
      if (err.data?.fields?.name) setError(err.data.fields.name);
      else notify(err.message, "error");
      return setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onClose={busy ? undefined : onClose}
      maxWidth="md"
      slotProps={{ paper: { component: "form", onSubmit: submit, noValidate: true, sx: { m: { xs: 1, sm: 4 }, width: { xs: "calc(100% - 16px)", sm: "calc(100% - 64px)" }, maxHeight: { xs: "calc(100% - 16px)", sm: "calc(100% - 64px)" } } } }}
    >
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, py: 1.25, pl: { xs: 2, sm: 3 }, pr: { xs: 1, sm: 1.5 }, bgcolor: "text.primary", color: "#fff" }}>
        {title}
        <IconButton onClick={onClose} disabled={busy} aria-label="Close" sx={{ color: "#fff", "&:hover": { bgcolor: "rgba(255, 255, 255, 0.12)" } }}>
          <X />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ px: { xs: 2, sm: 3 } }}>
        <Typography color="text.secondary" sx={{ pt: 2.5, mb: 2.5 }}>
          {text}
        </Typography>
        {portals && (
          <Box sx={{ display: "grid", gridTemplateColumns: { sm: "1fr 1fr" }, gap: 2, mb: 2.5 }}>
            <TextField
              label="Role name"
              required
              autoFocus={!role.name}
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
                setError("");
              }}
              error={Boolean(error)}
              helperText={error}
              slotProps={{ htmlInput: { maxLength: 40 } }}
            />
            <TextField select label="Signs in at" value={form.portal} onChange={(e) => setForm({ ...form, portal: e.target.value })}>
              {portals.map(([key, host]) => (
                <MenuItem key={key} value={key}>
                  {host}
                </MenuItem>
              ))}
            </TextField>
          </Box>
        )}
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", mb: 1 }}>
          <Typography component="h2" sx={{ fontSize: 16, fontWeight: 600 }}>
            Permissions ({count}/{total.length})
          </Typography>
          {count > 0 && (
            <Button size="small" color="error" onClick={() => setValue(new Set())}>
              Clear all
            </Button>
          )}
        </Stack>
        <Table menu={menu} value={value} may={may} onToggle={(keys, on) => setValue(toggle(menu.needs, value, keys, on))} />
      </DialogContent>
      <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 2, borderTop: 1, borderColor: "divider" }}>
        {extra && <Box sx={{ mr: "auto" }}>{extra}</Box>}
        <Button color="inherit" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" disabled={busy || !count}>
          {busy ? "Saving..." : save}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
