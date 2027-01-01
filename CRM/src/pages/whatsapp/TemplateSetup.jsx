import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Stack from "@mui/material/Stack";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { CATEGORIES, typeOf } from "./templateKinds";
import { CATEGORY } from "./words";

// Step 1 of a new template: what it is for, and its kind. onReady: see the ready ones
export default function TemplateSetup({ category, kind, categories, onChange, onReady }) {
  const { hint, kinds, ready } = CATEGORIES[category];
  const type = typeOf(category, kind);
  return (
    <Stack spacing={2.5}>
      <Box>
        <ToggleButtonGroup
          exclusive
          value={category}
          onChange={(_, to) => to && onChange({ category: to, kind: CATEGORIES[to].kinds[0].kind })}
          aria-label="Category"
          sx={{ display: "grid", gridAutoFlow: "column", gridAutoColumns: { xs: "auto", sm: "minmax(0, 1fr)" } }}
        >
          {categories.map((c) => {
            const Icon = CATEGORIES[c].icon;
            return (
              <ToggleButton key={c} value={c} sx={{ flexDirection: { xs: "column", sm: "row" }, gap: { xs: 0.25, sm: 1 }, px: 0.5, fontSize: { xs: 13, sm: 14 } }}>
                <Icon size={18} />
                {CATEGORY[c]}
              </ToggleButton>
            );
          })}
        </ToggleButtonGroup>
        <Typography color="textSecondary" sx={{ mt: 1, fontSize: 14 }}>{hint}</Typography>
      </Box>

      <RadioGroup value={kind} onChange={(e) => onChange({ kind: e.target.value })} aria-label="Type" sx={{ gap: 1.25, flexWrap: "nowrap" }}>
        {kinds.map((k) => (
          <Box
            key={k.kind}
            component="label"
            sx={{
              display: "flex",
              alignItems: "flex-start",
              gap: 1,
              p: 1.5,
              borderRadius: 1.5,
              border: "1px solid",
              borderColor: k.kind === kind ? "primary.main" : "divider",
              bgcolor: k.kind === kind ? "rgba(245,166,35,.07)" : "background.paper",
              cursor: k.soon ? "default" : "pointer",
              transition: "border-color .15s, background-color .15s",
              "&:hover": k.soon ? undefined : { borderColor: "primary.main" },
            }}
          >
            <Radio value={k.kind} disabled={Boolean(k.soon)} size="small" sx={{ p: 0.25 }} />
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
                <Typography color={k.soon ? "textSecondary" : "textPrimary"} sx={{ fontSize: 15, fontWeight: 500 }}>{k.label}</Typography>
                {k.soon && <Chip size="small" label="Soon" sx={{ height: 20 }} />}
              </Stack>
              <Typography color="textSecondary" sx={{ fontSize: 13.5 }}>{k.soon ? `${k.hint} ${k.soon}.` : k.hint}</Typography>
            </Box>
          </Box>
        ))}
      </RadioGroup>

      {ready && (
        <Stack direction={{ xs: "column", sm: "row" }} sx={{ alignItems: { sm: "center" }, justifyContent: "space-between", gap: 1.5, p: 2, borderRadius: 1.5, bgcolor: "action.hover" }}>
          <Box>
            <Typography sx={{ fontSize: 15, fontWeight: 500 }}>Start with a ready template</Typography>
            <Typography color="textSecondary" sx={{ fontSize: 13.5 }}>Enquiries, visits, orders, payments and offers, already written.</Typography>
          </Box>
          <Button variant="outlined" onClick={onReady} sx={{ flexShrink: 0, bgcolor: "background.paper" }}>
            Open template library
          </Button>
        </Stack>
      )}

      <Box component="dl" sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "1fr 1fr" }, gap: 2, m: 0 }}>
        {[["Good for", type.goodFor], ["You can change", type.change]].map(([label, text]) => (
          <Box key={label}>
            <Typography component="dt" sx={{ fontSize: 14, fontWeight: 500 }}>{label}</Typography>
            <Typography component="dd" color="textSecondary" sx={{ m: 0, fontSize: 14 }}>{text}</Typography>
          </Box>
        ))}
      </Box>
    </Stack>
  );
}
