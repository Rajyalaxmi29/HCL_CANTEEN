import type { OrderStatus } from "@/lib/dashboard-data";

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  Pending: "#f59e0b",
  Preparing: "#3b82f6",
  Ready: "#10b981",
  "Out for delivery": "#a855f7",
  Completed: "#64748b",
  Cancelled: "#ef4444",
};

const ORDER_STATUS_BACKGROUNDS: Record<OrderStatus, string> = {
  Pending: "rgba(245, 158, 11, 0.14)",
  Preparing: "rgba(59, 130, 246, 0.14)",
  Ready: "rgba(16, 185, 129, 0.14)",
  "Out for delivery": "rgba(168, 85, 247, 0.14)",
  Completed: "rgba(100, 116, 139, 0.14)",
  Cancelled: "rgba(239, 68, 68, 0.14)",
};

const ORDER_STATUS_BORDERS: Record<OrderStatus, string> = {
  Pending: "rgba(245, 158, 11, 0.35)",
  Preparing: "rgba(59, 130, 246, 0.35)",
  Ready: "rgba(16, 185, 129, 0.35)",
  "Out for delivery": "rgba(168, 85, 247, 0.35)",
  Completed: "rgba(100, 116, 139, 0.35)",
  Cancelled: "rgba(239, 68, 68, 0.35)",
};

export function orderStatusBadgeStyle(status: OrderStatus) {
  return {
    display: "inline-flex",
    alignItems: "center",
    padding: "2px 7px",
    border: `1px solid ${ORDER_STATUS_BORDERS[status]}`,
    borderRadius: "999px",
    background: ORDER_STATUS_BACKGROUNDS[status],
    color: ORDER_STATUS_COLORS[status],
    fontSize: "7.5px",
    fontWeight: 800,
    lineHeight: 1.2,
    whiteSpace: "nowrap" as const,
  };
}
