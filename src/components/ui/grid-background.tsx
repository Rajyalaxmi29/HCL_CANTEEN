import React from "react";

interface GradientBackgroundProps {
  children?: React.ReactNode;
}

export const GradientBackground: React.FC<GradientBackgroundProps> = ({ children }) => {
  return (
    <div
      style={{
        width: "1024px",
        height: "600px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* New gradient background — white → indigo radial */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          background: "radial-gradient(125% 125% at 50% 10%, #fff 40%, #6366f1 100%)",
        }}
      />

      {/* Content overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {children}
      </div>
    </div>
  );
};

// Keep GridBackground as alias for backwards compatibility
export const GridBackground = GradientBackground;
export const Component = GradientBackground;
