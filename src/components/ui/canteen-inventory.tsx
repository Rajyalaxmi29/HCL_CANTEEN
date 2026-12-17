import React, { useMemo, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Info,
  Package,
  RefreshCw,
  Search,
  Utensils,
} from "lucide-react";
import type { ManagedMenu } from "@/components/ui/menu-management";
import type { MenuItem } from "@/components/ui/menu-item-configurator";
import FoodTypeIndicator from "@/components/ui/food-type-indicator";

export interface InventoryMenuItem extends MenuItem {
  stock?: number;
  lowStockThreshold?: number;
}

interface CanteenInventoryProps {
  menu: ManagedMenu;
  onUpdateStock: (itemId: string, payload: { stock?: number; restockBy?: number }) => Promise<void>;
  foreground: string;
  muted: string;
  border: string;
  cardSurface: string;
  tileSurface?: string;
  isDark: boolean;
}

type StockFilter = "All" | "In Stock" | "Low Stock" | "Out of Stock" | "Untracked";

export function extractMenuFoodItems(menu: ManagedMenu): InventoryMenuItem[] {
  const seen = new Set<string>();
  const items: InventoryMenuItem[] = [];

  for (const section of menu.sections) {
    for (const category of section.categories) {
      const keys = section.supportsDiet
        ? [`${category}-Veg`, `${category}-Non-Veg`]
        : [`${category}-General`];
      for (const key of keys) {
        const list = menu.itemsByCategory[key] ?? [];
        for (const item of list) {
          const uniqueKey = `${key}:${item.id}`;
          if (seen.has(uniqueKey)) continue;
          seen.add(uniqueKey);
          items.push(item as InventoryMenuItem);
        }
      }
    }
  }

  for (const [key, list] of Object.entries(menu.itemsByCategory)) {
    for (const item of list) {
      const uniqueKey = `${key}:${item.id}`;
      if (seen.has(uniqueKey)) continue;
      seen.add(uniqueKey);
      items.push(item as InventoryMenuItem);
    }
  }

  return items;
}

export function getStockStatus(item: InventoryMenuItem): "In Stock" | "Low Stock" | "Out of Stock" | "Untracked" {
  if (typeof item.stock !== "number" || !Number.isFinite(item.stock)) return "Untracked";
  if (item.stock <= 0) return "Out of Stock";
  const threshold = typeof item.lowStockThreshold === "number" ? item.lowStockThreshold : 5;
  if (item.stock <= threshold) return "Low Stock";
  return "In Stock";
}

export const CanteenInventory: React.FC<CanteenInventoryProps> = ({
  menu,
  onUpdateStock,
  foreground,
  muted,
  border,
  cardSurface,
  tileSurface,
}) => {
  const boxSurface = tileSurface || cardSurface;
  const [searchQuery, setSearchQuery] = useState("");
  const [stockFilter, setStockFilter] = useState<StockFilter>("All");
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<{ type: "error" | "success"; text: string } | null>(null);

  const foodItems = useMemo(() => extractMenuFoodItems(menu), [menu]);

  const stats = useMemo(() => {
    const trackedItems = foodItems.filter((item) => typeof item.stock === "number" && Number.isFinite(item.stock));
    const hasStockTracking = trackedItems.length > 0;
    const totalAvailableUnits = trackedItems.reduce((sum, item) => sum + Math.max(0, item.stock ?? 0), 0);
    const lowStockItems = trackedItems.filter((item) => getStockStatus(item) === "Low Stock");
    const outOfStockItems = trackedItems.filter((item) => getStockStatus(item) === "Out of Stock");
    const inStockItems = trackedItems.filter((item) => getStockStatus(item) === "In Stock");

    return {
      totalFoodItems: foodItems.length,
      hasStockTracking,
      totalAvailableUnits,
      inStockCount: inStockItems.length,
      lowStockItems,
      outOfStockItems,
    };
  }, [foodItems]);

  const stockAlerts = useMemo(() => {
    return [
      ...stats.outOfStockItems.map((item) => ({
        id: `out-${item.id}`,
        title: `${item.name} is out of stock`,
        detail: `${item.category} · 0 units remaining`,
        severity: "Critical" as const,
        color: "#ef4444",
      })),
      ...stats.lowStockItems.map((item) => ({
        id: `low-${item.id}`,
        title: `${item.name} running low`,
        detail: `${item.category} · ${item.stock} units left`,
        severity: "Medium" as const,
        color: "#f59e0b",
      })),
    ];
  }, [stats.lowStockItems, stats.outOfStockItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return foodItems.filter((item) => {
      const status = getStockStatus(item);
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      const matchesFilter = stockFilter === "All" || status === stockFilter;
      return matchesSearch && matchesFilter;
    });
  }, [foodItems, searchQuery, stockFilter]);

  const handleUpdateStock = async (item: InventoryMenuItem) => {
    const raw = (stockDrafts[item.id] ?? (typeof item.stock === "number" ? String(item.stock) : "")).trim();
    const parsed = Number(raw);
    if (!raw || !Number.isFinite(parsed) || parsed < 0) {
      setStatusNotice({ type: "error", text: `Enter a valid stock quantity (0 or greater) for "${item.name}".` });
      return;
    }
    setBusyItemId(item.id);
    setStatusNotice(null);
    try {
      await onUpdateStock(item.id, { stock: Math.floor(parsed) });
      setStatusNotice({ type: "success", text: `Updated stock for "${item.name}" to ${Math.floor(parsed)}.` });
    } catch (error) {
      setStatusNotice({
        type: "error",
        text: error instanceof Error ? error.message : `Could not update stock for "${item.name}".`,
      });
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRestock = async (item: InventoryMenuItem) => {
    setBusyItemId(item.id);
    setStatusNotice(null);
    try {
      await onUpdateStock(item.id, { restockBy: 10 });
      const nextValue = (typeof item.stock === "number" ? item.stock : 0) + 10;
      setStockDrafts((curr) => ({ ...curr, [item.id]: String(nextValue) }));
      setStatusNotice({ type: "success", text: `Restocked "${item.name}" (+10 units) in MongoDB.` });
    } catch (error) {
      setStatusNotice({
        type: "error",
        text: error instanceof Error ? error.message : `Could not restock "${item.name}".`,
      });
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        height: "100%",
        minHeight: 0,
        boxSizing: "border-box",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "10px", flexShrink: 0 }}>
        <div>
          <div style={{ fontSize: "15px", fontWeight: 900, color: foreground, lineHeight: 1 }}>
            Inventory & Stock Alerts
          </div>
          <div style={{ fontSize: "9px", color: muted, marginTop: "3px", fontWeight: 600 }}>
            Food-wise stock quantities, low-stock alerts, and live MongoDB restock controls
          </div>
        </div>
        <span style={{ fontSize: "8.5px", color: muted, fontWeight: 700 }}>
          {stats.hasStockTracking ? "Synced with MongoDB" : "No tracked stock items yet"}
        </span>
      </div>

      {/* 4 Summary Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: "8px",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={() => setStockFilter("All")}
          style={{
            background: boxSurface,
            border: `1px solid ${stockFilter === "All" ? "#10b981" : border}`,
            borderLeft: "3.5px solid #10b981",
            borderRadius: "10px",
            padding: "8px 12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            cursor: "pointer",
            textAlign: "left",
            backdropFilter: "blur(12px)",
            boxShadow: "var(--dashboard-glass-shadow)",
          }}
        >
          <div>
            <div style={{ fontSize: "7.5px", color: muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Total Food Items
            </div>
            <div style={{ fontSize: "16px", fontWeight: 900, color: foreground, marginTop: "2px", lineHeight: 1 }}>
              {stats.totalFoodItems}
            </div>
            <div style={{ fontSize: "7px", color: "#10b981", marginTop: "3px", fontWeight: 600 }}>
              From active menu
            </div>
          </div>
          <div style={{ width: "28px", height: "28px", borderRadius: "8px", background: "rgba(16, 185, 129, 0.14)", display: "flex", alignItems: "center", justifyContent: "center", color: "#10b981", flexShrink: 0 }}>
            <Package size={14} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStockFilter(stockFilter === "In Stock" ? "All" : "In Stock")}
          style={{
            background: boxSurface,
            border: `1px solid ${stockFilter === "In Stock" ? "#3b82f6" : border}`,
            borderLeft: "3.5px solid #3b82f6",
            borderRadius: "10px",
            padding: "8px 12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            cursor: "pointer",
            textAlign: "left",
            backdropFilter: "blur(12px)",
            boxShadow: "var(--dashboard-glass-shadow)",
          }}
        >
          <div>
            <div style={{ fontSize: "7.5px", color: muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Available Stock
            </div>
            <div style={{ fontSize: "16px", fontWeight: 900, color: foreground, marginTop: "2px", lineHeight: 1 }}>
              {stats.hasStockTracking ? stats.totalAvailableUnits : 0}
            </div>
            <div style={{ fontSize: "7px", color: "#3b82f6", marginTop: "3px", fontWeight: 600 }}>
              {stats.inStockCount} items healthy
            </div>
          </div>
          <div style={{ width: "28px", height: "28px", borderRadius: "8px", background: "rgba(59, 130, 246, 0.14)", display: "flex", alignItems: "center", justifyContent: "center", color: "#3b82f6", flexShrink: 0 }}>
            <CheckCircle2 size={14} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStockFilter(stockFilter === "Low Stock" ? "All" : "Low Stock")}
          style={{
            background: boxSurface,
            border: `1px solid ${stockFilter === "Low Stock" ? "#f59e0b" : border}`,
            borderLeft: "3.5px solid #f59e0b",
            borderRadius: "10px",
            padding: "8px 12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            cursor: "pointer",
            textAlign: "left",
            backdropFilter: "blur(12px)",
            boxShadow: "var(--dashboard-glass-shadow)",
          }}
        >
          <div>
            <div style={{ fontSize: "7.5px", color: muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Low-Stock Items
            </div>
            <div style={{ fontSize: "16px", fontWeight: 900, color: foreground, marginTop: "2px", lineHeight: 1 }}>
              {stats.lowStockItems.length}
            </div>
            <div style={{ fontSize: "7px", color: "#f59e0b", marginTop: "3px", fontWeight: 600 }}>
              Needs attention
            </div>
          </div>
          <div style={{ width: "28px", height: "28px", borderRadius: "8px", background: "rgba(245, 158, 11, 0.14)", display: "flex", alignItems: "center", justifyContent: "center", color: "#f59e0b", flexShrink: 0 }}>
            <AlertTriangle size={14} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStockFilter(stockFilter === "Out of Stock" ? "All" : "Out of Stock")}
          style={{
            background: boxSurface,
            border: `1px solid ${stockFilter === "Out of Stock" ? "#ef4444" : border}`,
            borderLeft: "3.5px solid #ef4444",
            borderRadius: "10px",
            padding: "8px 12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            cursor: "pointer",
            textAlign: "left",
            backdropFilter: "blur(12px)",
            boxShadow: "var(--dashboard-glass-shadow)",
          }}
        >
          <div>
            <div style={{ fontSize: "7.5px", color: muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px" }}>
              Out-of-Stock Items
            </div>
            <div style={{ fontSize: "16px", fontWeight: 900, color: foreground, marginTop: "2px", lineHeight: 1 }}>
              {stats.outOfStockItems.length}
            </div>
            <div style={{ fontSize: "7px", color: "#ef4444", marginTop: "3px", fontWeight: 600 }}>
              Requires restock
            </div>
          </div>
          <div style={{ width: "28px", height: "28px", borderRadius: "8px", background: "rgba(239, 68, 68, 0.14)", display: "flex", alignItems: "center", justifyContent: "center", color: "#ef4444", flexShrink: 0 }}>
            <AlertOctagon size={14} />
          </div>
        </button>
      </div>

      {statusNotice && (
        <div
          role={statusNotice.type === "error" ? "alert" : "status"}
          style={{
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
            padding: "8px 11px",
            borderRadius: "9px",
            border: `1px solid ${statusNotice.type === "error" ? "rgba(239, 68, 68, 0.35)" : "rgba(16, 185, 129, 0.35)"}`,
            background: statusNotice.type === "error" ? "rgba(239, 68, 68, 0.10)" : "rgba(16, 185, 129, 0.10)",
            color: foreground,
            fontSize: "9.5px",
            lineHeight: 1.4,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
            <Info size={13} color={statusNotice.type === "error" ? "#ef4444" : "#10b981"} style={{ flexShrink: 0 }} />
            <span>{statusNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            style={{ border: 0, background: "transparent", color: muted, cursor: "pointer", fontSize: "9px", fontWeight: 800, flexShrink: 0 }}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Stock Alerts Box + Food-Wise Stock List */}
      <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "minmax(0, 1.85fr) minmax(220px, 0.9fr)", gap: "10px" }}>
        {/* Left: Food-wise Stock Quantities */}
        <section
          aria-label="Food-wise stock quantities"
          style={{
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            padding: "11px 13px",
            borderRadius: "10px",
            background: boxSurface,
            border: `1px solid ${border}`,
            boxShadow: "var(--dashboard-glass-shadow)",
            backdropFilter: "blur(14px)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap", marginBottom: "8px", flexShrink: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <Package size={13} color="#10b981" />
              <h2 style={{ margin: 0, fontSize: "11px", fontWeight: 800, color: foreground }}>Food-wise Stock Quantities</h2>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
              <label style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
                <Search size={11} color={muted} style={{ position: "absolute", left: "8px" }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search food..."
                  aria-label="Search inventory food items"
                  style={{
                    minHeight: "26px",
                    width: "145px",
                    padding: "3px 8px 3px 24px",
                    borderRadius: "7px",
                    border: `1px solid ${border}`,
                    background: "var(--dashboard-input-surface)",
                    color: "var(--dashboard-input-text)",
                    font: "inherit",
                    fontSize: "9px",
                    outline: "none",
                  }}
                />
              </label>

              <select
                aria-label="Filter inventory status"
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value as StockFilter)}
                style={{
                  minHeight: "26px",
                  padding: "3px 7px",
                  borderRadius: "7px",
                  border: `1px solid ${border}`,
                  background: "var(--dashboard-input-surface)",
                  color: "var(--dashboard-input-text)",
                  font: "inherit",
                  fontSize: "9px",
                  fontWeight: 700,
                }}
              >
                {(["All", "In Stock", "Low Stock", "Out of Stock", "Untracked"] as const).map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ flex: 1, minHeight: 0, overflowY: "auto", scrollbarWidth: "thin" }}>
            {filteredItems.length > 0 ? (
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "9.5px" }}>
                <thead>
                  <tr style={{ color: muted, borderBottom: `1px solid ${border}` }}>
                    <th style={{ padding: "6px", fontWeight: 800, fontSize: "8px", textTransform: "uppercase" }}>Food Item</th>
                    <th style={{ padding: "6px", fontWeight: 800, fontSize: "8px", textTransform: "uppercase" }}>Category</th>
                    <th style={{ padding: "6px", fontWeight: 800, fontSize: "8px", textTransform: "uppercase" }}>Stock</th>
                    <th style={{ padding: "6px", fontWeight: 800, fontSize: "8px", textTransform: "uppercase" }}>Status</th>
                    <th style={{ padding: "6px", fontWeight: 800, fontSize: "8px", textTransform: "uppercase", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item) => {
                    const status = getStockStatus(item);
                    const isBusy = busyItemId === item.id;
                    const statusColor =
                      status === "In Stock"
                        ? "#10b981"
                        : status === "Low Stock"
                        ? "#f59e0b"
                        : status === "Out of Stock"
                        ? "#ef4444"
                        : muted;

                    return (
                      <tr key={`${item.category}-${item.foodType}-${item.id}`} style={{ borderBottom: `1px solid ${border}` }}>
                        <td style={{ padding: "7px 6px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "7px", minWidth: 0 }}>
                            {item.image ? (
                              <img src={item.image} alt="" style={{ width: "26px", height: "26px", borderRadius: "6px", objectFit: "cover", flexShrink: 0 }} />
                            ) : (
                              <div style={{ width: "26px", height: "26px", borderRadius: "6px", border: `1px solid ${border}`, display: "grid", placeItems: "center", color: muted, flexShrink: 0 }}>
                                <Utensils size={11} />
                              </div>
                            )}
                            <div style={{ minWidth: 0 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                                {item.foodType !== "General" && <FoodTypeIndicator foodType={item.foodType} />}
                                <strong style={{ color: foreground, fontSize: "10px", fontWeight: 800 }}>{item.name}</strong>
                              </div>
                              <div style={{ color: muted, fontSize: "8px" }}>₹{item.price}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: "7px 6px", color: muted, fontWeight: 600 }}>{item.category}</td>
                        <td style={{ padding: "7px 6px", color: foreground, fontWeight: 800 }}>
                          {typeof item.stock === "number" ? item.stock : "—"}
                        </td>
                        <td style={{ padding: "7px 6px" }}>
                          <span
                            style={{
                              padding: "2px 6px",
                              borderRadius: "999px",
                              border: `1px solid ${statusColor}44`,
                              background: `${statusColor}18`,
                              color: statusColor,
                              fontSize: "8px",
                              fontWeight: 800,
                              whiteSpace: "nowrap",
                            }}
                          >
                            {status}
                          </span>
                        </td>
                        <td style={{ padding: "7px 6px", textAlign: "right" }}>
                          <div style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                            <input
                              type="number"
                              min={0}
                              step={1}
                              inputMode="numeric"
                              aria-label={`Stock quantity for ${item.name}`}
                              value={stockDrafts[item.id] ?? (typeof item.stock === "number" ? String(item.stock) : "")}
                              onChange={(e) => setStockDrafts((curr) => ({ ...curr, [item.id]: e.target.value }))}
                              placeholder="Qty"
                              style={{
                                width: "72px",
                                minHeight: "24px",
                                padding: "2px 6px",
                                borderRadius: "6px",
                                border: `1px solid ${border}`,
                                background: "var(--dashboard-input-surface)",
                                color: "var(--dashboard-input-text)",
                                font: "inherit",
                                fontSize: "8.5px",
                              }}
                            />
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleUpdateStock(item)}
                              style={{
                                minHeight: "24px",
                                padding: "0 7px",
                                borderRadius: "6px",
                                border: `1px solid ${border}`,
                                background: "var(--dashboard-control-surface)",
                                color: foreground,
                                font: "inherit",
                                fontSize: "8px",
                                fontWeight: 700,
                                cursor: isBusy ? "wait" : "pointer",
                                opacity: isBusy ? 0.6 : 1,
                              }}
                            >
                              Update
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleRestock(item)}
                              style={{
                                minHeight: "24px",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "3px",
                                padding: "0 7px",
                                borderRadius: "6px",
                                border: 0,
                                background: "rgba(16, 185, 129, 0.16)",
                                color: "#10b981",
                                font: "inherit",
                                fontSize: "8px",
                                fontWeight: 800,
                                cursor: isBusy ? "wait" : "pointer",
                                opacity: isBusy ? 0.6 : 1,
                              }}
                            >
                              <RefreshCw size={9} /> +10 Restock
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div style={{ padding: "24px 12px", border: `1px dashed ${border}`, borderRadius: "9px", color: muted, fontSize: "9.5px", textAlign: "center" }}>
                {foodItems.length === 0
                  ? "No food items in the menu yet. Add items in Menu Change to track inventory."
                  : "No food items match the current inventory filter."}
              </div>
            )}
          </div>
        </section>

        {/* Right: Stock Alerts Panel */}
        <section
          aria-label="Stock alerts"
          style={{
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            padding: "11px 13px",
            borderRadius: "10px",
            background: boxSurface,
            border: `1px solid ${border}`,
            boxShadow: "var(--dashboard-glass-shadow)",
            backdropFilter: "blur(14px)",
            gap: "8px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
            <Bell size={13} color="#f59e0b" />
            <h2 style={{ margin: 0, color: foreground, fontSize: "11px", fontWeight: 800 }}>
              Stock Alerts
            </h2>
            <span style={{ marginLeft: "auto", fontSize: "8px", fontWeight: 800, color: muted }}>
              {stockAlerts.length} active
            </span>
          </div>

          <div style={{ flex: 1, minHeight: 0, overflowY: "auto", display: "grid", gap: "6px", alignContent: "start", scrollbarWidth: "thin" }}>
            {stockAlerts.length > 0 ? (
              stockAlerts.map((alert) => (
                <article
                  key={alert.id}
                  style={{
                    padding: "8px 10px",
                    borderRadius: "8px",
                    border: `1px solid ${alert.color}38`,
                    borderLeft: `3px solid ${alert.color}`,
                    background: "var(--dashboard-control-surface)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" }}>
                    <strong style={{ color: foreground, fontSize: "9.5px", fontWeight: 800 }}>{alert.title}</strong>
                    <span style={{ color: alert.color, fontSize: "7.5px", fontWeight: 800, textTransform: "uppercase" }}>
                      {alert.severity}
                    </span>
                  </div>
                  <div style={{ marginTop: "3px", color: muted, fontSize: "8.5px" }}>{alert.detail}</div>
                </article>
              ))
            ) : (
              <div
                style={{
                  padding: "12px 10px",
                  border: `1px dashed ${border}`,
                  borderRadius: "8px",
                  color: muted,
                  fontSize: "9px",
                  lineHeight: 1.5,
                }}
              >
                All tracked food items are above low-stock thresholds.
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
