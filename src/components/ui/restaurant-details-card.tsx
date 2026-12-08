import React, { useState } from "react";
import {
  UtensilsCrossed,
  Check,
  Palette,
  Store,
  Tag,
  FileText,
  Eye,
} from "lucide-react";
import {
  type RestaurantConfig,
  type FontStyle,
  type FontSize,
  FONT_STYLE_OPTIONS,
  FONT_SIZE_OPTIONS,
  FONT_COLOR_OPTIONS,
  FONT_STYLE_CSS,
  FONT_SIZE_PX,
} from "@/types/restaurant";

// ── Indigo design tokens (no pink) ─────────────────────────────────────────
const C = {
  primary: "#6366f1",
  primaryDark: "#4f46e5",
  primaryBg: "rgba(99,102,241,0.09)",
  primaryBorder: "rgba(99,102,241,0.18)",
  pillGradient: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)",
  pillShadow: "0 4px 14px rgba(99,102,241,0.38)",
  btnGradient: "linear-gradient(135deg, #6366f1 0%, #7c3aed 100%)",
  btnGradientHover: "linear-gradient(135deg, #4f46e5 0%, #6d28d9 100%)",
  btnShadow: "0 4px 18px rgba(99,102,241,0.42), 0 1px 3px rgba(99,102,241,0.5), 0 1px 0 rgba(255,255,255,0.15) inset",
  successGradient: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
  successShadow: "0 4px 16px rgba(16,185,129,0.38)",
  // card
  cardBg: "#ffffff",
  cardBorder: "rgba(0,0,0,0.07)",
  cardShadow: `0 1px 0 rgba(255,255,255,0.9) inset, 0 2px 4px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.10), 0 24px 56px rgba(0,0,0,0.14)`,
  // inputs
  inputBg: "#ffffff",
  inputBorder: "#e2e8f0",
  inputFocusBorder: "#6366f1",
  inputFocusShadow: "0 0 0 3px rgba(99,102,241,0.12)",
  inputShadow: "0 1px 3px rgba(0,0,0,0.06)",
  // preview
  previewBg: "linear-gradient(145deg, #f8f9ff 0%, #eff0ff 100%)",
  previewBorder: "#dde1f8",
  // text
  textPrimary: "#111827",
  textSecondary: "#6b7280",
  textMuted: "#9ca3af",
  textLabel: "#374151",
  divider: "#f3f4f6",
};

// ── Helpers ─────────────────────────────────────────────────────────────────

const Label: React.FC<{ children: React.ReactNode; required?: boolean }> = ({ children, required }) => (
  <div
    style={{
      fontSize: "11px",
      fontWeight: 600,
      color: C.textSecondary,
      marginBottom: "5px",
      fontFamily: "'Space Grotesk', sans-serif",
      letterSpacing: "0.02em",
    }}
  >
    {children}
    {required && <span style={{ color: "#ef4444", marginLeft: "3px" }}>*</span>}
  </div>
);

// ── Section heading ──────────────────────────────────────────────────────────

const SectionHead: React.FC<{ icon: React.ReactNode; title: string }> = ({ icon, title }) => (
  <div style={{ display: "flex", alignItems: "center", gap: "9px", marginBottom: "12px" }}>
    <div
      style={{
        width: "30px",
        height: "30px",
        borderRadius: "9px",
        background: C.primaryBg,
        border: `1px solid ${C.primaryBorder}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      {icon}
    </div>
    <span
      style={{
        fontSize: "15px",
        fontWeight: 700,
        color: C.textPrimary,
        fontFamily: "'Space Grotesk', sans-serif",
        letterSpacing: "-0.01em",
      }}
    >
      {title}
    </span>
  </div>
);

// ── Styled Select ─────────────────────────────────────────────────────────────

interface SelectProps {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}

const StyledSelect: React.FC<SelectProps> = ({ label, value, options, onChange }) => (
  <div>
    <Label>{label}</Label>
    <div style={{ position: "relative" }}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: "100%",
          padding: "9px 30px 9px 12px",
          background: C.inputBg,
          border: `1.5px solid ${C.inputBorder}`,
          borderRadius: "10px",
          color: C.textPrimary,
          fontSize: "13px",
          fontWeight: 500,
          fontFamily: "'Space Grotesk', sans-serif",
          appearance: "none",
          cursor: "pointer",
          outline: "none",
          boxShadow: C.inputShadow,
          transition: "border-color 0.18s, box-shadow 0.18s",
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = C.inputFocusBorder;
          e.currentTarget.style.boxShadow = C.inputFocusShadow;
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = C.inputBorder;
          e.currentTarget.style.boxShadow = C.inputShadow;
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <svg
        viewBox="0 0 10 6"
        style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", width: "10px", height: "6px", pointerEvents: "none" }}
        fill="none"
        stroke={C.textMuted}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M1 1l4 4 4-4" />
      </svg>
    </div>
  </div>
);

// ── Color Swatches ─────────────────────────────────────────────────────────────

const ColorSwatches: React.FC<{ selected: string; onChange: (v: string) => void }> = ({ selected, onChange }) => (
  <div>
    <Label>Font Color</Label>
    <div style={{ display: "flex", gap: "7px", alignItems: "center", paddingTop: "3px", flexWrap: "wrap" }}>
      {FONT_COLOR_OPTIONS.map((c) => (
        <button
          key={c.value}
          title={c.label}
          onClick={() => onChange(c.value)}
          style={{
            width: "28px",
            height: "28px",
            borderRadius: "50%",
            background: c.hex,
            border:
              selected === c.value
                ? `3px solid ${C.primary}`
                : c.hex === "#ffffff" || c.hex === "#f8fafc"
                ? "2px solid #d1d5db"
                : "2.5px solid transparent",
            cursor: "pointer",
            boxShadow:
              selected === c.value
                ? `0 0 0 2px rgba(99,102,241,0.22), 0 2px 6px rgba(0,0,0,0.14)`
                : "0 1px 4px rgba(0,0,0,0.18)",
            transition: "all 0.15s",
            flexShrink: 0,
            outline: "none",
          }}
        />
      ))}
    </div>
  </div>
);

// ── Input with leading icon ────────────────────────────────────────────────────

interface IconInputProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
  icon: React.ReactNode;
  multiline?: boolean;
  rows?: number;
}

const IconInput: React.FC<IconInputProps> = ({
  label, value, onChange, placeholder, required, error, icon, multiline, rows = 2,
}) => {
  const baseStyle: React.CSSProperties = {
    width: "100%",
    paddingLeft: "34px",
    paddingRight: "10px",
    paddingTop: "8px",
    paddingBottom: "8px",
    background: "#f9fafc",
    border: `1.5px solid ${error ? "#fca5a5" : C.inputBorder}`,
    borderRadius: "10px",
    color: C.textPrimary,
    fontSize: "13px",
    fontFamily: "'Space Grotesk', sans-serif",
    outline: "none",
    boxShadow: error ? "0 0 0 3px rgba(239,68,68,0.08)" : C.inputShadow,
    resize: "none" as const,
    transition: "border-color 0.18s, box-shadow 0.18s",
  };

  const onFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.currentTarget.style.borderColor = C.inputFocusBorder;
    e.currentTarget.style.boxShadow = C.inputFocusShadow;
    e.currentTarget.style.background = "#ffffff";
  };
  const onBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.currentTarget.style.borderColor = error ? "#fca5a5" : C.inputBorder;
    e.currentTarget.style.boxShadow = error ? "0 0 0 3px rgba(239,68,68,0.08)" : C.inputShadow;
    e.currentTarget.style.background = "#f9fafc";
  };

  return (
    <div>
      <Label required={required}>{label}</Label>
      <div style={{ position: "relative" }}>
        <div
          style={{
            position: "absolute",
            left: "10px",
            top: multiline ? "10px" : "50%",
            transform: multiline ? "none" : "translateY(-50%)",
            pointerEvents: "none",
            zIndex: 1,
          }}
        >
          {icon}
        </div>
        {multiline ? (
          <textarea
            rows={rows}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            style={baseStyle}
            onFocus={onFocus}
            onBlur={onBlur}
          />
        ) : (
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            style={baseStyle}
            onFocus={onFocus}
            onBlur={onBlur}
          />
        )}
      </div>
      {error && (
        <p style={{ marginTop: "3px", fontSize: "10px", color: "#ef4444", fontFamily: "'Space Grotesk', sans-serif" }}>
          {error}
        </p>
      )}
    </div>
  );
};

// ── Live Preview Panel ─────────────────────────────────────────────────────────

interface LivePreviewProps {
  config: Pick<RestaurantConfig, "restaurantName" | "tagline" | "description" | "nameFontStyle" | "nameFontSize" | "nameFontColor">;
}

const LivePreview: React.FC<LivePreviewProps> = ({ config }) => {
  const nameStyle: React.CSSProperties = {
    ...FONT_STYLE_CSS[config.nameFontStyle],
    fontSize: FONT_SIZE_PX[config.nameFontSize],
    color: config.nameFontColor,
    transition: "all 0.3s ease",
    lineHeight: 1.2,
    margin: 0,
    wordBreak: "break-word",
  };

  // Scale down the name font size so it fits inside the preview panel
  const scaledSize = {
    small: "15px",
    medium: "18px",
    large: "22px",
    xlarge: "26px",
  };

  const previewNameStyle: React.CSSProperties = {
    ...nameStyle,
    fontSize: scaledSize[config.nameFontSize],
  };

  return (
    <div
      style={{
        background: C.previewBg,
        border: `1.5px solid ${C.previewBorder}`,
        borderRadius: "14px",
        padding: "14px 16px",
        display: "flex",
        flexDirection: "column",
        gap: "6px",
        boxShadow: "0 2px 10px rgba(99,102,241,0.08), inset 0 1px 0 rgba(255,255,255,0.8)",
        height: "100%",
        boxSizing: "border-box" as const,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Top accent stripe */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: "3px",
          background: `linear-gradient(90deg, ${C.primary}, #8b5cf6, #a78bfa)`,
          borderRadius: "14px 14px 0 0",
        }}
      />

      {/* Live Preview label */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "5px",
          justifyContent: "flex-end",
          marginTop: "2px",
        }}
      >
        <Eye size={11} color={C.primary} />
        <span
          style={{
            fontSize: "9px",
            fontWeight: 700,
            color: C.primary,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            fontFamily: "'Space Grotesk', sans-serif",
          }}
        >
          Live Preview
        </span>
      </div>

      {/* Restaurant Name */}
      <div style={{ marginTop: "4px" }}>
        <p style={previewNameStyle}>
          {config.restaurantName || (
            <span style={{ color: C.textMuted, fontStyle: "italic", fontWeight: 400, fontSize: "16px", letterSpacing: "0.01em" }}>
              Restaurant Name
            </span>
          )}
        </p>
      </div>

      {/* Tagline */}
      <p
        style={{
          fontSize: "9px",
          fontWeight: 600,
          color: C.textSecondary,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          fontFamily: "'Space Grotesk', sans-serif",
          margin: 0,
        }}
      >
        {config.tagline || "Tagline will appear here"}
      </p>

      {/* Decorative divider */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px", margin: "2px 0" }}>
        <div style={{ flex: 1, height: "1px", background: C.previewBorder }} />
        <UtensilsCrossed size={11} color={C.primary} />
        <div style={{ flex: 1, height: "1px", background: C.previewBorder }} />
      </div>

      {/* Description */}
      <p
        style={{
          fontSize: "11px",
          color: C.textSecondary,
          fontFamily: "'Space Grotesk', sans-serif",
          lineHeight: 1.45,
          margin: 0,
        }}
      >
        {config.description || "A short description about your restaurant will appear here."}
      </p>
    </div>
  );
};

// ── Main Card ──────────────────────────────────────────────────────────────────

interface RestaurantDetailsCardProps {
  onConfirm: (config: RestaurantConfig) => void;
}

export const RestaurantDetailsCard: React.FC<RestaurantDetailsCardProps> = ({ onConfirm }) => {
  const [config, setConfig] = useState<RestaurantConfig>({
    restaurantName: "",
    tagline: "",
    description: "",
    nameFontStyle: "elegant",
    nameFontSize: "large",
    nameFontColor: "#111827",
    isConfirmed: false,
  });

  const [nameError, setNameError] = useState<string>("");
  const [confirmed, setConfirmed] = useState(false);
  const [btnDown, setBtnDown] = useState(false);

  const update = <K extends keyof RestaurantConfig>(key: K, value: RestaurantConfig[K]) =>
    setConfig((prev) => ({ ...prev, [key]: value }));

  const handleConfirm = () => {
    if (!config.restaurantName.trim()) {
      setNameError("Restaurant name is required.");
      return;
    }
    setNameError("");
    const final = { ...config, isConfirmed: true };
    setConfig(final);
    setConfirmed(true);
    onConfirm(final);
  };

  return (
    <div
      style={{
        width: "660px",
        background: C.cardBg,
        border: `1px solid ${C.cardBorder}`,
        borderRadius: "22px",
        boxShadow: C.cardShadow,
        padding: "0 24px 20px",
        display: "flex",
        flexDirection: "column",
        gap: "0px",
        animation: "cardIn 0.5s cubic-bezier(0.22,1,0.36,1) both",
        position: "relative",
        overflow: "visible",
      }}
    >
      {/* ── PILL BADGE at top center ── */}
      <div style={{ display: "flex", justifyContent: "center", marginTop: "-18px", marginBottom: "16px" }}>
        <div
          style={{
            background: C.pillGradient,
            borderRadius: "999px",
            padding: "10px 26px",
            display: "flex",
            alignItems: "center",
            gap: "9px",
            boxShadow: C.pillShadow,
          }}
        >
          <UtensilsCrossed size={17} color="#ffffff" strokeWidth={2.5} />
          <span
            style={{
              color: "#ffffff",
              fontSize: "15px",
              fontWeight: 700,
              fontFamily: "'Space Grotesk', sans-serif",
              letterSpacing: "-0.01em",
            }}
          >
            Restaurant Configuration
          </span>
        </div>
      </div>

      {/* ── APPEARANCE SETTINGS ── */}
      <SectionHead
        icon={<Palette size={15} color={C.primary} />}
        title="Appearance Settings"
      />

      {/* Three controls row */}
      <div
        style={{
          display: "flex",
          gap: "14px",
          alignItems: "flex-start",
          marginBottom: "16px",
        }}
      >
        <div style={{ flex: "0 0 160px" }}>
          <StyledSelect
            label="Font Style"
            value={config.nameFontStyle}
            options={FONT_STYLE_OPTIONS}
            onChange={(v) => update("nameFontStyle", v as FontStyle)}
          />
        </div>
        <div style={{ flex: "0 0 130px" }}>
          <StyledSelect
            label="Font Size"
            value={config.nameFontSize}
            options={FONT_SIZE_OPTIONS}
            onChange={(v) => update("nameFontSize", v as FontSize)}
          />
        </div>
        <div style={{ flex: "1 1 auto" }}>
          <ColorSwatches
            selected={config.nameFontColor}
            onChange={(v) => update("nameFontColor", v)}
          />
        </div>
      </div>

      {/* ── Hairline divider ── */}
      <div style={{ height: "1px", background: C.divider, marginBottom: "14px" }} />

      {/* ── RESTAURANT INFORMATION + LIVE PREVIEW (two columns) ── */}
      <div style={{ display: "flex", gap: "16px", alignItems: "stretch" }}>

        {/* Left column — inputs */}
        <div style={{ flex: "0 0 320px", display: "flex", flexDirection: "column", gap: "0px" }}>
          <SectionHead
            icon={<Store size={15} color={C.primary} />}
            title="Restaurant Information"
          />

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <IconInput
              label="Restaurant Name"
              value={config.restaurantName}
              onChange={(v) => { update("restaurantName", v); if (v.trim()) setNameError(""); }}
              placeholder="Enter restaurant name"
              required
              error={nameError}
              icon={<Store size={13} color={C.textMuted} />}
            />
            <IconInput
              label="Tagline"
              value={config.tagline}
              onChange={(v) => update("tagline", v)}
              placeholder="Enter a short tagline (optional)"
              icon={<Tag size={13} color={C.textMuted} />}
            />
            <IconInput
              label="Description"
              value={config.description}
              onChange={(v) => update("description", v)}
              placeholder="Write a short description about your restaurant (optional)"
              icon={<FileText size={13} color={C.textMuted} />}
              multiline
              rows={2}
            />
          </div>
        </div>

        {/* Right column — Live Preview */}
        <div style={{ flex: "1 1 auto" }}>
          <LivePreview config={config} />
        </div>
      </div>

      {/* ── CONFIRM BUTTON ── */}
      <button
        onClick={handleConfirm}
        onMouseEnter={(e) => {
          if (!confirmed) {
            e.currentTarget.style.background = C.btnGradientHover;
            e.currentTarget.style.boxShadow = "0 6px 22px rgba(99,102,241,0.52), 0 2px 6px rgba(99,102,241,0.5)";
          }
        }}
        onMouseLeave={(e) => {
          if (!confirmed) {
            e.currentTarget.style.background = C.btnGradient;
            e.currentTarget.style.boxShadow = C.btnShadow;
          }
          setBtnDown(false);
        }}
        onMouseDown={() => setBtnDown(true)}
        onMouseUp={() => setBtnDown(false)}
        style={{
          marginTop: "16px",
          width: "100%",
          padding: "14px 0",
          borderRadius: "14px",
          border: "none",
          background: confirmed ? C.successGradient : C.btnGradient,
          boxShadow: confirmed ? C.successShadow : C.btnShadow,
          color: "#ffffff",
          fontSize: "13px",
          fontWeight: 700,
          fontFamily: "'Space Grotesk', sans-serif",
          letterSpacing: "0.13em",
          textTransform: "uppercase",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "9px",
          transform: btnDown ? "scale(0.990) translateY(1px)" : "scale(1) translateY(0)",
          transition: "background 0.22s, box-shadow 0.22s, transform 0.1s",
        }}
      >
        <Check size={16} strokeWidth={2.5} />
        {confirmed ? "Configuration Saved" : "Confirm Configuration"}
      </button>
    </div>
  );
};
