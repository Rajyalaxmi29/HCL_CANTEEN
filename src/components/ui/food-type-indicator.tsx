import * as React from "react";

interface FoodTypeIndicatorProps {
  foodType: string;
  selected?: boolean;
}

const FoodTypeIndicator: React.FC<FoodTypeIndicatorProps> = ({ foodType, selected = false }) => {
  const isVeg = foodType.toLowerCase() === "veg";
  const color = isVeg ? "#28704b" : "#a33b35";
  const label = isVeg ? "Veg" : "Non-Veg";

  return (
    <span
      aria-label={label}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        color: selected ? "inherit" : color,
        fontSize: "10px",
        fontWeight: 800,
        lineHeight: 1,
        whiteSpace: "nowrap",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: "14px",
          height: "14px",
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
          border: `1.5px solid ${color}`,
          borderRadius: "3px",
          background: selected ? "rgba(255, 255, 255, 0.82)" : "transparent",
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: "5px",
            height: "5px",
            borderRadius: "50%",
            background: color,
          }}
        />
      </span>
      <span style={{ color, fontWeight: 800 }}>{label}</span>
    </span>
  );
};

export default FoodTypeIndicator;
