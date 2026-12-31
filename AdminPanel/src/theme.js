import { createTheme } from "@mui/material/styles";

// The open page in the menu: yellow as a wash, and as text that can be read on it
export const CHOSEN = { bg: "#fef2ca", text: "#854d0e" };

// Corners, the same in ../../CRM (docs/design.md): a control 8, a card 12, a badge 6.
// In sx they are borderRadius 1, 1.5 and 0.75; eslint stops any other.
const RADIUS = 8;
const RISE = "rise 280ms cubic-bezier(0.2, 0, 0, 1)";
const CARD_RADIUS = 12;
const BADGE_RADIUS = 6;

// BuzingBee yellow for the main action and what is chosen, violet for links and second
// colours in charts, quiet lavender greys for the rest
const yellow = "#ffc903";
const amber = "#a16207"; // yellow as text or an icon on a pale yellow ground
const violet = "#7e40fa";
const border = "#efedf5";
const subtle = "#f6f5fa";
const head = "#f1f0f5"; // table headings
const ink = "#111827";
const muted = "#6b7280";

const SOFT_CHIP_COLORS = ["primary", "secondary", "success", "error", "warning", "info"];

const theme = createTheme({
  cssVariables: true,
  palette: {
    mode: "light",
    primary: { main: yellow, dark: "#efb800", contrastText: ink },
    secondary: { main: violet, light: "#a478f9", contrastText: "#fff" },
    success: { main: "#059669" },
    error: { main: "#dc2626" },
    warning: { main: "#d97706" },
    info: { main: "#2563eb" },
    background: { default: "#fcfbfe", paper: "#ffffff" },
    text: { primary: ink, secondary: muted, disabled: "#9ca3af" },
    divider: border,
    action: { hover: "rgba(17, 24, 39, 0.04)" },
  },
  shape: { borderRadius: RADIUS },
  spacing: 8,
  typography: {
    fontFamily: '"Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h4: { fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1.25 },
    h5: { fontWeight: 700, letterSpacing: "-0.01em" },
    h6: { fontWeight: 700, fontSize: "1.0625rem" },
    subtitle1: { fontWeight: 600 },
    button: { textTransform: "none", fontWeight: 600, letterSpacing: 0 },
    body2: { lineHeight: 1.55 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        "html, body, #root": { height: "100%" },
        // fixed-width numbers so columns of figures line up in tables and stats
        body: { WebkitFontSmoothing: "antialiased", fontVariantNumeric: "tabular-nums" },
        // Lucide icons inherit the colour of their container
        "svg.lucide": { flexShrink: 0 },
        "*": { scrollbarWidth: "thin" },
        // What comes in rises softly into place: a page, a tab's content (.rise), a popup
        "@keyframes rise": { from: { opacity: 0, transform: "translateY(10px)" } },
        ".app-content > *, .rise": { animation: RISE },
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
          // yellow words can't be read on white: links are violet, bordered buttons dark
          ...(ownerState.color === "primary" && { "--variant-textColor": violet, "--variant-outlinedColor": ink }),
        }),
        sizeSmall: { minHeight: 32, paddingInline: 14 },
        sizeLarge: { minHeight: 46, paddingInline: 24 },
        startIcon: { marginRight: 8, "& > svg": { width: 18, height: 18 } },
        endIcon: { marginLeft: 8, "& > svg": { width: 18, height: 18 } },
        outlined: {
          borderColor: border,
          backgroundColor: "#fff",
          "&:hover": { borderColor: "#d4d4d8", backgroundColor: subtle },
        },
        text: { "&:hover": { backgroundColor: subtle } },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        // Plain icon buttons stay grey; coloured ones (view, edit, delete...) get a soft tint
        root: ({ ownerState }) => {
          const c = ownerState.color;
          if (!SOFT_CHIP_COLORS.includes(c)) return { borderRadius: RADIUS, color: "#4b5563" };
          const main = `var(--mui-palette-${c}-main)`;
          return {
            borderRadius: RADIUS,
            color: c === "primary" ? amber : main,
            backgroundColor: `color-mix(in srgb, ${main} 12%, transparent)`,
            "&:hover": { backgroundColor: `color-mix(in srgb, ${main} 22%, transparent)` },
            "&.Mui-disabled": { backgroundColor: "transparent" },
          };
        },
        sizeSmall: { padding: 6, "& svg": { width: 18, height: 18 } },
      },
    },

    // Cards: thin border and the faintest shadow
    MuiPaper: {
      defaultProps: { variant: "outlined" },
      styleOverrides: {
        root: { backgroundImage: "none", borderRadius: CARD_RADIUS, borderColor: border, boxShadow: "0 1px 3px rgba(46, 26, 96, 0.04)" },
      },
    },

    // color="text.secondary" and the like: this version only knows the names without a dot
    MuiTypography: {
      styleOverrides: {
        root: ({ ownerState }) =>
          /^[a-z]+\.[a-z]+$/i.test(ownerState.color || "") && { color: `var(--mui-palette-${ownerState.color.replace(".", "-")})` },
      },
    },
    MuiLink: { defaultProps: { color: "secondary" } },

    MuiTextField: { defaultProps: { size: "small", fullWidth: true } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { backgroundColor: "#fff", borderRadius: RADIUS },
        notchedOutline: { borderColor: "#e5e2ee" },
      },
    },
    MuiInputAdornment: { styleOverrides: { root: { color: muted } } },
    // the * after a required field's label is red everywhere
    MuiFormLabel: { styleOverrides: { root: { "&.Mui-focused:not(.Mui-error)": { color: ink } }, asterisk: { color: "#d32f2f" } } },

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
          fontWeight: 600,
          // with the 3px around them: as tall as a filter or an icon button beside them (40)
          minHeight: 34,
          paddingBlock: 4,
          paddingInline: 14,
          border: 0,
          color: muted,
          "&:hover": { backgroundColor: "rgba(255,255,255,0.7)" },
          "&.Mui-selected, &.Mui-selected:hover": {
            color: ink,
            backgroundColor: "#fff",
            boxShadow: "0 1px 2px rgba(17, 24, 39, 0.08)",
          },
        },
      },
    },

    MuiTabs: { styleOverrides: { indicator: { height: 3, borderRadius: 999 } } },
    MuiTab: { styleOverrides: { root: { textTransform: "none", fontWeight: 600, minHeight: 44, "&.Mui-selected": { color: ink } } } },

    // Quiet tables
    MuiTableContainer: { styleOverrides: { root: { borderRadius: CARD_RADIUS } } },
    MuiTableCell: {
      styleOverrides: {
        root: { borderColor: border, paddingBlock: 12, paddingInline: 10 },
        head: {
          fontSize: 13.5,
          fontWeight: 600,
          color: ink,
          whiteSpace: "nowrap",
          backgroundColor: head,
          borderBottom: 0,
          paddingBlock: 10,
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          "&:last-child td": { borderBottom: 0 },
          "tbody &:hover": { backgroundColor: "#fbfaff" },
        },
      },
    },

    // Soft tinted chips instead of solid colour blocks
    MuiChip: {
      styleOverrides: {
        root: ({ ownerState }) => ({
          borderRadius: BADGE_RADIUS,
          fontWeight: 600,
          fontSize: 12,
          height: 24,
          ...(ownerState.variant !== "outlined" &&
            SOFT_CHIP_COLORS.includes(ownerState.color) && {
              color: ownerState.color === "primary" ? amber : `var(--mui-palette-${ownerState.color}-main)`,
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
    MuiDialogTitle: { styleOverrides: { root: { fontSize: "1.125rem", fontWeight: 700 } } },
    MuiMenu: {
      styleOverrides: {
        paper: { borderRadius: CARD_RADIUS, boxShadow: "0 12px 32px -8px rgba(17, 24, 39, 0.16)" },
      },
    },
    MuiMenuItem: { styleOverrides: { root: { borderRadius: RADIUS, marginInline: 4 } } },
    MuiPopover: { styleOverrides: { paper: { borderRadius: CARD_RADIUS } } },
    MuiAppBar: { styleOverrides: { root: { backgroundColor: "#fff" } } },
    MuiToolbar: { styleOverrides: { root: { minHeight: 64 } } },
    MuiDrawer: {
      // MUI skips the slide for a drawer that is put on the page already open, as ours are
      defaultProps: { transitionDuration: { enter: 320, exit: 220 }, slotProps: { transition: { appear: true } } },
      styleOverrides: { paper: { borderRadius: 0, borderRight: `1px solid ${border}`, backgroundColor: "#fff" } },
    },
    MuiListItemIcon: { styleOverrides: { root: { minWidth: 36, color: muted } } },
    MuiListItemText: { styleOverrides: { primary: { fontSize: 14, fontWeight: 500 } } },
    MuiTooltip: {
      styleOverrides: { tooltip: { fontSize: 12, borderRadius: BADGE_RADIUS, backgroundColor: ink } },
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
