// Design tokens for the field app. One source of truth for colour, spacing,
// radius, type and elevation so every screen reads as one product.

export const colors = {
  // Brand (BuzingBee amber)
  brand: "#E08A2A",
  brandDark: "#B96F18",
  brandTint: "#FDF3E7", // soft amber surface for pills/accents

  // Neutrals
  bg: "#F4F5F7", // app background
  surface: "#FFFFFF", // cards, sheets
  surfaceAlt: "#FAFAFB", // subtle inset
  border: "#E7E9EC",
  borderStrong: "#D7DAE0",

  // Text
  text: "#14171A",
  textMuted: "#5B636C",
  textFaint: "#99A0A8",
  onBrand: "#FFFFFF",

  // Status
  hot: "#E5484D",
  warm: "#E08A2A",
  cold: "#4A90D9",
  neutral: "#8A9099",
  success: "#2E9E5B",
  successTint: "#E7F5EC",
  danger: "#E5484D",
  dangerTint: "#FDECEC",
  info: "#4A90D9",
  infoTint: "#EAF2FC",
};

// Temperature chip colours (fg + soft bg)
export const tempTone: Record<string, { fg: string; bg: string }> = {
  hot: { fg: "#C13438", bg: "#FDECEC" },
  warm: { fg: "#B96F18", bg: "#FDF3E7" },
  cold: { fg: "#3A74B0", bg: "#EAF2FC" },
  "not-qualified": { fg: "#6B7178", bg: "#EFF1F3" },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
};

export const font = {
  h1: { fontSize: 26, fontWeight: "800" as const, letterSpacing: -0.4 },
  h2: { fontSize: 20, fontWeight: "800" as const, letterSpacing: -0.2 },
  h3: { fontSize: 17, fontWeight: "700" as const },
  body: { fontSize: 15, fontWeight: "400" as const },
  bodyStrong: { fontSize: 15, fontWeight: "600" as const },
  small: { fontSize: 13, fontWeight: "400" as const },
  label: { fontSize: 12, fontWeight: "700" as const, letterSpacing: 0.3 },
};

// Soft, single-layer elevation that looks right on both Android and iOS.
export const shadow = {
  card: {
    shadowColor: "#0B1220",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  floating: {
    shadowColor: "#0B1220",
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
};

// Shared header options for React Navigation, so every screen's top bar matches.
export const navTheme = {
  headerStyle: { backgroundColor: colors.surface },
  headerShadowVisible: false,
  headerTintColor: colors.brand,
  headerTitleStyle: { color: colors.text, fontWeight: "700" as const, fontSize: 18 },
  contentStyle: { backgroundColor: colors.bg },
};
