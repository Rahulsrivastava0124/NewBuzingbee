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

// WhatsApp logo (lucide has no brand icons); takes the colour of its container
export const WhatsAppIcon = ({ size = 18, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.24-9.43 9.44-9.43 2.52 0 4.89.99 6.67 2.77a9.36 9.36 0 0 1 2.76 6.67c0 5.2-4.24 9.43-9.44 9.43m8.03-17.46A11.3 11.3 0 0 0 12.05.72C5.79.72.7 5.8.7 12.06c0 2 .52 3.95 1.52 5.67L.6 23.3l5.7-1.5a11.3 11.3 0 0 0 5.75 1.47h.01c6.25 0 11.35-5.09 11.35-11.35 0-3.03-1.18-5.88-3.33-8.03" />
  </svg>
);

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
