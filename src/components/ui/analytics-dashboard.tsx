import React, { useMemo, useState } from "react";
import {
  Calendar,
  Download,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  UtensilsCrossed,
  Search,
  Receipt,
  Info,
} from "lucide-react";
import type { DashboardData, DashboardOrder, OrderStatus } from "@/lib/dashboard-data";
import { formatMoney, orderTotal } from "@/lib/dashboard-data";
import { OrdersKanban } from "./orders-kanban";

export type DatePeriod = "Today" | "This Week" | "This Month" | "This Year" | "Custom";
export type AnalyticsTab = "revenue" | "orders" | "dishes" | "trends";
type TrendMetric = "revenue" | "orders";
type DishSort = "quantity" | "revenue";

interface AnalyticsDashboardProps {
  data: DashboardData;
  setData: React.Dispatch<React.SetStateAction<DashboardData>>;
  onViewBill: (order: DashboardOrder) => void;
  foreground: string;
  muted: string;
  border: string;
  cardSurface: string;
  tileSurface?: string;
  surface: string;
  isDark: boolean;
  onNavigateOrders?: () => void;
  showDashboardSuccess: (title: string, message: string) => void;
}

interface DishSummary {
  name: string;
  category: string;
  quantity: number;
  revenue: number;
  ordersCount: number;
}

interface CategorySummary {
  category: string;
  quantity: number;
  revenue: number;
}

const STATUS_ORDER: OrderStatus[] = [
  "Completed",
  "Pending",
  "Preparing",
  "Ready",
  "Out for delivery",
  "Cancelled",
];

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string }> = {
  Completed: { label: "Completed", color: "#059669" },
  Pending: { label: "Pending", color: "#d97706" },
  Preparing: { label: "Preparing", color: "#2563eb" },
  Ready: { label: "Ready", color: "#7c3aed" },
  "Out for delivery": { label: "Out for Delivery", color: "#0891b2" },
  Cancelled: { label: "Cancelled", color: "#dc2626" },
};

const TIME_SLOTS = [
  { key: "breakfast", label: "Breakfast", range: "05:00 – 10:59", match: (h: number) => h >= 5 && h < 11 },
  { key: "lunch", label: "Lunch", range: "11:00 – 13:59", match: (h: number) => h >= 11 && h < 14 },
  { key: "afternoon", label: "Afternoon", range: "14:00 – 16:59", match: (h: number) => h >= 14 && h < 17 },
  { key: "dinner", label: "Dinner", range: "17:00 – 21:59", match: (h: number) => h >= 17 && h < 22 },
  { key: "late_night", label: "Late Night", range: "22:00 – 04:59", match: (h: number) => h >= 22 || h < 5 },
];

function startOfDay(d: Date): Date {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  return r;
}

function endOfDay(d: Date): Date {
  const r = new Date(d);
  r.setHours(23, 59, 59, 999);
  return r;
}

export interface AnalyticsBarBucket {
  id: string;
  label: string;
  fullDate: string;
  orders: DashboardOrder[];
  revenue: number;
}

function getAxisStep(maxValue: number): number {
  if (maxValue <= 0) return 1;
  const roughStep = maxValue / 4;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalizedStep = roughStep / magnitude;
  const niceStep = normalizedStep <= 1 ? 1 : normalizedStep <= 2 ? 2 : normalizedStep <= 5 ? 5 : 10;
  return niceStep * magnitude;
}

function formatRupeeTick(value: number): string {
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(value)}`;
}

export function AnalyticsBarChart({
  buckets,
  metric,
  maxRevenue,
  maxOrders,
  primaryText,
  secondaryText,
  panelSurface,
  panelBorder,
  formatMoney,
  showOrderCounts = false,
}: {
  buckets: AnalyticsBarBucket[];
  metric: "revenue" | "orders";
  maxRevenue: number;
  maxOrders: number;
  primaryText: string;
  secondaryText: string;
  panelSurface: string;
  panelBorder: string;
  formatMoney: (amount: number) => string;
  showOrderCounts?: boolean;
}) {
  const [hoveredBucketId, setHoveredBucketId] = useState<string | null>(null);
  const chartWidth = 500;
  const chartHeight = 246;
  const plotLeft = 68;
  const plotRight = 492;
  const plotTop = 18;
  const plotBottom = 190;
  const plotHeight = plotBottom - plotTop;
  const values = buckets.map((bucket) => metric === "revenue" ? bucket.revenue : bucket.orders.length);
  const actualMax = metric === "revenue" ? maxRevenue : maxOrders;
  const axisStep = getAxisStep(actualMax);
  const axisMax = Math.max(axisStep, Math.ceil(actualMax / axisStep) * axisStep);
  const stepX = buckets.length ? (plotRight - plotLeft) / buckets.length : 0;
  const barWidth = Math.min(18, Math.max(3, stepX * 0.46));
  const labelStep = Math.max(1, Math.ceil(buckets.length / 12));
  const highestValue = Math.max(0, ...values);
  const highestIndex = values.findIndex((value) => value === highestValue && value > 0);
  const hoveredIndex = buckets.findIndex((bucket) => bucket.id === hoveredBucketId);
  const hoveredBucket = hoveredIndex >= 0 ? buckets[hoveredIndex] : null;

  if (!buckets.length || (metric === "revenue" && highestValue <= 0)) {
    return (
      <div style={{ minHeight: 176, display: "grid", placeItems: "center", color: secondaryText, fontSize: 10, textAlign: "center" }}>
        No sales data for this period
      </div>
    );
  }

  const tooltipWidth = 186;
  const tooltipHeight = 49;
  const hoveredX = plotLeft + (hoveredIndex + 0.5) * stepX;
  const hoveredValue = hoveredBucket ? (metric === "revenue" ? hoveredBucket.revenue : hoveredBucket.orders.length) : 0;
  const hoveredY = plotBottom - (hoveredValue / axisMax) * plotHeight;
  const tooltipX = Math.min(plotRight - tooltipWidth, Math.max(plotLeft, hoveredX - tooltipWidth / 2));
  const tooltipY = Math.max(3, hoveredY - tooltipHeight - 9);

  return (
    <svg
      viewBox={`0 0 ${chartWidth} ${chartHeight}`}
      role="img"
      aria-label={`${metric === "revenue" ? "Daily sales revenue" : "Orders"} chart. ${buckets.map((bucket) => `${bucket.fullDate}: ${metric === "revenue" ? formatMoney(bucket.revenue) : `${bucket.orders.length} orders`}`).join("; ")}`}
      style={{ display: "block", width: "100%", height: "auto", minHeight: 176, overflow: "visible", fontFamily: "inherit" }}
      onMouseLeave={() => setHoveredBucketId(null)}
    >
      {Array.from({ length: Math.floor(axisMax / axisStep) + 1 }, (_, index) => {
        const value = axisMax - axisStep * index;
        const y = plotBottom - (value / axisMax) * plotHeight;
        return (
          <g key={`tick-${index}`}>
            <line x1={plotLeft} y1={y} x2={plotRight} y2={y} stroke={panelBorder} strokeWidth={index === Math.floor(axisMax / axisStep) ? 1.1 : 0.8} />
            <text x={plotLeft - 8} y={y + 3.5} fill={secondaryText} fontSize="10" textAnchor="end">
              {metric === "revenue" ? formatRupeeTick(value) : new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(value)}
            </text>
          </g>
        );
      })}
      <line x1={plotLeft} y1={plotTop} x2={plotLeft} y2={plotBottom} stroke={secondaryText} strokeOpacity={0.62} strokeWidth={1} />
      <line x1={plotLeft} y1={plotBottom} x2={plotRight} y2={plotBottom} stroke={secondaryText} strokeOpacity={0.62} strokeWidth={1} />
      <text
        x={14}
        y={(plotTop + plotBottom) / 2}
        fill={secondaryText}
        fontSize="10"
        textAnchor="middle"
        transform={`rotate(-90 14 ${(plotTop + plotBottom) / 2})`}
      >
        {metric === "revenue" ? "Revenue (₹)" : "Orders"}
      </text>
      <text x={(plotLeft + plotRight) / 2} y={chartHeight - 5} fill={secondaryText} fontSize="10" textAnchor="middle">
        Date / period
      </text>

      {buckets.map((bucket, index) => {
        const value = values[index];
        const x = plotLeft + stepX * index + (stepX - barWidth) / 2;
        const barHeight = value > 0 ? (value / axisMax) * plotHeight : 0;
        const y = plotBottom - barHeight;
        const isHighest = index === highestIndex;
        const showValue = buckets.length <= 8 && value > 0;
        const showDate = index % labelStep === 0 || index === buckets.length - 1;
        return (
          <g
            key={bucket.id}
            onMouseEnter={() => setHoveredBucketId(bucket.id)}
            onFocus={() => setHoveredBucketId(bucket.id)}
            onBlur={() => setHoveredBucketId(null)}
            tabIndex={0}
            role="graphics-symbol"
            aria-label={`${bucket.fullDate}, ${formatMoney(bucket.revenue)}, ${bucket.orders.length} orders`}
            style={{ cursor: "default", outline: "none" }}
          >
            <title>{`${bucket.fullDate} · ${formatMoney(bucket.revenue)} · ${bucket.orders.length} orders`}</title>
            <rect x={plotLeft + stepX * index} y={plotTop} width={stepX} height={plotHeight} fill="transparent" />
            {showValue && (
              <text x={x + barWidth / 2} y={Math.max(plotTop + 9, y - 5)} fill={secondaryText} fontSize="9" textAnchor="middle">
                {metric === "revenue" ? formatRupeeTick(value) : value}
              </text>
            )}
            <rect
              x={x}
              y={value > 0 ? y : plotBottom - 1}
              width={barWidth}
              height={Math.max(1, barHeight)}
              rx={3}
              fill={isHighest ? "#10b981" : "#34d399"}
              fillOpacity={0.9}
              stroke={isHighest ? "#059669" : "none"}
              strokeWidth={isHighest ? 0.8 : 0}
            />
            {showDate && (
              <text x={plotLeft + stepX * (index + 0.5)} y={plotBottom + 17} fill={primaryText} fontSize="9" fontWeight="700" textAnchor="middle">
                {bucket.label}
              </text>
            )}
            {showOrderCounts && metric === "revenue" && bucket.orders.length > 0 && !showValue && (
              <text x={x + barWidth / 2} y={Math.max(plotTop + 9, y - 4)} fill={secondaryText} fontSize="8" textAnchor="middle">
                {bucket.orders.length}
              </text>
            )}
          </g>
        );
      })}

      {hoveredBucket && (
        <g pointerEvents="none">
          <rect x={tooltipX} y={tooltipY} width={tooltipWidth} height={tooltipHeight} rx={5} fill={panelSurface} stroke={panelBorder} strokeWidth={1} />
          <text x={tooltipX + 9} y={tooltipY + 14} fill={primaryText} fontSize="9" fontWeight="700">{hoveredBucket.fullDate}</text>
          <text x={tooltipX + 9} y={tooltipY + 29} fill="#059669" fontSize="9" fontWeight="700">{formatMoney(hoveredBucket.revenue)}</text>
          <text x={tooltipX + 9} y={tooltipY + 42} fill={secondaryText} fontSize="8">{hoveredBucket.orders.length} orders</text>
        </g>
      )}
    </svg>
  );
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  data,
  setData,
  onViewBill,
  foreground,
  muted,
  border,
  cardSurface,
  tileSurface,
  surface,
  isDark,
  showDashboardSuccess,
}) => {
  // Navigation & filter state
  const [activeTab, setActiveTab] = useState<AnalyticsTab>("revenue");
  const [datePeriod, setDatePeriod] = useState<DatePeriod>("This Week");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [clock] = useState(() => new Date());

  // Section-specific state
  const [selectedRevenueMetric, setSelectedRevenueMetric] = useState<"gross" | "completed" | "cancelled" | "all">("all");
  const [dishSort, setDishSort] = useState<DishSort>("quantity");
  const [dishQuery, setDishQuery] = useState("");
  const [trendMetric, setTrendMetric] = useState<TrendMetric>("revenue");
  const [showVolumeComparison, setShowVolumeComparison] = useState(true);

  // 1. Date Period Calculations
  const periodBounds = useMemo(() => {
    const start = startOfDay(clock);
    const end = new Date(clock);

    if (datePeriod === "Today") {
      return {
        start,
        end,
        label: clock.toLocaleDateString("en-IN", { weekday: "short", month: "short", day: "numeric", year: "numeric" }),
      };
    }
    if (datePeriod === "This Week") {
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
      return {
        start,
        end,
        label: `${start.toLocaleDateString("en-IN", { month: "short", day: "numeric" })} – ${end.toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}`,
      };
    }
    if (datePeriod === "This Month") {
      start.setDate(1);
      return {
        start,
        end,
        label: clock.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
      };
    }
    if (datePeriod === "This Year") {
      start.setMonth(0, 1);
      return {
        start,
        end,
        label: String(clock.getFullYear()),
      };
    }

    const cStart = customStart ? startOfDay(new Date(`${customStart}T00:00:00`)) : null;
    const cEnd = customEnd ? endOfDay(new Date(`${customEnd}T00:00:00`)) : null;
    return {
      start: cStart,
      end: cEnd,
      label: customStart && customEnd ? `${customStart} to ${customEnd}` : "Select valid custom dates",
    };
  }, [clock, customEnd, customStart, datePeriod]);

  // 2. Filter Orders for active period
  const periodOrders = useMemo(() => {
    if (!periodBounds.start || !periodBounds.end || periodBounds.start > periodBounds.end) return [];
    const startTime = periodBounds.start.getTime();
    const endTime = periodBounds.end.getTime();

    return data.orders.filter((order) => {
      const orderTime = new Date(order.createdAt).getTime();
      return Number.isFinite(orderTime) && orderTime >= startTime && orderTime <= endTime;
    });
  }, [data.orders, periodBounds]);

  // 3. Status and Revenue Calculations
  const statusCounts = useMemo(() => {
    const counts = Object.fromEntries(STATUS_ORDER.map((s) => [s, 0])) as Record<OrderStatus, number>;
    periodOrders.forEach((o) => {
      counts[o.status] = (counts[o.status] || 0) + 1;
    });
    return counts;
  }, [periodOrders]);

  const billableOrders = useMemo(() => periodOrders.filter((o) => o.status !== "Cancelled"), [periodOrders]);
  const completedOrders = useMemo(() => periodOrders.filter((o) => o.status === "Completed"), [periodOrders]);
  const cancelledOrders = useMemo(() => periodOrders.filter((o) => o.status === "Cancelled"), [periodOrders]);
  const pendingPreparingOrders = useMemo(
    () => periodOrders.filter((o) => o.status === "Pending" || o.status === "Preparing"),
    [periodOrders]
  );
  const readyDeliveryOrders = useMemo(
    () => periodOrders.filter((o) => o.status === "Ready" || o.status === "Out for delivery"),
    [periodOrders]
  );

  const grossSales = useMemo(() => billableOrders.reduce((sum, o) => sum + orderTotal(o), 0), [billableOrders]);
  const completedRevenue = useMemo(() => completedOrders.reduce((sum, o) => sum + orderTotal(o), 0), [completedOrders]);
  const cancelledValue = useMemo(() => cancelledOrders.reduce((sum, o) => sum + orderTotal(o), 0), [cancelledOrders]);

  // 6. Dishes & Categories
  const { dishes, categories, bestSellerQuantity, bestSellerRevenue } = useMemo(() => {
    const dishMap = new Map<string, DishSummary>();
    const catMap = new Map<string, CategorySummary>();

    billableOrders.forEach((order) => {
      const countedDishesInOrder = new Set<string>();
      order.items.forEach((item) => {
        const existingDish = dishMap.get(item.name) || {
          name: item.name,
          category: item.category || "General",
          quantity: 0,
          revenue: 0,
          ordersCount: 0,
        };

        const itemRev = item.quantity * item.price;
        existingDish.quantity += item.quantity;
        existingDish.revenue += itemRev;
        dishMap.set(item.name, existingDish);

        const catKey = item.category || "General";
        const existingCat = catMap.get(catKey) || { category: catKey, quantity: 0, revenue: 0 };
        existingCat.quantity += item.quantity;
        existingCat.revenue += itemRev;
        catMap.set(catKey, existingCat);

        countedDishesInOrder.add(item.name);
      });

      countedDishesInOrder.forEach((name) => {
        const d = dishMap.get(name);
        if (d) d.ordersCount += 1;
      });
    });

    const dishList = Array.from(dishMap.values());
    const catList = Array.from(catMap.values()).sort((a, b) => b.revenue - a.revenue);

    const sortedByQty = [...dishList].sort((a, b) => b.quantity - a.quantity);
    const sortedByRev = [...dishList].sort((a, b) => b.revenue - a.revenue);

    return {
      dishes: dishList,
      categories: catList,
      bestSellerQuantity: sortedByQty[0] || null,
      bestSellerRevenue: sortedByRev[0] || null,
    };
  }, [billableOrders]);

  const sortedDishes = useMemo(() => {
    const filtered = dishQuery.trim()
      ? dishes.filter((d) => d.name.toLowerCase().includes(dishQuery.toLowerCase()) || d.category.toLowerCase().includes(dishQuery.toLowerCase()))
      : dishes;

    return filtered.sort((a, b) => (dishSort === "quantity" ? b.quantity - a.quantity : b.revenue - a.revenue));
  }, [dishes, dishQuery, dishSort]);

  const maxDishMetricValue = useMemo(() => {
    if (sortedDishes.length === 0) return 1;
    return Math.max(1, ...sortedDishes.map((d) => (dishSort === "quantity" ? d.quantity : d.revenue)));
  }, [sortedDishes, dishSort]);

  // 7. Time Slot Distribution
  const timeSlotData = useMemo(() => {
    return TIME_SLOTS.map((slot) => {
      const slotOrders = periodOrders.filter((o) => {
        const h = new Date(o.createdAt).getHours();
        return slot.match(h);
      });
      const slotRevenue = slotOrders
        .filter((o) => o.status !== "Cancelled")
        .reduce((sum, o) => sum + orderTotal(o), 0);

      return {
        ...slot,
        count: slotOrders.length,
        revenue: slotRevenue,
      };
    });
  }, [periodOrders]);

  const maxTimeSlotCount = useMemo(() => Math.max(1, ...timeSlotData.map((s) => s.count)), [timeSlotData]);

  // 8. Trend Buckets
  const trendBuckets = useMemo(() => {
    type Bucket = { id: string; label: string; fullDate: string; orders: DashboardOrder[]; revenue: number };
    const buckets: Bucket[] = [];

    if (datePeriod === "Today") {
      for (let hour = 0; hour < 24; hour += 3) {
        const label = `${String(hour).padStart(2, "0")}:00`;
        const matched = periodOrders.filter((o) => {
          const h = new Date(o.createdAt).getHours();
          return h >= hour && h < hour + 3;
        });
        buckets.push({
          id: `hour-${hour}`,
          label,
          fullDate: `${label} – ${String(hour + 3).padStart(2, "0")}:00`,
          orders: matched,
          revenue: matched.filter((o) => o.status !== "Cancelled").reduce((sum, o) => sum + orderTotal(o), 0),
        });
      }
    } else {
      const start = periodBounds.start;
      const end = periodBounds.end;
      if (!start || !end || start > end) return [];

      const spanDays = Math.ceil((endOfDay(end).getTime() - startOfDay(start).getTime() + 1) / 86_400_000);
      const isMonthly = datePeriod === "This Year" || (datePeriod === "Custom" && spanDays > 120);

      if (isMonthly) {
        const cur = new Date(start.getFullYear(), start.getMonth(), 1);
        const last = new Date(end.getFullYear(), end.getMonth(), 1);
        while (cur <= last) {
          const y = cur.getFullYear();
          const m = cur.getMonth();
          const label = cur.toLocaleDateString("en-IN", { month: "short" });
          const matched = periodOrders.filter((o) => {
            const od = new Date(o.createdAt);
            return od.getFullYear() === y && od.getMonth() === m;
          });
          buckets.push({
            id: `month-${y}-${m}`,
            label,
            fullDate: cur.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
            orders: matched,
            revenue: matched.filter((o) => o.status !== "Cancelled").reduce((sum, o) => sum + orderTotal(o), 0),
          });
          cur.setMonth(cur.getMonth() + 1);
        }
      } else {
        const cur = startOfDay(start);
        const last = startOfDay(end);
        while (cur <= last) {
          const dayStart = new Date(cur);
          const dayEnd = endOfDay(cur);
          const label = cur.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" });
          const matched = periodOrders.filter((o) => {
            const od = new Date(o.createdAt);
            return od >= dayStart && od <= dayEnd;
          });
          buckets.push({
            id: dayStart.toISOString(),
            label,
            fullDate: cur.toLocaleDateString("en-IN", { weekday: "long", month: "short", day: "numeric", year: "numeric" }),
            orders: matched,
            revenue: matched.filter((o) => o.status !== "Cancelled").reduce((sum, o) => sum + orderTotal(o), 0),
          });
          cur.setDate(cur.getDate() + 1);
        }
      }
    }
    return buckets;
  }, [clock, datePeriod, periodBounds, periodOrders]);

  const maxTrendRevenue = useMemo(() => Math.max(1, ...trendBuckets.map((b) => b.revenue)), [trendBuckets]);
  const maxTrendOrders = useMemo(() => Math.max(1, ...trendBuckets.map((b) => b.orders.length)), [trendBuckets]);

  const { highestSalesBucket, lowestSalesBucket } = useMemo(() => {
    if (trendBuckets.length === 0) return { highestSalesBucket: null, lowestSalesBucket: null };
    const sorted = [...trendBuckets].sort((a, b) => b.revenue - a.revenue);
    return {
      highestSalesBucket: sorted[0]?.revenue > 0 ? sorted[0] : null,
      lowestSalesBucket: sorted[sorted.length - 1] || null,
    };
  }, [trendBuckets]);

  // CSV Export handler
  const handleExportCSV = () => {
    const headers = ["Order ID", "Date", "Items", "Bill Amount (INR)", "Status"];
    const rows = periodOrders.map((o) => [
      o.id,
      new Date(o.createdAt).toLocaleString("en-IN"),
      o.items.map((i) => `${i.name} x${i.quantity}`).join("; "),
      orderTotal(o).toFixed(2),
      o.status,
    ]);
    const csvContent = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
      .join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `canteen-sales-${datePeriod.toLowerCase().replaceAll(" ", "-")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showDashboardSuccess("Sales Exported", `Saved ${periodOrders.length} records to CSV.`);
  };

  const primaryText = foreground;
  const secondaryText = muted;
  const panelSurface = cardSurface;
  const panelBorder = border;

  return (
    <div
      className="analytics-dashboard"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "14px",
        minWidth: 0,
        color: primaryText,
        fontFamily: "Space Grotesk, inherit",
      }}
    >
      {/* ── 1. HEADER & TOP TIME CONTROLS ── */}
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          paddingBottom: "10px",
          borderBottom: `1px solid ${panelBorder}`,
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: "18px",
              fontWeight: 900,
              letterSpacing: "-0.02em",
              color: primaryText,
            }}
          >
            Sales
          </h1>
          <p style={{ margin: "2px 0 0", fontSize: "10px", color: secondaryText, fontWeight: 600 }}>
            Revenue, item-wise sales, order history, and bill management (cancelled orders excluded)
          </p>
        </div>

        {/* Filters Toolbar */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          {/* Segmented Time Filters */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "2px",
              padding: "2px",
              borderRadius: "8px",
              background: panelSurface,
              border: `1px solid ${panelBorder}`,
              backdropFilter: "blur(12px)",
            }}
          >
            {(["Today", "This Week", "This Month", "This Year", "Custom"] as const).map((period) => {
              const active = datePeriod === period;
              return (
                <button
                  key={period}
                  type="button"
                  onClick={() => setDatePeriod(period)}
                  style={{
                    padding: "5px 9px",
                    borderRadius: "6px",
                    border: active ? `1px solid ${panelBorder}` : "1px solid transparent",
                    background: active ? panelSurface : "transparent",
                    color: active ? primaryText : secondaryText,
                    fontSize: "9.5px",
                    fontWeight: active ? 800 : 600,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                    boxShadow: active ? "var(--dashboard-glass-shadow)" : "none",
                  }}
                >
                  {period === "Custom" ? "Custom Range" : period}
                </button>
              );
            })}
          </div>

          {/* Custom Date Pickers */}
          {datePeriod === "Custom" && (
            <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <input
                type="date"
                value={customStart}
                max={customEnd || undefined}
                onChange={(e) => setCustomStart(e.target.value)}
                style={{
                  padding: "4px 7px",
                  borderRadius: "6px",
                  border: `1px solid ${panelBorder}`,
                  background: panelSurface,
                  color: primaryText,
                  backdropFilter: "blur(10px)",
                  WebkitBackdropFilter: "blur(10px)",
                  fontSize: "9px",
                  fontFamily: "inherit",
                }}
              />
              <span style={{ fontSize: "9px", color: secondaryText, fontWeight: 700 }}>–</span>
              <input
                type="date"
                value={customEnd}
                min={customStart || undefined}
                onChange={(e) => setCustomEnd(e.target.value)}
                style={{
                  padding: "4px 7px",
                  borderRadius: "6px",
                  border: `1px solid ${panelBorder}`,
                  background: panelSurface,
                  color: primaryText,
                  backdropFilter: "blur(10px)",
                  WebkitBackdropFilter: "blur(10px)",
                  fontSize: "9px",
                  fontFamily: "inherit",
                }}
              />
            </div>
          )}

          {/* Export CSV Button */}
          <button
            type="button"
            onClick={handleExportCSV}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              padding: "5px 10px",
              borderRadius: "7px",
              border: `1px solid ${panelBorder}`,
              background: panelSurface,
              color: primaryText,
              fontSize: "9.5px",
              fontWeight: 800,
              cursor: "pointer",
              transition: "all 0.15s ease",
              boxShadow: "var(--dashboard-glass-shadow)",
            }}
          >
            <Download size={11} color="#059669" />
            Export CSV
          </button>
        </div>
      </header>

      {/* ── 2. SECTION NAVIGATION TABS & DATE RANGE PILL ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        {/* Four Primary Navigation Tabs */}
        <nav
          aria-label="Analytics Sections"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "4px",
            padding: "3px",
            borderRadius: "10px",
            background: panelSurface,
            border: `1px solid ${panelBorder}`,
          }}
        >
          {[
            { id: "revenue", label: "Sales Overview", icon: DollarSign },
            { id: "orders", label: "Order Management", icon: ShoppingBag },
            { id: "dishes", label: "Item-Wise Sales", icon: UtensilsCrossed },
            { id: "trends", label: "Sales Charts", icon: TrendingUp },
          ].map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AnalyticsTab)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 14px",
                  borderRadius: "7px",
                  border: active ? `1px solid ${panelBorder}` : "1px solid transparent",
                  background: active ? panelSurface : "transparent",
                  color: active ? primaryText : secondaryText,
                  fontSize: "11px",
                  fontWeight: active ? 850 : 600,
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  boxShadow: active ? "var(--dashboard-glass-shadow)" : "none",
                }}
              >
                <Icon size={12} color={active ? "#059669" : secondaryText} />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Date Period Indicator */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "5px 12px",
            borderRadius: "999px",
            background: panelSurface,
            border: `1px solid ${panelBorder}`,
            fontSize: "8.5px",
            color: secondaryText,
            fontWeight: 700,
          }}
        >
          <Calendar size={11} color="#059669" />
          <span style={{ color: primaryText }}>{periodBounds.label}</span>
          <span style={{ opacity: 0.4 }}>•</span>
          <span style={{ color: "#059669", fontWeight: 800 }}>{periodOrders.length} total orders</span>
        </div>
      </div>

      {/* ── 3. MAIN SECTION CONTENT ── */}

      {/* ─────────────────────────────────────────────────────────────
          SECTION A: REVENUE VIEW (DEFAULT)
      ───────────────────────────────────────────────────────────── */}
      {activeTab === "revenue" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {/* Top 4 Revenue Metrics */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "10px" }}>
            {/* 1. Total Revenue */}
            <div
              onClick={() => setSelectedRevenueMetric("gross")}
              style={{
                padding: "12px 14px",
                borderRadius: "10px",
                background: panelSurface,
                border: `1.5px solid ${selectedRevenueMetric === "gross" ? "#059669" : panelBorder}`,
                borderLeft: "3.5px solid #059669",
                cursor: "pointer",
                transition: "all 0.15s ease",
                boxShadow: "var(--dashboard-glass-shadow)",
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "4px 8px", minWidth: 0 }}>
                <span style={{ flex: "1 1 90px", minWidth: 0, fontSize: "9px", lineHeight: 1.25, fontWeight: 700, color: secondaryText, textTransform: "uppercase", overflowWrap: "anywhere" }}>
                  Total Revenue
                </span>
                <span style={{ fontSize: "8px", color: "#059669", fontWeight: 700 }}>Valid Orders</span>
              </div>
              <div style={{ fontSize: "20px", fontWeight: 800, color: primaryText, marginTop: "6px", lineHeight: 1.15, overflowWrap: "anywhere" }}>
                {formatMoney(grossSales)}
              </div>
              <div style={{ fontSize: "8px", color: secondaryText, marginTop: "5px", fontWeight: 500, lineHeight: 1.35 }}>
                From {billableOrders.length} non-cancelled orders
              </div>
            </div>

            {/* 2. Total Successful Orders */}
            <div
              onClick={() => setSelectedRevenueMetric("completed")}
              style={{
                padding: "12px 14px",
                borderRadius: "10px",
                background: panelSurface,
                border: `1.5px solid ${selectedRevenueMetric === "completed" ? "#059669" : panelBorder}`,
                borderLeft: "3.5px solid #059669",
                cursor: "pointer",
                transition: "all 0.15s ease",
                boxShadow: "var(--dashboard-glass-shadow)",
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "4px 8px", minWidth: 0 }}>
                <span style={{ flex: "1 1 90px", minWidth: 0, fontSize: "9px", lineHeight: 1.25, fontWeight: 700, color: secondaryText, textTransform: "uppercase", overflowWrap: "anywhere" }}>
                  Successful Orders
                </span>
                <span style={{ fontSize: "8px", color: "#059669", fontWeight: 700 }}>Completed</span>
              </div>
              <div style={{ fontSize: "20px", fontWeight: 800, color: primaryText, marginTop: "6px", lineHeight: 1.15, overflowWrap: "anywhere" }}>
                {completedOrders.length}
              </div>
              <div style={{ fontSize: "8px", color: secondaryText, marginTop: "5px", fontWeight: 500, lineHeight: 1.35 }}>
                {formatMoney(completedRevenue)} settled · {billableOrders.length} active/done
              </div>
            </div>

            {/* 3. Cancelled Orders */}
            <div
              onClick={() => setSelectedRevenueMetric("cancelled")}
              style={{
                padding: "12px 14px",
                borderRadius: "10px",
                background: panelSurface,
                border: `1.5px solid ${selectedRevenueMetric === "cancelled" ? "#dc2626" : panelBorder}`,
                borderLeft: "3.5px solid #dc2626",
                cursor: "pointer",
                transition: "all 0.15s ease",
                boxShadow: "var(--dashboard-glass-shadow)",
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "4px 8px", minWidth: 0 }}>
                <span style={{ flex: "1 1 90px", minWidth: 0, fontSize: "9px", lineHeight: 1.25, fontWeight: 700, color: secondaryText, textTransform: "uppercase", overflowWrap: "anywhere" }}>
                  Cancelled Orders
                </span>
                <span style={{ fontSize: "8px", color: "#dc2626", fontWeight: 700 }}>Excluded</span>
              </div>
              <div style={{ fontSize: "20px", fontWeight: 800, color: cancelledOrders.length > 0 ? "#dc2626" : primaryText, marginTop: "6px", lineHeight: 1.15, overflowWrap: "anywhere" }}>
                {cancelledOrders.length}
              </div>
              <div style={{ fontSize: "8px", color: secondaryText, marginTop: "5px", fontWeight: 500, lineHeight: 1.35 }}>
                {formatMoney(cancelledValue)} voided (excluded from sales)
              </div>
            </div>

            {/* 4. Most Sold Food Item */}
            <div
              onClick={() => setActiveTab("dishes")}
              style={{
                padding: "12px 14px",
                borderRadius: "10px",
                background: panelSurface,
                border: `1.5px solid ${selectedRevenueMetric === "all" ? "#d97706" : panelBorder}`,
                borderLeft: "3.5px solid #d97706",
                cursor: "pointer",
                transition: "all 0.15s ease",
                boxShadow: "var(--dashboard-glass-shadow)",
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "4px 8px", minWidth: 0 }}>
                <span style={{ flex: "1 1 90px", minWidth: 0, fontSize: "9px", lineHeight: 1.25, fontWeight: 700, color: secondaryText, textTransform: "uppercase", overflowWrap: "anywhere" }}>
                  Most Sold Item
                </span>
                <span style={{ fontSize: "8px", color: "#d97706", fontWeight: 700 }}>By Qty</span>
              </div>
              <div style={{ fontSize: "15px", fontWeight: 800, color: primaryText, marginTop: "6px", lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {bestSellerQuantity ? bestSellerQuantity.name : "—"}
              </div>
              <div style={{ fontSize: "8px", color: secondaryText, marginTop: "5px", fontWeight: 500, lineHeight: 1.35 }}>
                {bestSellerQuantity ? `${bestSellerQuantity.quantity} sold · ${formatMoney(bestSellerQuantity.revenue)}` : "No sales recorded"}
              </div>
            </div>
          </div>

          {/* Revenue Chart & Breakdown Two-Column Layout */}
          <div style={{ display: "grid", gridTemplateColumns: "1.45fr 1fr", gap: "10px", minWidth: 0 }}>
            {/* Revenue Trend Over Time */}
            <div
              style={{
                padding: "14px 16px",
                borderRadius: "10px",
                background: panelSurface,
                border: `1px solid ${panelBorder}`,
                display: "flex",
                flexDirection: "column",
                boxShadow: "var(--dashboard-glass-shadow)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "11px", fontWeight: 800, color: primaryText, lineHeight: 1.3, overflowWrap: "anywhere" }}>
                    Sales Trend
                  </h3>
                  <span style={{ display: "block", fontSize: "8px", color: secondaryText, fontWeight: 500, lineHeight: 1.35, marginTop: "3px" }}>
                    Daily Sales · {periodBounds.label}
                  </span>
                </div>
                <div style={{ textAlign: "right", fontSize: "8.5px", color: "#059669", fontWeight: 800 }}>
                  <div>Total: {formatMoney(grossSales)}</div>
                  <div style={{ marginTop: 3, color: secondaryText, fontSize: "7px", fontWeight: 600 }}>
                    Peak: {highestSalesBucket ? `${highestSalesBucket.label} (${formatMoney(highestSalesBucket.revenue)})` : "—"}
                  </div>
                </div>
              </div>

              <AnalyticsBarChart
                buckets={trendBuckets}
                metric="revenue"
                maxRevenue={maxTrendRevenue}
                maxOrders={maxTrendOrders}
                primaryText={primaryText}
                secondaryText={secondaryText}
                panelSurface={panelSurface}
                panelBorder={panelBorder}
                formatMoney={formatMoney}
              />
            </div>

            {/* Item-Wise Quantity Sold Breakdown */}
            <div
              style={{
                padding: "14px 16px",
                borderRadius: "10px",
                background: panelSurface,
                border: `1px solid ${panelBorder}`,
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                boxShadow: "var(--dashboard-glass-shadow)",
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "8px" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "11px", fontWeight: 900, color: primaryText }}>
                    Item-Wise Quantity Sold
                  </h3>
                  <span style={{ fontSize: "8px", color: secondaryText, fontWeight: 600 }}>
                    Top food items (cancelled orders excluded)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("dishes")}
                  style={{ border: 0, background: "transparent", color: "#059669", fontSize: "8.5px", fontWeight: 800, cursor: "pointer", padding: 0 }}
                >
                  View all →
                </button>
              </div>

              <div style={{ display: "grid", gap: "6px" }}>
                {[...dishes].sort((a, b) => b.quantity - a.quantity).slice(0, 5).map((dish) => (
                  <div
                    key={dish.name}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                      padding: "6px 9px",
                      borderRadius: "7px",
                      background: panelSurface,
                      border: `1px solid ${panelBorder}`,
                      fontSize: "9px",
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800, color: primaryText, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {dish.name}
                      </div>
                      <div style={{ fontSize: "7.5px", color: secondaryText }}>{dish.category}</div>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0 }}>
                      <div style={{ fontWeight: 900, color: "#059669" }}>{dish.quantity} sold</div>
                      <div style={{ fontSize: "7.5px", color: secondaryText }}>{formatMoney(dish.revenue)}</div>
                    </div>
                  </div>
                ))}
                {dishes.length === 0 && (
                  <div style={{ padding: "16px", textAlign: "center", color: secondaryText, fontSize: "8.5px", border: `1px dashed ${panelBorder}`, borderRadius: "7px" }}>
                    No item sales recorded in this period.
                  </div>
                )}
              </div>

              <div
                style={{
                  marginTop: "auto",
                  padding: "8px 10px",
                  borderRadius: "7px",
                  background: panelSurface,
                  border: `1px dashed ${panelBorder}`,
                  fontSize: "8px",
                  lineHeight: 1.45,
                  color: secondaryText,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "4px", fontWeight: 800, color: primaryText, marginBottom: "2px" }}>
                  <Info size={10} color="#2563eb" /> Billing Note
                </div>
                Historical bills retain the item prices stored at order time. Coupon discounts and tax breakdowns are not stored in this client schema.
              </div>
            </div>
          </div>

          {/* Focused Financial Order Records */}
          <div
            style={{
              padding: "14px 16px",
              borderRadius: "10px",
              background: panelSurface,
              border: `1px solid ${panelBorder}`,
              boxShadow: "var(--dashboard-glass-shadow)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "11px", fontWeight: 900, color: primaryText }}>
                  Order History & Bills
                </h3>
                <span style={{ fontSize: "8px", color: secondaryText, fontWeight: 600 }}>
                  {selectedRevenueMetric === "gross"
                    ? "Showing all non-cancelled orders"
                    : selectedRevenueMetric === "completed"
                    ? "Showing completed settled orders"
                    : selectedRevenueMetric === "cancelled"
                    ? "Showing voided cancelled orders"
                    : "Showing all orders for this period"}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span style={{ fontSize: "8.5px", color: primaryText, fontWeight: 700 }}>
                  {periodOrders.length} records found
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab("orders")}
                  style={{ border: 0, background: "transparent", color: "#059669", fontSize: "8.5px", fontWeight: 800, cursor: "pointer", padding: 0 }}
                >
                  Open Order Board →
                </button>
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "9.5px" }}>
                <thead>
                  <tr style={{ color: secondaryText, borderBottom: `1px solid ${panelBorder}` }}>
                    <th style={{ padding: "6px 8px", fontWeight: 800, fontSize: "8px", textTransform: "uppercase" }}>Order ID</th>
                    <th style={{ padding: "6px 8px", fontWeight: 800, fontSize: "8px", textTransform: "uppercase" }}>Time</th>
                    <th style={{ padding: "6px 8px", fontWeight: 800, fontSize: "8px", textTransform: "uppercase" }}>Items Ordered</th>
                    <th style={{ padding: "6px 8px", fontWeight: 800, fontSize: "8px", textTransform: "uppercase", textAlign: "right" }}>Total Amount</th>
                    <th style={{ padding: "6px 8px", fontWeight: 800, fontSize: "8px", textTransform: "uppercase", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedRevenueMetric === "gross"
                    ? billableOrders
                    : selectedRevenueMetric === "completed"
                    ? completedOrders
                    : selectedRevenueMetric === "cancelled"
                    ? cancelledOrders
                    : periodOrders
                  )
                    .slice()
                    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                    .slice(0, 10)
                    .map((order) => (
                      <tr key={order.id} style={{ borderBottom: `1px solid ${panelBorder}` }}>
                        <td style={{ padding: "8px 8px", fontWeight: 900, color: primaryText }}>#{order.id}</td>
                        <td style={{ padding: "8px 8px", color: secondaryText, whiteSpace: "nowrap", fontSize: "8.5px", fontWeight: 600 }}>
                          {new Date(order.createdAt).toLocaleString("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </td>
                        <td style={{ padding: "8px 8px", color: secondaryText, maxWidth: "280px", fontWeight: 500 }}>
                          {order.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")}
                        </td>
                        <td style={{ padding: "8px 8px", textAlign: "right", fontWeight: 900, color: order.status === "Cancelled" ? secondaryText : "#059669" }}>
                          {formatMoney(orderTotal(order))}
                        </td>
                        <td style={{ padding: "8px 8px", textAlign: "right", whiteSpace: "nowrap" }}>
                          <button
                            type="button"
                            onClick={() => onViewBill(order)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "3px",
                              padding: "3px 7px",
                              borderRadius: "5px",
                              border: `1px solid ${panelBorder}`,
                              background: panelSurface,
                              color: primaryText,
                              font: "inherit",
                              fontSize: "8px",
                              fontWeight: 800,
                              cursor: "pointer",
                            }}
                          >
                            <Receipt size={10} /> View Bill
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
              {periodOrders.length === 0 && (
                <div style={{ padding: "20px", textAlign: "center", color: secondaryText, fontSize: "9px" }}>
                  No order records found for the selected time range.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SECTION B: ORDER MANAGEMENT (Moved from Orders section)
      ───────────────────────────────────────────────────────────── */}
      {activeTab === "orders" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", minHeight: "460px" }}>
          <OrdersKanban
            data={data}
            setData={setData}
            onViewBill={onViewBill}
            foreground={foreground}
            muted={muted}
            border={border}
            surface={surface}
            cardSurface={tileSurface || cardSurface}
            isDark={isDark}
            showDashboardSuccess={showDashboardSuccess}
          />
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SECTION C: POPULAR DISHES VIEW
      ───────────────────────────────────────────────────────────── */}
      {activeTab === "dishes" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {/* Top 4 Dish & Category KPIs */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "10px" }}>
            <div style={{ padding: "10px 12px", borderRadius: "10px", background: panelSurface, border: `1px solid ${panelBorder}`, borderLeft: "3.5px solid #d97706", boxShadow: "var(--dashboard-glass-shadow)" }}>
              <span style={{ fontSize: "7.5px", fontWeight: 800, color: secondaryText, textTransform: "uppercase" }}>Best Seller (Quantity)</span>
              <div style={{ fontSize: "14px", fontWeight: 900, color: primaryText, marginTop: "2px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {bestSellerQuantity ? bestSellerQuantity.name : "—"}
              </div>
              <span style={{ fontSize: "7px", color: "#d97706", fontWeight: 800 }}>
                {bestSellerQuantity ? `${bestSellerQuantity.quantity} portions ordered` : "No sales"}
              </span>
            </div>

            <div style={{ padding: "10px 12px", borderRadius: "10px", background: panelSurface, border: `1px solid ${panelBorder}`, borderLeft: "3.5px solid #059669", boxShadow: "var(--dashboard-glass-shadow)" }}>
              <span style={{ fontSize: "7.5px", fontWeight: 800, color: secondaryText, textTransform: "uppercase" }}>Highest Revenue Dish</span>
              <div style={{ fontSize: "14px", fontWeight: 900, color: primaryText, marginTop: "2px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {bestSellerRevenue ? bestSellerRevenue.name : "—"}
              </div>
              <span style={{ fontSize: "7px", color: "#059669", fontWeight: 800 }}>
                {bestSellerRevenue ? formatMoney(bestSellerRevenue.revenue) : "₹0.00"}
              </span>
            </div>

            <div style={{ padding: "10px 12px", borderRadius: "10px", background: panelSurface, border: `1px solid ${panelBorder}`, borderLeft: "3.5px solid #2563eb", boxShadow: "var(--dashboard-glass-shadow)" }}>
              <span style={{ fontSize: "7.5px", fontWeight: 800, color: secondaryText, textTransform: "uppercase" }}>Menu Items Ordered</span>
              <div style={{ fontSize: "16px", fontWeight: 900, color: primaryText, marginTop: "2px" }}>
                {dishes.length}
              </div>
              <span style={{ fontSize: "7px", color: secondaryText, fontWeight: 600 }}>Unique items with demand</span>
            </div>

            <div style={{ padding: "10px 12px", borderRadius: "10px", background: panelSurface, border: `1px solid ${panelBorder}`, boxShadow: "var(--dashboard-glass-shadow)" }}>
              <span style={{ fontSize: "7.5px", fontWeight: 800, color: secondaryText, textTransform: "uppercase" }}>Top Category</span>
              <div style={{ fontSize: "14px", fontWeight: 900, color: primaryText, marginTop: "2px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {categories[0] ? categories[0].category : "—"}
              </div>
              <span style={{ fontSize: "7px", color: "#059669", fontWeight: 700 }}>
                {categories[0] ? `${formatMoney(categories[0].revenue)} (${categories[0].quantity} items)` : "—"}
              </span>
            </div>
          </div>

          {/* Controls: Search & Sort */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            {/* Search Input */}
            <div style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
              <Search size={12} color={secondaryText} style={{ position: "absolute", left: "9px" }} />
              <input
                type="text"
                placeholder="Search dish or category..."
                value={dishQuery}
                onChange={(e) => setDishQuery(e.target.value)}
                style={{
                  padding: "5px 9px 5px 26px",
                  borderRadius: "7px",
                  border: `1px solid ${panelBorder}`,
                  background: panelSurface,
                  color: primaryText,
                  backdropFilter: "blur(10px)",
                  WebkitBackdropFilter: "blur(10px)",
                  fontSize: "9px",
                  fontFamily: "inherit",
                  width: "210px",
                }}
              />
            </div>

            {/* Sort Toggle */}
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ fontSize: "9px", color: secondaryText, fontWeight: 700 }}>Sort by:</span>
              <button
                type="button"
                onClick={() => setDishSort("quantity")}
                style={{
                  padding: "4px 8px",
                  borderRadius: "6px",
                  border: `1px solid ${dishSort === "quantity" ? "#d97706" : panelBorder}`,
                  background: panelSurface,
                  color: dishSort === "quantity" ? "#c2410c" : secondaryText,
                  fontSize: "9px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Quantity Sold
              </button>
              <button
                type="button"
                onClick={() => setDishSort("revenue")}
                style={{
                  padding: "4px 8px",
                  borderRadius: "6px",
                  border: `1px solid ${dishSort === "revenue" ? "#059669" : panelBorder}`,
                  background: panelSurface,
                  color: dishSort === "revenue" ? "#15803d" : secondaryText,
                  fontSize: "9px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Revenue Generated
              </button>
            </div>
          </div>

          {/* Ranked List with Clean Horizontal Bars */}
          <div
            style={{
              padding: "14px 16px",
              borderRadius: "10px",
              background: panelSurface,
              border: `1px solid ${panelBorder}`,
              boxShadow: "var(--dashboard-glass-shadow)",
            }}
          >
            <div style={{ display: "grid", gap: "8px" }}>
              {sortedDishes.map((dish, idx) => {
                const metricVal = dishSort === "quantity" ? dish.quantity : dish.revenue;
                const pct = Math.max(3, (metricVal / maxDishMetricValue) * 100);

                return (
                  <div
                    key={dish.name}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "24px minmax(130px, 1.4fr) minmax(100px, 2fr) minmax(70px, 0.8fr) minmax(80px, 0.9fr)",
                      alignItems: "center",
                      gap: "10px",
                      padding: "8px 0",
                      borderBottom: idx < sortedDishes.length - 1 ? `1px solid ${panelBorder}` : "none",
                      fontSize: "9.5px",
                    }}
                  >
                    {/* Rank */}
                    <span style={{ fontWeight: 800, color: idx < 3 ? "#059669" : secondaryText, fontSize: "9px" }}>
                      #{idx + 1}
                    </span>

                    {/* Dish & Category */}
                    <div>
                      <div style={{ fontWeight: 850, color: primaryText }}>{dish.name}</div>
                      <div style={{ fontSize: "7.5px", color: secondaryText, marginTop: "1px", fontWeight: 600 }}>
                        {dish.category} · In {dish.ordersCount} orders
                      </div>
                    </div>

                    {/* Horizontal Proportional Bar */}
                    <div style={{ width: "100%", height: "6px", borderRadius: "999px", background: panelBorder, overflow: "hidden" }}>
                      <div
                        style={{
                          height: "100%",
                          width: `${pct}%`,
                          borderRadius: "999px",
                          background: dishSort === "quantity" ? "#d97706" : "#059669",
                        }}
                      />
                    </div>

                    {/* Quantity Sold */}
                    <div style={{ textAlign: "right", color: primaryText, fontWeight: 800 }}>
                      {dish.quantity} <span style={{ color: secondaryText, fontSize: "7.5px", fontWeight: 600 }}>sold</span>
                    </div>

                    {/* Revenue Generated */}
                    <div style={{ textAlign: "right", fontWeight: 900, color: "#059669" }}>
                      {formatMoney(dish.revenue)}
                    </div>
                  </div>
                );
              })}

              {sortedDishes.length === 0 && (
                <div style={{ padding: "24px", textAlign: "center", color: secondaryText, fontSize: "9.5px" }}>
                  {dishQuery ? `No dishes match "${dishQuery}".` : "No dish sales recorded for this period."}
                </div>
              )}
            </div>
          </div>

          {/* Category Performance Breakdown */}
          {categories.length > 0 && (
            <div
              style={{
                padding: "14px 16px",
                borderRadius: "10px",
                background: panelSurface,
                border: `1px solid ${panelBorder}`,
                boxShadow: "var(--dashboard-glass-shadow)",
              }}
            >
              <h3 style={{ margin: "0 0 10px", fontSize: "11px", fontWeight: 900, color: primaryText }}>
                Category Performance
              </h3>
              <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(categories.length, 4)}, minmax(0, 1fr))`, gap: "8px" }}>
                {categories.map((c) => {
                  const share = grossSales > 0 ? ((c.revenue / grossSales) * 100).toFixed(0) : 0;
                  return (
                    <div
                      key={c.category}
                      style={{
                        padding: "8px 10px",
                        borderRadius: "8px",
                        background: panelSurface,
                        border: `1px solid ${panelBorder}`,
                        boxShadow: "var(--dashboard-glass-shadow)",
                      }}
                    >
                      <div style={{ fontSize: "8.5px", fontWeight: 800, color: primaryText }}>{c.category}</div>
                      <div style={{ fontSize: "13px", fontWeight: 900, color: "#059669", marginTop: "2px" }}>
                        {formatMoney(c.revenue)}
                      </div>
                      <div style={{ fontSize: "7.5px", color: secondaryText, marginTop: "2px", fontWeight: 600 }}>
                        {c.quantity} items ({share}% of sales)
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          SECTION D: SALES TRENDS VIEW
      ───────────────────────────────────────────────────────────── */}
      {activeTab === "trends" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {/* Controls & Summary Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            {/* Metric Toggle & Volume Comparison Checkbox */}
            <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
              <div
                style={{
                  display: "inline-flex",
                  borderRadius: "7px",
                  border: `1px solid ${panelBorder}`,
                  padding: "2px",
                  background: panelSurface,
                }}
              >
                <button
                  type="button"
                  onClick={() => setTrendMetric("revenue")}
                  style={{
                    padding: "4px 9px",
                    borderRadius: "5px",
                    border: 0,
                    background: trendMetric === "revenue" ? panelSurface : "transparent",
                    color: trendMetric === "revenue" ? primaryText : secondaryText,
                    fontSize: "9px",
                    fontWeight: trendMetric === "revenue" ? 850 : 600,
                    cursor: "pointer",
                    boxShadow: trendMetric === "revenue" ? "0 1px 3px rgba(0,0,0,0.10)" : "none",
                  }}
                >
                  Revenue (₹)
                </button>
                <button
                  type="button"
                  onClick={() => setTrendMetric("orders")}
                  style={{
                    padding: "4px 9px",
                    borderRadius: "5px",
                    border: 0,
                    background: trendMetric === "orders" ? panelSurface : "transparent",
                    color: trendMetric === "orders" ? primaryText : secondaryText,
                    fontSize: "9px",
                    fontWeight: trendMetric === "orders" ? 850 : 600,
                    cursor: "pointer",
                    boxShadow: trendMetric === "orders" ? "0 1px 3px rgba(0,0,0,0.10)" : "none",
                  }}
                >
                  Order Volume (Count)
                </button>
              </div>

              {trendMetric === "revenue" && (
                <label style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "9px", color: primaryText, fontWeight: 700, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={showVolumeComparison}
                    onChange={(e) => setShowVolumeComparison(e.target.checked)}
                    style={{ cursor: "pointer" }}
                  />
                  <span>Show order counts</span>
                </label>
              )}
            </div>

            {/* High & Low Summary Badges */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "8.5px" }}>
              {highestSalesBucket && (
                <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "#059669", fontWeight: 800 }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#059669" }} />
                  Highest: {highestSalesBucket.label} ({formatMoney(highestSalesBucket.revenue)})
                </div>
              )}
              {lowestSalesBucket && lowestSalesBucket.revenue > 0 && (
                <div style={{ display: "flex", alignItems: "center", gap: "4px", color: primaryText, fontWeight: 700 }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: secondaryText }} />
                  Lowest: {lowestSalesBucket.label} ({formatMoney(lowestSalesBucket.revenue)})
                </div>
              )}
            </div>
          </div>

          {/* Large Clean Bar Chart */}
          <div
            style={{
              padding: "16px 18px",
              borderRadius: "10px",
              background: panelSurface,
              border: `1px solid ${panelBorder}`,
              display: "flex",
              flexDirection: "column",
              boxShadow: "var(--dashboard-glass-shadow)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "14px" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "12px", fontWeight: 900, color: primaryText }}>
                  Sales Trend
                </h3>
                <span style={{ fontSize: "8px", color: secondaryText, fontWeight: 600 }}>
                  {datePeriod === "Today"
                    ? "Daily Sales · 3-hour intervals"
                    : datePeriod === "This Year"
                    ? "Daily Sales · Monthly aggregation"
                    : "Daily Sales"}
                </span>
              </div>
              <div style={{ textAlign: "right", fontSize: "9px", fontWeight: 900, color: "#059669" }}>
                Total: {trendMetric === "revenue" ? formatMoney(grossSales) : `${periodOrders.length} orders`}
                <div style={{ marginTop: 3, color: secondaryText, fontSize: "8px", fontWeight: 600 }}>
                  {trendMetric === "revenue" ? "Period revenue" : "Period orders"}
                </div>
              </div>
            </div>

            <AnalyticsBarChart
              buckets={trendBuckets}
              metric={trendMetric}
              maxRevenue={maxTrendRevenue}
              maxOrders={maxTrendOrders}
              primaryText={primaryText}
              secondaryText={secondaryText}
              panelSurface={panelSurface}
              panelBorder={panelBorder}
              formatMoney={formatMoney}
              showOrderCounts={showVolumeComparison}
            />
          </div>

          {/* Order Status Distribution & Time of Day */}
          <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: "10px" }}>
            <div
              style={{
                padding: "14px 16px",
                borderRadius: "10px",
                background: panelSurface,
                border: `1px solid ${panelBorder}`,
                display: "flex",
                flexDirection: "column",
                boxShadow: "var(--dashboard-glass-shadow)",
              }}
            >
              <h3 style={{ margin: "0 0 12px", fontSize: "11px", fontWeight: 900, color: primaryText }}>
                Order Status Distribution
              </h3>
              <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
                <div style={{ position: "relative", width: "110px", height: "110px", flexShrink: 0 }}>
                  <svg viewBox="0 0 36 36" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                    {periodOrders.length > 0 &&
                      (() => {
                        let acc = 0;
                        const total = Math.max(1, periodOrders.length);
                        return STATUS_ORDER.map((s) => {
                          const count = statusCounts[s];
                          if (count === 0) return null;
                          const pct = (count / total) * 100;
                          const offset = 100 - acc;
                          acc += pct;
                          return (
                            <circle
                              key={s}
                              cx="18"
                              cy="18"
                              r="14"
                              fill="none"
                              stroke={STATUS_CONFIG[s].color}
                              strokeWidth="5"
                              strokeDasharray={`${pct} ${100 - pct}`}
                              strokeDashoffset={offset}
                            />
                          );
                        });
                      })()}
                  </svg>
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      lineHeight: 1,
                    }}
                  >
                    <strong style={{ fontSize: "18px", color: primaryText, fontWeight: 900 }}>{periodOrders.length}</strong>
                    <span style={{ fontSize: "7px", color: secondaryText, marginTop: "2px", textTransform: "uppercase", fontWeight: 700 }}>Orders</span>
                  </div>
                </div>

                <div style={{ display: "grid", gap: "5px", flex: 1 }}>
                  {STATUS_ORDER.map((s) => {
                    const count = statusCounts[s];
                    const pct = periodOrders.length > 0 ? ((count / periodOrders.length) * 100).toFixed(0) : 0;
                    return (
                      <div key={s} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "8.5px" }}>
                        <span style={{ display: "flex", alignItems: "center", gap: "6px", color: primaryText, fontWeight: 700 }}>
                          <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: STATUS_CONFIG[s].color }} />
                          {STATUS_CONFIG[s].label}
                        </span>
                        <strong style={{ color: primaryText, fontWeight: 800 }}>
                          {count} ({pct}%)
                        </strong>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <div
              style={{
                padding: "14px 16px",
                borderRadius: "10px",
                background: panelSurface,
                border: `1px solid ${panelBorder}`,
                display: "flex",
                flexDirection: "column",
                boxShadow: "var(--dashboard-glass-shadow)",
              }}
            >
              <h3 style={{ margin: "0 0 12px", fontSize: "11px", fontWeight: 900, color: primaryText }}>
                Orders by Time of Day
              </h3>
              <div style={{ display: "grid", gap: "6px" }}>
                {timeSlotData.map((slot) => {
                  const pct = Math.max(3, (slot.count / maxTimeSlotCount) * 100);
                  return (
                    <div key={slot.key} style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "8.5px" }}>
                        <span style={{ color: primaryText, fontWeight: 800 }}>
                          {slot.label} <span style={{ color: secondaryText, fontWeight: 600 }}>({slot.range})</span>
                        </span>
                        <span style={{ color: primaryText, fontWeight: 850 }}>
                          {slot.count} orders · {formatMoney(slot.revenue)}
                        </span>
                      </div>
                      <div style={{ width: "100%", height: "6px", borderRadius: "999px", background: panelBorder, overflow: "hidden" }}>
                        <div style={{ width: `${pct}%`, height: "100%", borderRadius: "999px", background: slot.count > 0 ? "#2563eb" : "transparent" }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Structured Interval Breakdown Table */}
          <div
            style={{
              padding: "14px 16px",
              borderRadius: "10px",
              background: panelSurface,
              border: `1px solid ${panelBorder}`,
              boxShadow: "var(--dashboard-glass-shadow)",
            }}
          >
            <h3 style={{ margin: "0 0 10px", fontSize: "11px", fontWeight: 900, color: primaryText }}>
              Period Interval Breakdown
            </h3>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "9.5px" }}>
                <thead>
                  <tr style={{ color: secondaryText, borderBottom: `1px solid ${panelBorder}` }}>
                    <th style={{ padding: "6px 8px", fontWeight: 800, fontSize: "8px", textTransform: "uppercase" }}>Interval / Date</th>
                    <th style={{ padding: "6px 8px", fontWeight: 800, fontSize: "8px", textTransform: "uppercase", textAlign: "right" }}>Orders Count</th>
                    <th style={{ padding: "6px 8px", fontWeight: 800, fontSize: "8px", textTransform: "uppercase", textAlign: "right" }}>Revenue Generated</th>
                    <th style={{ padding: "6px 8px", fontWeight: 800, fontSize: "8px", textTransform: "uppercase", textAlign: "right" }}>Share of Period</th>
                  </tr>
                </thead>
                <tbody>
                  {trendBuckets.map((b) => {
                    const share = grossSales > 0 ? ((b.revenue / grossSales) * 100).toFixed(1) : "0.0";
                    return (
                      <tr key={b.id} style={{ borderBottom: `1px solid ${panelBorder}` }}>
                        <td style={{ padding: "8px 8px", fontWeight: 800, color: primaryText }}>{b.fullDate}</td>
                        <td style={{ padding: "8px 8px", textAlign: "right", color: primaryText, fontWeight: 700 }}>{b.orders.length} orders</td>
                        <td style={{ padding: "8px 8px", textAlign: "right", fontWeight: 900, color: "#059669" }}>
                          {formatMoney(b.revenue)}
                        </td>
                        <td style={{ padding: "8px 8px", textAlign: "right", color: secondaryText, fontWeight: 700 }}>{share}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
