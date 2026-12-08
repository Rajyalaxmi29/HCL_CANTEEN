import React from "react";
import { cn } from "@/lib/utils";

interface GradientBlurBgProps {
  children?: React.ReactNode;
}

export const GradientBlurBg: React.FC<GradientBlurBgProps> = ({ children }) => {
  return (
    <div
      style={{
        width: "1024px",
        height: "600px",
        position: "relative",
        overflow: "hidden",
        backgroundColor: "white",
      }}
    >
      {/* Purple Corner Grid Background */}
      <div
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: `
            linear-gradient(to right, #f0f0f0 1px, transparent 1px),
            linear-gradient(to bottom, #f0f0f0 1px, transparent 1px),
            radial-gradient(circle 600px at 0% 200px, #d5c5ff, transparent),
            radial-gradient(circle 600px at 100% 200px, #d5c5ff, transparent)
          `,
          backgroundSize: "20px 20px, 20px 20px, 100% 100%, 100% 100%",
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

export const Component = GradientBlurBg;
