import React, { useRef, useState, useCallback, useEffect } from "react";
import { Upload, X, Film } from "lucide-react";

export interface MediaFiles {
  logo: File[];
  photos: File[];
  videos: File[];
  ads: File[];
}

interface RestaurantMediaUploadProps {
  mediaFiles: MediaFiles;
  onMediaChange: (media: MediaFiles) => void;
  onContinue: () => void;
  onSkip: () => void;
  isLoading?: boolean;
}

interface UploadSectionConfig {
  key: keyof MediaFiles;
  label: string;
  placeholder: string;
  accept: string;
}

const UPLOAD_SECTIONS: UploadSectionConfig[] = [
  {
    key: "logo",
    label: "Restaurant Logo",
    placeholder: "Upload restaurant logo (PNG, JPG, SVG)",
    accept: "image/*",
  },
  {
    key: "photos",
    label: "Restaurant Photos",
    placeholder: "Upload restaurant photos (JPG, PNG)",
    accept: "image/*",
  },
  {
    key: "videos",
    label: "Restaurant Promotional Videos",
    placeholder: "Upload restaurant-related videos (MP4, MOV)",
    accept: "video/*",
  },
  {
    key: "ads",
    label: "Advertisements",
    placeholder: "Upload advertisement images or videos",
    accept: "image/*,video/*",
  },
];

function isImageFile(file: File): boolean {
  return (
    file.type.startsWith("image/") ||
    /\.(jpe?g|png|gif|webp|avif|bmp|svg)$/i.test(file.name)
  );
}

const MediaItemPreview: React.FC<{ file: File }> = ({ file }) => {
  const isImg = isImageFile(file);
  const [url, setUrl] = useState<string>("");

  useEffect(() => {
    if (!isImg) return;
    let objectUrl = "";
    try {
      objectUrl = URL.createObjectURL(file);
      setUrl(objectUrl);
    } catch {
      // fallback
    }

    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [file, isImg]);

  if (isImg && url) {
    return (
      <img
        src={url}
        alt={file.name}
        style={{
          width: "24px",
          height: "24px",
          objectFit: "cover",
          borderRadius: "5px",
          flexShrink: 0,
        }}
      />
    );
  }

  return (
    <Film
      size={15}
      strokeWidth={1.8}
      color="#4b5563"
      style={{ flexShrink: 0 }}
    />
  );
};

function UploadRow({
  config,
  files,
  onAdd,
  onRemove,
}: {
  config: UploadSectionConfig;
  files: File[];
  onAdd: (files: FileList) => void;
  onRemove: (index: number) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  const handleClick = () => {
    inputRef.current?.click();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onAdd(e.target.files);
    }
    e.target.value = "";
  };

  return (
    <label
      style={{
        display: "grid",
        gap: "7px",
        fontSize: "12px",
        fontWeight: 700,
        color: "#ffffff",
        letterSpacing: "0.04em",
      }}
    >
      <span>{config.label}</span>

      {/* The White Box styled same-to-same as Restaurant Details inputs */}
      <div
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          width: "100%",
          minHeight: "42px",
          maxHeight: "115px",
          overflowY: "auto",
          scrollbarWidth: "thin",
          padding: files.length > 0 ? "6px 10px" : "0 14px",
          border: isHovered
            ? "1px solid rgba(255, 255, 255, 0.6)"
            : "1px solid rgba(255, 255, 255, 0.34)",
          borderRadius: "12px",
          background: isHovered
            ? "rgba(255, 255, 255, 0.82)"
            : "rgba(255, 255, 255, 0.72)",
          color: "#111827",
          font: "inherit",
          fontSize: "14px",
          display: "flex",
          alignItems: files.length > 0 ? "flex-start" : "center",
          cursor: "pointer",
          boxSizing: "border-box",
          transition: "background 0.2s ease, border-color 0.2s ease",
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept={config.accept}
          multiple
          onChange={handleChange}
          style={{ display: "none" }}
        />

        {files.length === 0 ? (
          /* Placeholder state inside white box */
          <div
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
            }}
          >
            <span
              style={{
                color: "#6b7280",
                fontSize: "14px",
                fontWeight: 400,
                userSelect: "none",
              }}
            >
              {config.placeholder}
            </span>
            <Upload size={16} color="#6b7280" style={{ flexShrink: 0 }} />
          </div>
        ) : (
          /* Uploaded content inside white box: wraps down onto multiple lines */
          <div
            style={{
              width: "100%",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "6px",
              padding: "2px 0",
            }}
          >
            {files.map((file, idx) => (
              <div
                key={`${file.name}-${idx}`}
                onClick={(e) => e.stopPropagation()}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "#ffffff",
                  border: "1px solid rgba(0, 0, 0, 0.12)",
                  borderRadius: "8px",
                  padding: "3px 8px 3px 6px",
                  flexShrink: 0,
                  maxWidth: "200px",
                  boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)",
                }}
              >
                <MediaItemPreview file={file} />
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "#111827",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    maxWidth: "100px",
                  }}
                  title={file.name}
                >
                  {file.name}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(idx);
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "2px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#9ca3af",
                    transition: "color 0.15s ease",
                    borderRadius: "4px",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = "#ef4444")}
                  onMouseLeave={(e) => (e.currentTarget.style.color = "#9ca3af")}
                  aria-label={`Remove ${file.name}`}
                >
                  <X size={13} strokeWidth={2.2} />
                </button>
              </div>
            ))}

            {/* Add more button inside the white box */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleClick();
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "4px",
                background: "rgba(255, 255, 255, 0.7)",
                border: "1px dashed rgba(0, 0, 0, 0.28)",
                borderRadius: "8px",
                padding: "4px 8px",
                fontSize: "11px",
                fontWeight: 700,
                color: "#374151",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <Upload size={12} strokeWidth={2.2} />
              <span>Add</span>
            </button>
          </div>
        )}
      </div>
    </label>
  );
}

export const RestaurantMediaUpload: React.FC<RestaurantMediaUploadProps> = ({
  mediaFiles,
  onMediaChange,
  onContinue,
  onSkip,
  isLoading,
}) => {
  const handleAdd = useCallback(
    (key: keyof MediaFiles, fileList: FileList) => {
      const newFiles = Array.from(fileList);
      onMediaChange({
        ...mediaFiles,
        [key]: [...mediaFiles[key], ...newFiles],
      });
      if (key === "logo" && newFiles[0]) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const res = e.target?.result as string;
          if (res) {
            try {
              localStorage.setItem("restaurantLogoUrl", res);
            } catch (err) {
              console.error("Could not save logo to localStorage", err);
            }
          }
        };
        reader.readAsDataURL(newFiles[0]);
      }
    },
    [mediaFiles, onMediaChange]
  );

  const handleRemove = useCallback(
    (key: keyof MediaFiles, index: number) => {
      const updated = [...mediaFiles[key]];
      updated.splice(index, 1);
      onMediaChange({
        ...mediaFiles,
        [key]: updated,
      });
      if (key === "logo") {
        if (updated.length === 0) {
          try {
            localStorage.removeItem("restaurantLogoUrl");
          } catch (err) {
            console.error("Could not remove logo from localStorage", err);
          }
        } else if (updated[0]) {
          const reader = new FileReader();
          reader.onload = (e) => {
            const res = e.target?.result as string;
            if (res) {
              try {
                localStorage.setItem("restaurantLogoUrl", res);
              } catch (err) {
                console.error("Could not save logo to localStorage", err);
              }
            }
          };
          reader.readAsDataURL(updated[0]);
        }
      }
    },
    [mediaFiles, onMediaChange]
  );

  const [skipHovered, setSkipHovered] = useState(false);

  return (
    <div
      style={{
        width: "100%",
        maxWidth: "560px",
        maxHeight: "550px",
        overflowY: "auto",
        scrollbarWidth: "none",
        padding: "20px 28px 18px",
        border: "1px solid rgba(255, 255, 255, 0.55)",
        borderRadius: "28px",
        background: "rgba(255, 255, 255, 0.14)",
        backdropFilter: "blur(18px) saturate(135%)",
        WebkitBackdropFilter: "blur(18px) saturate(135%)",
        boxShadow:
          "0 20px 60px rgba(25, 25, 25, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.7)",
        color: "#ffffff",
      }}
    >
      {/* Heading */}
      <div style={{ marginBottom: "16px" }}>
        <h1
          style={{
            margin: 0,
            fontSize: "34px",
            lineHeight: 1,
            fontWeight: 700,
            letterSpacing: "-0.04em",
            color: "#ffffff",
          }}
        >
          Restaurant Media
        </h1>
        <p
          style={{
            margin: "6px 0 0",
            fontSize: "14px",
            color: "rgba(255, 255, 255, 0.72)",
            lineHeight: 1.4,
          }}
        >
          Upload logo, photos, promotional videos, or advertisements.
        </p>
      </div>

      {/* Media Fields - Vertical layout matching Restaurant Details */}
      <div style={{ display: "grid", gap: "12px" }}>
        {UPLOAD_SECTIONS.map((config) => (
          <UploadRow
            key={config.key}
            config={config}
            files={mediaFiles[config.key]}
            onAdd={(fileList) => handleAdd(config.key, fileList)}
            onRemove={(index) => handleRemove(config.key, index)}
          />
        ))}
      </div>

      {/* Bottom actions: SKIP and CONTINUE */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: "24px",
        }}
      >
        <button
          type="button"
          onClick={onSkip}
          disabled={isLoading}
          onMouseEnter={() => setSkipHovered(true)}
          onMouseLeave={() => setSkipHovered(false)}
          style={{
            background: "none",
            border: "none",
            cursor: isLoading ? "not-allowed" : "pointer",
            fontSize: "13px",
            fontWeight: 800,
            letterSpacing: "0.06em",
            color: skipHovered && !isLoading
              ? "#ffffff"
              : "rgba(255, 255, 255, 0.6)",
            opacity: isLoading ? 0.4 : 1,
            padding: "0 6px",
            transition: "color 0.2s ease, opacity 0.2s ease",
          }}
        >
          SKIP
        </button>

        <button
          type="button"
          onClick={onContinue}
          disabled={isLoading}
          style={{
            minHeight: "42px",
            padding: "0 18px",
            border: 0,
            borderRadius: "12px",
            background: "#ffffff",
            color: "#111827",
            font: "inherit",
            fontSize: "13px",
            fontWeight: 800,
            letterSpacing: "0.06em",
            cursor: isLoading ? "not-allowed" : "pointer",
            opacity: isLoading ? 0.6 : 1,
            transition: "opacity 0.2s ease, transform 0.1s ease",
          }}
        >
          CONTINUE
        </button>
      </div>
    </div>
  );
};
