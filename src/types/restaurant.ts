export type FontStyle = "elegant" | "classic" | "modern" | "bold" | "minimal";
export type FontSize = "small" | "medium" | "large" | "xlarge";

export interface RestaurantConfig {
  restaurantName: string;
  tagline: string;
  description: string;
  highlight?: string;
  nameFontStyle: FontStyle;
  nameFontSize: FontSize;
  nameFontColor: string;
  isConfirmed: boolean;
}

export const FONT_STYLE_OPTIONS: { value: FontStyle; label: string }[] = [
  { value: "elegant", label: "Elegant" },
  { value: "classic", label: "Classic" },
  { value: "modern", label: "Modern" },
  { value: "bold", label: "Bold" },
  { value: "minimal", label: "Minimal" },
];

export const FONT_SIZE_OPTIONS: { value: FontSize; label: string }[] = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
  { value: "xlarge", label: "XL" },
];

export const FONT_COLOR_OPTIONS: { value: string; label: string; hex: string }[] = [
  { value: "#ffffff", label: "White", hex: "#ffffff" },
  { value: "#f8fafc", label: "Snow", hex: "#f8fafc" },
  { value: "#0ea5e9", label: "Cyan", hex: "#0ea5e9" },
  { value: "#6366f1", label: "Indigo", hex: "#6366f1" },
  { value: "#ec4899", label: "Rose", hex: "#ec4899" },
  { value: "#f59e0b", label: "Amber", hex: "#f59e0b" },
  { value: "#10b981", label: "Emerald", hex: "#10b981" },
  { value: "#1e293b", label: "Slate", hex: "#1e293b" },
];

export const FONT_STYLE_CSS: Record<FontStyle, React.CSSProperties> = {
  elegant: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontWeight: 300,
    letterSpacing: "0.18em",
    fontStyle: "normal",
    textTransform: "uppercase" as const,
  },
  classic: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontWeight: 400,
    letterSpacing: "0.04em",
    fontStyle: "italic",
    textTransform: "none" as const,
  },
  modern: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontWeight: 600,
    letterSpacing: "-0.02em",
    fontStyle: "normal",
    textTransform: "none" as const,
  },
  bold: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontWeight: 800,
    letterSpacing: "0.02em",
    fontStyle: "normal",
    textTransform: "uppercase" as const,
  },
  minimal: {
    fontFamily: "'Space Grotesk', sans-serif",
    fontWeight: 200,
    letterSpacing: "0.3em",
    fontStyle: "normal",
    textTransform: "uppercase" as const,
  },
};

export const FONT_SIZE_PX: Record<FontSize, string> = {
  small: "18px",
  medium: "24px",
  large: "30px",
  xlarge: "36px",
};
