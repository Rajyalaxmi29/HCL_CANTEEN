import React, { useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search, X, ChevronRight,
  CheckCircle, Package, Truck, RotateCcw,
  Hash, Star, Circle, ArrowRight, Receipt,
} from "lucide-react";
import type { DashboardData, DashboardOrder, OrderStatus } from "@/lib/dashboard-data";
import { orderTotal, formatMoney } from "@/lib/dashboard-data";
import { apiUpdateOrderStatus } from "@/lib/api";
import { ORDER_STATUS_COLORS, orderStatusBadgeStyle } from "@/lib/order-status-style";

// ─── Types ────────────────────────────────────────────────────────────────────

interface OrdersKanbanProps {
  data: DashboardData;
  setData: React.Dispatch<React.SetStateAction<DashboardData>>;
  onViewBill?: (order: DashboardOrder) => void;
  foreground: string;
  muted: string;
  border: string;
  surface: string;
  cardSurface: string;
  isDark: boolean;
  showDashboardSuccess: (title: string, message: string) => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const KANBAN_COLUMNS: { status: OrderStatus; label: string; color: string; icon: React.ReactNode }[] = [
  { status: "Pending",        label: "New",             color: ORDER_STATUS_COLORS.Pending, icon: <Circle size={11} /> },
  { status: "Preparing",      label: "Preparing",       color: ORDER_STATUS_COLORS.Preparing, icon: <Package size={11} /> },
  { status: "Ready",          label: "Ready",           color: ORDER_STATUS_COLORS.Ready, icon: <CheckCircle size={11} /> },
  { status: "Out for delivery", label: "Out for Delivery", color: ORDER_STATUS_COLORS["Out for delivery"], icon: <Truck size={11} /> },
  { status: "Completed",      label: "Completed",       color: ORDER_STATUS_COLORS.Completed, icon: <Star size={11} /> },
];

const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  Pending: ["Preparing", "Cancelled"],
  Preparing: ["Ready", "Cancelled"],
  Ready: ["Out for delivery", "Cancelled"],
  "Out for delivery": ["Completed"],
  Completed: [],
  Cancelled: [],
};

const ORDERS_BOX_SURFACE = "var(--dashboard-tile-surface)";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const SummaryCard: React.FC<{
  label: string; value: number; color: string; icon: React.ReactNode;
  active: boolean; onClick: () => void; foreground: string; border: string; cardSurface: string; isDark: boolean;
}> = ({ label, value, color, icon, active, onClick, foreground, border, cardSurface, isDark }) => (
  <button
    type="button"
    onClick={onClick}
    style={{
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "8px 12px", borderRadius: "10px",
      border: active
        ? `1.5px solid ${color}`
        : "1px solid var(--dashboard-tile-border)",
      borderLeft: `3.5px solid ${color}`,
      background: ORDERS_BOX_SURFACE,
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
      boxShadow: "var(--dashboard-glass-shadow)",
      cursor: "pointer", font: "inherit", color: "var(--dashboard-primary)",
      flex: 1, minWidth: 0, transition: "all 0.15s", textAlign: "left",
    }}
  >
    <div>
      <div style={{ fontSize: "7.5px", fontWeight: 800, color: "var(--dashboard-secondary)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
        {label}
      </div>
      <div style={{ fontSize: "16px", fontWeight: 900, color: "var(--dashboard-primary)", marginTop: "2px", lineHeight: 1 }}>
        {value}
      </div>
      <div style={{ fontSize: "7px", color: color, marginTop: "3px", fontWeight: 700 }}>
        {active ? "Filtered" : "Orders"}
      </div>
    </div>
    <div
      style={{
        width: "26px", height: "26px", borderRadius: "8px",
        background: `${color}1f`,
        display: "flex", alignItems: "center", justifyContent: "center",
        color: color, flexShrink: 0,
      }}
    >
      {icon}
    </div>
  </button>
);

const StatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => (
  <span style={orderStatusBadgeStyle(status)}>{status}</span>
);

const OrderCard: React.FC<{
  order: DashboardOrder;
  selected: boolean; onClick: () => void;
  onViewBill?: (order: DashboardOrder) => void;
  foreground: string; border: string; cardSurface: string; muted: string; isDark: boolean;
}> = ({ order, selected, onClick, onViewBill }) => {
  const total = orderTotal(order);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.18 }}
      onClick={onClick}
      style={{
        background: ORDERS_BOX_SURFACE,
        border: selected
          ? "1.5px solid #059669"
          : "1px solid var(--dashboard-tile-border)",
        boxShadow: "var(--dashboard-glass-shadow)",
        borderRadius: "10px", padding: "9px 10px", cursor: "pointer",
        transition: "border-color 0.15s, background 0.15s, box-shadow 0.15s",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
      }}
    >
      {/* Top row */}
      <div style={{ display: "flex", flexDirection: "column", gap: "4px", marginBottom: "6px" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: "5px", minWidth: 0 }}>
          <span style={{ fontSize: "10px", fontWeight: 800, color: "var(--dashboard-primary)", whiteSpace: "nowrap" }}>#{order.id}</span>
          <span style={{ fontSize: "8px", color: "var(--dashboard-secondary)", whiteSpace: "nowrap", fontWeight: 600 }}>{timeAgo(order.createdAt)}</span>
        </div>
        <StatusBadge status={order.status} />
      </div>

      {/* Items */}
      <div style={{ marginBottom: "6px" }}>
        {order.items.slice(0, 2).map((item, i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: "6px", fontSize: "8px", color: "var(--dashboard-secondary)", padding: "1px 0" }}>
            <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 600, color: "var(--dashboard-secondary)" }}>
              {item.quantity}× {item.name}
            </span>
            <span style={{ color: "var(--dashboard-secondary)", flexShrink: 0, fontWeight: 700 }}>{formatMoney(item.quantity * item.price)}</span>
          </div>
        ))}
        {order.items.length > 2 && (
          <div style={{ fontSize: "7px", color: "var(--dashboard-secondary)", fontWeight: 600 }}>+{order.items.length - 2} more item{order.items.length - 2 > 1 ? "s" : ""}</div>
        )}
      </div>

      {/* Total & View Bill */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--dashboard-tile-border)", paddingTop: "5px", gap: "6px" }}>
        <div>
          <span style={{ fontSize: "8px", color: "var(--dashboard-secondary)", fontWeight: 700, marginRight: "4px" }}>Total</span>
          <span style={{ fontSize: "10px", fontWeight: 900, color: "var(--dashboard-primary)" }}>{formatMoney(total)}</span>
        </div>
        {onViewBill && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onViewBill(order);
            }}
            style={{
              display: "inline-flex", alignItems: "center", gap: "3px",
              padding: "2px 6px", borderRadius: "5px",
              border: "1px solid var(--dashboard-tile-border)",
              background: "var(--dashboard-control-surface)",
              color: "var(--dashboard-primary)",
              font: "inherit", fontSize: "7.5px", fontWeight: 800, cursor: "pointer",
            }}
          >
            <Receipt size={9} /> Bill
          </button>
        )}
      </div>
    </motion.div>
  );
};

// ─── Details Drawer ───────────────────────────────────────────────────────────

const OrderDetailDrawer: React.FC<{
  order: DashboardOrder;
  onClose: () => void;
  onStatusChange: (order: DashboardOrder, status: OrderStatus) => void;
  onViewBill?: (order: DashboardOrder) => void;
  foreground: string; muted: string; border: string; cardSurface: string; surface: string;
  isDark: boolean;
}> = ({ order, onClose, onStatusChange, onViewBill }) => {
  const col = KANBAN_COLUMNS.find(c => c.status === order.status);
  const total = orderTotal(order);
  const transitions = STATUS_TRANSITIONS[order.status];
  const isTerminal = order.status === "Completed" || order.status === "Cancelled";

  const PROGRESS_STEPS: OrderStatus[] = ["Pending", "Preparing", "Ready", "Out for delivery", "Completed"];
  const currentIdx = PROGRESS_STEPS.indexOf(order.status);

  return (
    <motion.div
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{ type: "spring", stiffness: 320, damping: 34 }}
      style={{
        position: "absolute", top: 0, right: 0, bottom: 0, width: "min(390px, 92%)",
        background: "var(--dashboard-card-surface)",
        borderLeft: "1px solid var(--dashboard-tile-border)",
        zIndex: 30,
        boxShadow: "var(--dashboard-glass-shadow)",
        display: "flex", flexDirection: "column",
      }}
    >
      {/* Header — fixed */}
      <div style={{
        flexShrink: 0, padding: "14px 14px 10px",
        borderBottom: "1px solid var(--dashboard-tile-border)",
        background: "var(--dashboard-card-surface)",
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: "13px", fontWeight: 900, color: "var(--dashboard-primary)" }}>Order #{order.id}</div>
            <div style={{ fontSize: "9px", color: "var(--dashboard-secondary)", marginTop: "2px", fontWeight: 600 }}>
              {new Date(order.createdAt).toLocaleString()}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "var(--dashboard-control-surface)", border: "1px solid var(--dashboard-tile-border)", borderRadius: "7px",
              padding: "4px", cursor: "pointer", color: "var(--dashboard-primary)",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}
          >
            <X size={13} />
          </button>
        </div>
        {/* Status badge row */}
        <div style={{ marginTop: "8px", display: "flex", gap: "6px", alignItems: "center", justifyContent: "space-between" }}>
          <StatusBadge status={order.status} />
          {onViewBill && (
            <button
              type="button"
              onClick={() => onViewBill(order)}
              style={{
                display: "inline-flex", alignItems: "center", gap: "4px",
                padding: "4px 8px", borderRadius: "6px",
                border: "1px solid var(--dashboard-tile-border)",
                background: "var(--dashboard-control-surface)",
                color: "var(--dashboard-primary)",
                font: "inherit", fontSize: "8.5px", fontWeight: 800, cursor: "pointer",
              }}
            >
              <Receipt size={10} /> View Bill
            </button>
          )}
        </div>
      </div>

      {/* Scrollable body */}
      <div style={{ flex: 1, overflowY: "auto", padding: "12px 14px", scrollbarWidth: "thin" }}>
        {/* Progress tracker */}
        <div style={{ marginBottom: "14px" }}>
          <div style={{ fontSize: "8px", fontWeight: 800, color: "var(--dashboard-secondary)", letterSpacing: "0.5px", textTransform: "uppercase", marginBottom: "8px" }}>
            Order Progress
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
            {PROGRESS_STEPS.map((step, idx) => {
              const done = idx <= currentIdx && !["Cancelled"].includes(order.status);
              const isCurrent = idx === currentIdx;
              return (
                <React.Fragment key={step}>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "3px" }}>
                    <div style={{
                      width: "20px", height: "20px", borderRadius: "50%",
                      background: done ? (col?.color ?? "#10b981") : "var(--dashboard-control-surface)",
                      border: isCurrent ? `2px solid ${col?.color ?? "#10b981"}` : "2px solid var(--dashboard-tile-border)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      transition: "all 0.2s",
                    }}>
                      {done && <CheckCircle size={10} color="#fff" />}
                    </div>
                    <span style={{ fontSize: "6px", color: done ? "#fff" : "var(--dashboard-secondary)", fontWeight: isCurrent ? 800 : 600, textAlign: "center", whiteSpace: "nowrap" }}>
                      {step === "Pending" ? "New" : step === "Out for delivery" ? "Delivery" : step}
                    </span>
                  </div>
                  {idx < PROGRESS_STEPS.length - 1 && (
                    <div style={{ flex: 1, height: "2px", background: idx < currentIdx ? (col?.color ?? "#10b981") : "var(--dashboard-tile-border)", margin: "0 2px", marginBottom: "12px", transition: "background 0.2s" }} />
                  )}
                </React.Fragment>
              );
            })}
          </div>
          {order.status === "Cancelled" && (
            <div style={{ fontSize: "8px", color: "#dc2626", marginTop: "4px", textAlign: "center", fontWeight: 700 }}>This order was cancelled.</div>
          )}
        </div>

        {/* Items */}
        <div style={{ marginBottom: "14px" }}>
          <div style={{ fontSize: "8px", fontWeight: 800, color: "var(--dashboard-secondary)", letterSpacing: "0.5px", textTransform: "uppercase", marginBottom: "8px" }}>
            Order Items
          </div>
          <div style={{ border: "1px solid var(--dashboard-tile-border)", borderRadius: "8px", overflow: "hidden", background: "var(--dashboard-tile-surface)" }}>
            {order.items.map((item, i) => (
              <div key={i} style={{
                display: "flex", justifyContent: "space-between", alignItems: "center",
                padding: "7px 10px",
                borderBottom: i < order.items.length - 1 ? "1px solid var(--dashboard-tile-border)" : "none",
                fontSize: "9px",
              }}>
                <div>
                  <div style={{ fontWeight: 800, color: "var(--dashboard-primary)" }}>{item.name}</div>
                  <div style={{ color: "var(--dashboard-secondary)", fontSize: "7px", fontWeight: 600 }}>{item.category} · {item.quantity} × {formatMoney(item.price)}</div>
                </div>
                <div style={{ fontWeight: 800, color: "var(--dashboard-primary)" }}>{formatMoney(item.quantity * item.price)}</div>
              </div>
            ))}
            <div style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "8px 10px", background: "var(--dashboard-control-surface)",
              borderTop: "1px solid var(--dashboard-tile-border)",
            }}>
              <span style={{ fontSize: "10px", fontWeight: 800, color: "var(--dashboard-primary)" }}>Total</span>
              <span style={{ fontSize: "12px", fontWeight: 900, color: "var(--dashboard-primary)" }}>{formatMoney(total)}</span>
            </div>
          </div>
          <div style={{ fontSize: "7px", color: "var(--dashboard-secondary)", marginTop: "4px", fontWeight: 600 }}>Historical item prices are preserved on this order.</div>
        </div>

        {/* Update status */}
        {transitions.length > 0 && (
          <div style={{ marginBottom: "14px" }}>
            <div style={{ fontSize: "8px", fontWeight: 800, color: "var(--dashboard-secondary)", letterSpacing: "0.5px", textTransform: "uppercase", marginBottom: "8px" }}>
              Update Status
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {transitions.filter(s => s !== "Cancelled").map(nextStatus => {
                const nextCol = KANBAN_COLUMNS.find(c => c.status === nextStatus);
                return (
                  <button
                    key={nextStatus}
                    type="button"
                    onClick={() => onStatusChange(order, nextStatus)}
                    style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      padding: "9px 12px", border: `1px solid ${nextCol?.color ?? "var(--dashboard-tile-border)"}`,
                      borderRadius: "8px", background: `${nextCol?.color ?? "#ef4444"}15`,
                      color: nextCol?.color ?? "#ef4444", font: "inherit", fontSize: "9px",
                      fontWeight: 800, cursor: "pointer", transition: "all 0.15s",
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <ArrowRight size={11} />
                      Move to {nextStatus === "Out for delivery" ? "Out for Delivery" : nextStatus}
                    </span>
                    <ChevronRight size={11} />
                  </button>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </motion.div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

export const OrdersKanban: React.FC<OrdersKanbanProps> = ({
  data, setData, onViewBill,
  foreground, muted, border, surface, cardSurface, isDark,
  showDashboardSuccess,
}) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "All">("All");
  const [dateFilter, setDateFilter] = useState("All dates");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  // ── Derived state ──────────────────────────────────────────────────────────

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.orders.filter(order => {
      const matchesSearch = !q || [
        order.id,
        ...order.items.map(i => i.name),
      ].join(" ").toLowerCase().includes(q);
      const matchesStatus = statusFilter === "All" || order.status === statusFilter;
      const created = new Date(order.createdAt);
      const now = Date.now();
      const matchesDate =
        dateFilter === "All dates" ||
        (dateFilter === "Today" && new Date(created).toDateString() === new Date().toDateString()) ||
        (dateFilter === "Last 7 days" && created.getTime() >= now - 7 * 86_400_000);
      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [data.orders, search, statusFilter, dateFilter]);

  // Summary counts (from all orders, not filtered)
  const total = data.orders.length;
  const countByStatus = useMemo(() => {
    const counts: Partial<Record<OrderStatus, number>> = {};
    data.orders.forEach(o => { counts[o.status] = (counts[o.status] ?? 0) + 1; });
    return counts;
  }, [data.orders]);

  const selectedOrder = data.orders.find(o => o.id === selectedOrderId) ?? null;

  // ── Handlers ───────────────────────────────────────────────────────────────

  const changeOrderStatus = useCallback((order: DashboardOrder, status: OrderStatus) => {
    const allowed = STATUS_TRANSITIONS[order.status];
    if (!allowed.includes(status)) return;
    void apiUpdateOrderStatus(order.id, status)
      .then(({ order: updated }) => {
        setData(current => ({
          ...current,
          orders: current.orders.map(e => e.id === updated.id ? updated : e),
        }));
        showDashboardSuccess("Order updated!", `Order #${updated.id} is now ${updated.status}.`);
      })
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : "Could not update order in MongoDB.";
        window.alert(message);
      });
  }, [setData, showDashboardSuccess]);

  const clearFilters = () => {
    setSearch(""); setStatusFilter("All"); setDateFilter("All dates");
  };
  const hasFilters = search || statusFilter !== "All" || dateFilter !== "All dates";

  // ── Render ─────────────────────────────────────────────────────────────────

  const summaryItems: { label: string; value: number; color: string; icon: React.ReactNode; status: OrderStatus | "All" }[] = [
    { label: "Total Orders",    value: total,                             color: foreground,                    icon: <Hash size={12} />,       status: "All" },
    { label: "New",             value: countByStatus["Pending"] ?? 0,    color: ORDER_STATUS_COLORS.Pending,   icon: <Circle size={12} />,     status: "Pending" },
    { label: "Preparing",       value: countByStatus["Preparing"] ?? 0,  color: ORDER_STATUS_COLORS.Preparing, icon: <Package size={12} />,    status: "Preparing" },
    { label: "Ready",           value: countByStatus["Ready"] ?? 0,      color: ORDER_STATUS_COLORS.Ready,     icon: <CheckCircle size={12} />,status: "Ready" },
    { label: "Completed",       value: countByStatus["Completed"] ?? 0,  color: ORDER_STATUS_COLORS.Completed, icon: <Star size={12} />,       status: "Completed" },
    { label: "Cancelled",       value: countByStatus["Cancelled"] ?? 0,  color: ORDER_STATUS_COLORS.Cancelled, icon: <X size={12} />,          status: "Cancelled" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0, position: "relative" }}>

      {/* ── Header ── */}
      <div style={{ flexShrink: 0, padding: "0 0 10px" }}>

        {/* Title */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
          <div>
            <div style={{ fontSize: "15px", fontWeight: 900, color: foreground, lineHeight: 1 }}>Order Management</div>
            <div style={{ fontSize: "9px", color: muted, marginTop: "3px", fontWeight: 600 }}>Track, cancel, and view bills for canteen orders</div>
          </div>
        </div>

        {/* Summary cards */}
        <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
          {summaryItems.map(item => (
            <SummaryCard
              key={item.status}
              label={item.label}
              value={item.value}
              color={item.color}
              icon={item.icon}
              active={statusFilter === item.status}
              onClick={() => setStatusFilter(prev => prev === item.status ? "All" : item.status)}
              foreground={foreground}
              border={border}
              cardSurface={cardSurface}
              isDark={isDark}
            />
          ))}
        </div>

        {/* Search + Filters */}
        <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
          {/* Search */}
          <label style={{
            display: "flex", alignItems: "center", gap: "6px",
            flex: 1, padding: "0 9px", border: "1px solid var(--dashboard-tile-border)",
            borderRadius: "8px", background: "var(--dashboard-input-surface)", minHeight: "30px",
          }}>
            <Search size={12} color={muted} />
            <input
              aria-label="Search orders"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search order ID or food item…"
              style={{
                flex: 1, border: 0, background: "var(--dashboard-input-surface)", color: "var(--dashboard-input-text)",
                font: "inherit", fontSize: "9px", outline: "none", fontWeight: 600,
              }}
            />
            {search && (
              <button type="button" onClick={() => setSearch("")} style={{ background: "none", border: 0, cursor: "pointer", color: muted, display: "flex" }}>
                <X size={10} />
              </button>
            )}
          </label>

          {/* Date filter */}
          <select
            aria-label="Filter by date"
            value={dateFilter}
            onChange={e => setDateFilter(e.target.value)}
            style={{
              padding: "6px 8px", border: "1px solid var(--dashboard-tile-border)", borderRadius: "8px",
              background: "var(--dashboard-input-surface)", color: "var(--dashboard-input-text)", font: "inherit", fontSize: "8px", cursor: "pointer",
              fontWeight: 700,
            }}
          >
            {["All dates", "Today", "Last 7 days"].map(d => <option key={d} style={{ color: "var(--dashboard-input-text)", background: "var(--dashboard-input-surface)" }}>{d}</option>)}
          </select>

          {/* Clear filters */}
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              style={{
                display: "flex", alignItems: "center", gap: "4px",
                padding: "6px 9px", border: "1px solid rgba(220, 38, 38, 0.35)", borderRadius: "8px",
                background: "rgba(239, 68, 68, 0.08)", color: "#dc2626",
                font: "inherit", fontSize: "8px", fontWeight: 800, cursor: "pointer",
              }}
            >
              <RotateCcw size={10} /> Clear
            </button>
          )}
        </div>
      </div>

      {/* ── Kanban Board ── */}
      <div style={{
        flex: 1, minHeight: 0,
        display: "flex", gap: "8px",
        alignItems: "flex-start",
        overflowX: "auto", overflowY: "auto",
        paddingBottom: "12px",
        scrollbarWidth: "thin",
      }}>
        {KANBAN_COLUMNS.map(col => {
          const colOrders = filteredOrders.filter(o => o.status === col.status);
          return (
            <div
              key={col.status}
              style={{
                display: "flex", flexDirection: "column",
                minWidth: "195px", maxWidth: "220px", flex: "1 0 195px",
                maxHeight: "100%",
                background: ORDERS_BOX_SURFACE,
                border: "1px solid var(--dashboard-tile-border)",
                backdropFilter: "blur(16px)",
                WebkitBackdropFilter: "blur(16px)",
                boxShadow: "var(--dashboard-glass-shadow)",
                borderRadius: "12px", overflow: "hidden",
                transition: "height 0.2s ease",
              }}
            >
              {/* Column header */}
              <div style={{
                flexShrink: 0, padding: "9px 10px 7px",
                borderBottom: "1px solid var(--dashboard-tile-border)",
                background: ORDERS_BOX_SURFACE,
                display: "flex", alignItems: "center", gap: "6px",
              }}>
                <span style={{ color: col.color, display: "flex", alignItems: "center" }}>{col.icon}</span>
                <span style={{ fontSize: "9px", fontWeight: 800, color: foreground, flex: 1, letterSpacing: "0.2px" }}>{col.label}</span>
                <span style={{
                  fontSize: "8px", fontWeight: 800, padding: "2px 7px",
                  borderRadius: "999px",
                  background: "var(--dashboard-control-surface)",
                  border: "1px solid var(--dashboard-tile-border)",
                  color: foreground,
                }}>{colOrders.length}</span>
              </div>

              {/* Cards */}
              <div style={{
                overflowY: "auto", padding: "7px 8px",
                display: "flex", flexDirection: "column", gap: "7px",
                scrollbarWidth: "thin",
              }}>
                <AnimatePresence>
                  {colOrders.length === 0 ? (
                    <div style={{
                      textAlign: "center", padding: "20px 10px",
                      fontSize: "8px", color: muted, lineHeight: 1.6, fontWeight: 600,
                    }}>
                      <div style={{ opacity: 0.7, fontSize: "20px", marginBottom: "6px" }}>
                        {col.status === "Pending" ? "🕐" : col.status === "Preparing" ? "👨‍🍳" : col.status === "Ready" ? "✅" : col.status === "Out for delivery" ? "🛍️" : "🎉"}
                      </div>
                      No {col.label.toLowerCase()} orders
                    </div>
                  ) : (
                    colOrders.map(order => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        selected={selectedOrderId === order.id}
                        onClick={() => setSelectedOrderId(prev => prev === order.id ? null : order.id)}
                        onViewBill={onViewBill}
                        foreground={foreground}
                        border={border}
                        cardSurface={cardSurface}
                        muted={muted}
                        isDark={isDark}
                      />
                    ))
                  )}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Order Detail Drawer ── */}
      <AnimatePresence>
        {selectedOrder && (
          <>
            {/* Dimmed backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedOrderId(null)}
              style={{
                position: "absolute", inset: 0, background: "rgba(3,8,12,0.52)",
                zIndex: 29, backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)",
              }}
            />
            <OrderDetailDrawer
              order={selectedOrder}
              onClose={() => setSelectedOrderId(null)}
              onStatusChange={changeOrderStatus}
              onViewBill={onViewBill}
              foreground={foreground}
              muted={muted}
              border={border}
              cardSurface={cardSurface}
              surface={surface}
              isDark={isDark}
            />
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
