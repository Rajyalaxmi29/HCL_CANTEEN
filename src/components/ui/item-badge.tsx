import * as React from "react";
import { Award, ChefHat, Flame, Heart, Leaf, Sparkles, Star, Trophy, Utensils, WandSparkles } from "lucide-react";

interface ItemBadgeProps {
  label: string;
}

const badgeIcons: Record<string, React.ElementType> = {
  "Highly Recommended": Star,
  Popular: Flame,
  "Chef's Special": ChefHat,
  "Best Seller": Trophy,
  "Signature Dish": Sparkles,
  New: WandSparkles,
  "Customer Favourite": Heart,
  Spicy: Flame,
  "Healthy Choice": Leaf,
  "Family Favourite": Heart,
  "Must Try": Award,
  Recommended: Star,
  Vegetarian: Leaf,
  Vegan: Leaf,
  Jain: Leaf,
  "Gluten Free": Utensils,
  "Sugar Free": Sparkles,
  "Low Calorie": Leaf,
  "High Protein": Utensils,
};

const ItemBadge: React.FC<ItemBadgeProps> = ({ label }) => {
  const Icon = badgeIcons[label] ?? Sparkles;

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        padding: "3px 7px",
        border: "1px solid rgba(40, 112, 75, 0.25)",
        borderRadius: "999px",
        background: "rgba(40, 112, 75, 0.1)",
        color: "#28704b",
        fontSize: "9px",
        fontWeight: 800,
        lineHeight: 1.2,
        whiteSpace: "nowrap",
      }}
    >
      <Icon size={10} strokeWidth={2.4} />
      {label}
    </span>
  );
};

export default ItemBadge;
