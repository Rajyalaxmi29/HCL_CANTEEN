import * as React from "react";
import { ArrowLeft, Check, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import FoodTypeIndicator from "@/components/ui/food-type-indicator";
import ItemBadge from "@/components/ui/item-badge";
import MenuItemMeta from "@/components/ui/menu-item-meta";

export interface AddOn {
  id: string;
  name: string;
  price: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: string;
  serves: string;
  highlights: string[];
  recommendation: string;
  foodTags: string[];
  image?: string;
  category: string;
  foodType: string;
  addOns: AddOn[];
}

interface MenuItemConfiguratorProps {
  categoryName: string;
  foodType: string;
  items: MenuItem[];
  existingItems?: MenuItem[];
  onItemsChange: (items: MenuItem[]) => void;
  onClose: () => void;
  onConfirm: () => void;
  isDark: boolean;
  style?: React.CSSProperties;
}

interface FormState {
  name: string;
  description: string;
  price: string;
  serves: string;
  customServes: string;
  highlights: string[];
  recommendation: string;
  foodTags: string[];
  image?: string;
  addOns: AddOn[];
}

const emptyForm: FormState = {
  name: "",
  description: "",
  price: "",
  serves: "",
  customServes: "",
  highlights: [],
  recommendation: "",
  foodTags: [],
  addOns: [],
};

const fieldStyle: React.CSSProperties = {
  width: "100%",
  minHeight: "38px",
  padding: "9px 11px",
  border: "1px solid var(--template-border)",
  borderRadius: "10px",
  background: "#ffffff",
  color: "#111827",
  font: "inherit",
  fontSize: "13px",
  outline: "none",
};

const highlightOptions = ["Highly Recommended", "Popular", "Chef's Special", "Best Seller", "Signature Dish", "New", "Customer Favourite", "Spicy", "Healthy Choice", "Family Favourite"];
const recommendationOptions = ["Recommended", "Highly Recommended", "Must Try"];
const servesOptions = ["1", "2", "3", "4", "5+"];
const foodTagOptions = ["Vegetarian", "Vegan", "Jain", "Gluten Free", "Sugar Free", "Low Calorie", "High Protein", "Healthy Choice"];

const SelectionChip: React.FC<{ label: string; selected: boolean; onClick: () => void; isDark?: boolean }> = ({ label, selected, onClick, isDark }) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={onClick}
    style={{
      minHeight: "28px",
      padding: "4px 8px",
      border: selected ? "1px solid #28704b" : isDark ? "1px solid rgba(255, 255, 255, 0.25)" : "1px solid var(--template-border)",
      borderRadius: "999px",
      background: selected
        ? (isDark ? "rgba(40, 112, 75, 0.4)" : "rgba(40, 112, 75, 0.14)")
        : (isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(255, 255, 255, 0.55)"),
      color: selected ? (isDark ? "#86efac" : "#28704b") : (isDark ? "#ffffff" : "var(--template-text)"),
      font: "inherit",
      fontSize: "10px",
      fontWeight: 700,
      cursor: "pointer",
    }}
  >
    {selected ? "✓ " : ""}{label}
  </button>
);

const isValidMenuItem = (item: MenuItem) => Boolean(item.name.trim() && item.description.trim() && Number.isFinite(Number(item.price)) && Number(item.price) > 0);

const MenuItemConfigurator: React.FC<MenuItemConfiguratorProps> = ({
  categoryName,
  foodType,
  items,
  existingItems = items,
  onItemsChange,
  onClose,
  onConfirm,
  isDark,
  style,
}) => {
  const [form, setForm] = React.useState<FormState>(emptyForm);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [addOnDraft, setAddOnDraft] = React.useState({ name: "", price: "" });
  const [editingAddOnId, setEditingAddOnId] = React.useState<string | null>(null);
  const [validationMessage, setValidationMessage] = React.useState("");
  const imageInputRef = React.useRef<HTMLInputElement>(null);
  const hasValidItems = items.some(isValidMenuItem);

  const activeFieldStyle: React.CSSProperties = React.useMemo(() => ({
    ...fieldStyle,
    background: "#ffffff",
    color: "#111827",
    border: isDark ? "1px solid rgba(255, 255, 255, 0.25)" : "1px solid var(--template-border)",
  }), [isDark]);

  const updateField = (field: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setValidationMessage("");
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const imageData = reader.result;
      if (typeof imageData !== "string") {
        setValidationMessage(`Could not read ${file.name}.`);
        return;
      }
      setForm((current) => ({ ...current, image: imageData }));
      setValidationMessage("");
    };
    reader.onerror = () => {
      console.error(`Could not read menu image: ${file.name}`, reader.error);
      setValidationMessage(`Could not read ${file.name}.`);
    };
    reader.readAsDataURL(file);
  };

  const clearForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setAddOnDraft({ name: "", price: "" });
    setEditingAddOnId(null);
    setValidationMessage("");
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const handleSubmit = () => {
    const price = Number(form.price);
    if (!form.name.trim()) {
      setValidationMessage("Item name is required.");
      return;
    }
    if (!form.description.trim()) {
      setValidationMessage("Description is required.");
      return;
    }
    if (!form.price.trim()) {
      setValidationMessage("Price is required.");
      return;
    }
    if (!Number.isFinite(price)) {
      setValidationMessage("Enter a valid price.");
      return;
    }
    if (price <= 0) {
      setValidationMessage("Price must be greater than 0.");
      return;
    }
    const serves = form.serves === "Custom" ? form.customServes.trim() : form.serves.trim();
    if (form.serves === "Custom" && (!serves || !Number.isFinite(Number(serves)) || Number(serves) <= 0)) {
      setValidationMessage("Enter a valid serving quantity greater than 0.");
      return;
    }
    if (
      existingItems.some(
        (current) =>
          current.id !== editingId &&
          current.name.trim().toLowerCase() === form.name.trim().toLowerCase(),
      )
    ) {
      setValidationMessage("This item already exists in this category.");
      return;
    }

    const item: MenuItem = {
      id: editingId ?? `${categoryName.toLowerCase()}-${Date.now()}`,
      name: form.name.trim(),
      description: form.description.trim(),
      price: form.price.trim(),
      serves,
      highlights: form.highlights,
      recommendation: form.recommendation,
      foodTags: form.foodTags,
      image: form.image,
      category: categoryName,
      foodType,
      addOns: form.addOns,
    };

    onItemsChange(editingId ? items.map((current) => (current.id === editingId ? item : current)) : [...items, item]);
    clearForm();
  };

  const handleEdit = (item: MenuItem) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      description: item.description,
      price: item.price,
      serves: item.serves,
      customServes: "",
      highlights: item.highlights ?? [],
      recommendation: item.recommendation ?? "",
      foodTags: item.foodTags ?? [],
      image: item.image,
      addOns: item.addOns ?? [],
    });
    setAddOnDraft({ name: "", price: "" });
    setEditingAddOnId(null);
    setValidationMessage("");
  };

  const handleRemoveImage = () => {
    setForm((current) => ({ ...current, image: undefined }));
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const saveAddOn = () => {
    const price = Number(addOnDraft.price);
    if (!addOnDraft.name.trim() || !addOnDraft.price.trim() || !Number.isFinite(price) || price < 0) {
      setValidationMessage("Enter an add-on name and a valid price before saving.");
      return;
    }

    const addOn: AddOn = {
      id: editingAddOnId ?? `${categoryName.toLowerCase()}-addon-${Date.now()}`,
      name: addOnDraft.name.trim(),
      price: addOnDraft.price.trim(),
    };
    setForm((current) => ({
      ...current,
      addOns: editingAddOnId
        ? current.addOns.map((item) => (item.id === editingAddOnId ? addOn : item))
        : [...current.addOns, addOn],
    }));
    setAddOnDraft({ name: "", price: "" });
    setEditingAddOnId(null);
    setValidationMessage("");
  };

  const editAddOn = (addOn: AddOn) => {
    setEditingAddOnId(addOn.id);
    setAddOnDraft({ name: addOn.name, price: addOn.price });
    setValidationMessage("");
  };

  const removeAddOn = (addOnId: string) => {
    setForm((current) => ({ ...current, addOns: current.addOns.filter((item) => item.id !== addOnId) }));
    if (editingAddOnId === addOnId) {
      setAddOnDraft({ name: "", price: "" });
      setEditingAddOnId(null);
    }
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: "72px 42px 28px",
        zIndex: 30,
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        padding: "30px 34px",
        border: "1px solid rgba(255, 255, 255, 0.55)",
        borderRadius: "28px",
        background: isDark ? "rgba(4, 17, 24, 0.97)" : "rgba(255, 252, 244, 0.97)",
        backdropFilter: "blur(18px) saturate(135%)",
        WebkitBackdropFilter: "blur(18px) saturate(135%)",
        boxShadow: "0 20px 60px rgba(25, 25, 25, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.7)",
        color: isDark ? "#ffffff" : "var(--template-text)",
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "14px", flexShrink: 0 }}>
        <button
          type="button"
          aria-label="Back to categories"
          onClick={onClose}
          style={{
            width: "38px",
            height: "38px",
            display: "grid",
            placeItems: "center",
            border: "1px solid var(--template-border)",
            borderRadius: "50%",
            background: "rgba(255, 255, 255, 0.82)",
            color: "var(--dashboard-input-text, #111827)",
            cursor: "pointer",
          }}
        >
          <ArrowLeft size={19} />
        </button>
        <div>
          <p style={{ margin: 0, fontSize: "11px", fontWeight: 800, letterSpacing: "0.16em", color: "var(--template-muted)" }}>
            CATEGORY CONFIGURATION
          </p>
          <h2 style={{ margin: "3px 0 0", fontSize: "25px", lineHeight: 1.05 }}>{categoryName}</h2>
          {foodType !== "General" && <FoodTypeIndicator foodType={foodType} />}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(320px, 0.9fr) minmax(0, 1.1fr)", gap: "22px", flex: 1, minHeight: 0, marginTop: "18px" }}>
        <div style={{ minHeight: 0, overflowY: "auto", paddingRight: "4px", scrollbarWidth: "none" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <h3 style={{ margin: "0 0 2px", fontSize: "15px" }}>Add Menu Item</h3>

            <label style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em" }}>
              ITEM NAME <span style={{ color: "#b42318" }}>*</span>
              <input value={form.name} onChange={(event) => updateField("name", event.target.value)} placeholder="Enter item name" style={{ ...activeFieldStyle, marginTop: "5px" }} />
            </label>

            <label style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em" }}>
              DESCRIPTION <span style={{ color: "#b42318" }}>*</span>
              <textarea value={form.description} onChange={(event) => updateField("description", event.target.value)} placeholder="Enter a short description of the dish" rows={2} style={{ ...activeFieldStyle, resize: "none", marginTop: "5px" }} />
            </label>

            <label style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em" }}>
              PRICE <span style={{ color: "#b42318" }}>*</span>
              <input type="number" min="0.01" step="0.01" value={form.price} onChange={(event) => updateField("price", event.target.value)} placeholder="e.g. ₹220" style={{ ...activeFieldStyle, marginTop: "5px" }} />
            </label>

            <label style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em" }}>
              SERVES (OPTIONAL)
              <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginTop: "5px" }}>
                {servesOptions.map((option) => <SelectionChip key={option} label={option} isDark={isDark} selected={form.serves === option} onClick={() => setForm((current) => ({ ...current, serves: option, customServes: "" }))} />)}
                <SelectionChip label="Custom" isDark={isDark} selected={form.serves === "Custom"} onClick={() => setForm((current) => ({ ...current, serves: "Custom" }))} />
              </div>
              {form.serves === "Custom" && <input value={form.customServes} onChange={(event) => setForm((current) => ({ ...current, customServes: event.target.value }))} placeholder="Enter number" style={{ ...activeFieldStyle, minHeight: "32px", padding: "7px 9px", marginTop: "5px" }} />}
            </label>

            <div style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em" }}>
              RECOMMENDATION (OPTIONAL)
              <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginTop: "5px" }}>
                {recommendationOptions.map((option) => <SelectionChip key={option} label={option} isDark={isDark} selected={form.recommendation === option} onClick={() => setForm((current) => ({ ...current, recommendation: current.recommendation === option ? "" : option }))} />)}
                <SelectionChip label="None" isDark={isDark} selected={!form.recommendation} onClick={() => setForm((current) => ({ ...current, recommendation: "" }))} />
              </div>
            </div>

            <div style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em" }}>
              ITEM HIGHLIGHTS (OPTIONAL)
              <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginTop: "5px" }}>
                {highlightOptions.map((option) => <SelectionChip key={option} label={option} isDark={isDark} selected={form.highlights.includes(option)} onClick={() => setForm((current) => ({ ...current, highlights: current.highlights.includes(option) ? current.highlights.filter((item) => item !== option) : [...current.highlights, option] }))} />)}
              </div>
            </div>

            <div style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em" }}>
              FOOD TAGS (OPTIONAL)
              <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginTop: "5px" }}>
                {foodTagOptions.map((option) => <SelectionChip key={option} label={option} isDark={isDark} selected={form.foodTags.includes(option)} onClick={() => setForm((current) => ({ ...current, foodTags: current.foodTags.includes(option) ? current.foodTags.filter((item) => item !== option) : [...current.foodTags, option] }))} />)}
              </div>
            </div>

            <label style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em" }}>
              FOOD IMAGE (OPTIONAL)
              <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageChange} style={{ display: "none" }} />
              <button type="button" onClick={() => imageInputRef.current?.click()} style={{ ...activeFieldStyle, display: "flex", alignItems: "center", gap: "7px", marginTop: "5px", cursor: "pointer", textAlign: "left" }}>
                <Upload size={15} /> {form.image ? "Change image" : "Upload image"}
              </button>
            </label>

            {form.image && (
              <div style={{ display: "flex", alignItems: "center", gap: "9px" }}>
                <img src={form.image} alt="Dish preview" style={{ width: "48px", height: "48px", objectFit: "cover", borderRadius: "8px" }} />
                <button type="button" onClick={handleRemoveImage} style={{ display: "inline-flex", alignItems: "center", gap: "4px", border: 0, background: "transparent", color: "var(--template-muted)", cursor: "pointer", font: "inherit", fontSize: "12px" }}>
                  <X size={14} /> Remove image
                </button>
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
              <span style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.08em" }}>ADD-ONS / EXTRAS (OPTIONAL)</span>
              {form.addOns.map((addOn) => (
                <div key={addOn.id} style={{ display: "flex", alignItems: "center", gap: "7px", padding: "7px 9px", border: "1px solid var(--template-border)", borderRadius: "9px", background: "var(--template-surface)" }}>
                  <span style={{ flex: 1, minWidth: 0, fontSize: "12px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{addOn.name}</span>
                  <span style={{ fontSize: "11px", fontWeight: 800 }}>₹{addOn.price}</span>
                  <button type="button" onClick={() => editAddOn(addOn)} aria-label={`Edit ${addOn.name}`} style={{ border: 0, background: "transparent", color: "var(--template-text)", cursor: "pointer", padding: "2px" }}><Pencil size={13} /></button>
                  <button type="button" onClick={() => removeAddOn(addOn.id)} aria-label={`Delete ${addOn.name}`} style={{ border: 0, background: "transparent", color: "#a33b35", cursor: "pointer", padding: "2px" }}><Trash2 size={13} /></button>
                </div>
              ))}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 84px auto", gap: "6px", alignItems: "end" }}>
                <label style={{ fontSize: "10px", fontWeight: 700 }}>
                  ADD-ON NAME
                  <input value={addOnDraft.name} onChange={(event) => setAddOnDraft((current) => ({ ...current, name: event.target.value }))} placeholder="Extra Raita" style={{ ...activeFieldStyle, minHeight: "34px", padding: "7px 9px", marginTop: "4px", fontSize: "12px" }} />
                </label>
                <label style={{ fontSize: "10px", fontWeight: 700 }}>
                  PRICE
                  <input type="number" min="0" step="0.01" value={addOnDraft.price} onChange={(event) => setAddOnDraft((current) => ({ ...current, price: event.target.value }))} placeholder="₹30" style={{ ...activeFieldStyle, minHeight: "34px", padding: "7px 9px", marginTop: "4px", fontSize: "12px" }} />
                </label>
                <button type="button" onClick={saveAddOn} style={{ minHeight: "34px", padding: "0 9px", border: 0, borderRadius: "9px", background: "var(--template-text)", color: isDark ? "#18212b" : "#fff", font: "inherit", fontSize: "11px", fontWeight: 800, cursor: "pointer" }}>{editingAddOnId ? "SAVE" : "+ ADD"}</button>
              </div>
              {editingAddOnId && <button type="button" onClick={() => { setAddOnDraft({ name: "", price: "" }); setEditingAddOnId(null); }} style={{ alignSelf: "flex-start", border: 0, background: "transparent", color: "var(--template-muted)", cursor: "pointer", font: "inherit", fontSize: "11px" }}><X size={12} /> Cancel add-on edit</button>}
            </div>

            {validationMessage && <p role="alert" style={{ margin: 0, color: "#a33b35", fontSize: "12px", fontWeight: 700 }}>{validationMessage}</p>}

            <div style={{ display: "flex", gap: "8px", marginTop: "3px" }}>
              <button type="button" onClick={handleSubmit} style={{ minHeight: "40px", display: "inline-flex", alignItems: "center", gap: "6px", padding: "0 15px", border: 0, borderRadius: "10px", background: "var(--template-text)", color: isDark ? "#18212b" : "#fff", font: "inherit", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}>
                {editingId ? <Check size={15} /> : <Plus size={15} />}
                {editingId ? "SAVE" : "ADD"}
              </button>
              {editingId && <button type="button" onClick={clearForm} style={{ minHeight: "40px", padding: "0 14px", border: "1px solid var(--template-border)", borderRadius: "10px", background: "transparent", color: "var(--template-text)", font: "inherit", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}>CANCEL</button>}
            </div>
          </div>
        </div>

        <div style={{ minHeight: 0, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexShrink: 0 }}>
            <h3 style={{ margin: 0, fontSize: "15px" }}>{categoryName.toUpperCase()} - {foodType.toUpperCase()} ITEMS</h3>
            <span style={{ fontSize: "11px", color: "var(--template-muted)" }}>{items.length} item{items.length === 1 ? "" : "s"}</span>
          </div>
          <div style={{ flex: 1, minHeight: 0, overflowY: "auto", marginTop: "10px", paddingRight: "4px", scrollbarWidth: "none" }}>
            {items.length === 0 ? (
              <div style={{ minHeight: "110px", display: "grid", placeItems: "center", padding: "20px", border: "1px dashed var(--template-border)", borderRadius: "14px", color: "var(--template-muted)", fontSize: "13px", textAlign: "center" }}>
                Add your first {foodType.toLowerCase()} {categoryName.toLowerCase()} item.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {items.map((item) => (
                  <div key={item.id} style={{ display: "grid", gridTemplateColumns: item.image ? "54px 1fr auto" : "1fr auto", gap: "10px", alignItems: "center", padding: "12px", border: "1px solid var(--template-border)", borderRadius: "14px", background: "var(--template-surface)", boxShadow: "0 7px 18px rgba(40, 50, 35, 0.08)" }}>
                    {item.image && <img src={item.image} alt="" style={{ width: "54px", height: "54px", objectFit: "cover", borderRadius: "9px" }} />}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                        <strong style={{ minWidth: 0, fontSize: "14px" }}>{item.name}</strong>
                        {item.foodType !== "General" && <FoodTypeIndicator foodType={item.foodType} />}
                      </div>
                      <span style={{ display: "block", marginTop: "3px", color: "var(--template-muted)", fontSize: "11px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.description || "No description"}</span>
                      <div style={{ marginTop: "5px" }}><MenuItemMeta price={item.price} serves={item.serves} priceColor={isDark ? "#ffffff" : "#18212b"} /></div>
                      {(item.highlights?.length > 0 || item.recommendation || item.foodTags?.length > 0) && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", marginTop: "5px" }}>
                          {[...(item.highlights ?? []), item.recommendation, ...(item.foodTags ?? [])].filter(Boolean).slice(0, 4).map((badge) => <ItemBadge key={badge} label={badge} />)}
                        </div>
                      )}
                      {item.addOns?.length > 0 && <span style={{ display: "block", marginTop: "4px", color: "var(--template-muted)", fontSize: "10px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Add-ons: {item.addOns.map((addOn) => `${addOn.name} +₹${addOn.price}`).join(", ")}</span>}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                      <button type="button" onClick={() => handleEdit(item)} aria-label={`Edit ${item.name}`} style={{ minHeight: "32px", display: "inline-flex", alignItems: "center", gap: "5px", padding: "0 9px", border: "1px solid var(--template-border)", borderRadius: "8px", background: "var(--template-surface)", color: "var(--template-text)", font: "inherit", fontSize: "11px", fontWeight: 700, cursor: "pointer" }}><Pencil size={13} /> Edit</button>
                      <button type="button" onClick={() => {
                        if (window.confirm(`Delete ${item.name} from ${categoryName}?`)) {
                          onItemsChange(items.filter((current) => current.id !== item.id));
                        }
                      }} aria-label={`Delete ${item.name}`} style={{ minHeight: "30px", display: "inline-flex", alignItems: "center", justifyContent: "center", padding: "0 9px", border: 0, background: "transparent", color: "#a33b35", cursor: "pointer" }}><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: "9px", marginTop: "14px", flexShrink: 0 }}>
        <button type="button" onClick={onConfirm} disabled={!hasValidItems} style={{ minHeight: "40px", display: "inline-flex", alignItems: "center", gap: "6px", padding: "0 16px", border: 0, borderRadius: "10px", background: hasValidItems ? "var(--template-text)" : "var(--template-border)", color: hasValidItems && isDark ? "#18212b" : "#fff", font: "inherit", fontSize: "12px", fontWeight: 800, cursor: hasValidItems ? "pointer" : "not-allowed", opacity: hasValidItems ? 1 : 0.72 }}><Check size={15} /> CONFIRM</button>
      </div>
    </div>
  );
};

export default MenuItemConfigurator;
