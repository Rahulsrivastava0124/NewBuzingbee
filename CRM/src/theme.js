import { createTheme } from "@mui/material/styles";

// The dark brown of the bee's stripes: the menu and all text
export const STRIPE = "#2b1b17";
// The open page in the menu: honey as a wash, and as text that can be read on it
export const CHOSEN = { bg: "var(--chosen-bg)", text: "var(--chosen-text)" };

// Corners, the same in ../../AdminPanel (docs/design.md): a control 8, a card 12, a badge 6.
// In sx they are borderRadius 1, 1.5 and 0.75; eslint stops any other.
const RADIUS = 8;
const CARD_RADIUS = 12;
const BADGE_RADIUS = 6;
const RISE = "rise 280ms cubic-bezier(0.2, 0, 0, 1)";

// Minimal palette: quiet greys everywhere, honey only for primary actions
const honey = "#f5a623";
const honeyDeep = "#e8920a";
// These follow the light or dark theme
const paper = "var(--mui-palette-background-paper)";
const border = "var(--mui-palette-divider)";
const ink = "var(--mui-palette-text-primary)";
const muted = "var(--mui-palette-text-secondary)";
const subtle = "var(--subtle)";

// Every colour that is not in MUI's palette: [light, dark]. In sx it is "var(--name)"
const OURS = {
  subtle: ["#f4f4f5", "#2b2724"], // a grey track, a hovered button
  soft: ["#fafafa", "#262220"], // a table's head, a hovered row
  raised: ["#ffffff", "#433c37"], // the chosen one on a grey track
  "raised-soft": ["rgba(255,255,255,0.7)", "rgba(255,255,255,0.05)"],
  field: ["#ffffff", "#1a1715"],
  "field-edge": ["#e4e4e7", "#453e39"],
  line: ["#f1f1f3", "#2e2926"],
  "line-strong": ["#d4d4d8", "#5a514b"],
  blank: ["#dfe3e7", "#3a3532"], // where a picture would be
  icon: ["#4b5563", "#bdb2ab"],
  tip: [STRIPE, "#4a403a"],
  desk: [STRIPE, "#33261f"], // the dark bar over a lead
  "all-leads": [STRIPE, "#8a7a72"],
  "chosen-bg": ["#fef1db", "#3b2c15"],
  "chosen-text": ["#8a4b00", "#f8c570"],
  "honey-text": ["#8a5200", "#f5b95a"],
  // a colour of someone's own (a stage) is mixed with these: for a soft back, and for words on it
  "mix-bg": ["#fff", "#1f1b19"],
  "mix-ink": ["#000", "#fff"],
  "icon-keep": ["100%", "72%"],
  // words, their back, and the faintest back
  rose: ["#be123c", "#fb8da0"], "rose-bg": ["#ffe4e6", "#43202a"],
  orange: ["#c2410c", "#fba06a"], "orange-bg": ["#ffedd5", "#41281a"],
  amber: ["#b45309", "#f6bd5c"], "amber-bg": ["#fef3c7", "#3d2e14"], "amber-soft": ["#fff7e6", "#2f2616"], "amber-edge": ["#fcd34d", "#6b5220"],
  green: ["#047857", "#5dd6a2"], "green-bg": ["#d1fae5", "#163a2c"], "green-soft": ["#ecfdf5", "#182c24"],
  teal: ["#0f766e", "#56d0c3"], "teal-bg": ["#ccfbf1", "#153836"],
  sky: ["#0369a1", "#70c3f2"], "sky-bg": ["#e0f2fe", "#17323f"],
  blue: ["#1d4ed8", "#8fb5fb"], "blue-bg": ["#dbeafe", "#1e2f4c"], "blue-soft": ["#eef3ff", "#212a3a"],
  violet: ["#6d28d9", "#bda4fa"], "violet-bg": ["#ede9fe", "#322a4b"],
  red: ["#b91c1c", "#f88f8f"], "red-bg": ["#fee2e2", "#452121"], "red-soft": ["#fef2f2", "#331e1d"],
  slate: ["#475569", "#b6c0cd"], "slate-bg": ["#e9edf2", "#343539"],
  // BuzingBee's logo (Brand.jsx)
  "bee-logo": ["normal", 'url("/buzingbee-logo-dark.webp")'], "bee-blend": ["multiply", "normal"], "bee-size": ["1", "0.72"],
  // WhatsApp's own
  chat: ["#efeae2", "#12100f"], "chat-mine": ["#d9fdd3", "#134d37"], "chat-theirs": ["#ffffff", "#2a2624"],
};
const ours = (at) => Object.fromEntries(Object.entries(OURS).map(([name, pair]) => [`--${name}`, pair[at]]));

const SOFT_CHIP_COLORS = ["primary", "secondary", "success", "error", "warning", "info"];

const theme = createTheme({
  // the element that says which one: <html>, and any part that stays light (a bill, a phone's picture)
  cssVariables: { colorSchemeSelector: "data-mui-color-scheme" },
  defaultColorScheme: "light",
  colorSchemes: {
    light: {
      palette: {
        primary: { main: honey, dark: honeyDeep, contrastText: STRIPE },
        secondary: { main: "#3b82f6" },
        success: { main: "#059669" },
        error: { main: "#dc2626" },
        warning: { main: "#d97706" },
        info: { main: "#2563eb" },
        background: { default: "#fbfaf9", paper: "#ffffff" },
        text: { primary: STRIPE, secondary: "#75675f", disabled: "#9ca3af" },
        divider: "#ebe7e5",
        action: { hover: "rgba(17, 24, 39, 0.04)" },
      },
    },
    dark: {
      palette: {
        primary: { main: honey, dark: honeyDeep, contrastText: STRIPE },
        secondary: { main: "#3b82f6", contrastText: "#fff" },
        success: { main: "#34c38f" },
        error: { main: "#f27373" },
        warning: { main: "#f0a63a" },
        info: { main: "#4f8ff7", contrastText: "#fff" },
        background: { default: "#161311", paper: "#1f1b19" },
        text: { primary: "#f4efec", secondary: "#b5a9a2", disabled: "#7d736d" },
        divider: "#37302c",
        action: { hover: "rgba(255, 255, 255, 0.06)" },
      },
    },
  },
  shape: { borderRadius: RADIUS },
  spacing: 8,
  typography: {
    fontFamily: '"General Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    h4: { fontWeight: 500, letterSpacing: "-0.02em", lineHeight: 1.25 },
    h5: { fontWeight: 500, letterSpacing: "-0.01em" },
    h6: { fontWeight: 500, fontSize: "1.0625rem" },
    subtitle1: { fontWeight: 500 },
    overline: { textTransform: "none", letterSpacing: 0, fontSize: "0.8125rem", fontWeight: 500 },
    button: { textTransform: "none", fontWeight: 500, letterSpacing: 0 },
    body2: { lineHeight: 1.55 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        ':root, [data-mui-color-scheme="light"]': ours(0),
        '[data-mui-color-scheme="dark"]': ours(1),
        "html, body, #root": { height: "100%" },
        // fixed-width numbers so columns of figures line up in tables and stats
        body: { WebkitFontSmoothing: "antialiased", fontVariantNumeric: "tabular-nums" },
        "b, strong, h1, h2, h3, h4, h5, h6": { fontWeight: 500 },
        // browsers give buttons their own font unless told otherwise
        button: { fontFamily: "inherit" },
        // Lucide icons inherit the colour of their container
        "svg.lucide": { flexShrink: 0 },
        "*": { scrollbarWidth: "thin" },
        // What comes in rises softly into place: a page, a tab's content (.rise), a popup
        "@keyframes rise": { from: { opacity: 0, transform: "translateY(10px)" } },
        "main > *, .rise": { animation: RISE },
        "@media (prefers-reduced-motion: reduce)": {
          "*, *::before, *::after": { animationDuration: "0.01ms !important", transitionDuration: "0.01ms !important" },
        },
      },
    },

    // Buttons: small radius
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: ({ ownerState }) => ({
          borderRadius: RADIUS,
          minHeight: 40, // as tall as a filter, a search box or an icon button beside it
          paddingInline: 18,
          whiteSpace: "nowrap",
          // honey words on white are too faint to read
          ...(ownerState.color === "primary" && ownerState.variant !== "contained" && { color: ink }),
        }),
        sizeSmall: { minHeight: 32, paddingInline: 14 },
        sizeLarge: { minHeight: 46, paddingInline: 24 },
        startIcon: { marginRight: 8, "& > svg": { width: 18, height: 18 } },
        endIcon: { marginLeft: 8, "& > svg": { width: 18, height: 18 } },
        containedPrimary: { "&:hover": { backgroundColor: honeyDeep } },
        outlined: {
          borderColor: border,
          backgroundColor: paper,
          "&:hover": { borderColor: "var(--line-strong)", backgroundColor: subtle },
        },
        outlinedPrimary: { color: ink },
        outlinedInherit: { color: ink },
        text: { "&:hover": { backgroundColor: subtle } },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        // Plain icon buttons stay grey; coloured ones (view, edit, delete...) get a soft tint
        root: ({ ownerState }) => {
          const c = ownerState.color;
          if (!SOFT_CHIP_COLORS.includes(c)) return { borderRadius: RADIUS, color: "var(--icon)" };
          const main = `var(--mui-palette-${c}-main)`;
          return {
            borderRadius: RADIUS,
            color: c === "primary" ? honeyDeep : main,
            backgroundColor: `color-mix(in srgb, ${main} 12%, transparent)`,
            "&:hover": { backgroundColor: `color-mix(in srgb, ${main} 22%, transparent)` },
            "&.Mui-disabled": { backgroundColor: "transparent" },
          };
        },
        sizeSmall: { padding: 6, "& svg": { width: 18, height: 18 } },
      },
    },

    // Cards: thin border, the faintest shadow, as in BuzingBee's panel
    MuiPaper: {
      defaultProps: { variant: "outlined" },
      styleOverrides: {
        root: { backgroundImage: "none", borderRadius: CARD_RADIUS, borderColor: border, boxShadow: "0 1px 3px rgba(43, 27, 23, 0.04)" },
      },
    },

    MuiLink: { styleOverrides: { root: ({ ownerState }) => (ownerState.color === "primary" ? { color: "var(--honey-text)" } : {}) } },
    MuiTextField: { defaultProps: { size: "small", fullWidth: true } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { backgroundColor: "var(--field)", borderRadius: RADIUS, "&.Mui-disabled .MuiOutlinedInput-notchedOutline": { borderColor: "var(--field-edge)" } },
        notchedOutline: { borderColor: "var(--field-edge)" },
      },
    },
    // date fields: the same edge as the others
    MuiPickersOutlinedInput: { styleOverrides: { root: { backgroundColor: "var(--field)", borderRadius: RADIUS, "&.Mui-disabled .MuiPickersOutlinedInput-notchedOutline": { borderColor: "var(--field-edge)" } }, notchedOutline: { borderColor: "var(--field-edge)" } } },
    MuiInputAdornment: { styleOverrides: { root: { color: muted } } },
    // the * after a required field's label is red everywhere
    MuiFormLabel: { styleOverrides: { asterisk: { color: "var(--mui-palette-error-main)" }, root: { "&.Mui-focused": { color: ink } } } },

    // Segmented filters: grey track, white block for the active option
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: {
          backgroundColor: subtle,
          borderRadius: RADIUS,
          padding: 3,
          gap: 2,
          alignSelf: "flex-start",
          flexWrap: "wrap",
          maxWidth: "100%",
        },
        grouped: { border: 0, borderRadius: `${BADGE_RADIUS}px !important`, margin: "0 !important" },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 500,
          // with the 3px around them: as tall as a filter or an icon button beside them (40)
          minHeight: 34,
          paddingBlock: 4,
          paddingInline: 14,
          border: 0,
          color: muted,
          "&:hover": { backgroundColor: "var(--raised-soft)" },
          "&.Mui-selected, &.Mui-selected:hover": {
            color: ink,
            backgroundColor: "var(--raised)",
            boxShadow: "0 1px 2px rgba(17, 24, 39, 0.08)",
          },
        },
      },
    },

    MuiTabs: { styleOverrides: { indicator: { height: 3, borderRadius: 999 } } },
    MuiTab: { styleOverrides: { root: { textTransform: "none", fontWeight: 500, minHeight: 44, "&.Mui-selected": { color: ink } } } },

    // Quiet tables
    MuiTableContainer: { styleOverrides: { root: { borderRadius: CARD_RADIUS } } },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderColor: "var(--line)",
          paddingBlock: 12,
          paddingInline: 10,
          // the table's edges line up with the panels around it
          "&:first-of-type": { paddingLeft: 24 },
          "&:last-of-type": { paddingRight: 24 },
        },
        head: {
          fontSize: 12,
          fontWeight: 500,
          color: muted,
          whiteSpace: "nowrap",
          backgroundColor: "var(--soft)",
          borderBottom: `1px solid ${border}`,
          paddingBlock: 10,
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          "&:last-child td": { borderBottom: 0 },
          "tbody &:hover": { backgroundColor: "var(--soft)" },
        },
      },
    },

    // Soft tinted chips instead of solid colour blocks
    MuiChip: {
      styleOverrides: {
        root: ({ ownerState }) => ({
          borderRadius: BADGE_RADIUS,
          fontWeight: 500,
          fontSize: 12,
          height: 24,
          ...(ownerState.variant !== "outlined" &&
            SOFT_CHIP_COLORS.includes(ownerState.color) && {
              color: ownerState.color === "primary" ? honeyDeep : `var(--mui-palette-${ownerState.color}-main)`,
              backgroundColor: `color-mix(in srgb, var(--mui-palette-${ownerState.color}-main) 14%, transparent)`,
            }),
          ...(ownerState.variant !== "outlined" &&
            ownerState.color === "default" && { backgroundColor: subtle, color: ink }),
        }),
        label: { paddingInline: 10 },
        outlined: { borderColor: border },
      },
    },

    MuiDialog: {
      defaultProps: { fullWidth: true },
      styleOverrides: { paper: { borderRadius: CARD_RADIUS, boxShadow: "0 20px 40px -12px rgba(17, 24, 39, 0.18)", animation: RISE } },
    },
    // the buttons end where the fields above them end
    MuiDialogActions: { styleOverrides: { root: { padding: "4px 24px 20px" } } },
    MuiDialogTitle: { styleOverrides: { root: { fontSize: "1.125rem", fontWeight: 500 } } },
    MuiMenu: {
      styleOverrides: {
        paper: { borderRadius: CARD_RADIUS, boxShadow: "0 12px 32px -8px rgba(17, 24, 39, 0.16)" },
      },
    },
    MuiMenuItem: { styleOverrides: { root: { borderRadius: RADIUS, marginInline: 4 } } },
    MuiPopover: { styleOverrides: { paper: { borderRadius: CARD_RADIUS } } },
    MuiAppBar: { styleOverrides: { root: { backgroundColor: paper } } },
    MuiToolbar: { styleOverrides: { root: { minHeight: 64 } } },
    MuiDrawer: {
      // MUI skips the slide for a drawer that is put on the page already open, as ours are
      defaultProps: { transitionDuration: { enter: 320, exit: 220 }, slotProps: { transition: { appear: true } } },
      styleOverrides: { paper: { borderRadius: 0, borderRight: `1px solid ${border}`, backgroundColor: paper } },
    },
    MuiListItemIcon: { styleOverrides: { root: { minWidth: 36, color: muted } } },
    MuiListItemText: { styleOverrides: { primary: { fontSize: 14, fontWeight: 500 } } },
    MuiTooltip: {
      styleOverrides: { tooltip: { fontSize: 12, borderRadius: BADGE_RADIUS, backgroundColor: "var(--tip)" } },
    },
    MuiAlert: { styleOverrides: { root: { borderRadius: CARD_RADIUS, alignItems: "center" } } },
    MuiTablePagination: {
      styleOverrides: {
        root: { borderTop: `1px solid ${border}` },
        toolbar: { minHeight: 52 },
      },
    },
  },
});

export default theme;
