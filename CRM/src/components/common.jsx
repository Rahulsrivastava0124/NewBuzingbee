import { Children } from "react";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { Search } from "lucide-react";
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaXTwitter } from "react-icons/fa6";

// WhatsApp logo (lucide has no brand icons); takes the colour of its container
export const WhatsAppIcon = ({ size = 18, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.24-9.43 9.44-9.43 2.52 0 4.89.99 6.67 2.77a9.36 9.36 0 0 1 2.76 6.67c0 5.2-4.24 9.43-9.44 9.43m8.03-17.46A11.3 11.3 0 0 0 12.05.72C5.79.72.7 5.8.7 12.06c0 2 .52 3.95 1.52 5.67L.6 23.3l5.7-1.5a11.3 11.3 0 0 0 5.75 1.47h.01c6.25 0 11.35-5.09 11.35-11.35 0-3.03-1.18-5.88-3.33-8.03" />
  </svg>
);

export const FacebookIcon = ({ size = 18, ...props }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.09 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.03 1.79-4.7 4.53-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.09 24 18.1 24 12.07" />
  </svg>
);

// Tinted circle that holds an icon: stat cards, empty states.
export function IconTile({ children, color = "primary", size = 44 }) {
  return (
    <Box
      sx={(t) => ({
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: "50%",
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

// What is above a page: whose it is (title: a telecaller, a phone), a line about it, and its buttons.
// A page of the menu has no heading: the menu says where you are.
export function PageHeader({ title, subtitle, actions }) {
  if (!title && !subtitle && !actions) return null;
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      sx={{ mb: 1.5, columnGap: 2, rowGap: 1.5, justifyContent: "space-between", alignItems: { sm: "center" } }}
    >
      <Box sx={{ minWidth: 0, display: title || subtitle ? "block" : "none" }}>
        {title && <Typography component="h2" sx={{ fontWeight: 600, lineHeight: 1.35 }}>{title}</Typography>}
        {subtitle && (
          <Typography component="div" color="text.secondary" sx={{ fontSize: 15 }}>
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
            ml: { sm: "auto" },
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

// BuzingBee's policies, kept once: on its website
// eslint-disable-next-line react-refresh/only-export-components
export const LEGAL = [
  { label: "Privacy policy", href: "https://buzingbee.com/privacy-policy" },
  { label: "Terms and conditions", href: "https://buzingbee.com/terms-and-conditions" },
  { label: "Delete my data", href: "https://buzingbee.com/privacy-policy#your-rights" },
];
// The same pages as on the website (BuzingBee/lib/constants.ts)
const SOCIAL = [
  { label: "Instagram", href: "https://www.instagram.com/buzingbee_/", icon: <FaInstagram size={17} /> },
  { label: "Facebook", href: "https://www.facebook.com/profile.php?id=61562079487441", icon: <FaFacebookF size={17} /> },
  { label: "X", href: "https://x.com/BuzingBee_", icon: <FaXTwitter size={17} /> },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/buzing-bee/", icon: <FaLinkedinIn size={17} /> },
];
export const SocialLinks = ({ sx }) => (
  <Stack direction="row" component="nav" aria-label="BuzingBee on social media" sx={{ gap: 0.5, ...sx }}>
    {SOCIAL.map(({ label, href, icon }) => (
      <IconButton key={href} component="a" href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
        {icon}
      </IconButton>
    ))}
  </Stack>
);
export const LegalLinks = ({ sx }) => (
  <Stack direction="row" component="nav" aria-label="Policies" sx={{ flexWrap: "wrap", columnGap: 2, rowGap: 0.5, ...sx }}>
    {LEGAL.map((l) => (
      <Link key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" underline="hover" color="textSecondary" sx={{ fontSize: 13 }}>
        {l.label}
      </Link>
    ))}
  </Stack>
);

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

// One number that matters. The same card on every page: icon, name, value and a line about it,
// on a soft colour.
const TONES = {
  amber: { bg: "#fff9ea", icon: "#e5a800" },
  violet: { bg: "#f3f1ff", icon: "#7e40fa" },
  blue: { bg: "#eef3ff", icon: "#2563eb" },
  green: { bg: "#eef9f2", icon: "#16a34a" },
  red: { bg: "#fff1f2", icon: "#dc2626" },
};
export function SummaryCard({ label, value, sub, icon, tone = "blue" }) {
  const t = TONES[tone];
  return (
    <Stack
      direction="row"
      sx={{
        alignItems: "center",
        gap: 1.75,
        py: 1.5,
        px: 2,
        // room for the line under the value, so a card without one is as tall
        minHeight: 104,
        minWidth: 0,
        borderRadius: 1.5,
        bgcolor: t.bg,
      }}
    >
      <Box
        sx={{
          width: 48,
          height: 48,
          flexShrink: 0,
          borderRadius: 1,
          // a quarter of a tablet is narrow: the number gets the room there
          display: { xs: "none", lg: "grid" },
          placeItems: "center",
          color: t.icon,
          bgcolor: `color-mix(in srgb, ${t.icon} 11%, transparent)`,
          "& svg": { width: 25, height: 25 },
        }}
      >
        {icon}
      </Box>
      {/* in a narrow card the number gets smaller: ₹12,22,000.00 stays on one line */}
      <Box sx={{ flex: 1, minWidth: 0, containerType: "inline-size" }}>
        <Typography sx={{ fontSize: 14.5, lineHeight: 1.35 }}>{label}</Typography>
        <Typography component="div" sx={{ fontWeight: 700, fontSize: { xs: "min(19px, 14cqi)", sm: "min(23px, 14cqi)" }, lineHeight: 1.3, overflowWrap: "anywhere" }}>
          {value}
        </Typography>
        {sub && (
          <Typography component="div" sx={{ display: "flex", fontSize: 12.5, lineHeight: 1.35 }}>
            {sub}
          </Typography>
        )}
      </Box>
    </Stack>
  );
}
// Their row: a card is a quarter of it whether there are two or five, so they are as wide on
// every page (never under 170px: then fewer to a row; two to a row on phones)
export const SummaryRow = ({ children, sx }) => (
  <Box
    sx={{
      display: "grid",
      gap: 1.5,
      mb: 1.5,
      gridAutoRows: "1fr",
      gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(auto-fill, minmax(max(170px, (100% - 40px) / 4), 1fr))" },
      ...sx,
    }}
  >
    {children}
  </Box>
);

export function SearchField({ value, onChange, placeholder = "Search...", sx }) {
  return (
    <TextField
      className="search"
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

// The top row of a card that holds a list, all on one line: the filters (or the list's name where
// it has none), the search, and at the right end what can be done here (Add client). No button has
// a row of its own above the card. On phones the button comes first, beside the name.
export function TableToolbar({ title, hint, action, children }) {
  const alone = Children.toArray(children).length + (title ? 1 : 0) < 2;
  return (
    <Stack
      direction="row"
      sx={{
        alignItems: "center",
        flexWrap: "wrap",
        gap: 1.5,
        "& > *": { width: { xs: "100%", md: "auto" } },
        // the search (or the last filter) goes to the right end, beside the button
        ...(!alone && { [action ? "& > :has(+ .toolbar-action)" : "& > :last-child"]: { ml: { md: "auto" } } }),
        "& > .search": { flex: { md: "1 1 160px" } }, // gives way first, so the row stays one line
        ...(alone && action && { "& > :last-child": { ml: { md: "auto" } } }),
      }}
    >
      {title && (
        <Box sx={{ order: { xs: -2, md: 0 }, flex: { xs: "1 1 0", md: "none" }, minWidth: hint ? { xs: 180 } : "fit-content" }}>
          <Typography variant="h6" component="h2">
            {title}
          </Typography>
          {hint && (
            <Typography color="textSecondary" sx={{ fontSize: 14 }}>
              {hint}
            </Typography>
          )}
        </Box>
      )}
      {children}
      {action && (
        <Stack className="toolbar-action" direction="row" sx={{ order: { xs: -1, md: 0 }, gap: 1.5, flexShrink: 0, ...(title && { width: "auto !important" }), "& > *": { flex: { xs: "1 1 auto", md: "none" } } }}>
          {action}
        </Stack>
      )}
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
