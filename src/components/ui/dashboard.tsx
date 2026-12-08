import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { PopButton } from "@/components/ui/pop-button";
import { PearlButton } from "@/components/ui/pearl-button";
import { LiquidButton } from "@/components/ui/liquid-glass-button";
import {
  ArrowDown,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpLeft,
  ArrowUpRight,
  BarChart3,
  Bell,
  Battery,
  Bot,
  CheckCircle2,
  ChefHat,
  Clock3,
  Download,
  LayoutDashboard,
  ListOrdered,
  MapPin,
  PieChart,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Settings,
  ShieldAlert,
  Trash2,
  Utensils,
  Upload,
  X,
} from "lucide-react";
import chairIcon from "../../../icons/chair.png";
import remoteControlIcon from "../../../icons/remote-control.png";
import botIcon from "../../../icons/bot.png";
import { RobotsPage } from "./robots-page";
import { MenuManagement, type ManagedMenu, type ManagedTemplate, type TemplateId } from "./menu-management";
import { Table3DModal } from "./table-3d-modal";
import { AlertsSituationCenter } from "./alerts-situation-center";
import { OrdersKanban } from "./orders-kanban";
import { AnalyticsDashboard } from "./analytics-dashboard";
import type { RestaurantConfig } from "@/types/restaurant";
import {
  formatMoney,
  loadDashboardData,
  orderTotal,
  saveDashboardData,
  type AlertStatus,
  type DashboardAlert,
  type DashboardData,
  type DashboardOrder,
  type DashboardRobot,
  type DashboardTable,
  type OrderStatus,
  type ControlCommand,
} from "@/lib/dashboard-data";
import { ORDER_STATUS_COLORS, orderStatusBadgeStyle } from "@/lib/order-status-style";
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

const TableNavIcon = ({ isMidnight = false, size = 15 }: { isMidnight?: boolean; size?: number; strokeWidth?: number }) => (
  <img
    src={chairIcon}
    alt=""
    style={{
      width: size,
      height: size,
      objectFit: "contain",
      display: "block",
      transform: "scale(1.5)",
      filter: isMidnight ? "brightness(0) invert(1)" : "brightness(0) saturate(100%)",
      opacity: 0.9,
    }}
  />
);

const ControlNavIcon = ({ isDark = false, size = 15 }: { isDark?: boolean; size?: number; strokeWidth?: number }) => (
  <img
    src={remoteControlIcon}
    alt=""
    style={{
      width: size,
      height: size,
      objectFit: "contain",
      display: "block",
      transform: "scale(1.3)",
      filter: isDark ? "brightness(0) invert(1)" : "brightness(0) saturate(100%)",
      opacity: 0.9,
    }}
  />
);

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Analytics", icon: BarChart3 },
  { label: "Orders", icon: ListOrdered },
  { label: "Robots", icon: Bot },
  { label: "Alerts", icon: Bell },
  { label: "Tables", icon: TableNavIcon },
  { label: "Menu", icon: Utensils },
  { label: "Control", icon: ControlNavIcon },
];

interface DashboardSuccess {
  title: string;
  message: string;
}

interface StoredRestaurantMedia {
  photos: Array<{ name: string; type: string; dataUrl: string }>;
  videos: Array<{ name: string; type: string; dataUrl: string }>;
  ads: Array<{ name: string; type: string; dataUrl: string }>;
}

type ControlDirection =
  | "Forward-left"
  | "Forward"
  | "Forward-right"
  | "Left"
  | "Right"
  | "Backward-left"
  | "Backward"
  | "Backward-right";

const controlDirections: Array<{
  direction: ControlDirection;
  action: string;
  icon: typeof ArrowUpLeft;
  position: { left: string; top: string };
}> = [
  { direction: "Forward-left", action: "Forward-left", icon: ArrowUpLeft, position: { left: "26%", top: "26%" } },
  { direction: "Forward", action: "Forward", icon: ArrowUp, position: { left: "50%", top: "16%" } },
  { direction: "Forward-right", action: "Forward-right", icon: ArrowUpRight, position: { left: "74%", top: "26%" } },
  { direction: "Right", action: "Right", icon: ArrowRight, position: { left: "84%", top: "50%" } },
  { direction: "Backward-right", action: "Backward-right", icon: ArrowDownRight, position: { left: "74%", top: "74%" } },
  { direction: "Backward", action: "Backward", icon: ArrowDown, position: { left: "50%", top: "84%" } },
  { direction: "Backward-left", action: "Backward-left", icon: ArrowDownLeft, position: { left: "26%", top: "74%" } },
  { direction: "Left", action: "Left", icon: ArrowLeft, position: { left: "16%", top: "50%" } },
];

const indicatorPositions: Record<ControlDirection, { left: string; top: string }> = {
  "Forward-left": { left: "21.7%", top: "21.7%" },
  Forward: { left: "50%", top: "10%" },
  "Forward-right": { left: "78.3%", top: "21.7%" },
  Right: { left: "90%", top: "50%" },
  "Backward-right": { left: "78.3%", top: "78.3%" },
  Backward: { left: "50%", top: "90%" },
  "Backward-left": { left: "21.7%", top: "78.3%" },
  Left: { left: "10%", top: "50%" },
};

const RESTAURANT_MEDIA_KEY = "roboworkz.restaurant-media.v1";

function loadRestaurantMedia(): StoredRestaurantMedia {
  try {
    const saved = localStorage.getItem(RESTAURANT_MEDIA_KEY);
    if (!saved) return { photos: [], videos: [], ads: [] };
    const parsed: unknown = JSON.parse(saved);
    if (typeof parsed === "object" && parsed !== null && "photos" in parsed && "videos" in parsed && "ads" in parsed) {
      return parsed as StoredRestaurantMedia;
    }
    console.error("Saved restaurant media has an invalid shape.");
  } catch (error) {
    console.error("Could not load saved restaurant media.", error);
  }
  return { photos: [], videos: [], ads: [] };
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
  onConfigChange,
  backgroundImage,
  selectedTemplate,
  controlAccessToken,
  onNavigate,
  onLogout,
}) => {
  const [restaurantLogoUrl, setRestaurantLogoUrl] = useState<string | null>(() => {
    return logoUrl || localStorage.getItem("restaurantLogoUrl") || null;
  });
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [activeSection, setActiveSection] = useState("Overview");
  const [menuInitialOption, setMenuInitialOption] = useState<"landing" | "edit" | "change-template" | "new-menu">("landing");
  const [menuHasUnsavedChanges, setMenuHasUnsavedChanges] = useState(false);
  const [overviewSelection, setOverviewSelection] = useState<"active-orders" | "robots" | "alerts">("active-orders");
  const [data, setData] = useState<DashboardData>(loadDashboardData);
  const [clock] = useState(() => new Date());
  const [search, setSearch] = useState("");
  const [robotSearch, setRobotSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState("All");
  const [orderDateFilter, setOrderDateFilter] = useState("All dates");
  const [robotFilter, setRobotFilter] = useState("All");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderMessage, setOrderMessage] = useState("");
  const [selectedRobotId, setSelectedRobotId] = useState<string | null>(null);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [tableIdDraft, setTableIdDraft] = useState("");
  const [tableCapacityDraft, setTableCapacityDraft] = useState("");
  const [tableLocationDraft, setTableLocationDraft] = useState("");
  const [tableStatusDraft, setTableStatusDraft] = useState<DashboardTable["status"]>("Available");
  const [isEditingTable, setIsEditingTable] = useState(false);
  const [dashboardSuccess, setDashboardSuccess] = useState<DashboardSuccess | null>(null);
  const dashboardSuccessTimer = useRef<number | null>(null);
  const [newRobotId, setNewRobotId] = useState("");
  const [newRobotName, setNewRobotName] = useState("");
  const [newTableId, setNewTableId] = useState("");
  const [newTableCapacity, setNewTableCapacity] = useState("4");
  const [alertFilter, setAlertFilter] = useState("All");
  const [alertSeverityFilter, setAlertSeverityFilter] = useState("All");
  const [alertSearch, setAlertSearch] = useState("");
  const [analyticsPeriod, setAnalyticsPeriod] = useState("This week");
  const [controlUser, setControlUser] = useState("");
  const [controlPassword, setControlPassword] = useState("");
  const [controlAuthorized, setControlAuthorized] = useState(false);
  const [controlMessage, setControlMessage] = useState("");
  const [controlHistoryPeriod, setControlHistoryPeriod] = useState<"Today" | "Yesterday" | "Custom">("Today");
  const [controlHistoryCustomDate, setControlHistoryCustomDate] = useState(() => formatDateInput(new Date()));
  const [selectedDirection, setSelectedDirection] = useState<ControlDirection | null>(null);
  const [lastControlAction, setLastControlAction] = useState("No commands sent");
  const [profileName, setProfileName] = useState(config.restaurantName);
  const [profileTagline, setProfileTagline] = useState(config.tagline);
  const [profileDescription, setProfileDescription] = useState(config.description);
  const [profileHighlight, setProfileHighlight] = useState(config.highlight ?? "");
  const [settingsMessage, setSettingsMessage] = useState("");
  const [restaurantMedia, setRestaurantMedia] = useState<StoredRestaurantMedia>(loadRestaurantMedia);
  const [restaurantMediaDraft, setRestaurantMediaDraft] = useState<StoredRestaurantMedia>(loadRestaurantMedia);
  const [mediaMessage, setMediaMessage] = useState("");
  const [dishMetric, setDishMetric] = useState<"quantity" | "revenue">("quantity");
  const [analyticsStart, setAnalyticsStart] = useState("");
  const [analyticsEnd, setAnalyticsEnd] = useState("");
  const [alertNote, setAlertNote] = useState("");

  useEffect(() => {
    saveDashboardData(data);
  }, [data]);

  useEffect(() => {
    if (logoFile) {
      const objectUrl = URL.createObjectURL(logoFile);
      setRestaurantLogoUrl(objectUrl);
      const reader = new FileReader();
      reader.onload = (e) => {
        const res = e.target?.result as string;
        if (res) {
          try {
            localStorage.setItem("restaurantLogoUrl", res);
          } catch (err) {
            console.error("Could not save logo to localStorage", err);
          }
        }
      };
      reader.readAsDataURL(logoFile);
      return () => URL.revokeObjectURL(objectUrl);
    }
    const saved = logoUrl || localStorage.getItem("restaurantLogoUrl");
    if (saved) {
      setRestaurantLogoUrl(saved);
    }
  }, [logoFile, logoUrl]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const res = event.target?.result as string;
      if (res) {
        setRestaurantLogoUrl(res);
        try {
          localStorage.setItem("restaurantLogoUrl", res);
        } catch (err) {
          console.error("Could not save logo to localStorage", err);
        }
        showDashboardSuccess("Logo updated", "Restaurant logo has been updated.");
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleRestaurantMediaUpload = (group: keyof StoredRestaurantMedia, file: File, replaceIndex?: number) => {
    const extension = file.name.toLowerCase().split(".").pop();
    const imageFile = file.type.startsWith("image/") || ["png", "jpg", "jpeg", "gif", "webp", "svg"].includes(extension ?? "");
    const videoFile = file.type.startsWith("video/") || ["mp4", "mov", "webm"].includes(extension ?? "");
    if ((group === "photos" && !imageFile) || (group === "videos" && !videoFile) || (group === "ads" && !imageFile && !videoFile)) {
      setMediaMessage(`Unsupported file type for ${group}. Choose an ${group === "photos" ? "image" : group === "videos" ? "MP4, MOV, or other video" : "image or video"} file.`);
      return;
    }
    setMediaMessage(`Reading ${file.name}…`);
    const reader = new FileReader();
    reader.onprogress = (event) => {
      if (event.lengthComputable) setMediaMessage(`Reading ${file.name}: ${Math.round((event.loaded / event.total) * 100)}%`);
    };
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setMediaMessage(`Could not read ${file.name}.`);
        return;
      }
      const asset = { name: file.name, type: file.type || "application/octet-stream", dataUrl: reader.result };
      setRestaurantMediaDraft((current) => {
        const updatedGroup = [...current[group]];
        if (replaceIndex === undefined) updatedGroup.push(asset);
        else updatedGroup[replaceIndex] = asset;
        return { ...current, [group]: updatedGroup };
      });
      setMediaMessage(`${file.name} ready to save.`);
    };
    reader.onerror = () => {
      console.error(`Could not read restaurant media file: ${file.name}`, reader.error);
      setMediaMessage(`Could not read ${file.name}.`);
    };
    reader.readAsDataURL(file);
  };

  const removeRestaurantMedia = (group: keyof StoredRestaurantMedia, index: number) => {
    const updatedMedia = { ...restaurantMediaDraft, [group]: restaurantMediaDraft[group].filter((_, assetIndex) => assetIndex !== index) };
    setRestaurantMediaDraft(updatedMedia);
    setMediaMessage("Media removed from the pending changes.");
  };

  const saveRestaurantMedia = () => {
    try {
      localStorage.setItem(RESTAURANT_MEDIA_KEY, JSON.stringify(restaurantMediaDraft));
      setRestaurantMedia(restaurantMediaDraft);
      setMediaMessage("Restaurant media saved in this browser.");
    } catch (error) {
      console.error("Could not save restaurant media.", error);
      setMediaMessage("Could not save media. The files may be too large for browser storage.");
    }
  };

  useEffect(() => () => {
    if (dashboardSuccessTimer.current !== null) window.clearTimeout(dashboardSuccessTimer.current);
  }, []);

  useEffect(() => {
    if (controlAccessToken === 0) return;
    setControlAuthorized(true);
    setControlMessage("Demo control session authorized.");
    setActiveSection("Control");
  }, [controlAccessToken]);

  const activeTemplateKey = selectedTemplate || defaultMenu.templateId || "template1";
  const templateTheme = getTemplateTheme(activeTemplateKey);
  const isDark = templateTheme.appearance === "dark";
  const usesDashboardGlass = ["Overview", "Analytics", "Orders", "Robots", "Alerts", "Tables"].includes(activeSection);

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
  const isLightTile = !foreground.toLowerCase().startsWith("#f") && !foreground.toLowerCase().startsWith("#e") && !foreground.toLowerCase().startsWith("rgba(255");

  const hasUnsavedProfile = activeSection === "Settings" && (
    profileName !== config.restaurantName ||
    profileTagline !== config.tagline ||
    profileDescription !== config.description ||
    profileHighlight !== (config.highlight ?? "")
  );
  const hasUnsavedMedia = JSON.stringify(restaurantMediaDraft) !== JSON.stringify(restaurantMedia);
  const hasUnsavedChanges = hasUnsavedProfile || hasUnsavedMedia || (activeSection === "Menu" && menuHasUnsavedChanges);

  const selectSection = (label: string): boolean => {
    if ((activeSection === "Settings" && (hasUnsavedProfile || hasUnsavedMedia)) || (activeSection === "Menu" && menuHasUnsavedChanges)) {
      if (!window.confirm("Discard unsaved changes and leave this section?")) return false;
      if (hasUnsavedProfile) {
        setProfileName(config.restaurantName);
        setProfileTagline(config.tagline);
        setProfileDescription(config.description);
        setProfileHighlight(config.highlight ?? "");
      }
      if (activeSection === "Settings" && hasUnsavedMedia) {
        setRestaurantMediaDraft(restaurantMedia);
        setMediaMessage("");
      }
      if (activeSection === "Menu") {
        setMenuHasUnsavedChanges(false);
      }
    }
    if (label === "Control") {
      onNavigate(label.toLowerCase());
      return true;
    }
    if (label === "Overview") {
      setOverviewSelection("active-orders");
    }
    if (label === "Menu") setMenuInitialOption("landing");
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

  const todayKey = clock.toDateString();
  const todayOrders = data.orders.filter((order) => new Date(order.createdAt).toDateString() === todayKey);
  const activeOrders = data.orders.filter((order) => !["Completed", "Cancelled"].includes(order.status));
  const todaySales = todayOrders.filter((order) => order.status !== "Cancelled").reduce((sum, order) => sum + orderTotal(order), 0);
  const openAlerts = data.alerts.filter((alert) => alert.status !== "Resolved");
  const onlineRobots = data.robots.filter((robot) => robot.status === "Online");
  const availableRobots = data.robots.filter((robot) => robot.status === "Online" && robot.task.toLowerCase().includes("available"));
  const warningRobots = data.robots.filter((robot) => robot.health !== "Healthy");
  const occupiedTables = data.tables.filter((table) => table.status === "Occupied");
  const controlHistoryDate = new Date(clock);
  if (controlHistoryPeriod === "Yesterday") controlHistoryDate.setDate(controlHistoryDate.getDate() - 1);
  const controlHistoryDateKey = controlHistoryPeriod === "Custom" ? controlHistoryCustomDate : formatDateInput(controlHistoryDate);
  const visibleControlHistory = data.controlHistory.filter((command) => formatDateInput(new Date(command.createdAt)) === controlHistoryDateKey);
  const recentAlerts = [...openAlerts]
    .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
    .slice(0, 4);
  const periodStart = useMemo(() => {
    const start = new Date(clock);
    if (analyticsPeriod === "Today") start.setHours(0, 0, 0, 0);
    else if (analyticsPeriod === "Yesterday") {
      start.setDate(start.getDate() - 1);
      start.setHours(0, 0, 0, 0);
    }     else if (analyticsPeriod === "This month") {
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
    } else if (analyticsPeriod === "This year") {
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
    }
    else if (analyticsPeriod === "Custom") return analyticsStart ? new Date(`${analyticsStart}T00:00:00`) : start;
    else {
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
      start.setHours(0, 0, 0, 0);
    }
    return start;
  }, [analyticsPeriod, analyticsStart, clock]);
  const periodOrders = data.orders.filter((order) => {
    const createdAt = new Date(order.createdAt);
    if (analyticsPeriod === "Custom" && analyticsStart && analyticsEnd) {
      const from = new Date(`${analyticsStart}T00:00:00`);
      const through = new Date(`${analyticsEnd}T23:59:59`);
      return from <= through && createdAt >= from && createdAt <= through;
    }
    if (analyticsPeriod === "Custom") return false;
    if (analyticsPeriod === "Yesterday") {
      const yesterday = new Date(clock);
      yesterday.setDate(yesterday.getDate() - 1);
      return createdAt.toDateString() === yesterday.toDateString();
    }
    return createdAt >= periodStart && createdAt <= clock;
  });
  const overviewDisplayOrders = overviewSelection === "active-orders" ? activeOrders : [];
  const overviewChartPeriodLabel = "Active";
  const overviewOrderStatuses: OrderStatus[] = ["Pending", "Preparing", "Ready", "Out for delivery", "Completed", "Cancelled"];
  const overviewOrderStatusCounts = overviewOrderStatuses.map((status) => ({
    status,
    count: overviewDisplayOrders.filter((order) => order.status === status).length,
  }));
  const overviewOrderCount = overviewDisplayOrders.length;
  const periodSales = periodOrders.filter((order) => order.status !== "Cancelled").reduce((sum, order) => sum + orderTotal(order), 0);
  const analyticsSummary = [
    { label: "Gross billed sales", value: formatMoney(periodSales), meta: "Before refunds, tax and discounts" },
    { label: "Orders", value: String(periodOrders.length), meta: `${periodOrders.filter((order) => order.status === "Completed").length} completed` },
    { label: "Average order", value: formatMoney(periodOrders.filter((order) => order.status !== "Cancelled").length ? periodSales / periodOrders.filter((order) => order.status !== "Cancelled").length : 0), meta: "Based on non-cancelled demo orders" },
    { label: "Cancelled", value: String(periodOrders.filter((order) => order.status === "Cancelled").length), meta: "In selected period" },
  ];
  const analyticsBars = Array.from({ length: analyticsPeriod === "This year" ? 12 : analyticsPeriod === "Today" || analyticsPeriod === "Yesterday" ? 6 : analyticsPeriod === "This month" ? Math.ceil(clock.getDate() / 5) : 7 }, (_, index) => {
    const label = analyticsPeriod === "Today" || analyticsPeriod === "Yesterday"
      ? `${String(index * 4).padStart(2, "0")}:00`
      : analyticsPeriod === "This year"
        ? new Date(clock.getFullYear(), index, 1).toLocaleDateString(undefined, { month: "short" })
        : analyticsPeriod === "This month"
          ? `${index * 5 + 1}–${Math.min(index * 5 + 5, clock.getDate())}`
          : analyticsPeriod === "This week"
            ? (() => { const date = new Date(periodStart); date.setDate(date.getDate() + index); return date.toLocaleDateString(undefined, { weekday: "short" }); })()
            : String(index + 1);
    const bucketOrders = periodOrders.filter((order) => {
      const date = new Date(order.createdAt);
      if (analyticsPeriod === "Today" || analyticsPeriod === "Yesterday") return Math.floor(date.getHours() / 4) === index;
      if (analyticsPeriod === "This year") return date.getMonth() === index;
      if (analyticsPeriod === "This month") return Math.floor((date.getDate() - 1) / 5) === index;
      if (analyticsPeriod === "Custom" && analyticsStart && analyticsEnd) {
        const totalDays = Math.max(1, (new Date(`${analyticsEnd}T23:59:59`).getTime() - periodStart.getTime()) / 86_400_000 + 1);
        return Math.min(6, Math.floor((date.getTime() - periodStart.getTime()) / (totalDays / 7 * 86_400_000))) === index;
      }
      const dayIndex = Math.floor((new Date(date.toDateString()).getTime() - new Date(periodStart.toDateString()).getTime()) / 86_400_000);
      return dayIndex === index;
    });
    const sum = bucketOrders.filter((order) => order.status !== "Cancelled").reduce((total, order) => total + orderTotal(order), 0);
    return { day: label, value: sum, orders: bucketOrders.length };
  });
  const billablePeriodOrders = periodOrders.filter((order) => order.status !== "Cancelled");
  const dishStats = Object.entries(billablePeriodOrders.flatMap((order) => order.items).reduce<Record<string, { quantity: number; revenue: number }>>((stats, item) => {
    const current = stats[item.name] ?? { quantity: 0, revenue: 0 };
    current.quantity += item.quantity;
    current.revenue += item.quantity * item.price;
    stats[item.name] = current;
    return stats;
  }, {})).map(([name, stats]) => ({ name, ...stats })).sort((left, right) => dishMetric === "quantity" ? right.quantity - left.quantity : right.revenue - left.revenue).slice(0, 5);
  const categoryStats = Object.entries(billablePeriodOrders.flatMap((order) => order.items).reduce<Record<string, { quantity: number; revenue: number }>>((stats, item) => {
    const current = stats[item.category] ?? { quantity: 0, revenue: 0 };
    current.quantity += item.quantity;
    current.revenue += item.quantity * item.price;
    stats[item.category] = current;
    return stats;
  }, {})).map(([name, stats]) => ({ name, ...stats })).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  const tableStats = data.tables.map((table) => {
    const orders = periodOrders.filter((order) => order.tableId === table.id);
    return { ...table, orders: orders.length, sales: orders.filter((order) => order.status !== "Cancelled").reduce((sum, order) => sum + orderTotal(order), 0) };
  }).sort((a, b) => b.sales - a.sales).slice(0, 5);
  const reportRows = Object.entries(periodOrders.reduce<Record<string, DashboardOrder[]>>((groups, order) => {
    const key = new Date(order.createdAt).toLocaleDateString();
    (groups[key] ??= []).push(order);
    return groups;
  }, {}));
  const peakBucket = analyticsBars.reduce((peak, bucket) => bucket.orders > peak.orders ? bucket : peak, { day: "—", value: 0, orders: 0 });
  const filteredOrders = data.orders.filter((order) => {
    const robot = data.robots.find((entry) => entry.id === order.robotId);
    const matchesSearch = `${order.id} ${order.tableId} ${order.items.map((item) => item.name).join(" ")} ${robot?.id ?? ""} ${robot?.name ?? ""}`.toLowerCase().includes(search.trim().toLowerCase());
    const created = new Date(order.createdAt);
    const todayStart = new Date(clock);
    todayStart.setHours(0, 0, 0, 0);
    const dateMatches = orderDateFilter === "All dates" || (orderDateFilter === "Today" && created >= todayStart) || (orderDateFilter === "Last 7 days" && created >= new Date(clock.getTime() - 7 * 86_400_000));
    return matchesSearch && dateMatches && (orderFilter === "All" || order.status === orderFilter);
  });
  const visibleAlerts = data.alerts.filter((alert) => {
    const matchesStatus = alertFilter === "All" || alert.status === alertFilter;
    const matchesSeverity = alertSeverityFilter === "All" || alert.severity === alertSeverityFilter;
    const matchesSearch = `${alert.id} ${alert.title} ${alert.detail} ${alert.robotId ?? ""} ${alert.tableId ?? ""}`.toLowerCase().includes(alertSearch.trim().toLowerCase());
    return matchesStatus && matchesSeverity && matchesSearch;
  });
  const selectedRobot = data.robots.find((robot) => robot.id === selectedRobotId) ?? data.robots[0];

  const updateOrder = (orderId: string, updates: Partial<DashboardOrder>) => {
    setData((current) => ({ ...current, orders: current.orders.map((order) => order.id === orderId ? { ...order, ...updates } : order) }));
  };

  const changeOrderStatus = (order: DashboardOrder, status: OrderStatus) => {
    const allowed: Record<OrderStatus, OrderStatus[]> = {
      Pending: ["Preparing", "Cancelled"],
      Preparing: ["Ready", "Cancelled"],
      Ready: ["Out for delivery", "Cancelled"],
      "Out for delivery": ["Completed"],
      Completed: [],
      Cancelled: [],
    };
    if (!allowed[order.status].includes(status)) return;
    showDashboardSuccess("Order updated!", `Order #${order.id} is now ${status}.`);
    setData((current) => {
      const orders = current.orders.map((entry) => entry.id === order.id ? { ...entry, status } : entry);
      const hasActiveTableOrder = orders.some((entry) => entry.tableId === order.tableId && !["Completed", "Cancelled"].includes(entry.status));
      const hasOtherRobotOrder = orders.some((entry) => entry.robotId === order.robotId && !["Completed", "Cancelled"].includes(entry.status));
      return {
        ...current,
        orders,
        robots: current.robots.map((robot) => {
          if (robot.id !== order.robotId) return robot;
          if (hasOtherRobotOrder) return robot;
          if (status === "Completed" || status === "Cancelled") return { ...robot, task: "Available" };
          return { ...robot, task: `${status} order #${order.id}`, location: order.tableId };
        }),
        tables: current.tables.map((table) => table.id === order.tableId ? { ...table, status: hasActiveTableOrder ? "Occupied" : "Available" } : table),
      };
    });
  };

  const assignRobot = (order: DashboardOrder, robotId: string) => {
    if (["Completed", "Cancelled"].includes(order.status)) {
      setOrderMessage("Completed or cancelled orders cannot be assigned to a robot.");
      return;
    }
    const robot = data.robots.find((entry) => entry.id === robotId);
    if (robot && (robot.status !== "Online" || robot.health === "Critical" || (!robot.task.toLowerCase().includes("available") && robot.id !== order.robotId))) {
      setOrderMessage("That robot is offline, has a critical fault, or is already busy.");
      return;
    }
    setOrderMessage("");
    updateOrder(order.id, { robotId: robotId || null });
    showDashboardSuccess("Robot assigned!", robot ? `${robot.name} is assigned to order #${order.id}.` : `Order #${order.id} is unassigned.`);
    setData((current) => ({
      ...current,
      robots: current.robots.map((entry) => {
        if (entry.id === order.robotId && entry.id !== robotId) return { ...entry, task: "Available" };
        if (entry.id === robotId) return { ...entry, task: `Delivering order #${order.id}`, location: order.tableId };
        return entry;
      }),
    }));
  };

  const addRobot = () => {
    const id = newRobotId.trim().toUpperCase();
    const name = newRobotName.trim();
    if (!id || !name) return setSettingsMessage("Enter a robot ID and name.");
    if (data.robots.some((robot) => robot.id.toLowerCase() === id.toLowerCase())) return setSettingsMessage("That robot ID is already registered.");
    const robot: DashboardRobot = { id, name, model: "Not specified", status: "Online", battery: 100, health: "Healthy", task: "Available", location: "Service area", charging: false };
    setData((current) => ({ ...current, robots: [...current.robots, robot] }));
    setNewRobotId("");
    setNewRobotName("");
    setSettingsMessage("");
    showDashboardSuccess("Robot added!", `${name} was added to the demo registry.`);
  };

  const removeRobot = (robot: DashboardRobot) => {
    if (data.orders.some((order) => order.robotId === robot.id && !["Completed", "Cancelled"].includes(order.status))) {
      setSettingsMessage("Resolve or reassign this robot's active order before removing it.");
      return;
    }
    if (!window.confirm(`Remove ${robot.name} (${robot.id}) from the demo registry?`)) return;
    setData((current) => ({ ...current, robots: current.robots.filter((entry) => entry.id !== robot.id) }));
    setSelectedRobotId(null);
    setSettingsMessage("");
    showDashboardSuccess("Robot removed!", `${robot.name} was removed from the demo registry.`);
  };

  const addTable = () => {
    const id = newTableId.trim().toUpperCase();
    const capacity = Number(newTableCapacity);
    if (!id || !Number.isInteger(capacity) || capacity < 1 || capacity > 20) return setSettingsMessage("Enter a table ID and a capacity from 1 to 20.");
    if (data.tables.some((table) => table.id.toLowerCase() === id.toLowerCase())) return setSettingsMessage("That table ID is already registered.");
    setData((current) => ({ ...current, tables: [...current.tables, { id, capacity, status: "Available", location: `Dining area · ${id}` }] }));
    setNewTableId("");
    setSettingsMessage("");
    showDashboardSuccess("Table added!", `${id} was added successfully.`);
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

  const loadTableDraft = (table: DashboardTable) => {
    setTableIdDraft(table.id);
    setTableCapacityDraft(String(table.capacity));
    setTableLocationDraft(table.location);
    setTableStatusDraft(table.status);
  };

  const beginTableEdit = (table: DashboardTable) => {
    loadTableDraft(table);
    setIsEditingTable(true);
    setSettingsMessage("");
  };

  const confirmTableEdit = (oldId: string) => {
    const newId = tableIdDraft.trim().toUpperCase();
    const capacity = Number(tableCapacityDraft);
    const location = tableLocationDraft.trim();
    if (!newId) return setSettingsMessage("Table ID cannot be empty.");
    if (newId !== oldId && data.tables.some((table) => table.id.toLowerCase() === newId.toLowerCase())) return setSettingsMessage("That table ID is already registered.");
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 20) return setSettingsMessage("Table capacity must be a whole number from 1 to 20.");
    if (!location) return setSettingsMessage("Table location cannot be empty.");
    const table = data.tables.find((entry) => entry.id === oldId);
    if (!table) return setSettingsMessage("This table no longer exists. Refresh the table list and try again.");
    const hasActiveOrder = data.orders.some((order) => order.tableId === oldId && !["Completed", "Cancelled"].includes(order.status));
    if (hasActiveOrder && table.status === "Occupied" && tableStatusDraft !== "Occupied") {
      return setSettingsMessage("This table has an active order and cannot be marked available.");
    }
    setData((current) => ({
      ...current,
      tables: current.tables.map((table) => table.id === oldId ? { ...table, id: newId, capacity, location, status: tableStatusDraft } : table),
      orders: current.orders.map((order) => order.tableId === oldId ? { ...order, tableId: newId } : order),
      alerts: current.alerts.map((alert) => alert.tableId === oldId ? { ...alert, tableId: newId } : alert),
      robots: current.robots.map((robot) => robot.location === oldId || robot.location === `Table ${oldId.slice(1)}` ? { ...robot, location: `Table ${newId.slice(1)}` } : robot),
    }));
    setSelectedTableId(newId);
    setIsEditingTable(false);
    setSettingsMessage("");
    showDashboardSuccess("Table updated!", `${newId} was updated successfully.`);
  };

  const updateAlert = (alert: DashboardAlert, status: AlertStatus, note = alert.resolutionNote) => {
    if (status === "Resolved" && alert.robotId && data.robots.some((robot) => robot.id === alert.robotId && robot.health === "Critical")) {
      setSettingsMessage("This alert cannot be resolved while the robot still reports a critical fault.");
      return;
    }
    setData((current) => ({ ...current, alerts: current.alerts.map((entry) => entry.id === alert.id ? { ...entry, status, resolutionNote: note } : entry) }));
    setAlertNote("");
    showDashboardSuccess("Alert updated!", `Alert ${alert.id} was ${status.toLowerCase()}.`);
  };

  const sendDemoCommand = (action: string, fromDirectionPad = false) => {
    if (!controlAuthorized || !selectedRobot) return;
    const isStopCommand = action === "Stop" || action === "Emergency Stop";
    if (!isStopCommand && (selectedRobot.status !== "Online" || selectedRobot.health === "Critical")) {
      setControlMessage("Control is disabled: this robot is offline or has a critical fault.");
      return;
    }
    const command = createDemoCommand(selectedRobot.id, action);
    setData((current) => ({ ...current, controlHistory: [command, ...current.controlHistory].slice(0, 20) }));
    setLastControlAction(`${action} · Simulation only`);
    setControlMessage(`${action} recorded in simulation. No robot hardware is connected.`);
    if (!fromDirectionPad) showDashboardSuccess("Command recorded!", `${action} was recorded in the demo.`);
  };

  const exportAnalytics = () => {
    const rows = [["Date", "Order count", "Gross billed sales INR", "Average order INR", "Completed", "Cancelled"]];
    reportRows.forEach(([date, dayOrders]) => {
      const billableOrders = dayOrders.filter((order) => order.status !== "Cancelled");
      const sales = billableOrders.reduce((sum, order) => sum + orderTotal(order), 0);
      rows.push([date, String(dayOrders.length), sales.toFixed(2), (sales / (billableOrders.length || 1)).toFixed(2), String(dayOrders.filter((order) => order.status === "Completed").length), String(dayOrders.filter((order) => order.status === "Cancelled").length)]);
    });
    const csv = rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "roboworkz-demo-analytics.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="dashboard-shell"
      style={{
        width: "min(1024px, 100vw)",
        height: "min(600px, 100vh)",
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
              title="Restaurant logo (Click to upload/change)"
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
                  alt={config.restaurantName || "Restaurant logo"}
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
              <div title={config.restaurantName || "Restaurant"} style={{ overflow: "hidden", fontSize: "12px", fontWeight: 800, letterSpacing: "0.02em", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {config.restaurantName || "Restaurant"}
              </div>
            </div>
          </div>
          <div
            title={`KITCHEN DISPLAY · ${config.tagline || "Restaurant operations"}`}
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
            KITCHEN DISPLAY <span style={{ fontWeight: 400 }}>· {config.tagline || "Restaurant operations"}</span>
          </div>
        </div>

        <nav aria-label="Dashboard navigation" style={{ paddingTop: "14px" }}>
          {navigation.map(({ label, icon: Icon }) => {
            const selected = activeSection === label;
            const IconComponent =
              label === "Tables"
                ? (props: { size?: number; strokeWidth?: number }) => <TableNavIcon isMidnight={activeTemplateKey === "template3"} {...props} />
                : label === "Control"
                  ? (props: { size?: number; strokeWidth?: number }) => <ControlNavIcon isDark={isDark} {...props} />
                  : Icon;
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
                <IconComponent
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
          <button
            type="button"
            onClick={() => selectSection("Settings")}
            style={footerButtonStyle(foreground, muted)}
          >
            <Settings size={15} /> Settings
          </button>
          <button type="button" onClick={handleLogout} style={footerButtonStyle(foreground, muted)}>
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
            <span style={{ color: muted, fontSize: "10px" }}>{config.restaurantName || "Restaurant"}</span>
            <button
              type="button"
              aria-label="Admin"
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
              Admin
            </button>
          </div>
        </header>

        <div
          className="dashboard-page-content"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: activeSection === "Orders" || activeSection === "Menu" ? "hidden" : "auto",
            scrollbarWidth: "thin",
            padding: activeSection === "Menu" ? 0 : "12px 14px",
            marginTop: "8px",
            borderRadius: "14px",
            background: activeSection === "Menu"
              ? "transparent"
              : cardSurface,
            border: activeSection === "Menu"
              ? "none"
              : `1px solid ${border}`,
            backdropFilter: activeSection === "Menu" ? "none" : "blur(14px) saturate(125%)",
            WebkitBackdropFilter: activeSection === "Menu" ? "none" : "blur(14px) saturate(125%)",
            boxShadow: activeSection === "Menu" ? "none" : "var(--dashboard-glass-shadow)",
            display: "flex",
            flexDirection: "column",
          }}
        >
        {activeSection === "Orders" ? (
          <div style={{ position: "relative", height: "100%", display: "flex", flexDirection: "column" }}>
            <OrdersKanban
              data={data}
              setData={setData}
              foreground={foreground}
              muted={muted}
              border={border}
              surface={surface}
              cardSurface={cardSurface}
              isDark={isDark}
              showDashboardSuccess={showDashboardSuccess}
            />
          </div>
        ) : activeSection === "Robots" ? (
          <RobotsPage
            data={data}
            setData={setData}
            foreground={foreground}
            muted={muted}
            border={border}
            surface={surface}
            cardSurface={cardSurface}
            isDark={isDark}
            onNavigateControl={(robotId) => {
              setSelectedRobotId(robotId);
              setActiveSection("Control");
            }}
            showDashboardSuccess={showDashboardSuccess}
          />
        ) : activeSection === "Tables" ? (
          <section style={{ display: "flex", flexDirection: "column", gap: "10px", paddingTop: "12px", height: "100%" }}>
            {/* Top Toolbar */}
            <div style={{ display: "flex", gap: "7px", alignItems: "center" }}>
              <input value={newTableId} onChange={(event) => setNewTableId(event.target.value)} placeholder="Table ID" aria-label="New table ID" style={inputStyle(border)} />
              <input type="number" min={1} max={20} value={newTableCapacity} onChange={(event) => setNewTableCapacity(event.target.value)} aria-label="Table seating capacity" style={{ ...inputStyle(border), width: "90px" }} />
              <PopButton size="sm" color="emerald" type="button" onClick={addTable} className="gap-1.5 text-[11px]"><Plus size={13} /> Add table</PopButton>
              <div
                style={{
                  marginLeft: "auto",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  fontSize: "8.5px",
                  padding: "5px 12px",
                  borderRadius: "999px",
                  background: isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.05)",
                  border: isDark ? "1px solid rgba(255, 255, 255, 0.12)" : `1px solid ${border}`,
                  backdropFilter: "blur(12px)",
                  WebkitBackdropFilter: "blur(12px)",
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#f59e0b", fontWeight: 700 }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#f59e0b" }} />
                  {occupiedTables.length} Occupied
                </span>
                <span style={{ color: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.15)" }}>|</span>
                <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#10b981", fontWeight: 700 }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#10b981" }} />
                  {data.tables.length - occupiedTables.length} Available
                </span>
              </div>
            </div>
            {settingsMessage && <div role="status" style={{ color: muted, fontSize: "9px" }}>{settingsMessage}</div>}

            {/* Glassmorphic Container with 3 Tables Per Line */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                overflowY: "auto",
                padding: "14px",
                borderRadius: "14px",
                background: overviewTileSurface,
                border: `1px solid ${border}`,
                backdropFilter: "blur(16px)",
                WebkitBackdropFilter: "blur(16px)",
                boxShadow: "var(--dashboard-glass-shadow)",
                scrollbarWidth: "thin",
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                  gap: "10px",
                }}
              >
                {data.tables.map((table) => {
                  const tableOrders = data.orders.filter(
                    (order) => order.tableId === table.id && !["Completed", "Cancelled"].includes(order.status)
                  );
                  const isSelected = selectedTableId === table.id;
                  const isOccupied = table.status === "Occupied";

                  return (
                    <button
                      key={table.id}
                      type="button"
                      onClick={() => {
                        setSelectedTableId(isSelected ? null : table.id);
                        setIsEditingTable(false);
                        if (!isSelected) loadTableDraft(table);
                      }}
                      style={{
                        padding: "11px 13px",
                        borderRadius: "10px",
                        background: isSelected
                          ? templateTheme.tileHoverSurface
                          : overviewTileSurface,
                        border: isSelected
                          ? isDark
                            ? "1.5px solid rgba(255, 255, 255, 0.5)"
                            : "1.5px solid #28704b"
                          : isDark
                            ? "1px solid rgba(255, 255, 255, 0.10)"
                            : `1px solid ${border}`,
                        backdropFilter: "blur(12px)",
                        WebkitBackdropFilter: "blur(12px)",
                        boxShadow: isDark
                          ? isSelected
                            ? "0 4px 14px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.15)"
                            : "0 2px 8px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)"
                          : "0 2px 6px rgba(0, 0, 0, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.8)",
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        color: foreground,
                        textAlign: "left",
                        cursor: "pointer",
                        transition: "all 0.18s ease",
                      }}
                    >
                      {/* Chair Icon Avatar */}
                      <div
                        style={{
                          width: "36px",
                          height: "36px",
                          flexShrink: 0,
                          borderRadius: "8px",
                          background: isDark
                            ? "rgba(255, 255, 255, 0.08)"
                            : "rgba(0, 0, 0, 0.05)",
                          border: isDark
                            ? "1px solid rgba(255, 255, 255, 0.12)"
                            : "1px solid rgba(0, 0, 0, 0.08)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <img
                          src={chairIcon}
                          alt=""
                          aria-hidden="true"
                          style={{
                            width: "22px",
                            height: "22px",
                            objectFit: "contain",
                            filter: activeTemplateKey === "template3"
                              ? "brightness(0) invert(1)"
                              : "brightness(0) saturate(100%)",
                            opacity: 0.9,
                          }}
                        />
                      </div>

                      {/* Table Info */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" }}>
                          <strong style={{ fontSize: "12px", fontWeight: 900, color: foreground }}>
                            {table.id}
                          </strong>
                          <span
                            style={{
                              fontSize: "7.5px",
                              fontWeight: 800,
                              padding: "2px 6px",
                              borderRadius: "999px",
                              color: isOccupied ? "#f59e0b" : "#10b981",
                              background: isOccupied ? "rgba(245, 158, 11, 0.15)" : "rgba(16, 185, 129, 0.15)",
                              border: isOccupied
                                ? "1px solid rgba(245, 158, 11, 0.3)"
                                : "1px solid rgba(16, 185, 129, 0.3)",
                              textTransform: "uppercase",
                              letterSpacing: "0.3px",
                            }}
                          >
                            {table.status}
                          </span>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            marginTop: "4px",
                            color: muted,
                            fontSize: "8px",
                          }}
                        >
                          <span>{table.capacity} Seats</span>
                          <span>·</span>
                          <span style={{ color: tableOrders.length > 0 ? (isLightTile ? "#000000" : "#ffffff") : muted, fontWeight: tableOrders.length > 0 ? 700 : 400 }}>
                            {tableOrders.length} Active {tableOrders.length === 1 ? "Order" : "Orders"}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            {selectedTableId && (() => {
              const table = data.tables.find((entry) => entry.id === selectedTableId);
              if (!table) return null;
              return (
                <Table3DModal
                  table={table}
                  data={data}
                  isDark={isDark}
                  foreground={foreground}
                  muted={muted}
                  border={border}
                  cardSurface={cardSurface}
                  surface={surface}
                  onClose={() => setSelectedTableId(null)}
                  onUpdateTable={(updatedTable) => {
                    setData((current) => ({
                      ...current,
                      tables: current.tables.map((t) => (t.id === updatedTable.id ? updatedTable : t)),
                    }));
                  }}
                  showDashboardSuccess={showDashboardSuccess}
                />
              );
            })()}
          </section>
        ) : activeSection === "Control" ? (
          <section style={{ display: "grid", gap: "9px", paddingTop: "12px" }}>
            <div role="note" style={{ padding: "8px 10px", border: `1px solid ${border}`, borderRadius: "8px", color: muted, background: cardSurface, fontSize: "9px" }}>SIMULATION ONLY — no robot API or hardware is connected. Commands are recorded locally and do not move a robot.</div>
            {!controlAuthorized ? <form onSubmit={(event) => {
              event.preventDefault();
              if (controlUser.trim().toLowerCase() === "operator@example.com" && controlPassword === "demo") {
                setControlAuthorized(true);
                setControlMessage("Demo control session authorized.");
                showDashboardSuccess("Access confirmed!", "The demo control session is ready.");
              } else setControlMessage("Invalid demo login. Use the email ID and password shown below.");
            }} style={{ ...panelStyle(border, cardSurface), display: "grid", gap: "8px", maxWidth: "340px" }}>
              <strong style={{ fontSize: "10px" }}>Demo operator authorization</strong>
              <span style={{ color: muted, fontSize: "9px" }}>Demo only · Email: operator@example.com · Password: demo</span>
              <input type="email" autoComplete="email" value={controlUser} onChange={(event) => setControlUser(event.target.value)} placeholder="Email ID" aria-label="Email ID" style={inputStyle(border)} />
              <input autoComplete="current-password" type="password" value={controlPassword} onChange={(event) => setControlPassword(event.target.value)} placeholder="Password" aria-label="Operator password" style={inputStyle(border)} />
              <PopButton color="emerald" size="sm" type="submit" className="text-[11px]">Authorize demo session</PopButton>
              {controlMessage && <span role="status" style={{ color: muted, fontSize: "9px" }}>{controlMessage}</span>}
            </form> : <>
              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <select aria-label="Select robot for demo control" value={selectedRobot?.id ?? ""} onChange={(event) => setSelectedRobotId(event.target.value)} style={inputStyle(border)}>
                  {data.robots.map((robot) => <option key={robot.id} value={robot.id}>{robot.name} · {robot.id}</option>)}
                </select>
                <span style={{ color: selectedRobot?.status === "Online" ? "#28704b" : "#b5473c", fontSize: "9px", fontWeight: 800 }}>{selectedRobot?.status ?? "No robots"}</span>
                <span style={{ color: muted, fontSize: "9px" }}>{selectedRobot?.battery}% battery · {selectedRobot?.health}</span>
                <PopButton color="rose" size="sm" type="button" onClick={() => { setControlAuthorized(false); setControlPassword(""); setControlMessage("Demo session ended."); setActiveSection("Overview"); }} className="text-[11px]">End session</PopButton>
              </div>
              {selectedRobot && <div style={{ position: "relative", flex: 1, minHeight: "300px", display: "grid", placeItems: "center" }}>
                <div className="control-pad" role="group" aria-label="Robot directional control">
                  <div
                    className="control-pad-center"
                    role="img"
                    aria-label={selectedDirection ? `${selectedDirection} selected` : "No direction selected"}
                  >
                    <span
                      className="control-pad-indicator"
                      style={selectedDirection ? indicatorPositions[selectedDirection] : undefined}
                      aria-hidden="true"
                    />
                  </div>
                  {controlDirections.map(({ direction, action, icon: DirectionIcon, position }) => (
                    <LiquidButton
                      key={direction}
                      type="button"
                      aria-label={direction}
                      aria-pressed={selectedDirection === direction}
                      title={direction}
                      variant="default"
                      size="icon"
                      disabled={selectedRobot.status !== "Online" || selectedRobot.health === "Critical"}
                      onClick={() => {
                        setSelectedDirection(direction);
                        sendDemoCommand(action, true);
                      }}
                      style={position}
                      className="control-arrow-button"
                    >
                      <span className="control-arrow-icon">
                        <DirectionIcon size={21} strokeWidth={2} />
                      </span>
                    </LiquidButton>
                  ))}
                </div>
              </div>}
              {selectedRobot && <div style={{ display: "grid", gap: "8px", paddingTop: "9px", borderTop: `1px solid ${border}` }}>
                  <div style={{ color: muted, fontSize: "9px" }}>Task: {selectedRobot.task} · Location: {selectedRobot.location}</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "7px", alignItems: "center" }}>
                    <PopButton size="sm" color="zinc" type="button" disabled={selectedRobot.status !== "Online" || selectedRobot.health === "Critical"} onClick={() => sendDemoCommand("Rotate clockwise")} className="gap-1.5 text-[11px] text-white"><RotateCw size={13} /> Clockwise</PopButton>
                    <PopButton size="sm" color="zinc" type="button" disabled={selectedRobot.status !== "Online" || selectedRobot.health === "Critical"} onClick={() => sendDemoCommand("Rotate anticlockwise")} className="gap-1.5 text-[11px] text-white"><RotateCcw size={13} /> Anticlockwise</PopButton>
                    <PopButton size="sm" color="stone" type="button" onClick={() => sendDemoCommand("Stop")} className="text-[11px] text-white">Stop</PopButton>
                    <PopButton size="sm" color="zinc" type="button" disabled={selectedRobot.status !== "Online" || selectedRobot.health === "Critical"} onClick={() => sendDemoCommand("360-degree rotation (demo)")} className="text-[11px] text-white">360° demo</PopButton>
                    <PopButton size="sm" color="red" type="button" onClick={() => sendDemoCommand("Emergency Stop")} className="gap-1.5 text-[11px] text-white"><ShieldAlert size={13} /> Emergency stop (demo)</PopButton>
                  </div>
                  <div role="status" style={{ color: muted, fontSize: "9px" }}>{controlMessage || `Last action: ${lastControlAction}`}</div>
              </div>}
              <section aria-label="Recent simulated commands" style={{ display: "grid", gap: "6px", paddingTop: "9px", borderTop: `1px solid ${border}` }}>
                <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "8px" }}>
                  <strong style={{ color: foreground, fontSize: "10px" }}>Recent simulated commands</strong>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <select aria-label="Filter simulated commands by day" value={controlHistoryPeriod} onChange={(event) => setControlHistoryPeriod(event.target.value as "Today" | "Yesterday" | "Custom")} style={{ ...inputStyle(border), minHeight: "26px", padding: "3px 6px", fontSize: "8px" }}>
                      {["Today", "Yesterday", "Custom"].map((period) => <option key={period}>{period}</option>)}
                    </select>
                    {controlHistoryPeriod === "Custom" && <input type="date" aria-label="Choose command history date" value={controlHistoryCustomDate} onChange={(event) => setControlHistoryCustomDate(event.target.value)} style={{ ...inputStyle(border), minHeight: "26px", padding: "3px 6px", fontSize: "8px" }} />}
                    <span style={{ color: muted, fontSize: "8px" }}>{visibleControlHistory.length} actions</span>
                  </div>
                </div>
                {visibleControlHistory.length > 0 ? (
                  <div style={{ display: "grid", gap: "4px" }}>
                    {visibleControlHistory.slice(0, 5).map((command) => (
                      <article key={command.id} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto auto", alignItems: "center", gap: "10px", padding: "6px 9px", border: `1px solid ${border}`, borderRadius: "7px", background: cardSurface }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ overflow: "hidden", color: foreground, fontSize: "9px", fontWeight: 700, textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{command.action}</div>
                          <div style={{ marginTop: "2px", color: muted, fontSize: "8px" }}>{command.robotId}</div>
                        </div>
                        <span style={{ padding: "3px 7px", borderRadius: "999px", color: command.status === "Stopped" ? "#9c3b32" : "#28704b", background: command.status === "Stopped" ? "rgba(181,71,60,0.12)" : "rgba(40,112,75,0.12)", fontSize: "8px", fontWeight: 800 }}>{command.status}</span>
                        <time dateTime={command.createdAt} style={{ color: muted, fontSize: "8px", whiteSpace: "nowrap" }}>{new Date(command.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>
                      </article>
                    ))}
                  </div>
                ) : <div style={{ padding: "8px 9px", border: `1px solid ${border}`, borderRadius: "7px", color: muted, background: cardSurface, fontSize: "9px" }}>No simulated commands for {controlHistoryPeriod === "Custom" ? controlHistoryCustomDate || "the selected date" : controlHistoryPeriod.toLowerCase()}.</div>}
              </section>
            </>}
          </section>
        ) : activeSection === "Menu" ? (
          <MenuManagement
            key={defaultMenu.id}
            defaultMenu={defaultMenu}
            templates={menuTemplates}
            onActiveMenuChange={onActiveMenuChange}
            onDirtyChange={setMenuHasUnsavedChanges}
            initialOption={menuInitialOption}
            templateId={activeTemplateKey}
            isDark={isDark}
            foreground={foreground}
            muted={muted}
            border={border}
            surface={cardSurface}
          />
        ) : activeSection === "Settings" ? (
          <section style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px", paddingTop: "12px", maxHeight: "100%", overflowY: "auto", alignContent: "start" }}>
            <article style={{ ...panelStyle(border, cardSurface), display: "grid", gap: "8px" }}>
              <strong style={{ fontSize: "10px" }}>Restaurant profile</strong>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "2px 0" }}>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "8px",
                    overflow: "hidden",
                    border: `1px solid ${border}`,
                    background: restaurantLogoUrl ? "#ffffff" : (isDark ? "#d5e8df" : "#28704b"),
                    display: "grid",
                    placeItems: "center",
                    flexShrink: 0,
                  }}
                >
                  {restaurantLogoUrl ? (
                    <img src={restaurantLogoUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                  ) : (
                    <ChefHat size={18} color={isDark ? "#10232a" : "#ffffff"} />
                  )}
                </div>
                <div style={{ display: "flex", gap: "6px" }}>
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    style={secondaryButtonStyle(foreground, border, cardSurface)}
                  >
                    {restaurantLogoUrl ? "Change logo" : "Upload logo"}
                  </button>
                  {restaurantLogoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setRestaurantLogoUrl(null);
                        try {
                          localStorage.removeItem("restaurantLogoUrl");
                        } catch (err) {
                          console.error("Could not remove logo from localStorage", err);
                        }
                        showDashboardSuccess("Logo removed", "Restaurant logo reset to default.");
                      }}
                      style={textButtonStyle("#b5473c")}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
              <label style={{ display: "grid", gap: "4px", color: muted, fontSize: "9px" }}>Restaurant name<input value={profileName} onChange={(event) => setProfileName(event.target.value)} style={inputStyle(border)} /></label>
              <label style={{ display: "grid", gap: "4px", color: muted, fontSize: "9px" }}>Tagline<input value={profileTagline} onChange={(event) => setProfileTagline(event.target.value)} style={inputStyle(border)} /></label>
              <label style={{ display: "grid", gap: "4px", color: muted, fontSize: "9px" }}>About / description<textarea value={profileDescription} onChange={(event) => setProfileDescription(event.target.value)} rows={3} style={{ ...inputStyle(border), resize: "vertical" }} /></label>
              <label style={{ display: "grid", gap: "4px", color: muted, fontSize: "9px" }}>Restaurant highlight<input value={profileHighlight} onChange={(event) => setProfileHighlight(event.target.value)} style={inputStyle(border)} /></label>
              <div style={{ display: "flex", gap: "6px" }}>
                <PopButton color="emerald" size="sm" type="button" onClick={() => {
                  if (!profileName.trim()) return setSettingsMessage("Restaurant name is required.");
                  onConfigChange({ restaurantName: profileName.trim(), tagline: profileTagline.trim(), description: profileDescription.trim(), highlight: profileHighlight.trim() });
                  setSettingsMessage("");
                  showDashboardSuccess("Profile saved!", "Your restaurant profile was updated.");
                }} className="text-[11px]">Save Changes</PopButton>
                <PopButton color="zinc" size="sm" type="button" onClick={() => { if (window.confirm("Discard unsaved restaurant profile changes?")) { setProfileName(config.restaurantName); setProfileTagline(config.tagline); setProfileDescription(config.description); setProfileHighlight(config.highlight ?? ""); setSettingsMessage(""); } }} className="text-[11px]">Cancel</PopButton>
              </div>
            </article>
            <article style={{ ...panelStyle(border, cardSurface), display: "grid", gap: "8px" }}>
              <strong style={{ fontSize: "10px" }}>Restaurant media</strong>
              <span style={{ color: muted, fontSize: "8px" }}>Media is stored separately from menu items in this browser. Supported: images and video files including MP4, MOV, and WebM. Storage limits apply.</span>
              {([
                ["photos", "Restaurant photos", "image/*"],
                ["videos", "Promotional videos", "video/mp4,video/quicktime,video/*"],
                ["ads", "Advertisements / creatives", "image/*,video/*"],
              ] as const).map(([group, label, accept]) => (
                <div key={group} style={{ display: "grid", gap: "5px", paddingTop: "4px", borderTop: `1px solid ${border}` }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: foreground, fontSize: "9px", fontWeight: 700 }}>
                    {label}
                    <label style={{ ...secondaryButtonStyle(foreground, border, cardSurface), cursor: "pointer" }}>
                      <Upload size={11} /> Add
                      <input type="file" accept={accept} aria-label={`Upload ${label}`} style={{ display: "none" }} onChange={(event) => { const file = event.target.files?.[0]; if (file) handleRestaurantMediaUpload(group, file); event.currentTarget.value = ""; }} />
                    </label>
                  </div>
                  {restaurantMediaDraft[group].map((asset, index) => (
                    <div key={`${asset.name}-${index}`} style={{ display: "grid", gridTemplateColumns: "46px minmax(0, 1fr) auto auto", alignItems: "center", gap: "6px", padding: "4px", border: `1px solid ${border}`, borderRadius: "6px" }}>
                      {asset.type.startsWith("image/") ? <img src={asset.dataUrl} alt={asset.name} style={{ width: "44px", height: "32px", borderRadius: "4px", objectFit: "cover" }} /> : asset.type.startsWith("video/") ? <video src={asset.dataUrl} controls style={{ width: "44px", height: "32px", objectFit: "cover" }} /> : <span aria-label="Media preview unavailable" style={{ color: muted, fontSize: "8px" }}>File</span>}
                      <span title={asset.name} style={{ overflow: "hidden", color: foreground, fontSize: "8px", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{asset.name}</span>
                      <label style={{ ...textButtonStyle("#10b981"), cursor: "pointer" }}>Replace<input type="file" accept={accept} aria-label={`Replace ${asset.name}`} style={{ display: "none" }} onChange={(event) => { const file = event.target.files?.[0]; if (file) handleRestaurantMediaUpload(group, file, index); event.currentTarget.value = ""; }} /></label>
                      <button type="button" onClick={() => removeRestaurantMedia(group, index)} aria-label={`Remove ${asset.name}`} style={textButtonStyle("#ef7770")}><X size={11} /></button>
                    </div>
                  ))}
                </div>
              ))}
              {mediaMessage && <span role="status" style={{ color: mediaMessage.startsWith("Could not") ? "#ef7770" : muted, fontSize: "8px" }}>{mediaMessage}</span>}
              <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end", marginTop: "4px" }}>
                <PopButton color="zinc" size="sm" type="button" onClick={() => { setRestaurantMediaDraft(restaurantMedia); setMediaMessage(""); }} className="text-[11px]">Cancel</PopButton>
                <PopButton color="emerald" size="sm" type="button" onClick={saveRestaurantMedia} className="text-[11px]">Save media changes</PopButton>
              </div>
            </article>
            <article style={{ ...panelStyle(border, cardSurface), display: "grid", gap: "7px" }}>
              <strong style={{ fontSize: "10px" }}>Menu and template preferences</strong>
              <span style={{ color: muted, fontSize: "8px" }}>Open the related task in Menu management.</span>
              {([
                ["edit", "Manage menu items"],
                ["change-template", "Change active template"],
                ["new-menu", "Create a new menu"],
              ] as const).map(([option, label]) => (
                <PopButton key={option} color="zinc" size="sm" type="button" onClick={() => { if (selectSection("Menu")) setMenuInitialOption(option); }} className="w-full justify-start text-[11px] text-left">{label}</PopButton>
              ))}
            </article>
            <article style={{ ...panelStyle(border, cardSurface), display: "grid", gap: "7px" }}>
              <strong style={{ fontSize: "10px" }}>Account and subscription</strong>
              <span style={{ color: muted, fontSize: "9px" }}>This browser demo has no subscription or billing fields configured. It does not connect to a payment service.</span>
              <span style={{ color: muted, fontSize: "9px" }}>Restaurant details and media are saved in this browser only, not synced to a server.</span>
            </article>
            <article style={{ ...panelStyle(border, cardSurface), display: "grid", gap: "7px", gridColumn: "1 / -1" }}>
              <strong style={{ fontSize: "10px" }}>Other management</strong>
              <span style={{ color: muted, fontSize: "9px" }}>Robots, orders, tables and alerts are browser-local demonstration records; no hardware, staff login service or notification channel is connected.</span>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                <PopButton color="zinc" size="sm" type="button" onClick={() => selectSection("Robots")} className="text-[11px]">Manage robots</PopButton>
                <PopButton color="zinc" size="sm" type="button" onClick={() => selectSection("Tables")} className="text-[11px]">Manage tables</PopButton>
                <PopButton color="red" size="sm" type="button" onClick={() => {
                  if (!window.confirm("Reset all browser-local demo orders, robots, tables, and alerts?")) return;
                  localStorage.removeItem("roboworkz.dashboard.demo.v1");
                  window.location.reload();
                }} className="text-[11px]">Reset demo data</PopButton>
              </div>
            </article>
          </section>
        ) : activeSection === "Analytics" ? (
          <AnalyticsDashboard
            data={data}
            foreground={foreground}
            muted={muted}
            border={border}
            cardSurface={cardSurface}
            tileSurface={overviewTileSurface}
            surface={surface}
            isDark={isDark}
            onNavigateOrders={() => setActiveSection("Orders")}
            showDashboardSuccess={showDashboardSuccess}
          />
        ) : activeSection === "Alerts" ? (
          <AlertsSituationCenter
            data={data}
            foreground={foreground}
            muted={muted}
            border={border}
            cardSurface={overviewTileSurface}
            isDark={isDark}
          />
        ) : (
          <>
            {/* 1. Header Row */}
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", margin: "4px 0 8px" }}>
              <div>
                <div style={{ fontSize: "13px", fontWeight: 800, color: foreground, letterSpacing: "-0.01em" }}>
                  Overview
                </div>
                <div style={{ marginTop: "2px", color: muted, fontSize: "8.5px" }}>
                  Taste.Food.Spicy • demo data
                </div>
              </div>
              <span style={{ color: muted, fontSize: "9px", fontWeight: 700 }}>
                {formatMoney(todaySales)} billed today
              </span>
            </div>

            {/* 2. Three Summary Cards */}
            <section aria-label="Overview metrics" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "8px", flexShrink: 0 }}>
              <MetricCard
                title="Active orders"
                value={String(activeOrders.length)}
                detail={`${data.orders.filter((order) => order.status === "Ready").length} ready`}
                icon={<Clock3 size={14} />}
                surface={overviewTileSurface}
                border={overviewTileBorder}
                muted={overviewTileMuted}
                foreground={overviewTileForeground}
                accentColor="#3b82f6"
                selected={overviewSelection === "active-orders"}
                onClick={() => setOverviewSelection("active-orders")}
              />
              <MetricCard
                title="Robots online"
                value={`${onlineRobots.length}/${data.robots.length}`}
                detail={`${availableRobots.length} available · ${warningRobots.length} warning`}
                icon={<img src={botIcon} alt="" style={{ width: "14px", height: "14px", objectFit: "contain", filter: isDark ? "brightness(0) invert(1)" : "none" }} />}
                surface={overviewTileSurface}
                border={overviewTileBorder}
                muted={overviewTileMuted}
                foreground={overviewTileForeground}
                accentColor="#8b5cf6"
                selected={overviewSelection === "robots"}
                onClick={() => setOverviewSelection("robots")}
              />
              <MetricCard
                title="Open alerts"
                value={String(openAlerts.length)}
                detail="View current problems"
                icon={<Bell size={14} />}
                surface={overviewTileSurface}
                border={overviewTileBorder}
                muted={overviewTileMuted}
                foreground={overviewTileForeground}
                accentColor="#ef4444"
                selected={overviewSelection === "alerts"}
                onClick={() => setOverviewSelection("alerts")}
              />
            </section>

            {overviewSelection && <div style={{ display: "grid", gridTemplateColumns: overviewSelection === "active-orders" ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)", alignItems: "start", columnGap: "14px", rowGap: "10px", marginTop: "12px" }}>
            <div style={{ display: "contents" }}>
            {/* 3. Robot Status */}
            {overviewSelection === "robots" && <section aria-label="Robot status" style={{ minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "5px" }}>
                <img src={botIcon} alt="" aria-hidden="true" style={{ width: "12px", height: "12px", objectFit: "contain", filter: isDark ? "brightness(0) invert(1)" : "none" }} />
                <h2 style={{ margin: 0, fontSize: "10px", fontWeight: 800, color: foreground }}>Robot Status</h2>
                <button
                  type="button"
                  onClick={() => setActiveSection("Robots")}
                  style={{
                    marginLeft: "auto",
                    background: "transparent",
                    border: 0,
                    color: "#10b981",
                    fontSize: "8px",
                    fontWeight: 800,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  {data.robots.length} registered · Manage →
                </button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "9px" }}>
                {data.robots.slice(0, 4).map((robot) => (
                  <article
                    key={robot.name}
                    style={{
                      minHeight: "78px",
                      padding: "10px",
                      border: `1px solid ${overviewTileBorder}`,
                      borderRadius: "10px",
                      background: overviewTileSurface,
                      backdropFilter: "blur(14px)",
                      WebkitBackdropFilter: "blur(14px)",
                      boxShadow: "var(--dashboard-glass-shadow)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "6px" }}>
                      <span style={{ fontSize: "11px", fontWeight: 800, color: overviewTileForeground }}>{robot.name}</span>
                      <span
                        style={{
                          color: robot.status === "Online" ? "#10b981" : "#f59e0b",
                          fontSize: "8px",
                          fontWeight: 800,
                          padding: "2px 6px",
                          borderRadius: "999px",
                          background: robot.status === "Online" ? "rgba(16,185,129,0.12)" : "rgba(245,158,11,0.12)",
                          border: `1px solid ${robot.status === "Online" ? "rgba(16,185,129,0.25)" : "rgba(245,158,11,0.25)"}`,
                        }}
                      >
                        {robot.status}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "5px", marginTop: "7px", color: overviewTileMuted, fontSize: "9px", lineHeight: 1.35 }}>
                      <MapPin size={11} color="#10b981" style={{ flexShrink: 0, marginTop: "1px" }} /> {robot.task}
                    </div>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "5px", marginTop: "4px", color: overviewTileMuted, fontSize: "9px", lineHeight: 1.35 }}>
                      <Battery size={11} color="#10b981" style={{ flexShrink: 0, marginTop: "1px" }} /> Battery {robot.battery}% · {robot.location}
                    </div>
                  </article>
                ))}
              </div>
            </section>}

            {/* 4. Recent alerts */}
            {overviewSelection === "alerts" && <section
              aria-label="Recent alerts"
              style={{
                padding: "10px",
                border: `1px solid ${overviewTileBorder}`,
                borderRadius: "10px",
                background: overviewTileSurface,
                backdropFilter: "blur(14px)",
                WebkitBackdropFilter: "blur(14px)",
                boxShadow: "var(--dashboard-glass-shadow)",
                display: "grid",
                gap: "7px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <Bell size={13} color="#f59e0b" />
                <h2 style={{ margin: 0, color: foreground, fontSize: "11px", fontWeight: 800 }}>
                  Recent alerts
                </h2>
              </div>
              {recentAlerts.length > 0 ? (
                <div style={{ display: "grid", gap: "0" }}>
                  {recentAlerts.map((alert) => (
                    <button
                      key={alert.id}
                      type="button"
                      aria-label={`View alert: ${alert.title}`}
                      onClick={() => setActiveSection("Alerts")}
                      style={{
                        width: "100%",
                        padding: "7px 2px",
                        border: 0,
                        borderBottom: `1px solid ${overviewTileBorder}`,
                        background: "transparent",
                        color: foreground,
                        font: "inherit",
                        fontSize: "9px",
                        fontWeight: 700,
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      {alert.title}
                    </button>
                  ))}
                </div>
              ) : (
                <div style={{ padding: "12px 8px", border: `1px dashed ${border}`, borderRadius: "7px", color: muted, fontSize: "9px", textAlign: "center" }}>
                  No alerts recorded yet.
                </div>
              )}
            </section>}
            </div>

            {/* 5. Order status analytics */}
            {overviewSelection === "active-orders" && <aside aria-label="Order status analytics" style={{ display: "grid", alignContent: "stretch", minWidth: 0 }}>
              <section
                style={{
                  boxSizing: "border-box",
                  height: "100%",
                  padding: "11px",
                  border: `1px solid ${overviewTileBorder}`,
                  borderRadius: "10px",
                  background: overviewTileSurface,
                  backdropFilter: "blur(14px)",
                  WebkitBackdropFilter: "blur(14px)",
                  boxShadow: "var(--dashboard-glass-shadow)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "7px", marginBottom: "12px" }}>
                  <PieChart size={15} color="#3b82f6" />
                  <h2 style={{ margin: 0, color: foreground, fontSize: "12px", fontWeight: 800 }}>Order status</h2>
                  <span style={{ marginLeft: "auto", color: muted, fontSize: "8px" }}>{overviewChartPeriodLabel}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "16px", minHeight: 0 }}>
                  <div style={{ position: "relative", width: "126px", height: "126px", flexShrink: 0 }}>
                    <svg viewBox="0 0 36 36" role="img" aria-label={`Order status donut chart showing ${overviewOrderCount} orders`} style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                      {overviewOrderCount > 0 && (() => {
                        let accumulatedPercent = 0;
                        return overviewOrderStatusCounts.map(({ status, count }) => {
                          if (count === 0) return null;
                          const segmentPercent = (count / overviewOrderCount) * 100;
                          const offset = 100 - accumulatedPercent;
                          accumulatedPercent += segmentPercent;
                          return (
                            <circle
                              key={status}
                              cx="18"
                              cy="18"
                              r="14"
                              fill="none"
                              stroke={ORDER_STATUS_COLORS[status]}
                              strokeWidth="5"
                              strokeDasharray={`${segmentPercent} ${100 - segmentPercent}`}
                              strokeDashoffset={offset}
                            />
                          );
                        });
                      })()}
                    </svg>
                    <div style={{ position: "absolute", inset: 0, display: "grid", alignContent: "center", justifyItems: "center", lineHeight: 1 }}>
                      <strong style={{ color: foreground, fontSize: "22px" }}>{overviewOrderCount}</strong>
                      <span style={{ marginTop: "4px", color: muted, fontSize: "8px", textTransform: "uppercase" }}>Orders</span>
                    </div>
                  </div>
                  <div style={{ display: "grid", gap: "9px", minWidth: 0, flex: 1 }}>
                    {overviewOrderStatusCounts.map(({ status, count }) => (
                      <div key={status} style={{ display: "flex", alignItems: "center", gap: "6px", minWidth: 0, fontSize: "9px" }}>
                        <span aria-hidden="true" style={{ width: "7px", height: "7px", flexShrink: 0, borderRadius: "50%", background: ORDER_STATUS_COLORS[status] }} />
                        <span style={{ overflow: "hidden", color: muted, textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{status}</span>
                        <strong style={{ marginLeft: "auto", color: foreground }}>{count}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

            </aside>}
            </div>}

            {/* 5. Live Orders Table Card */}
            {overviewSelection === "active-orders" && <section
              aria-label="Live orders"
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
                <h2 style={{ margin: 0, fontSize: "12px", fontWeight: 800, color: foreground }}>Active orders</h2>
                <button
                  type="button"
                  onClick={() => setActiveSection("Orders")}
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
                  View all orders →
                </button>
              </div>
              <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: "620px", borderCollapse: "collapse", textAlign: "left", fontSize: "10px" }}>
                <thead>
                  <tr style={{ color: muted }}>
                    {["Order", "Table", "Items", "Bill", "Status", "Assigned to", ""].map((label) => (
                      <th key={label} style={{ padding: "7px 8px", borderBottom: `1px solid ${overviewTileBorder}`, fontWeight: 700, fontSize: "9px", textTransform: "uppercase" }}>
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {overviewDisplayOrders.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5).map((order) => {
                    const assignedRobot = data.robots.find((robot) => robot.id === order.robotId);
                    return (
                      <tr key={order.id}>
                        <td style={tableCellStyle(overviewTileBorder, foreground)}>#{order.id}</td>
                        <td style={tableCellStyle(overviewTileBorder, foreground)}>{order.tableId}</td>
                        <td style={tableCellStyle(overviewTileBorder, foreground)}>{order.items.reduce((sum, item) => sum + item.quantity, 0)} items</td>
                        <td style={tableCellStyle(overviewTileBorder, foreground)}>{formatMoney(orderTotal(order))}</td>
                        <td style={tableCellStyle(overviewTileBorder, foreground)}>
                          <span style={orderStatusBadgeStyle(order.status)}>
                            {order.status}
                          </span>
                        </td>
                        <td style={tableCellStyle(overviewTileBorder, foreground)}>
                          {assignedRobot ? (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                              <Bot size={10} color="#10b981" /> {assignedRobot.name}
                            </span>
                          ) : (
                            <span style={{ color: muted }}>Unassigned</span>
                          )}
                        </td>
                        <td style={tableCellStyle(overviewTileBorder, foreground)}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedOrderId(order.id);
                              setOrderMessage("");
                              setActiveSection("Orders");
                            }}
                            style={{
                              background: "transparent",
                              border: `1px solid ${overviewTileBorder}`,
                              borderRadius: "4px",
                              padding: "2px 6px",
                              color: foreground,
                              fontSize: "9px",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {overviewDisplayOrders.length === 0 && <tr><td colSpan={7} style={{ ...tableCellStyle(overviewTileBorder, muted), textAlign: "center" }}>No orders in this section.</td></tr>}
                </tbody>
              </table>
              </div>
            </section>}

          </>
        )}
        </div>
      </main>
      {dashboardSuccess && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="dashboard-success-title"
          style={{
            position: "absolute",
            zIndex: 5,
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

function formatDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createDemoCommand(robotId: string, action: string): ControlCommand {
  const now = Date.now();
  return {
    id: `CMD-${now}`,
    robotId,
    action,
    status: action === "Stop" || action === "Emergency Stop" ? "Stopped" : "Completed",
    createdAt: new Date(now).toISOString(),
  };
}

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
  selected,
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
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      style={{
        padding: "9px 12px",
        borderRadius: "10px",
        background: surface,
        border: `1px solid ${selected ? accentColor : border}`,
        borderLeft: `3.5px solid ${accentColor}`,
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        boxShadow: selected
          ? `0 4px 18px ${accentColor}33, inset 0 1px 0 rgba(255, 255, 255, 0.15)`
          : "0 4px 16px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.10)",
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
      <div>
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

function footerButtonStyle(foreground: string, muted: string): React.CSSProperties {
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

function inputStyle(border: string): React.CSSProperties {
  return {
    minHeight: "30px",
    minWidth: 0,
    padding: "5px 8px",
    border: `1px solid ${border}`,
    borderRadius: "7px",
    color: "var(--dashboard-input-text)",
    background: "var(--dashboard-input-surface)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    font: "inherit",
    fontSize: "9px",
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

function primaryButtonStyle(): React.CSSProperties {
  return {
    minHeight: "32px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "5px",
    padding: "0 12px",
    borderTop: "2px solid #34d399",
    borderLeft: "2px solid #34d399",
    borderRight: "2px solid #34d399",
    borderBottom: "4px solid #166534",
    borderRadius: "10px",
    color: "#fff",
    background: "#059669",
    font: "inherit",
    fontSize: "9px",
    fontWeight: 800,
    cursor: "pointer",
    transition: "all 0.12s ease",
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

function textButtonStyle(color: string): React.CSSProperties {
  return {
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
    padding: "3px 5px",
    border: 0,
    borderRadius: "5px",
    color,
    background: "transparent",
    font: "inherit",
    fontSize: "8px",
    fontWeight: 700,
    cursor: "pointer",
  };
}

function iconButtonStyle(color: string, border: string): React.CSSProperties {
  return {
    width: "24px",
    height: "24px",
    display: "grid",
    placeItems: "center",
    border: `1px solid ${border}`,
    borderRadius: "6px",
    color,
    background: "transparent",
    cursor: "pointer",
  };
}

function EmptyState({ text, muted }: { text: string; muted: string }): React.ReactElement {
  return <div style={{ padding: "16px", color: muted, textAlign: "center", fontSize: "9px" }}>{text}</div>;
}
