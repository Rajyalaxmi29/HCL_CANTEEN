import * as React from "react";
import { ArrowRight, Check, Pencil, Send, Utensils } from "lucide-react";
import type { MenuItem } from "@/components/ui/menu-item-configurator";
import FoodTypeIndicator from "@/components/ui/food-type-indicator";
import ItemBadge from "@/components/ui/item-badge";

interface PreviewSection {
  title: string;
  categories: string[];
  supportsDiet: boolean;
}

interface MenuPreviewProps {
  sections: PreviewSection[];
  itemsByCategory: Record<string, MenuItem[]>;
  restaurantName: string;
  tagline: string;
  templateName?: string;
  actionLabel?: string;
  showEditAction?: boolean;
  sent: boolean;
  onDashboard: () => void;
  onEdit: () => void;
  onSend: () => void;
  isDark: boolean;
  style?: React.CSSProperties;
}

interface ConfiguredGroup {
  foodType: "Veg" | "Non-Veg" | "General";
  items: MenuItem[];
}

interface ConfiguredCategory {
  category: string;
  supportsDiet: boolean;
  groups: ConfiguredGroup[];
}

const MenuPreview: React.FC<MenuPreviewProps> = ({
  sections,
  itemsByCategory,
  restaurantName,
  tagline,
  templateName,
  actionLabel = "CONFIRM & SEND",
  showEditAction = true,
  sent,
  onDashboard,
  onEdit,
  onSend,
  isDark,
  style,
}) => {
  const configuredCategories: ConfiguredCategory[] = sections.flatMap((section) =>
    section.categories.flatMap((category): ConfiguredCategory[] => {
      if (section.supportsDiet) {
        const groups: ConfiguredGroup[] = [
          { foodType: "Veg" as const, items: itemsByCategory[`${category}-Veg`] ?? [] },
          { foodType: "Non-Veg" as const, items: itemsByCategory[`${category}-Non-Veg`] ?? [] },
        ].filter((group) => group.items.length > 0);
        return groups.length > 0 ? [{ category, supportsDiet: true, groups }] : [];
      }

      const items = itemsByCategory[`${category}-General`] ?? [];
      return items.length > 0 ? [{ category, supportsDiet: false, groups: [{ foodType: "General", items }] }] : [];
    }),
  );
  const configuredCategoryKey = configuredCategories.map(({ category }) => category).join("|");
  const [selectedCategory, setSelectedCategory] = React.useState("");
  const [selectedFoodType, setSelectedFoodType] = React.useState<ConfiguredGroup["foodType"]>("General");

  React.useEffect(() => {
    if (configuredCategories.length === 0) {
      setSelectedCategory("");
      setSelectedFoodType("General");
      return;
    }

    const firstCategory = configuredCategories[0];
    setSelectedCategory((current) => configuredCategories.some(({ category }) => category === current) ? current : firstCategory.category);
    setSelectedFoodType((current) => firstCategory.groups.some((group) => group.foodType === current) ? current : firstCategory.groups[0].foodType);
  }, [configuredCategoryKey]);

  const activeCategory = configuredCategories.find(({ category }) => category === selectedCategory) ?? configuredCategories[0];
  const activeGroup = activeCategory?.groups.find(({ foodType }) => foodType === selectedFoodType) ?? activeCategory?.groups[0];

  return (
    <div
      style={{
        position: "absolute",
        inset: "72px 42px 28px",
        zIndex: 25,
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        padding: "30px 34px",
        border: "1px solid rgba(255, 255, 255, 0.55)",
        borderRadius: "28px",
        background: isDark ? "rgba(4, 17, 24, 0.58)" : "var(--template-panel)",
        backdropFilter: "blur(18px) saturate(135%)",
        WebkitBackdropFilter: "blur(18px) saturate(135%)",
        boxShadow: "0 20px 60px rgba(25, 25, 25, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.7)",
        color: isDark ? "#ffffff" : "var(--template-text)",
        animation: "menuStateIn 180ms ease-out both",
        ...style,
      }}
    >
      {sent ? (
        <div style={{ flex: 1, display: "grid", placeItems: "center", textAlign: "center" }}>
          <div style={{ maxWidth: "430px" }}>
            <div
              style={{
                width: "58px",
                height: "58px",
                display: "grid",
                placeItems: "center",
                margin: "0 auto 16px",
                borderRadius: "50%",
                background: "#28704b",
                color: "#ffffff",
                animation: "menuStateIn 240ms ease-out both",
              }}
            >
              <Check size={30} strokeWidth={3} />
            </div>
            <h1 style={{ margin: 0, fontSize: "26px" }}>MENU SENT SUCCESSFULLY</h1>
            <p style={{ margin: "10px 0 0", color: "var(--template-muted)", fontSize: "14px", lineHeight: 1.5 }}>
              Your restaurant menu has been sent to the Fleet Manager mock service.
              <br />The robot configuration is ready for deployment.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div style={{ flexShrink: 0 }}>
            <p style={{ margin: 0, fontSize: "12px", fontWeight: 800, letterSpacing: "0.16em", color: "var(--template-muted)" }}>
              MENU PREVIEW
            </p>
            <h1 style={{ margin: "5px 0 0", color: "var(--template-heading)", fontSize: "28px", lineHeight: 1.05, fontWeight: 700 }}>{restaurantName || "Restaurant menu"}</h1>
            <p style={{ margin: "6px 0 0", color: "var(--template-muted)", fontSize: "12px" }}>
              {tagline || "How your menu will appear on the robot"}
            </p>
            {templateName && <p style={{ margin: "4px 0 0", color: "var(--template-muted)", fontSize: "10px", fontWeight: 700 }}>Template: {templateName}</p>}
          </div>

          <div style={{ flexShrink: 0, marginTop: "10px" }}>
            <div style={{ overflowX: "auto", overflowY: "hidden", paddingBottom: "5px", scrollbarWidth: "none", whiteSpace: "nowrap" }}>
              <div style={{ display: "flex", justifyContent: "center", gap: "7px", width: "max-content", minWidth: "100%" }}>
                {configuredCategories.map(({ category }) => {
                  const selected = category === activeCategory?.category;
                  return (
                    <div key={category} style={{ flex: "0 0 auto" }}>
                      <button
                        type="button"
                        onClick={() => {
                          const nextCategory = configuredCategories.find((item) => item.category === category);
                          setSelectedCategory(category);
                          setSelectedFoodType(nextCategory?.groups[0]?.foodType ?? "General");
                        }}
                        style={{ minHeight: "30px", display: "inline-flex", alignItems: "center", gap: "5px", padding: "0 10px", border: selected ? "1px solid #205b3c" : "1px solid var(--template-border)", borderRadius: "999px", background: selected ? "#205b3c" : "var(--template-surface)", color: selected ? "#ffffff" : "var(--template-heading)", font: "inherit", fontSize: "10px", fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}
                      >
                        <Utensils size={13} strokeWidth={1.8} color={selected ? "#ffffff" : "#f07b3f"} />
                        {category}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {activeCategory?.supportsDiet && activeCategory.groups.length > 0 && (
              <div style={{ display: "flex", gap: "5px", marginTop: "4px" }}>
                {activeCategory.groups.map((group) => {
                  const selected = group.foodType === activeGroup?.foodType;
                  return (
                    <button
                      key={group.foodType}
                      type="button"
                      onClick={() => setSelectedFoodType(group.foodType)}
                      style={{ minHeight: "27px", padding: "0 8px", border: selected ? "1px solid #205b3c" : "1px solid var(--template-border)", borderRadius: "999px", background: "transparent", color: selected ? "#28704b" : "var(--template-text)", font: "inherit", fontSize: "9px", fontWeight: 800, cursor: "pointer" }}
                    >
                      <FoodTypeIndicator foodType={group.foodType} selected={selected} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div style={{ flex: 1, minHeight: 0, overflowY: "auto", marginTop: "6px", paddingRight: "7px", scrollbarWidth: "none" }}>
            {!activeCategory || !activeGroup ? (
              <div style={{ padding: "28px", border: "1px dashed var(--template-border)", borderRadius: "14px", color: "var(--template-muted)", textAlign: "center", fontSize: "13px" }}>
                No configured menu items yet.
              </div>
            ) : (
              <section key={`${activeCategory.category}-${activeGroup.foodType}`} style={{ animation: "menuStateIn 140ms ease-out both" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "2px", paddingBottom: "6px" }}>
                  {activeGroup.items.map((item) => (
                    <div key={item.id} style={{ display: "grid", gridTemplateColumns: item.image ? "minmax(0, 1fr) 165px" : "1fr", gap: "12px", alignItems: "center", padding: "9px 0", borderBottom: "1px dashed var(--template-border)", background: "var(--template-surface)" }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                          {item.foodType !== "General" && <FoodTypeIndicator foodType={item.foodType} />}
                          <strong style={{ minWidth: 0, color: "var(--template-heading)", fontSize: "14px", lineHeight: 1.08, fontWeight: 800 }}>{item.name}</strong>
                          {(item.highlights?.length > 0 || item.recommendation || item.foodTags?.length > 0) && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "3px" }}>
                              {[...(item.highlights ?? []), item.recommendation, ...(item.foodTags ?? [])].filter(Boolean).slice(0, 2).map((badge) => <ItemBadge key={badge} label={badge} />)}
                            </div>
                          )}
                        </div>
                        <div style={{ marginTop: "4px", color: "var(--template-heading)", fontSize: "13px", fontWeight: 500 }}>₹ {item.price}{item.serves ? `  ·  Serves ${item.serves}` : ""}</div>
                        {item.description && <span style={{ display: "block", maxWidth: "620px", marginTop: "6px", color: "var(--template-muted)", fontSize: "10px", lineHeight: 1.25 }}>{item.description} <span style={{ color: "#f26f2c", whiteSpace: "nowrap" }}>Read More</span></span>}
                        {item.addOns?.length > 0 && (
                          <div style={{ marginTop: "5px", color: "var(--template-muted)", fontSize: "10px", lineHeight: 1.35 }}>
                            <span style={{ display: "block", fontWeight: 800 }}>Add-ons</span>
                            {item.addOns.map((addOn) => <span key={addOn.id} style={{ display: "block" }}>• {addOn.name} +₹{addOn.price}</span>)}
                          </div>
                        )}
                      </div>
                      {item.image && <div style={{ width: "165px", height: "74px", overflow: "hidden", borderRadius: "9px", background: "rgba(255, 250, 240, 0.72)" }}><img src={item.image} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} /></div>}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </>
      )}

      <div style={{ display: "flex", justifyContent: "flex-end", gap: "9px", marginTop: "14px", flexShrink: 0 }}>
        {sent ? (
          <>
            <button type="button" onClick={onEdit} style={{ minHeight: "40px", display: "inline-flex", alignItems: "center", gap: "6px", padding: "0 16px", border: "1px solid var(--template-border)", borderRadius: "10px", background: "var(--template-surface)", color: "var(--template-text)", font: "inherit", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}><Pencil size={15} /> EDIT MENU</button>
            <button type="button" onClick={onDashboard} style={{ minHeight: "40px", display: "inline-flex", alignItems: "center", gap: "6px", padding: "0 16px", border: 0, borderRadius: "10px", background: "var(--template-text)", color: isDark ? "#18212b" : "#ffffff", font: "inherit", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}>OPEN DASHBOARD <ArrowRight size={15} /></button>
          </>
        ) : (
          <>
            {showEditAction && <button type="button" onClick={onEdit} style={{ minHeight: "40px", display: "inline-flex", alignItems: "center", gap: "6px", padding: "0 16px", border: "1px solid var(--template-border)", borderRadius: "10px", background: "var(--template-surface)", color: "var(--template-text)", font: "inherit", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}><Pencil size={15} /> EDIT MENU</button>}
            <button type="button" onClick={onSend} style={{ minHeight: "40px", display: "inline-flex", alignItems: "center", gap: "6px", padding: "0 16px", border: 0, borderRadius: "10px", background: "var(--template-text)", color: isDark ? "#18212b" : "#ffffff", font: "inherit", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}><Send size={15} /> {actionLabel}</button>
          </>
        )}
      </div>
    </div>
  );
};

export default MenuPreview;
