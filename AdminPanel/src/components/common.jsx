import { useState } from "react";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Eye, EyeOff, Search } from "lucide-react";

// Tinted square that holds an icon: stat cards, empty states.
export function IconTile({ children, color = "primary", size = 44 }) {
  return (
    <Box
      sx={(t) => ({
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: 1,
        display: "grid",
        placeItems: "center",
        color: `${color}.main`,
        bgcolor: `color-mix(in srgb, ${t.vars.palette[color].main} 14%, transparent)`,
      })}
    >
      {children}
    </Box>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={2}
      sx={{
        mb: 3,
        justifyContent: "space-between",
        alignItems: { xs: "flex-start", sm: "center" },
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 24, md: 28 } }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && (
        <Stack
          direction="row"
          sx={{
            flexWrap: "wrap",
            gap: 1.5,
            alignItems: "center",
            flexShrink: 0,
            width: { xs: "100%", sm: "auto" },
            "& > *": { flex: { xs: "1 1 auto", sm: "0 0 auto" } },
          }}
        >
          {actions}
        </Stack>
      )}
    </Stack>
  );
}

export function LoadingState({ text = "Loading..." }) {
  return (
    <Stack
      spacing={2}
      sx={{ alignItems: "center", justifyContent: "center", py: 10 }}
    >
      <CircularProgress color="primary" />
      <Typography color="text.secondary">{text}</Typography>
    </Stack>
  );
}

export function EmptyState({ icon, title, children }) {
  return (
    <Paper sx={{ py: 8, px: 3, textAlign: "center" }}>
      <Stack spacing={1.5} sx={{ alignItems: "center" }}>
        {icon && <IconTile size={64}>{icon}</IconTile>}
        {title && <Typography variant="h6">{title}</Typography>}
        <Typography color="text.secondary" sx={{ maxWidth: 420 }}>
          {children}
        </Typography>
      </Stack>
    </Paper>
  );
}

export function PasswordField({ disabled, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <TextField
      {...props}
      disabled={disabled}
      type={show ? "text" : "password"}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                edge="end"
                size="small"
                aria-label={show ? "Hide password" : "Show password"}
                onClick={() => setShow((s) => !s)}
                disabled={disabled}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

export function StatCard({ label, value, icon, color = "primary", caption, chip }) {
  return (
    <Paper sx={{ p: { xs: 1.75, sm: 2.5 }, height: "100%" }}>
      {/* Count and label on the left, icon on the right (two to a row on phones, so
          the label may wrap and the icon gets smaller) */}
      <Stack direction="row" spacing={{ xs: 1, sm: 2 }} sx={{ justifyContent: "space-between", alignItems: "center" }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography color="text.secondary" sx={{ fontWeight: 600, fontSize: { xs: 13, sm: 14 }, lineHeight: 1.3 }}>
            {label}
          </Typography>
          <Typography variant="h4" sx={{ fontSize: { xs: 22, sm: 28 }, lineHeight: 1.2, overflowWrap: "anywhere" }}>
            {value}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", "& svg": { width: { xs: 17, sm: 22 }, height: { xs: 17, sm: 22 } } }}>
          <IconTile color={color} size={{ xs: 34, sm: 44 }}>
            {icon}
          </IconTile>
        </Box>
      </Stack>
      {(caption || chip) && (
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 1.5, minHeight: 24 }}>
          {caption && (
            <Typography variant="caption" color="text.secondary">
              {caption}
            </Typography>
          )}
          {chip}
        </Stack>
      )}
    </Paper>
  );
}

// Rounded search box used in table toolbars
// Tinted summary card for the top of a list: small caps label, big value, icon top-right
const TONES = {
  blue: { bg: "#eef1f8", fg: "#1e2a4a", icon: "#64748b" },
  green: { bg: "#e9f4ef", fg: "#166534", icon: "#4d8a6a" },
  amber: { bg: "#f9f1e4", fg: "#92400e", icon: "#b7884a" },
  red: { bg: "#fbecec", fg: "#b91c1c", icon: "#c27272" },
};
export function SummaryCard({ label, value, sub, icon, tone = "blue" }) {
  const t = TONES[tone] || TONES.blue;
  return (
    <Box sx={{ p: { xs: 1.75, sm: 2.25 }, borderRadius: 2, bgcolor: t.bg, height: "100%", minWidth: 0 }}>
      <Stack direction="row" spacing={1} sx={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <Typography sx={{ fontSize: 11.5, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "text.secondary" }}>
          {label}
        </Typography>
        <Box sx={{ color: t.icon, display: "flex", "& svg": { width: 20, height: 20 } }}>{icon}</Box>
      </Stack>
      <Typography component="div" sx={{ mt: 0.75, color: t.fg, fontWeight: 600, fontSize: { xs: 20, sm: 24 }, lineHeight: 1.2, overflowWrap: "anywhere" }}>
        {value}
        {sub && (
          <Box component="span" sx={{ ml: 0.75, fontSize: 13, fontWeight: 400, color: "text.secondary" }}>
            {sub}
          </Box>
        )}
      </Typography>
    </Box>
  );
}

export function SearchField({ value, onChange, placeholder = "Search...", sx }) {
  return (
    <TextField
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      sx={{ maxWidth: { sm: 340 }, ...sx }}
      slotProps={{
        input: {
          sx: { borderRadius: 1 },
          startAdornment: (
            <InputAdornment position="start">
              <Search size={18} />
            </InputAdornment>
          ),
        },
        htmlInput: { "aria-label": placeholder },
      }}
    />
  );
}

// Toolbar row above a table: search on the left, filters on the right
export function TableToolbar({ children }) {
  return (
    <Stack
      direction={{ xs: "column", md: "row" }}
      spacing={1.5}
      // search on the left, the filters kept together on the right (not spread out)
      sx={{
        alignItems: { md: "center" },
        flexWrap: "wrap",
        rowGap: 1.5,
        "& > :first-of-type": { mr: { md: "auto !important" } },
      }}
    >
      {children}
    </Stack>
  );
}

// sx for a plain MUI <Table>: on phones each row becomes a small card, one line per
// cell with the column name on the left. Give each <TableCell> data-label="Column";
// data-primary marks the cell shown as the card's title (no label), and a cell with
// an empty data-label (like row actions) is right-aligned without a label.
// Use as sx={stackOnPhone} or, with other styles, sx={[{ minWidth: 720 }, stackOnPhone]}.
// eslint-disable-next-line react-refresh/only-export-components
export const stackOnPhone = (theme) => ({
  [theme.breakpoints.down("sm")]: {
    minWidth: "0 !important",
    "&, & tbody, & tfoot, & tr, & td, & th": { display: "block" },
    "& thead": { display: "none" },
    "& tr": { px: 2, py: 1.25, borderBottom: `1px solid ${theme.palette.divider}` },
    "& tr:last-of-type": { borderBottom: 0 },
    "& td, & th": {
      display: "flex",
      // MUI reverses right-aligned cells; keep the label on the left
      flexDirection: "row !important",
      justifyContent: "space-between",
      alignItems: "baseline",
      gap: 2,
      border: 0,
      px: 0,
      py: 0.375,
      textAlign: "right !important",
      whiteSpace: "normal !important",
      overflowWrap: "anywhere",
      "&::before": {
        content: "attr(data-label)",
        flexShrink: 0,
        color: theme.palette.text.secondary,
        fontFamily: theme.typography.fontFamily,
        fontSize: 13,
        fontWeight: 500,
        textAlign: "left",
      },
    },
    "& td[data-primary]": {
      display: "block",
      textAlign: "left !important",
      fontWeight: 600,
      pb: 0.75,
      "&::before": { content: "none" },
    },
    '& td[data-label=""]': { justifyContent: "flex-end", "&::before": { content: "none" } },
  },
});
