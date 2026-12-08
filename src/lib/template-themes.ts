export interface TemplateTheme {
  name: string;
  appearance: "light" | "dark";
  // Dashboard overall shell overlay
  overlay: string;
  // Sidebar and top chrome surface
  surface: string;
  // Main cards and panel container
  cardSurface: string;
  // Outer menu builder panel
  panel: string;
  // Inner boxes/tiles (overview metric cards, chart panels, table cards, order tiles)
  tileSurface: string;
  // Hover & active background for inner tiles
  tileHoverSurface: string;
  // Standard border for panels
  border: string;
  // Inner tile border
  tileBorder: string;
  // Foreground text
  foreground: string;
  // Muted text
  muted: string;
  // Primary accent color
  accent: string;
  // Pill button background
  pillBackground: string;
  // Active navigation sidebar button background (dominant theme color)
  activeNavBackground: string;
  // Active navigation sidebar button shadow / glow
  activeNavShadow: string;
}

export const TEMPLATE_THEMES: Record<string, TemplateTheme> = {
  template1: {
    name: "Classic",
    appearance: "light",
    overlay: "rgba(94, 85, 72, 0.05)",
    surface: "rgba(255, 252, 244, 0.32)",
    cardSurface: "rgba(255, 252, 244, 0.42)",
    panel: "rgba(255, 252, 244, 0.44)",
    tileSurface: "rgba(255, 252, 244, 0.38)",
    tileHoverSurface: "rgba(255, 252, 244, 0.56)",
    border: "rgba(65, 59, 49, 0.22)",
    tileBorder: "rgba(65, 59, 49, 0.17)",
    foreground: "#20231f",
    muted: "#454943",
    accent: "#f59e0b",
    pillBackground: "rgba(255, 220, 180, 0.12)",
    activeNavBackground: "linear-gradient(135deg, #d97706 0%, #b45309 100%)",
    activeNavShadow: "0 3px 10px rgba(217, 119, 6, 0.2)",
  },
  template2: {
    name: "Modern",
    appearance: "light",
    overlay: "rgba(73, 87, 77, 0.06)",
    surface: "rgba(245, 250, 245, 0.32)",
    cardSurface: "rgba(245, 250, 245, 0.44)",
    panel: "rgba(245, 250, 245, 0.46)",
    tileSurface: "rgba(245, 250, 245, 0.38)",
    tileHoverSurface: "rgba(245, 250, 245, 0.58)",
    border: "rgba(46, 62, 51, 0.22)",
    tileBorder: "rgba(46, 62, 51, 0.17)",
    foreground: "#1d2921",
    muted: "#435148",
    accent: "#10b981",
    pillBackground: "rgba(255, 255, 255, 0.12)",
    activeNavBackground: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
    activeNavShadow: "0 3px 10px rgba(16, 185, 129, 0.2)",
  },
  template3: {
    name: "Midnight",
    appearance: "dark",
    overlay: "rgba(3, 10, 17, 0.12)",
    surface: "rgba(5, 18, 27, 0.48)",
    cardSurface: "rgba(9, 20, 29, 0.42)",
    panel: "rgba(5, 18, 27, 0.48)",
    tileSurface: "rgba(9, 20, 29, 0.42)",
    tileHoverSurface: "rgba(220, 232, 240, 0.25)",
    border: "rgba(235, 245, 255, 0.24)",
    tileBorder: "rgba(235, 245, 255, 0.18)",
    foreground: "#f5f8fb",
    muted: "#d0d9e2",
    accent: "#0ea5e9",
    pillBackground: "rgba(255, 255, 255, 0.12)",
    activeNavBackground: "linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)",
    activeNavShadow: "0 3px 10px rgba(14, 165, 233, 0.2)",
  },
  template4: {
    name: "Fresh",
    appearance: "light",
    overlay: "rgba(91, 73, 77, 0.05)",
    surface: "rgba(255, 249, 245, 0.34)",
    cardSurface: "rgba(255, 249, 245, 0.45)",
    panel: "rgba(255, 249, 245, 0.48)",
    tileSurface: "rgba(255, 249, 245, 0.39)",
    tileHoverSurface: "rgba(255, 249, 245, 0.58)",
    border: "rgba(68, 43, 49, 0.22)",
    tileBorder: "rgba(68, 43, 49, 0.17)",
    foreground: "#292123",
    muted: "#514347",
    accent: "#e11d48",
    pillBackground: "rgba(255, 220, 220, 0.12)",
    activeNavBackground: "linear-gradient(135deg, #e11d48 0%, #be123c 100%)",
    activeNavShadow: "0 3px 10px rgba(225, 29, 72, 0.2)",
  },
  template5: {
    name: "Elegant",
    appearance: "dark",
    overlay: "rgba(25, 13, 5, 0.18)",
    surface: "rgba(34, 20, 11, 0.56)",
    cardSurface: "rgba(39, 24, 14, 0.52)",
    panel: "rgba(34, 20, 11, 0.56)",
    tileSurface: "rgba(255, 236, 214, 0.15)",
    tileHoverSurface: "rgba(255, 236, 214, 0.24)",
    border: "rgba(255, 239, 218, 0.24)",
    tileBorder: "rgba(255, 239, 218, 0.18)",
    foreground: "#fff7ed",
    muted: "#ead8c3",
    accent: "#d97706",
    pillBackground: "rgba(255, 220, 180, 0.12)",
    activeNavBackground: "linear-gradient(135deg, #d97706 0%, #b45309 100%)",
    activeNavShadow: "0 3px 10px rgba(217, 119, 6, 0.2)",
  },
  template6: {
    name: "Minimal",
    appearance: "light",
    overlay: "rgba(74, 87, 77, 0.025)",
    surface: "rgba(247, 251, 247, 0.24)",
    cardSurface: "rgba(247, 251, 247, 0.30)",
    panel: "rgba(247, 251, 247, 0.32)",
    tileSurface: "rgba(247, 251, 247, 0.25)",
    tileHoverSurface: "rgba(247, 251, 247, 0.38)",
    border: "rgba(47, 62, 52, 0.22)",
    tileBorder: "rgba(47, 62, 52, 0.17)",
    foreground: "#1f2923",
    muted: "#435148",
    accent: "#10b981",
    pillBackground: "rgba(255, 255, 255, 0.12)",
    activeNavBackground: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
    activeNavShadow: "0 3px 10px rgba(16, 185, 129, 0.2)",
  },
  purple: {
    name: "Amethyst",
    appearance: "light",
    // Refined Purple / Violet Glassmorphism
    overlay: "rgba(83, 75, 91, 0.06)",
    surface: "rgba(250, 247, 255, 0.34)",
    cardSurface: "rgba(250, 247, 255, 0.44)",
    panel: "rgba(250, 247, 255, 0.47)",
    tileSurface: "rgba(250, 247, 255, 0.39)",
    tileHoverSurface: "rgba(250, 247, 255, 0.58)",
    border: "rgba(58, 46, 70, 0.22)",
    tileBorder: "rgba(58, 46, 70, 0.17)",
    foreground: "#27222d",
    muted: "#554d5e",
    accent: "#a855f7",
    pillBackground: "rgba(255, 220, 255, 0.12)",
    activeNavBackground: "linear-gradient(135deg, #a855f7 0%, #7e22ce 100%)",
    activeNavShadow: "0 3px 10px rgba(168, 85, 247, 0.2)",
  },
};

export function getTemplateTheme(templateId?: string | null): TemplateTheme {
  if (!templateId) return TEMPLATE_THEMES.template1;
  const direct = TEMPLATE_THEMES[templateId];
  if (direct) return direct;
  const lower = templateId.toLowerCase();
  if (lower.includes("purple") || lower.includes("violet")) {
    return TEMPLATE_THEMES.purple;
  }
  for (const [key, theme] of Object.entries(TEMPLATE_THEMES)) {
    if (lower.includes(key.toLowerCase())) {
      return theme;
    }
  }
  return TEMPLATE_THEMES.template1;
}
