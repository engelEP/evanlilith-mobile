export const colors = {
  ink: "#120C18",
  white: "#FFFFFF",
  lavender: "#E6BCF8",
  violet: "#7A3D9C",
  mist: "#F8EEFC",
  petal: "#F7DBE0",
  mauveGray: "#65586D",
  border: "#EADCF1",
  danger: "#A3263B",
  dangerSoft: "#FBE9EC",
  success: "#23663A",
  successSoft: "#E6F4EA",
  /** Behind sheets. */
  scrim: "rgba(18, 12, 24, 0.45)",
} as const;

export type ColorToken = keyof typeof colors;

/** Paints of the drawn nails only. */
export const artColors = {
  lime: "#B9D84A",
  leaf: "#3F9A4A",
  pink: "#F59AC0",
  magenta: "#E0558F",
  lilac: "#D3B8F2",
  indigo: "#5B48C9",
  purple: "#8F5FD6",
  sky: "#6FC6F0",
  gold: "#F0B93A",
  mint: "#CFE88A",
  yellow: "#FFC933",
  cream: "#FFE07A",
} as const;

export const spacing = {
  xs: 4,
  s: 8,
  m: 12,
  l: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const SCREEN_MARGIN = 20;
export const TOUCH_TARGET = 48;

export const radius = { input: 12, card: 24, full: 999 } as const;

export type RadiusToken = keyof typeof radius;

export const borderWidth = { thin: 1, outline: 2, nail: 4 } as const;

export const fontFamilies = {
  title: "Fredoka_500Medium",
  body: "Figtree_400Regular",
  strong: "Figtree_600SemiBold",
} as const;

export const typeRoles = {
  screenTitle: {
    fontFamily: fontFamilies.title,
    fontSize: 28,
    lineHeight: 34,
  },
  sectionTitle: {
    fontFamily: fontFamilies.title,
    fontSize: 22,
    lineHeight: 28,
  },
  cardTitle: { fontFamily: fontFamilies.title, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: fontFamilies.body, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fontFamilies.strong, fontSize: 16, lineHeight: 24 },
  help: { fontFamily: fontFamilies.body, fontSize: 14, lineHeight: 20 },
  status: { fontFamily: fontFamilies.strong, fontSize: 14, lineHeight: 20 },
} as const;

export type TypeRole = keyof typeof typeRoles;

export const durations = {
  press: 160,
  fade: 200,
  sheetIn: 280,
  sheetOut: 200,
  reorder: 200,
  /** The whole published moment: it must stay under 900 ms. */
  published: 850,
  skeletonPulse: 800,
  message: 5000,
} as const;

/** Control points of the cubic Bezier curves of the website. */
export const curves = {
  easeOut: [0.23, 1, 0.32, 1],
  easeInOut: [0.77, 0, 0.175, 1],
  drawer: [0.32, 0.72, 0, 1],
} as const;

export const PRESSED_SCALE = 0.97;
