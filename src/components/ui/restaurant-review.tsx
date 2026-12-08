import React, { useState, useEffect } from "react";
import { Store, Image, Film, Tag, FileText, Sparkles } from "lucide-react";
import type { MediaFiles } from "./restaurant-media-upload";

interface RestaurantReviewProps {
  restaurantName: string;
  tagline: string;
  description: string;
  highlight: string;
  mediaFiles: MediaFiles;
  onEditDetails: () => void;
  onConfirmSubmit: () => void;
  isSubmitting: boolean;
}

interface DetailRow {
  label: string;
  value: string;
  icon: React.ReactNode;
}

const labelStyle: React.CSSProperties = {
  fontSize: "12px",
  fontWeight: 600,
  textTransform: "uppercase",
  letterSpacing: "0.04em",
  color: "rgba(255,255,255,0.5)",
  margin: 0,
  lineHeight: 1.3,
};

const valueStyle: React.CSSProperties = {
  fontSize: "14px",
  color: "#ffffff",
  margin: "2px 0 0 0",
  lineHeight: 1.4,
  wordBreak: "break-word",
};

function isImageFile(file: File): boolean {
  return (
    file.type.startsWith("image/") ||
    /\.(jpe?g|png|gif|webp|avif|bmp|svg)$/i.test(file.name)
  );
}

const FileThumbnail: React.FC<{
  file: File;
  alt: string;
}> = ({ file, alt }) => {
  const [src, setSrc] = useState<string>("");

  useEffect(() => {
    let url = "";
    try {
      url = URL.createObjectURL(file);
      setSrc(url);
    } catch {
      // fallback
    }

    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [file]);

  if (!src) {
    return (
      <div
        style={{
          width: "36px",
          height: "36px",
          borderRadius: "8px",
          background: "rgba(255, 255, 255, 0.12)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <Image size={16} color="rgba(255, 255, 255, 0.5)" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      style={{
        width: "36px",
        height: "36px",
        objectFit: "cover",
        borderRadius: "8px",
        flexShrink: 0,
        border: "1px solid rgba(255, 255, 255, 0.25)",
      }}
    />
  );
};

export const RestaurantReview: React.FC<RestaurantReviewProps> = ({
  restaurantName,
  tagline,
  description,
  highlight,
  mediaFiles,
  onEditDetails,
  onConfirmSubmit,
  isSubmitting,
}) => {
  const [editHovered, setEditHovered] = useState(false);
  const [submitHovered, setSubmitHovered] = useState(false);

  // --- Build detail rows ---
  const details: DetailRow[] = [
    {
      label: "Restaurant Name",
      value: restaurantName,
      icon: <Store size={14} strokeWidth={1.8} color="rgba(255,255,255,0.5)" />,
    },
  ];
  if (tagline) {
    details.push({
      label: "Tagline",
      value: tagline,
      icon: <Tag size={14} strokeWidth={1.8} color="rgba(255,255,255,0.5)" />,
    });
  }
  if (description) {
    details.push({
      label: "Description",
      value: description,
      icon: <FileText size={14} strokeWidth={1.8} color="rgba(255,255,255,0.5)" />,
    });
  }
  if (highlight) {
    details.push({
      label: "Restaurant Highlight",
      value: highlight,
      icon: <Sparkles size={14} strokeWidth={1.8} color="rgba(255,255,255,0.5)" />,
    });
  }

  // --- Media counts & files ---
  const logoFile = mediaFiles.logo && mediaFiles.logo.length > 0 ? mediaFiles.logo[0] : null;
  const photoFiles = mediaFiles.photos;
  const videoFiles = mediaFiles.videos;
  const adFiles = mediaFiles.ads;
  const adImageFiles = adFiles.filter(isImageFile);

  const photoCount = photoFiles.length;
  const videoCount = videoFiles.length;
  const adCount = adFiles.length;
  const hasMedia = (logoFile ? 1 : 0) + photoCount + videoCount + adCount > 0;

  return (
    <div
      style={{
        width: "100%",
        maxWidth: "680px",
        maxHeight: "550px",
        overflowY: "auto",
        scrollbarWidth: "none",
        padding: "24px 28px 20px",
        border: "1px solid rgba(255, 255, 255, 0.55)",
        borderRadius: "28px",
        background: "rgba(255, 255, 255, 0.14)",
        backdropFilter: "blur(18px) saturate(135%)",
        WebkitBackdropFilter: "blur(18px) saturate(135%)",
        boxShadow:
          "0 20px 60px rgba(25, 25, 25, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.7)",
        color: "#ffffff",
        display: "flex",
        flexDirection: "column",
        gap: "14px",
      }}
    >
      {/* Heading */}
      <div>
        <h1
          style={{
            fontSize: "34px",
            fontWeight: 700,
            letterSpacing: "-0.04em",
            color: "#ffffff",
            margin: 0,
            lineHeight: 1.15,
          }}
        >
          Review &amp; Confirm
        </h1>
        <p
          style={{
            fontSize: "14px",
            color: "rgba(255,255,255,0.7)",
            margin: "6px 0 0 0",
            lineHeight: 1.4,
          }}
        >
          Review your restaurant information before submitting.
        </p>
      </div>

      {/* Restaurant Details Section */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          background: "rgba(255,255,255,0.06)",
          borderRadius: "16px",
          padding: "14px 16px",
        }}
      >
        {details.map((detail) => (
          <div
            key={detail.label}
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
            }}
          >
            <div
              style={{
                marginTop: "1px",
                flexShrink: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "24px",
                height: "24px",
                borderRadius: "6px",
                background: "rgba(255,255,255,0.08)",
              }}
            >
              {detail.icon}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={labelStyle}>{detail.label}</p>
              {detail.label === "Restaurant Name" && logoFile ? (
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "3px" }}>
                  <FileThumbnail
                    file={logoFile}
                    alt="Restaurant Logo"
                  />
                  <p
                    style={{
                      ...valueStyle,
                      margin: 0,
                      fontSize: "16px",
                      fontWeight: 700,
                      letterSpacing: "-0.01em",
                    }}
                  >
                    {detail.value}
                  </p>
                </div>
              ) : (
                <p style={valueStyle}>{detail.value}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Media Summary Section */}
      {hasMedia && (
        <div
          style={{
            background: "rgba(255,255,255,0.06)",
            borderRadius: "16px",
            padding: "14px 16px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          {/* Counts */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              flexWrap: "wrap",
            }}
          >
            {logoFile && (
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <Image size={14} strokeWidth={1.8} color="rgba(255,255,255,0.55)" />
                <span style={{ fontSize: "13px", color: "rgba(255,255,255,0.8)" }}>
                  1 logo
                </span>
              </div>
            )}
            {photoCount > 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <Image size={14} strokeWidth={1.8} color="rgba(255,255,255,0.55)" />
                <span style={{ fontSize: "13px", color: "rgba(255,255,255,0.8)" }}>
                  {photoCount} photo{photoCount !== 1 ? "s" : ""}
                </span>
              </div>
            )}
            {videoCount > 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <Film size={14} strokeWidth={1.8} color="rgba(255,255,255,0.55)" />
                <span style={{ fontSize: "13px", color: "rgba(255,255,255,0.8)" }}>
                  {videoCount} video{videoCount !== 1 ? "s" : ""}
                </span>
              </div>
            )}
            {adCount > 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <Image size={14} strokeWidth={1.8} color="rgba(255,255,255,0.55)" />
                <span style={{ fontSize: "13px", color: "rgba(255,255,255,0.8)" }}>
                  {adCount} advertisement{adCount !== 1 ? "s" : ""}
                </span>
              </div>
            )}
          </div>

          {/* Thumbnails row */}
          {(photoFiles.length > 0 || adImageFiles.length > 0) && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "6px",
                maxHeight: "84px",
                overflowY: "auto",
                scrollbarWidth: "thin",
                paddingBottom: "2px",
              }}
            >
              {photoFiles.map((file, i) => (
                <FileThumbnail
                  key={`photo-${file.name}-${file.size}-${i}`}
                  file={file}
                  alt={`Photo ${i + 1}`}
                />
              ))}
              {adImageFiles.map((file, i) => (
                <FileThumbnail
                  key={`ad-${file.name}-${file.size}-${i}`}
                  file={file}
                  alt={`Ad ${i + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bottom Actions */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: "2px",
        }}
      >
        <button
          onClick={onEditDetails}
          onMouseEnter={() => setEditHovered(true)}
          onMouseLeave={() => setEditHovered(false)}
          style={{
            background: editHovered
              ? "rgba(255,255,255,0.08)"
              : "transparent",
            border: "1px solid rgba(255,255,255,0.4)",
            borderRadius: "12px",
            minHeight: "42px",
            padding: "0 18px",
            fontSize: "12px",
            fontWeight: 800,
            letterSpacing: "0.06em",
            color: "#ffffff",
            cursor: "pointer",
            transition: "background 0.2s ease",
          }}
        >
          EDIT DETAILS
        </button>
        <button
          onClick={onConfirmSubmit}
          disabled={isSubmitting}
          onMouseEnter={() => setSubmitHovered(true)}
          onMouseLeave={() => setSubmitHovered(false)}
          style={{
            background:
              isSubmitting
                ? "#ffffff"
                : submitHovered
                  ? "rgba(255,255,255,0.92)"
                  : "#ffffff",
            color: "#111827",
            border: "none",
            borderRadius: "12px",
            minHeight: "42px",
            padding: "0 18px",
            fontSize: "13px",
            fontWeight: 800,
            letterSpacing: "0.06em",
            cursor: isSubmitting ? "not-allowed" : "pointer",
            opacity: isSubmitting ? 0.5 : 1,
            transition: "background 0.2s ease, opacity 0.2s ease",
          }}
        >
          {isSubmitting ? "SUBMITTING..." : "CONFIRM & SUBMIT"}
        </button>
      </div>
    </div>
  );
};
