import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { PopButton } from "@/components/ui/pop-button";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChefHat,
  Clock3,
  DollarSign,
  Info,
  LayoutDashboard,
  Package,
  Printer,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Utensils,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { MenuManagement, type ManagedMenu, type ManagedTemplate, type TemplateId } from "./menu-management";
import { AnalyticsBarChart, AnalyticsDashboard, type AnalyticsBarBucket } from "./analytics-dashboard";
import { CanteenInventory, extractMenuFoodItems, getStockStatus } from "./canteen-inventory";
import type { RestaurantConfig } from "@/types/restaurant";
import {
  emptyDashboardData,
  formatMoney,
  orderTotal,
  type DashboardData,
  type DashboardOrder,
} from "@/lib/dashboard-data";
import {
  apiGetMenus,
  apiGetOrders,
  apiUpdateInventoryStock,
  apiUpdateProfile,
} from "@/lib/api";
import { getTemplateTheme } from "@/lib/template-themes";

interface DashboardProps {
  config: Pick<RestaurantConfig, "restaurantName" | "tagline" | "description" | "highlight">;
  logoFile: File | null;
  logoUrl?: string | null;
  onConfigChange: (config: Partial<RestaurantConfig>) => void;
  defaultMenu: ManagedMenu;
  menuTemplates: ManagedTemplate[];
  onActiveMenuChange: (menu: ManagedMenu, baseTemplate: TemplateId) => void;
  backgroundImage: string;
  selectedTemplate?: string;
  controlAccessToken: number;
  onNavigate: (screen: string) => void;
  onLogout: () => void;
}

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Menu Change", icon: Utensils },
  { label: "Sales", icon: BarChart3 },
  { label: "Inventory", icon: Package },
];

interface DashboardSuccess {
  title: string;
  message: string;
}

const SUCCESS_PARTICLES = [
  { x: -50, y: -22, color: "#10b981" },
  { x: -34, y: -49, color: "#34d399" },
  { x: 0, y: -58, color: "#fbbf24" },
  { x: 38, y: -44, color: "#a78bfa" },
  { x: 54, y: -12, color: "#38bdf8" },
  { x: 46, y: 30, color: "#f472b6" },
  { x: 9, y: 54, color: "#6ee7b7" },
  { x: -38, y: 39, color: "#fb923c" },
];

export const Dashboard: React.FC<DashboardProps> = ({
  config,
  defaultMenu,
  menuTemplates,
  onActiveMenuChange,
  logoFile,
  logoUrl,
  onConfigChange: _onConfigChange,
  backgroundImage,
  selectedTemplate,
  onLogout,
}) => {
  const [restaurantLogoUrl, setRestaurantLogoUrl] = useState<string | null>(() => logoUrl || null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [activeSection, setActiveSection] = useState("Dashboard");
  const [menuInitialOption, setMenuInitialOption] = useState<"view" | "edit" | "change-template" | "new-menu">("view");
  const [menuHasUnsavedChanges, setMenuHasUnsavedChanges] = useState(false);
  const [activeDashboardMenu, setActiveDashboardMenu] = useState<ManagedMenu>(defaultMenu);
  const [data, setData] = useState<DashboardData>(emptyDashboardData);
  const [apiError, setApiError] = useState<string | null>(null);
  const [clock] = useState(() => new Date());
  const [billOrder, setBillOrder] = useState<DashboardOrder | null>(null);
  const [dashboardSuccess, setDashboardSuccess] = useState<DashboardSuccess | null>(null);
  const dashboardSuccessTimer = useRef<number | null>(null);

  useEffect(() => {
    setActiveDashboardMenu(defaultMenu);
  }, [defaultMenu]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([apiGetOrders(), apiGetMenus()])
      .then(([ordersRes, menusRes]) => {
        if (cancelled) return;
        setApiError(null);
        setData((current) => ({ ...current, orders: ordersRes.orders }));
        const active = menusRes.menus.find((m) => m.id === menusRes.activeMenuId) ?? menusRes.menus[0];
        if (active) setActiveDashboardMenu(active);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setApiError(error instanceof Error ? error.message : "Could not connect to MongoDB API.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (logoFile) {
      const objectUrl = URL.createObjectURL(logoFile);
      setRestaurantLogoUrl(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    }
    setRestaurantLogoUrl(logoUrl || null);
  }, [logoFile, logoUrl]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const res = event.target?.result as string;
      if (res) {
        setRestaurantLogoUrl(res);
        void apiUpdateProfile({ logoUrl: res })
          .then(() => showDashboardSuccess("Logo updated", "Canteen logo saved to MongoDB."))
          .catch((err: unknown) => {
            setApiError(err instanceof Error ? err.message : "Could not save logo to MongoDB.");
          });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  useEffect(() => () => {
    if (dashboardSuccessTimer.current !== null) window.clearTimeout(dashboardSuccessTimer.current);
  }, []);

  const activeTemplateKey = selectedTemplate || defaultMenu.templateId || "template1";
  const templateTheme = getTemplateTheme(activeTemplateKey);
  const isDark = templateTheme.appearance === "dark";
  const usesDashboardGlass = ["Dashboard", "Sales", "Inventory"].includes(activeSection);

  const foreground = templateTheme.foreground;
  const muted = templateTheme.muted;
  const border = templateTheme.border;
  const surface = usesDashboardGlass
    ? withSurfaceOpacity(templateTheme.surface, isDark ? 0.32 : 0.24)
    : templateTheme.surface;
  const cardSurface = usesDashboardGlass
    ? withSurfaceOpacity(templateTheme.cardSurface, isDark ? 0.38 : 0.30)
    : templateTheme.cardSurface;
  const overviewTileSurface = usesDashboardGlass
    ? withSurfaceOpacity(templateTheme.tileSurface, isDark ? 0.32 : 0.26)
    : templateTheme.tileSurface;
  const overviewTileBorder = templateTheme.tileBorder;
  const overviewTileForeground = templateTheme.foreground;
  const overviewTileMuted = templateTheme.muted;

  const hasUnsavedChanges = activeSection === "Menu Change" && menuHasUnsavedChanges;

  const selectSection = (label: string): boolean => {
    if (activeSection === "Menu Change" && menuHasUnsavedChanges) {
      if (!window.confirm("Discard unsaved changes and leave this section?")) return false;
      setMenuHasUnsavedChanges(false);
    }
    if (label === "Menu Change") setMenuInitialOption("view");
    setActiveSection(label);
    return true;
  };

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeUnload);
    return () => window.removeEventListener("beforeunload", warnBeforeUnload);
  }, [hasUnsavedChanges]);

  const handleLogout = () => {
    if (hasUnsavedChanges && !window.confirm("Discard unsaved changes and log out?")) return;
    onLogout();
  };

  const showDashboardSuccess = (title: string, message: string) => {
    if (dashboardSuccessTimer.current !== null) window.clearTimeout(dashboardSuccessTimer.current);
    setDashboardSuccess({ title, message });
    dashboardSuccessTimer.current = window.setTimeout(() => {
      setDashboardSuccess(null);
      dashboardSuccessTimer.current = null;
    }, 2600);
  };

  const dismissDashboardSuccess = () => {
    if (dashboardSuccessTimer.current !== null) {
      window.clearTimeout(dashboardSuccessTimer.current);
      dashboardSuccessTimer.current = null;
    }
    setDashboardSuccess(null);
  };

  // Dashboard Summary Metrics from actual application data
  const nonCancelledOrders = useMemo(
    () => data.orders.filter((order) => order.status !== "Cancelled"),
    [data.orders],
  );
  const completedOrders = useMemo(
    () => data.orders.filter((order) => order.status === "Completed"),
    [data.orders],
  );
  const cancelledOrders = useMemo(
    () => data.orders.filter((order) => order.status === "Cancelled"),
    [data.orders],
  );
  const totalRevenue = useMemo(
    () => nonCancelledOrders.reduce((sum, order) => sum + orderTotal(order), 0),
    [nonCancelledOrders],
  );
  const totalItemsSold = useMemo(
    () => nonCancelledOrders.reduce((sum, order) => sum + order.items.reduce((qty, item) => qty + item.quantity, 0), 0),
    [nonCancelledOrders],
  );

  const menuFoodItems = useMemo(() => extractMenuFoodItems(activeDashboardMenu), [activeDashboardMenu]);
  const trackedStockItems = useMemo(
    () => menuFoodItems.filter((item) => typeof item.stock === "number" && Number.isFinite(item.stock)),
    [menuFoodItems],
  );
  const hasStockTracking = trackedStockItems.length > 0;
  const totalAvailableStock = useMemo(
    () => trackedStockItems.reduce((sum, item) => sum + Math.max(0, item.stock ?? 0), 0),
    [trackedStockItems],
  );
  const lowStockFoodItems = useMemo(
    () => trackedStockItems.filter((item) => {
      const status = getStockStatus(item);
      return status === "Low Stock" || status === "Out of Stock";
    }),
    [trackedStockItems],
  );

  // Sales Overview Chart Buckets (Today's 3-hour buckets or recent days)
  const overviewSalesBuckets = useMemo<AnalyticsBarBucket[]>(() => {
    const buckets: AnalyticsBarBucket[] = [];
    for (let hour = 0; hour < 24; hour += 4) {
      const label = `${String(hour).padStart(2, "0")}:00`;
      const matched = data.orders.filter((order) => {
        const d = new Date(order.createdAt);
        return d.toDateString() === clock.toDateString() && d.getHours() >= hour && d.getHours() < hour + 4;
      });
      const validRevenue = matched
        .filter((order) => order.status !== "Cancelled")
        .reduce((sum, order) => sum + orderTotal(order), 0);
      buckets.push({
        id: `ov-hour-${hour}`,
        label,
        fullDate: `Today ${label} – ${String(hour + 4).padStart(2, "0")}:00`,
        orders: matched,
        revenue: validRevenue,
      });
    }
    return buckets;
  }, [clock, data.orders]);

  const maxOverviewRevenue = useMemo(
    () => Math.max(1, ...overviewSalesBuckets.map((b) => b.revenue)),
    [overviewSalesBuckets],
  );
  const maxOverviewOrders = useMemo(
    () => Math.max(1, ...overviewSalesBuckets.map((b) => b.orders.length)),
    [overviewSalesBuckets],
  );

  const recentOrders = useMemo(
    () => data.orders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
    [data.orders],
  );

  return (
    <div
      className="dashboard-shell"
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        overflow: "hidden",
        color: foreground,
        backgroundImage: `url(${backgroundImage})`,
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundSize: "cover",
        fontFamily: "'Space Grotesk', sans-serif",
        animation: "cardIn 0.5s cubic-bezier(0.22,1,0.36,1) both",
        "--dashboard-appearance": templateTheme.appearance,
        "--dashboard-overlay": templateTheme.overlay,
        "--dashboard-primary": foreground,
        "--dashboard-secondary": muted,
        "--dashboard-sidebar-surface": surface,
        "--dashboard-card-surface": cardSurface,
        "--dashboard-content-surface": cardSurface,
        "--dashboard-tile-surface": overviewTileSurface,
        "--dashboard-tile-hover": templateTheme.tileHoverSurface,
        "--dashboard-border": border,
        "--dashboard-tile-border": overviewTileBorder,
        "--dashboard-control-surface": isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.04)",
        "--dashboard-input-surface": usesDashboardGlass
          ? (isDark ? "rgba(255, 255, 255, 0.72)" : "rgba(255, 255, 255, 0.58)")
          : activeTemplateKey === "template6" ? "rgba(247, 251, 247, 0.56)" : "rgba(255, 255, 255, 0.92)",
        "--dashboard-input-text": "#1f2937",
        "--dashboard-input-placeholder": "#5b6470",
        "--dashboard-focus": templateTheme.accent,
        "--dashboard-glass-blur": "14px",
        "--dashboard-glass-shadow": isDark
          ? "0 8px 28px rgba(0, 0, 0, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.08)"
          : "0 8px 28px rgba(35, 42, 39, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.38)",
      } as React.CSSProperties}
      data-appearance={templateTheme.appearance}
      data-template={activeTemplateKey}
    >
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          background: templateTheme.overlay,
        }}
      />

      <aside
        className="dashboard-sidebar"
        style={{
          position: "relative",
          zIndex: 1,
          width: "218px",
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          padding: "20px 13px 14px",
          borderRight: `1px solid ${border}`,
          background: surface,
          backdropFilter: "blur(18px) saturate(135%)",
          WebkitBackdropFilter: "blur(18px) saturate(135%)",
        }}
      >
        <div style={{ padding: "0 10px 17px", borderBottom: `1px solid ${border}` }}>
          <input
            type="file"
            ref={logoInputRef}
            accept="image/*"
            style={{ display: "none" }}
            onChange={handleLogoUpload}
          />
          <div style={{ display: "flex", alignItems: "center", gap: "9px", minWidth: 0 }}>
            <div
              onClick={() => logoInputRef.current?.click()}
              title="Canteen logo (Click to upload/change)"
              style={{
                width: "40px",
                height: "40px",
                flexShrink: 0,
                borderRadius: "10px",
                cursor: "pointer",
                overflow: "hidden",
                border: `1px solid ${border}`,
                display: "grid",
                placeItems: "center",
                background: restaurantLogoUrl ? "#ffffff" : (isDark ? "#d5e8df" : "#28704b"),
                boxShadow: "0 2px 6px rgba(0,0,0,0.12)",
                transition: "transform 0.15s ease",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.05)")}
              onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
            >
              {restaurantLogoUrl ? (
                <img
                  src={restaurantLogoUrl}
                  alt={config.restaurantName || "Canteen logo"}
                  aria-hidden="true"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                    display: "block",
                  }}
                />
              ) : (
                <div style={{ color: isDark ? "#10232a" : "#ffffff", display: "grid", placeItems: "center" }}>
                  <ChefHat size={21} />
                </div>
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <div title={config.restaurantName || "Smart Canteen"} style={{ overflow: "hidden", fontSize: "12px", fontWeight: 800, letterSpacing: "0.02em", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {config.restaurantName || "Smart Canteen"}
              </div>
            </div>
          </div>
          <div
            title={`SMART CANTEEN · ${config.tagline || "Ordering & Billing"}`}
            style={{
              marginTop: "11px",
              overflow: "hidden",
              color: muted,
              fontSize: "9px",
              fontWeight: 700,
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            SMART CANTEEN <span style={{ fontWeight: 400 }}>· {config.tagline || "Ordering & Billing"}</span>
          </div>
        </div>

        <nav aria-label="Dashboard navigation" style={{ paddingTop: "14px" }}>
          {navigation.map(({ label, icon: Icon }) => {
            const selected = activeSection === label;
            return (
              <button
                key={label}
                type="button"
                aria-current={selected ? "page" : undefined}
                onClick={() => selectSection(label)}
                style={{
                  width: "100%",
                  minHeight: "36px",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "4px",
                  padding: "0 11px",
                  border: selected
                    ? "1px solid rgba(255, 255, 255, 0.35)"
                    : "1px solid transparent",
                  borderRadius: "8px",
                  color: selected ? "#ffffff" : foreground,
                  background: selected
                    ? templateTheme.activeNavBackground
                    : "transparent",
                  boxShadow: selected
                    ? templateTheme.activeNavShadow
                    : "none",
                  font: "inherit",
                  fontSize: "11px",
                  fontWeight: selected ? 800 : 700,
                  textAlign: "left",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                <Icon
                  size={15}
                  strokeWidth={selected ? 2.4 : 1.8}
                  style={{
                    color: selected ? "#ffffff" : foreground,
                    filter: selected ? "drop-shadow(0 1px 2px rgba(0,0,0,0.4))" : "none",
                  }}
                />
                <span
                  style={{
                    letterSpacing: "-0.01em",
                    textShadow: selected ? "0 1px 2px rgba(0,0,0,0.5)" : "none",
                  }}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: "auto", paddingTop: "10px", borderTop: `1px solid ${border}` }}>
          <button type="button" onClick={handleLogout} style={footerButtonStyle(foreground)}>
            <span style={{ width: "15px", fontSize: "15px", lineHeight: 1 }}>↪</span> Logout
          </button>
        </div>
      </aside>

      <main
        className="dashboard-content"
        style={{
          position: "relative",
          zIndex: 1,
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          padding: "15px 20px 16px",
        }}
      >
        <header
          className="dashboard-topbar"
          style={{
            height: "38px",
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "relative",
            borderBottom: `1px solid ${border}`,
          }}
        >
          <div style={{ flex: 1 }} />
          <h1 style={{
            margin: 0,
            position: "absolute",
            left: "50%",
            transform: "translateX(-50%)",
            pointerEvents: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}>
            <span style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "5px 22px",
              borderRadius: "999px",
              background: isDark
                ? "rgba(255,255,255,0.10)"
                : "rgba(0,0,0,0.08)",
              border: isDark
                ? "1px solid rgba(255,255,255,0.22)"
                : "1px solid rgba(0,0,0,0.14)",
              backdropFilter: "blur(16px)",
              WebkitBackdropFilter: "blur(16px)",
              boxShadow: isDark
                ? "0 2px 16px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.12)"
                : "0 2px 12px rgba(0,0,0,0.10), inset 0 1px 0 rgba(255,255,255,0.6)",
              fontSize: "14px",
              fontWeight: 800,
              letterSpacing: "-0.01em",
              color: isDark ? "#ffffff" : "#0a0a0a",
              lineHeight: 1.4,
              userSelect: "none",
              pointerEvents: "auto",
            }}>
              {activeSection}
            </span>
          </h1>
          <div style={{ position: "absolute", left: 0, display: "flex", alignItems: "center", gap: "13px", zIndex: 2 }}>
            <span style={{ color: muted, fontSize: "10px" }}>{config.restaurantName || "Smart Canteen"}</span>
            <button
              type="button"
              aria-label="Owner"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "5px 9px",
                border: `1px solid ${border}`,
                borderRadius: "999px",
                color: foreground,
                background: cardSurface,
                font: "inherit",
                fontSize: "10px",
                fontWeight: 700,
              }}
            >
              <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#28704b" }} />
              Owner
            </button>
          </div>
        </header>

        <div
          className="dashboard-page-content"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: activeSection === "Menu Change" || activeSection === "Inventory" ? "hidden" : "auto",
            scrollbarWidth: "thin",
            padding: activeSection === "Menu Change" ? 0 : "12px 14px",
            marginTop: "8px",
            borderRadius: "14px",
            background: activeSection === "Menu Change"
              ? "transparent"
              : cardSurface,
            border: activeSection === "Menu Change"
              ? "none"
              : `1px solid ${border}`,
            backdropFilter: activeSection === "Menu Change" ? "none" : "blur(14px) saturate(125%)",
            WebkitBackdropFilter: activeSection === "Menu Change" ? "none" : "blur(14px) saturate(125%)",
            boxShadow: activeSection === "Menu Change" ? "none" : "var(--dashboard-glass-shadow)",
            display: "flex",
            flexDirection: "column",
          }}
        >
        {apiError && (
          <div
            role="alert"
            style={{
              marginBottom: "8px",
              padding: "8px 11px",
              borderRadius: "9px",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              background: "rgba(239, 68, 68, 0.12)",
              color: foreground,
              fontSize: "9.5px",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
            }}
          >
            <span>MongoDB API Error: {apiError}</span>
            <button
              type="button"
              onClick={() => setApiError(null)}
              style={{ border: 0, background: "transparent", color: muted, cursor: "pointer", fontSize: "9px", fontWeight: 800 }}
            >
              Dismiss
            </button>
          </div>
        )}
        {activeSection === "Menu Change" ? (
          <MenuManagement
            key={defaultMenu.id}
            defaultMenu={defaultMenu}
            templates={menuTemplates}
            onActiveMenuChange={(menu, baseTemplate) => {
              setActiveDashboardMenu(menu);
              onActiveMenuChange(menu, baseTemplate);
            }}
            onDirtyChange={setMenuHasUnsavedChanges}
            initialOption={menuInitialOption}
            templateId={activeTemplateKey}
            skipAuth
            canteenMode
            isDark={isDark}
            foreground={foreground}
            muted={muted}
            border={border}
            surface={cardSurface}
          />
        ) : activeSection === "Sales" ? (
          <AnalyticsDashboard
            data={data}
            setData={setData}
            onViewBill={setBillOrder}
            foreground={foreground}
            muted={muted}
            border={border}
            cardSurface={cardSurface}
            tileSurface={overviewTileSurface}
            surface={surface}
            isDark={isDark}
            showDashboardSuccess={showDashboardSuccess}
          />
        ) : activeSection === "Inventory" ? (
          <CanteenInventory
            menu={activeDashboardMenu}
            onUpdateStock={async (itemId, payload) => {
              const { menu: updatedMenu } = await apiUpdateInventoryStock(itemId, payload);
              setActiveDashboardMenu(updatedMenu);
              const baseTemplate = (["template1", "template2", "template3", "template4", "template5", "template6"].includes(updatedMenu.templateId)
                ? updatedMenu.templateId
                : activeTemplateKey) as TemplateId;
              onActiveMenuChange(updatedMenu, baseTemplate);
            }}
            foreground={foreground}
            muted={muted}
            border={border}
            cardSurface={cardSurface}
            tileSurface={overviewTileSurface}
            isDark={isDark}
          />
        ) : (
          <>
            {/* 1. Header Row */}
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", margin: "4px 0 8px" }}>
              <div>
                <div style={{ fontSize: "13px", fontWeight: 800, color: foreground, letterSpacing: "-0.01em" }}>
                  Dashboard
                </div>
                <div style={{ marginTop: "2px", color: muted, fontSize: "8.5px" }}>
                  {config.restaurantName || "Smart Canteen"} • Ordering & Billing Overview
                </div>
              </div>
              <span style={{ color: muted, fontSize: "9px", fontWeight: 700 }}>
                {formatMoney(totalRevenue)} total revenue
              </span>
            </div>

            {/* 2. Four Summary Cards */}
            <section aria-label="Dashboard metrics" style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "8px", flexShrink: 0 }}>
              <MetricCard
                title="Total revenue"
                value={formatMoney(totalRevenue)}
                detail={`${completedOrders.length} completed · excl. cancelled`}
                icon={<DollarSign size={14} />}
                surface={overviewTileSurface}
                border={overviewTileBorder}
                muted={overviewTileMuted}
                foreground={overviewTileForeground}
                accentColor="#10b981"
                onClick={() => setActiveSection("Sales")}
              />
              <MetricCard
                title="Total orders"
                value={String(data.orders.length)}
                detail={`${nonCancelledOrders.length} valid · ${cancelledOrders.length} cancelled`}
                icon={<ShoppingBag size={14} />}
                surface={overviewTileSurface}
                border={overviewTileBorder}
                muted={overviewTileMuted}
                foreground={overviewTileForeground}
                accentColor="#3b82f6"
                onClick={() => setActiveSection("Sales")}
              />
              <MetricCard
                title="Total items sold"
                value={String(totalItemsSold)}
                detail={`Across ${nonCancelledOrders.length} non-cancelled orders`}
                icon={<UtensilsCrossed size={14} />}
                surface={overviewTileSurface}
                border={overviewTileBorder}
                muted={overviewTileMuted}
                foreground={overviewTileForeground}
                accentColor="#8b5cf6"
                onClick={() => setActiveSection("Sales")}
              />
              <MetricCard
                title="Total available stock"
                value={hasStockTracking ? String(totalAvailableStock) : "—"}
                detail={hasStockTracking ? `${lowStockFoodItems.length} low/out of stock` : "Inventory API not connected"}
                icon={<Package size={14} />}
                surface={overviewTileSurface}
                border={overviewTileBorder}
                muted={overviewTileMuted}
                foreground={overviewTileForeground}
                accentColor="#f59e0b"
                onClick={() => setActiveSection("Inventory")}
              />
            </section>

            {/* 3. Sales Overview Chart & Low-Stock Food Items */}
            <div style={{ display: "grid", gridTemplateColumns: "1.35fr 1fr", alignItems: "stretch", gap: "12px", marginTop: "12px" }}>
              <section
                aria-label="Sales overview chart"
                style={{
                  padding: "11px 13px",
                  border: `1px solid ${overviewTileBorder}`,
                  borderRadius: "10px",
                  background: overviewTileSurface,
                  backdropFilter: "blur(14px)",
                  WebkitBackdropFilter: "blur(14px)",
                  boxShadow: "var(--dashboard-glass-shadow)",
                  display: "flex",
                  flexDirection: "column",
                  minWidth: 0,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <TrendingUp size={14} color="#10b981" />
                    <h2 style={{ margin: 0, color: foreground, fontSize: "12px", fontWeight: 800 }}>
                      Sales overview
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection("Sales")}
                    style={{
                      background: "transparent",
                      border: 0,
                      color: "#10b981",
                      fontSize: "9.5px",
                      fontWeight: 800,
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    Open Sales →
                  </button>
                </div>

                <AnalyticsBarChart
                  buckets={overviewSalesBuckets}
                  metric="revenue"
                  maxRevenue={maxOverviewRevenue}
                  maxOrders={maxOverviewOrders}
                  primaryText={foreground}
                  secondaryText={muted}
                  panelSurface={cardSurface}
                  panelBorder={overviewTileBorder}
                  formatMoney={formatMoney}
                />
              </section>

              <section
                aria-label="Low-stock food items"
                style={{
                  padding: "11px 13px",
                  border: `1px solid ${overviewTileBorder}`,
                  borderRadius: "10px",
                  background: overviewTileSurface,
                  backdropFilter: "blur(14px)",
                  WebkitBackdropFilter: "blur(14px)",
                  boxShadow: "var(--dashboard-glass-shadow)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  minWidth: 0,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <AlertTriangle size={13} color="#f59e0b" />
                  <h2 style={{ margin: 0, color: foreground, fontSize: "12px", fontWeight: 800 }}>
                    Low-stock food items
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveSection("Inventory")}
                    style={{
                      marginLeft: "auto",
                      background: "transparent",
                      border: 0,
                      color: "#10b981",
                      fontSize: "9.5px",
                      fontWeight: 800,
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    Inventory →
                  </button>
                </div>

                {lowStockFoodItems.length > 0 ? (
                  <div style={{ display: "grid", gap: "6px" }}>
                    {lowStockFoodItems.slice(0, 5).map((item) => {
                      const status = getStockStatus(item);
                      const color = status === "Out of Stock" ? "#ef4444" : "#f59e0b";
                      return (
                        <div
                          key={`${item.category}-${item.id}`}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "8px",
                            padding: "7px 9px",
                            borderRadius: "8px",
                            border: `1px solid ${overviewTileBorder}`,
                            borderLeft: `3px solid ${color}`,
                          }}
                        >
                          <div style={{ minWidth: 0 }}>
                            <div style={{ color: foreground, fontSize: "9.5px", fontWeight: 800, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {item.name}
                            </div>
                            <div style={{ color: muted, fontSize: "8px" }}>{item.category}</div>
                          </div>
                          <span style={{ color, fontSize: "8.5px", fontWeight: 800, whiteSpace: "nowrap" }}>
                            {item.stock ?? 0} left
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div
                    style={{
                      flex: 1,
                      display: "grid",
                      placeItems: "center",
                      padding: "14px 12px",
                      border: `1px dashed ${border}`,
                      borderRadius: "8px",
                      color: muted,
                      fontSize: "9px",
                      textAlign: "center",
                      lineHeight: 1.5,
                    }}
                  >
                    <div>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "5px", color: foreground, fontWeight: 800, marginBottom: "4px" }}>
                        <Info size={12} color="#f59e0b" />
                        {hasStockTracking ? "Stock levels healthy" : "Stock API not connected"}
                      </div>
                      <div>
                        {hasStockTracking
                          ? "No food items are currently below low-stock thresholds."
                          : `${menuFoodItems.length} food item${menuFoodItems.length === 1 ? "" : "s"} in menu. Connect a backend inventory endpoint to monitor live stock levels.`}
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* 4. Recent Orders Table Card */}
            <section
              aria-label="Recent orders"
              style={{
                marginTop: "12px",
                padding: "11px 13px",
                border: `1px solid ${overviewTileBorder}`,
                borderRadius: "10px",
                background: overviewTileSurface,
                backdropFilter: "blur(14px)",
                WebkitBackdropFilter: "blur(14px)",
                boxShadow: "var(--dashboard-glass-shadow)",
                minWidth: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "8px" }}>
                <Clock3 size={15} color="#10b981" />
                <h2 style={{ margin: 0, fontSize: "12px", fontWeight: 800, color: foreground }}>Recent orders</h2>
                <button
                  type="button"
                  onClick={() => setActiveSection("Sales")}
                  style={{
                    marginLeft: "auto",
                    background: "transparent",
                    border: 0,
                    color: "#10b981",
                    fontSize: "10px",
                    fontWeight: 800,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  View all in Sales →
                </button>
              </div>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", minWidth: "560px", borderCollapse: "collapse", textAlign: "left", fontSize: "10px" }}>
                  <thead>
                    <tr style={{ color: muted }}>
                      {["Order", "Time", "Items", "Bill", ""].map((label) => (
                        <th key={label} style={{ padding: "7px 8px", borderBottom: `1px solid ${overviewTileBorder}`, fontWeight: 700, fontSize: "9px", textTransform: "uppercase" }}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order) => (
                      <tr key={order.id}>
                        <td style={tableCellStyle(overviewTileBorder, foreground)}>#{order.id}</td>
                        <td style={tableCellStyle(overviewTileBorder, muted)}>
                          {new Date(order.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </td>
                        <td style={tableCellStyle(overviewTileBorder, foreground)}>
                          {order.items.map((item) => `${item.quantity}× ${item.name}`).join(", ")}
                        </td>
                        <td style={tableCellStyle(overviewTileBorder, foreground)}>{formatMoney(orderTotal(order))}</td>
                        <td style={{ ...tableCellStyle(overviewTileBorder, foreground), textAlign: "right" }}>
                          <button
                            type="button"
                            onClick={() => setBillOrder(order)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              background: "transparent",
                              border: `1px solid ${overviewTileBorder}`,
                              borderRadius: "4px",
                              padding: "2px 7px",
                              color: foreground,
                              fontSize: "9px",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            <Receipt size={10} /> View Bill
                          </button>
                        </td>
                      </tr>
                    ))}
                    {recentOrders.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ ...tableCellStyle(overviewTileBorder, muted), textAlign: "center" }}>
                          No orders recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
        </div>
      </main>

      {/* View Bill Modal */}
      {billOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bill-modal-title"
          onClick={() => setBillOrder(null)}
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 40,
            display: "grid",
            placeItems: "center",
            padding: "24px",
            background: "rgba(7, 15, 19, 0.72)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "430px",
              padding: "22px 24px",
              borderRadius: "18px",
              border: `1px solid ${border}`,
              background: isDark ? "rgba(13, 29, 36, 0.96)" : "rgba(255, 252, 244, 0.97)",
              boxShadow: "0 20px 56px rgba(0, 0, 0, 0.35)",
              color: foreground,
              display: "grid",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "10px", paddingBottom: "10px", borderBottom: `1px solid ${border}` }}>
              <div>
                <div style={{ fontSize: "9px", fontWeight: 800, color: muted, textTransform: "uppercase", letterSpacing: "0.1em" }}>
                  {config.restaurantName || "Smart Canteen"} · Order Bill
                </div>
                <h2 id="bill-modal-title" style={{ margin: "3px 0 0", fontSize: "16px", fontWeight: 900, color: foreground }}>
                  Bill #{billOrder.id}
                </h2>
                <div style={{ marginTop: "3px", fontSize: "9px", color: muted }}>
                  {new Date(billOrder.createdAt).toLocaleString("en-IN")}
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <button
                  type="button"
                  aria-label="Close bill"
                  onClick={() => setBillOrder(null)}
                  style={{
                    width: "26px",
                    height: "26px",
                    display: "grid",
                    placeItems: "center",
                    borderRadius: "7px",
                    border: `1px solid ${border}`,
                    background: "transparent",
                    color: foreground,
                    cursor: "pointer",
                  }}
                >
                  <X size={13} />
                </button>
              </div>
            </div>

            <div style={{ display: "grid", gap: "6px", maxHeight: "220px", overflowY: "auto" }}>
              {billOrder.items.map((item, idx) => (
                <div
                  key={`${item.name}-${idx}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    padding: "6px 0",
                    borderBottom: `1px dashed ${border}`,
                    fontSize: "10px",
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, color: foreground }}>{item.name}</div>
                    <div style={{ fontSize: "8.5px", color: muted }}>
                      {item.category} · {item.quantity} × {formatMoney(item.price)}
                    </div>
                  </div>
                  <div style={{ fontWeight: 900, color: foreground, flexShrink: 0 }}>
                    {formatMoney(item.quantity * item.price)}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "8px", borderTop: `1px solid ${border}` }}>
              <span style={{ fontSize: "11px", fontWeight: 800, color: muted }}>Total Bill Amount</span>
              <span style={{ fontSize: "16px", fontWeight: 900, color: billOrder.status === "Cancelled" ? "#dc2626" : "#059669" }}>
                {formatMoney(orderTotal(billOrder))}
              </span>
            </div>

            <div style={{ fontSize: "8px", color: muted, lineHeight: 1.4 }}>
              Historical prices captured on the order are preserved. Tax and coupon discount breakdown fields are not present in the current order schema.
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "2px" }}>
              <button
                type="button"
                onClick={() => window.print()}
                style={secondaryButtonStyle(foreground, border, cardSurface)}
              >
                <Printer size={12} /> Print
              </button>
              <PopButton size="sm" color="emerald" type="button" onClick={() => setBillOrder(null)} className="text-[11px]">
                Close
              </PopButton>
            </div>
          </div>
        </div>
      )}

      {dashboardSuccess && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="dashboard-success-title"
          style={{
            position: "absolute",
            zIndex: 50,
            inset: 0,
            display: "grid",
            placeItems: "center",
            padding: "24px",
            background: "rgba(7, 15, 19, 0.78)",
            backdropFilter: "blur(10px)",
            WebkitBackdropFilter: "blur(10px)",
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            style={{
              width: "100%",
              maxWidth: "430px",
              padding: "34px 36px 28px",
              border: "1px solid rgba(255, 255, 255, 0.55)",
              borderRadius: "26px",
              background: "rgba(255, 255, 255, 0.14)",
              backdropFilter: "blur(18px) saturate(135%)",
              WebkitBackdropFilter: "blur(18px) saturate(135%)",
              boxShadow: "0 20px 60px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.7)",
              color: "#ffffff",
              textAlign: "center",
            }}
          >
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", position: "relative", minHeight: "72px" }}>
              {SUCCESS_PARTICLES.map((particle, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: 0, y: 0, scale: 0.5 }}
                  animate={{ opacity: [0, 1, 1, 0], x: [0, particle.x * 0.5, particle.x], y: [0, particle.y * 0.5, particle.y], scale: [0.5, 1, 0.3] }}
                  transition={{ duration: 0.9, delay: 0.3 + index * 0.04, ease: "easeOut" }}
                  style={{ position: "absolute", width: 7, height: 7, borderRadius: "50%", background: particle.color }}
                />
              ))}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.12 }}
                style={{ width: 72, height: 72, borderRadius: "50%", background: "rgba(16, 185, 129, 0.15)", border: "2px solid rgba(16, 185, 129, 0.4)", display: "flex", alignItems: "center", justifyContent: "center" }}
              >
                <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 1.4, ease: "easeInOut" }} style={{ display: "flex" }}>
                  <CheckCircle2 size={36} color="#10b981" />
                </motion.div>
              </motion.div>
            </div>
            <div id="dashboard-success-title" style={{ marginTop: "22px", color: "#ffffff", fontSize: "26px", fontWeight: 700, letterSpacing: "-0.02em" }}>
              {dashboardSuccess.title}
            </div>
            <div style={{ marginTop: "8px", color: "rgba(255, 255, 255, 0.78)", fontSize: "13px", lineHeight: 1.5 }}>
              {dashboardSuccess.message}
            </div>
            <button
              type="button"
              onClick={dismissDashboardSuccess}
              style={{ width: "100%", minHeight: "42px", marginTop: "27px", border: 0, borderRadius: "12px", background: "#ffffff", color: "#111827", font: "inherit", fontSize: "12px", fontWeight: 800, letterSpacing: "0.06em", cursor: "pointer" }}
            >
              CONTINUE
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
};

function MetricCard({
  title,
  value,
  detail,
  icon,
  surface,
  border,
  muted,
  foreground,
  accentColor = "#10b981",
  onClick,
}: {
  title: string;
  value: string;
  detail: string;
  icon: React.ReactNode;
  surface: string;
  border: string;
  muted: string;
  foreground: string;
  accentColor?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: "9px 12px",
        borderRadius: "10px",
        background: surface,
        border: `1px solid ${border}`,
        borderLeft: `3.5px solid ${accentColor}`,
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        boxShadow: "0 4px 16px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.10)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: "60px",
        width: "100%",
        color: foreground,
        font: "inherit",
        textAlign: "left",
        cursor: "pointer",
        transition: "all 0.18s ease",
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: "8px", fontWeight: 700, color: muted, textTransform: "uppercase", letterSpacing: "0.5px" }}>
          {title}
        </div>
        <div style={{ fontSize: "17px", fontWeight: 900, color: foreground, marginTop: "2px", lineHeight: 1 }}>
          {value}
        </div>
        <div style={{ fontSize: "7.5px", color: accentColor, marginTop: "4px", fontWeight: 600 }}>
          {detail}
        </div>
      </div>
      <div
        style={{
          width: "28px",
          height: "28px",
          borderRadius: "8px",
          background: `${accentColor}1f`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: accentColor,
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
    </button>
  );
}

function footerButtonStyle(foreground: string): React.CSSProperties {
  return {
    width: "100%",
    minHeight: "33px",
    display: "flex",
    alignItems: "center",
    gap: "9px",
    padding: "0 10px",
    border: 0,
    borderRadius: "7px",
    color: foreground,
    background: "transparent",
    font: "inherit",
    fontSize: "11px",
    fontWeight: 700,
    textAlign: "left",
    cursor: "pointer",
    transition: "background 0.15s ease",
  };
}

function tableCellStyle(border: string, foreground: string): React.CSSProperties {
  return {
    padding: "6px",
    borderBottom: `1px solid ${border}`,
    color: foreground,
    fontWeight: 600,
  };
}

function withSurfaceOpacity(surface: string, opacity: number): string {
  const rgba = surface.match(/^rgba\(([^,]+),\s*([^,]+),\s*([^,]+),\s*[\d.]+\)$/);
  return rgba ? `rgba(${rgba[1]}, ${rgba[2]}, ${rgba[3]}, ${opacity})` : surface;
}

function panelStyle(border: string, background: string): React.CSSProperties {
  return {
    minWidth: 0,
    padding: "10px 11px",
    border: `1px solid ${border}`,
    borderRadius: "10px",
    background,
    backdropFilter: "blur(14px)",
    WebkitBackdropFilter: "blur(14px)",
    boxShadow: "var(--dashboard-glass-shadow)",
  };
}

function secondaryButtonStyle(color: string, border: string, background: string): React.CSSProperties {
  return {
    minHeight: "30px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "5px",
    padding: "0 10px",
    borderTop: `2px solid ${border}`,
    borderLeft: `2px solid ${border}`,
    borderRight: `2px solid ${border}`,
    borderBottom: `4px solid ${border}`,
    borderRadius: "10px",
    color,
    background,
    font: "inherit",
    fontSize: "8.5px",
    fontWeight: 700,
    cursor: "pointer",
    transition: "all 0.12s ease",
  };
}
