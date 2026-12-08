import React, { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Bot,
  Search,
  Plus,
  X,
  MoreVertical,
  MapPin,
  Clock,
  Battery,
  BatteryCharging,
  Wifi,
  WifiOff,
  AlertTriangle,
  ChevronRight,
  Activity,
  Settings,
  Trash2,
  Edit3,
  Eye,
  Gamepad2,
  History,
  Wrench,
  Shield,
  Navigation,
  Radio,
  CheckCircle2,
  AlertCircle,
  Cpu,
  Layers,
} from "lucide-react";
import robotImage from "../../../icons/robot.png";
import { orderStatusBadgeStyle } from "@/lib/order-status-style";
import type {
  DashboardData,
  DashboardRobot,
  DashboardOrder,
  RobotStatus,
} from "@/lib/dashboard-data";

export interface RobotsPageProps {
  data: DashboardData;
  setData: React.Dispatch<React.SetStateAction<DashboardData>>;
  foreground: string;
  muted: string;
  border: string;
  surface: string;
  cardSurface: string;
  isDark: boolean;
  onNavigateControl: (robotId: string) => void;
  showDashboardSuccess: (title: string, message: string) => void;
}

type FilterOption = "All" | "Online" | "Offline" | "Charging" | "Warning" | "Maintenance";

export const RobotsPage: React.FC<RobotsPageProps> = ({
  data,
  setData,
  foreground,
  muted,
  border,
  surface,
  cardSurface,
  isDark,
  onNavigateControl,
  showDashboardSuccess,
}) => {
  // State
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<FilterOption>("All");
  const [selectedRobotId, setSelectedRobotId] = useState<string | null>(null);
  const [openMenuRobotId, setOpenMenuRobotId] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingRobot, setEditingRobot] = useState<DashboardRobot | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Add robot form state
  const [newRobotId, setNewRobotId] = useState("");
  const [newRobotName, setNewRobotName] = useState("");
  const [newRobotModel, setNewRobotModel] = useState("ServeBot A1");
  const [newRobotStatus, setNewRobotStatus] = useState<RobotStatus>("Online");
  const [newRobotLocation, setNewRobotLocation] = useState("Service area");
  const [newRobotNotes, setNewRobotNotes] = useState("");

  // Edit robot form state
  const [editName, setEditName] = useState("");
  const [editModel, setEditModel] = useState("");
  const [editStatus, setEditStatus] = useState<RobotStatus>("Online");
  const [editLocation, setEditLocation] = useState("");
  const [editHealth, setEditHealth] = useState<"Healthy" | "Warning" | "Critical">("Healthy");
  const [editBattery, setEditBattery] = useState<number>(100);

  // Selected robot entity
  const selectedRobot = useMemo(
    () => data.robots.find((r) => r.id === selectedRobotId) || null,
    [data.robots, selectedRobotId]
  );

  // Summary counts
  const summary = useMemo(() => {
    const total = data.robots.length;
    const online = data.robots.filter((r) => r.status === "Online").length;
    const charging = data.robots.filter((r) => r.status === "Charging").length;
    const attention = data.robots.filter(
      (r) => r.health !== "Healthy" || r.battery < 25 || r.status === "Offline"
    ).length;
    return { total, online, charging, attention };
  }, [data.robots]);

  // Filtered robots
  const filteredRobots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.robots.filter((robot) => {
      const matchesSearch =
        !q ||
        robot.id.toLowerCase().includes(q) ||
        robot.name.toLowerCase().includes(q) ||
        robot.model.toLowerCase().includes(q) ||
        robot.location.toLowerCase().includes(q) ||
        robot.task.toLowerCase().includes(q);

      let matchesFilter = true;
      if (activeFilter === "Online") matchesFilter = robot.status === "Online";
      else if (activeFilter === "Offline") matchesFilter = robot.status === "Offline";
      else if (activeFilter === "Charging") matchesFilter = robot.status === "Charging";
      else if (activeFilter === "Warning")
        matchesFilter = robot.health !== "Healthy" || robot.battery < 25;
      else if (activeFilter === "Maintenance")
        matchesFilter =
          robot.health === "Critical" ||
          robot.task.toLowerCase().includes("maint") ||
          (robot.status === "Offline" && robot.health !== "Healthy");

      return matchesSearch && matchesFilter;
    });
  }, [data.robots, searchQuery, activeFilter]);

  // Action handlers
  const handleOpenAdd = () => {
    setNewRobotId("");
    setNewRobotName("");
    setNewRobotModel("ServeBot A1");
    setNewRobotStatus("Online");
    setNewRobotLocation("Service area");
    setNewRobotNotes("");
    setErrorMessage(null);
    setIsAddModalOpen(true);
  };

  const handleCreateRobot = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = newRobotId.trim().toUpperCase();
    const cleanName = newRobotName.trim();

    if (!cleanId || !cleanName) {
      setErrorMessage("Robot ID and Name are required.");
      return;
    }

    if (data.robots.some((r) => r.id.toUpperCase() === cleanId)) {
      setErrorMessage(`Robot ID "${cleanId}" already exists. Please use a unique ID.`);
      return;
    }

    const newRobot: DashboardRobot = {
      id: cleanId,
      name: cleanName,
      model: newRobotModel.trim() || "ServeBot A1",
      status: newRobotStatus,
      battery: newRobotStatus === "Charging" ? 45 : 100,
      health: "Healthy",
      task: newRobotStatus === "Online" ? "Available" : "Inactive",
      location: newRobotLocation.trim() || "Service area",
      charging: newRobotStatus === "Charging",
    };

    setData((prev) => ({
      ...prev,
      robots: [...prev.robots, newRobot],
    }));

    setIsAddModalOpen(false);
    showDashboardSuccess("Robot Added", `Successfully registered ${newRobot.name} (${newRobot.id}).`);
  };

  const handleOpenEdit = (robot: DashboardRobot) => {
    setEditingRobot(robot);
    setEditName(robot.name);
    setEditModel(robot.model);
    setEditStatus(robot.status);
    setEditLocation(robot.location);
    setEditHealth(robot.health);
    setEditBattery(robot.battery);
    setErrorMessage(null);
    setOpenMenuRobotId(null);
  };

  const handleUpdateRobot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRobot) return;

    const cleanName = editName.trim();
    if (!cleanName) {
      setErrorMessage("Robot Name is required.");
      return;
    }

    setData((prev) => ({
      ...prev,
      robots: prev.robots.map((r) =>
        r.id === editingRobot.id
          ? {
              ...r,
              name: cleanName,
              model: editModel.trim() || r.model,
              status: editStatus,
              location: editLocation.trim() || r.location,
              health: editHealth,
              battery: Number(editBattery),
              charging: editStatus === "Charging",
            }
          : r
      ),
    }));

    showDashboardSuccess("Robot Updated", `Updated details for ${cleanName} (${editingRobot.id}).`);
    setEditingRobot(null);
  };

  const handleToggleOnlineStatus = (robot: DashboardRobot) => {
    const nextStatus: RobotStatus = robot.status === "Offline" ? "Online" : "Offline";
    setData((prev) => ({
      ...prev,
      robots: prev.robots.map((r) =>
        r.id === robot.id
          ? {
              ...r,
              status: nextStatus,
              charging: false,
              task: nextStatus === "Online" ? "Available" : "Standby",
            }
          : r
      ),
    }));
    setOpenMenuRobotId(null);
    showDashboardSuccess(
      "Status Changed",
      `${robot.name} marked as ${nextStatus.toLowerCase()}.`
    );
  };

  const handleRemoveRobot = (robot: DashboardRobot) => {
    setOpenMenuRobotId(null);
    // Check if robot has active orders
    const activeOrders = data.orders.filter(
      (order) =>
        order.robotId === robot.id &&
        order.status !== "Completed" &&
        order.status !== "Cancelled"
    );

    if (activeOrders.length > 0) {
      alert(
        `Cannot remove ${robot.name} (${robot.id}) because it has ${activeOrders.length} active order(s) in progress.`
      );
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to remove ${robot.name} (${robot.id}) from the fleet?`
    );
    if (!confirmed) return;

    setData((prev) => ({
      ...prev,
      robots: prev.robots.filter((r) => r.id !== robot.id),
    }));

    if (selectedRobotId === robot.id) {
      setSelectedRobotId(null);
    }

    showDashboardSuccess(
      "Robot Removed",
      `${robot.name} (${robot.id}) has been removed from the fleet.`
    );
  };

  // Helper styles
  const glassCardStyle: React.CSSProperties = {
    background: cardSurface,
    border: `1px solid ${border}`,
    borderRadius: "12px",
    backdropFilter: "blur(14px)",
    WebkitBackdropFilter: "blur(14px)",
    boxShadow: "var(--dashboard-glass-shadow)",
    position: "relative",
  };
  const robotTileSurface = cardSurface;
  const robotTileBorder = isDark ? "rgba(255,255,255,0.14)" : border;

  const primaryBtnStyle: React.CSSProperties = {
    background: "#28704b",
    color: "#fff",
    border: 0,
    borderRadius: "7px",
    padding: "0 10px",
    minHeight: "30px",
    font: "inherit",
    fontSize: "9px",
    fontWeight: 800,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "5px",
    transition: "background 0.15s ease",
  };

  const secondaryBtnStyle: React.CSSProperties = {
    background: cardSurface,
    color: foreground,
    border: `1px solid ${border}`,
    borderRadius: "7px",
    padding: "0 8px",
    minHeight: "28px",
    font: "inherit",
    fontSize: "8.5px",
    fontWeight: 700,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "5px",
    transition: "background 0.15s ease, border-color 0.15s ease",
  };

  const inputStyle: React.CSSProperties = {
    minHeight: "30px",
    padding: "5px 9px",
    border: `1px solid ${border}`,
    borderRadius: "7px",
    color: "var(--dashboard-input-text)",
    background: "var(--dashboard-input-surface)",
    font: "inherit",
    fontSize: "9px",
    minWidth: 0,
    outline: "none",
    boxSizing: "border-box",
  };

  const getStatusColor = (status: RobotStatus) => {
    switch (status) {
      case "Online":
        return "#10b981";
      case "Charging":
        return "#3b82f6";
      case "Offline":
      default:
        return "#ef4444";
    }
  };

  const getHealthBadge = (health: "Healthy" | "Warning" | "Critical") => {
    let color = "#10b981";
    let bg = "rgba(16, 185, 129, 0.15)";
    if (health === "Warning") {
      color = "#f59e0b";
      bg = "rgba(245, 158, 11, 0.15)";
    } else if (health === "Critical") {
      color = "#ef4444";
      bg = "rgba(239, 68, 68, 0.15)";
    }
    return {
      color,
      background: bg,
      border: `1px solid ${color}40`,
      borderRadius: "10px",
      padding: "2px 6px",
      fontSize: "8px",
      fontWeight: 800,
      display: "inline-flex",
      alignItems: "center",
      gap: "3px",
      width: "fit-content",
    };
  };

  return (
    <section
      style={{
        display: "grid",
        gap: "12px",
        paddingTop: "10px",
        paddingBottom: "16px",
        position: "relative",
      }}
      onClick={() => {
        if (openMenuRobotId) setOpenMenuRobotId(null);
      }}
    >
      {/* 1. FLEET HEADER */}
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: "15px",
              fontWeight: 800,
              letterSpacing: "-0.2px",
              color: foreground,
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            Robot Fleet
          </h2>
          <p
            style={{
              margin: "2px 0 0",
              fontSize: "9px",
              color: muted,
              fontWeight: 500,
            }}
          >
            Monitor status, battery, tasks and health
          </p>
        </div>
      </header>

      {/* 2. FLEET SUMMARY CARDS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: "8px",
        }}
      >
        {/* Total Robots */}
        <div
          style={{
            ...glassCardStyle,
            background: robotTileSurface,
            borderColor: robotTileBorder,
            padding: "9px 12px",
            borderLeft: "3.5px solid #10b981",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <span style={{ fontSize: "8px", color: muted, textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.5px" }}>
              Total Robots
            </span>
            <div style={{ fontSize: "17px", fontWeight: 900, color: foreground, marginTop: "2px", lineHeight: 1 }}>
              {summary.total}
            </div>
            <span style={{ fontSize: "7.5px", color: "#10b981", marginTop: "4px", fontWeight: 600, display: "block" }}>
              Registered units
            </span>
          </div>
          <div
            style={{
              width: "28px",
              height: "28px",
              borderRadius: "8px",
              background: "rgba(16, 185, 129, 0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#10b981",
              flexShrink: 0,
            }}
          >
            <Bot size={15} />
          </div>
        </div>

        {/* Online Robots */}
        <div
          style={{
            ...glassCardStyle,
            background: robotTileSurface,
            borderColor: robotTileBorder,
            padding: "9px 12px",
            borderLeft: "3.5px solid #3b82f6",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <span style={{ fontSize: "8px", color: muted, textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.5px" }}>
              Online
            </span>
            <div style={{ fontSize: "17px", fontWeight: 900, color: foreground, marginTop: "2px", lineHeight: 1 }}>
              {summary.online}
            </div>
            <span style={{ fontSize: "7.5px", color: "#3b82f6", marginTop: "4px", fontWeight: 600, display: "block" }}>
              Active on floor
            </span>
          </div>
          <div
            style={{
              width: "28px",
              height: "28px",
              borderRadius: "8px",
              background: "rgba(59, 130, 246, 0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#3b82f6",
              flexShrink: 0,
            }}
          >
            <Wifi size={15} />
          </div>
        </div>

        {/* Charging Robots */}
        <div
          style={{
            ...glassCardStyle,
            background: robotTileSurface,
            borderColor: robotTileBorder,
            padding: "9px 12px",
            borderLeft: "3.5px solid #8b5cf6",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <span style={{ fontSize: "8px", color: muted, textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.5px" }}>
              Charging
            </span>
            <div style={{ fontSize: "17px", fontWeight: 900, color: foreground, marginTop: "2px", lineHeight: 1 }}>
              {summary.charging}
            </div>
            <span style={{ fontSize: "7.5px", color: "#8b5cf6", marginTop: "4px", fontWeight: 600, display: "block" }}>
              Docked at station
            </span>
          </div>
          <div
            style={{
              width: "28px",
              height: "28px",
              borderRadius: "8px",
              background: "rgba(139, 92, 246, 0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#8b5cf6",
              flexShrink: 0,
            }}
          >
            <BatteryCharging size={15} />
          </div>
        </div>

        {/* Attention Needed */}
        <div
          style={{
            ...glassCardStyle,
            background: robotTileSurface,
            borderColor: robotTileBorder,
            padding: "9px 12px",
            borderLeft: "3.5px solid #ef4444",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <span style={{ fontSize: "8px", color: muted, textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.5px" }}>
              Attention Needed
            </span>
            <div
              style={{
                fontSize: "17px",
                fontWeight: 900,
                color: foreground,
                marginTop: "2px",
                lineHeight: 1,
              }}
            >
              {summary.attention}
            </div>
            <span style={{ fontSize: "7.5px", color: "#ef4444", marginTop: "4px", fontWeight: 600, display: "block" }}>
              Low battery or warning
            </span>
          </div>
          <div
            style={{
              width: "28px",
              height: "28px",
              borderRadius: "8px",
              background: "rgba(239, 68, 68, 0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#ef4444",
              flexShrink: 0,
            }}
          >
            <AlertTriangle size={15} />
          </div>
        </div>
      </div>

      {/* 3. ROBOT SEARCH AND FILTERS */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "7px",
        }}
      >
        {/* Search box */}
        <div style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
          <Search
            size={12}
            color={muted}
            style={{ position: "absolute", left: "8px", pointerEvents: "none" }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ID, name, location..."
            aria-label="Search robots"
            style={{
              ...inputStyle,
              paddingLeft: "24px",
              width: "155px",
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              style={{
                position: "absolute",
                right: "6px",
                background: "transparent",
                border: 0,
                color: muted,
                cursor: "pointer",
                padding: 0,
                display: "flex",
                alignItems: "center",
              }}
            >
              <X size={11} />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div
          style={{
            display: "flex",
            gap: "4px",
            background: surface,
            padding: "2px",
            borderRadius: "8px",
            border: `1px solid ${border}`,
          }}
        >
          {(["All", "Online", "Offline", "Charging", "Warning", "Maintenance"] as FilterOption[]).map(
            (filter) => {
              const isActive = activeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setActiveFilter(filter)}
                  style={{
                    background: isActive ? "#28704b" : "transparent",
                    color: isActive ? "#ffffff" : muted,
                    border: 0,
                    borderRadius: "6px",
                    padding: "4px 7px",
                    fontSize: "8.5px",
                    fontWeight: isActive ? 800 : 600,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                    lineHeight: 1,
                  }}
                >
                  {filter}
                </button>
              );
            }
          )}
        </div>

        {/* + Add Robot Button */}
        <button
          type="button"
          onClick={handleOpenAdd}
          style={primaryBtnStyle}
          title="Register new robot"
        >
          <Plus size={12} />
          <span>Add Robot</span>
        </button>
      </div>

      {/* 4. ROBOT CARDS GRID */}
      {filteredRobots.length === 0 ? (
        <div
          style={{
            ...glassCardStyle,
            padding: "36px 20px",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Bot size={36} color={muted} style={{ opacity: 0.5 }} />
          <div style={{ fontSize: "12px", fontWeight: 700, color: foreground }}>No robots found</div>
          <p style={{ margin: 0, fontSize: "9px", color: muted, maxWidth: "260px" }}>
            No robot matches the search query "{searchQuery}" or filter "{activeFilter}".
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setActiveFilter("All");
            }}
            style={{ ...secondaryBtnStyle, marginTop: "6px" }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: "9px",
          }}
        >
          {filteredRobots.map((robot) => {
            const isMenuOpen = openMenuRobotId === robot.id;
            const isSelected = selectedRobotId === robot.id;
            const isOffline = robot.status === "Offline";
            const statusColor = getStatusColor(robot.status);
            const batteryColor =
              robot.battery < 25 ? "#ef4444" : robot.battery < 50 ? "#f59e0b" : "#10b981";

            return (
              <motion.article
                key={robot.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                style={{
                  ...glassCardStyle,
                  background: robotTileSurface,
                  borderColor: isSelected ? "#28704b" : robotTileBorder,
                  boxShadow: isSelected ? "0 0 0 1px #28704b" : "none",
                  padding: "10px",
                  display: "flex",
                  gap: "10px",
                  alignItems: "stretch",
                  overflow: "visible",
                }}
              >
                {/* LEFT SIDE: Robot image */}
                <div
                  style={{
                    width: "90px",
                    minWidth: "90px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    background: isDark ? "rgba(0,0,0,0.25)" : "rgba(255,255,255,0.4)",
                    borderRadius: "8px",
                    padding: "6px 4px",
                    border: `1px solid ${border}`,
                    position: "relative",
                  }}
                >
                  <img
                    src={robotImage}
                    alt={robot.name}
                    style={{
                      height: "92px",
                      maxWidth: "100%",
                      objectFit: "contain",
                      filter: isOffline ? "grayscale(0.4) opacity(0.85)" : "drop-shadow(0 2px 5px rgba(0,0,0,0.25))",
                      transition: "transform 0.2s ease",
                    }}
                  />
                  {robot.charging && (
                    <div
                      style={{
                        position: "absolute",
                        bottom: "4px",
                        background: "#3b82f6",
                        color: "#fff",
                        borderRadius: "10px",
                        padding: "1px 5px",
                        fontSize: "7px",
                        fontWeight: 800,
                        display: "flex",
                        alignItems: "center",
                        gap: "2px",
                        boxShadow: "0 2px 4px rgba(0,0,0,0.3)",
                      }}
                    >
                      <BatteryCharging size={9} />
                      CHRG
                    </div>
                  )}
                </div>

                {/* RIGHT SIDE: All info stacked vertically */}
                <div
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    minWidth: 0,
                    gap: "4px",
                  }}
                >
                  {/* Row 1: Robot name + Three-dot menu */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: "4px",
                      position: "relative",
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 800,
                          fontSize: "11px",
                          color: foreground,
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {robot.name}
                      </div>
                      {/* Row 2: Robot ID + Model in muted text */}
                      <div
                        style={{
                          fontSize: "8px",
                          color: muted,
                          fontWeight: 600,
                          marginTop: "1px",
                        }}
                      >
                        {robot.id} · {robot.model}
                      </div>
                    </div>

                    {/* Three-dot menu trigger & dropdown */}
                    <div style={{ position: "relative" }}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuRobotId(isMenuOpen ? null : robot.id);
                        }}
                        aria-label={`Menu for ${robot.name}`}
                        style={{
                          background: isMenuOpen ? surface : "transparent",
                          border: `1px solid ${isMenuOpen ? border : "transparent"}`,
                          borderRadius: "5px",
                          padding: "3px 4px",
                          cursor: "pointer",
                          color: foreground,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <MoreVertical size={13} />
                      </button>

                      {/* Dropdown Menu */}
                      {isMenuOpen && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            position: "absolute",
                            right: 0,
                            top: "22px",
                            background: cardSurface,
                            border: `1px solid ${border}`,
                            borderRadius: "8px",
                            boxShadow: "0 8px 20px rgba(0,0,0,0.35)",
                            zIndex: 40,
                            width: "140px",
                            padding: "4px",
                            display: "flex",
                            flexDirection: "column",
                            gap: "2px",
                            backdropFilter: "blur(20px)",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(robot)}
                            style={{
                              background: "transparent",
                              border: 0,
                              color: foreground,
                              padding: "6px 8px",
                              borderRadius: "5px",
                              fontSize: "8.5px",
                              fontWeight: 700,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                              textAlign: "left",
                            }}
                          >
                            <Edit3 size={11} color="#3b82f6" />
                            Edit Details
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleOnlineStatus(robot)}
                            style={{
                              background: "transparent",
                              border: 0,
                              color: foreground,
                              padding: "6px 8px",
                              borderRadius: "5px",
                              fontSize: "8.5px",
                              fontWeight: 700,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                              textAlign: "left",
                            }}
                          >
                            {robot.status === "Offline" ? (
                              <>
                                <Wifi size={11} color="#10b981" />
                                Mark Online
                              </>
                            ) : (
                              <>
                                <WifiOff size={11} color="#ef4444" />
                                Mark Offline
                              </>
                            )}
                          </button>
                          <div style={{ height: "1px", background: border, margin: "2px 0" }} />
                          <button
                            type="button"
                            onClick={() => handleRemoveRobot(robot)}
                            style={{
                              background: "transparent",
                              border: 0,
                              color: "#ef4444",
                              padding: "6px 8px",
                              borderRadius: "5px",
                              fontSize: "8.5px",
                              fontWeight: 700,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                              textAlign: "left",
                            }}
                          >
                            <Trash2 size={11} color="#ef4444" />
                            Remove Robot
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Row 3 & 4: Health Badge + Connection Status dot */}
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                    <div style={getHealthBadge(robot.health)}>
                      {robot.health === "Healthy" ? (
                        <CheckCircle2 size={8} />
                      ) : (
                        <AlertCircle size={8} />
                      )}
                      {robot.health}
                    </div>

                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "8px",
                        fontWeight: 700,
                        color: muted,
                      }}
                    >
                      <span
                        style={{
                          width: "6px",
                          height: "6px",
                          borderRadius: "50%",
                          background: statusColor,
                          boxShadow: `0 0 4px ${statusColor}`,
                        }}
                      />
                      <span>{robot.status}</span>
                    </div>
                  </div>

                  {/* Row 5: Battery bar with percentage */}
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        fontSize: "7.5px",
                        fontWeight: 700,
                        color: muted,
                        marginBottom: "2px",
                      }}
                    >
                      <span style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                        <Battery size={10} color={batteryColor} /> Battery
                      </span>
                      <span style={{ color: batteryColor, fontWeight: 800 }}>{robot.battery}%</span>
                    </div>
                    <div
                      style={{
                        height: "4px",
                        borderRadius: "3px",
                        background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.min(100, Math.max(0, robot.battery))}%`,
                          height: "100%",
                          borderRadius: "3px",
                          background: batteryColor,
                          transition: "width 0.3s ease",
                        }}
                      />
                    </div>
                  </div>

                  {/* Row 6: Task status with Clock icon */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      fontSize: "8px",
                      color: muted,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    <Clock size={10} color={muted} style={{ flexShrink: 0 }} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                      Task: <strong style={{ color: foreground }}>{robot.task || "Available"}</strong>
                    </span>
                  </div>

                  {/* Row 7: Location with MapPin icon */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      fontSize: "8px",
                      color: muted,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    <MapPin size={10} color={muted} style={{ flexShrink: 0 }} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                      Loc: <strong style={{ color: foreground }}>{robot.location || "Station"}</strong>
                    </span>
                  </div>

                  {/* Row 8: Two buttons: View Details & Control */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "5px",
                      marginTop: "3px",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedRobotId(robot.id)}
                      style={secondaryBtnStyle}
                      title={`View detailed specs and diagnostics for ${robot.name}`}
                    >
                      <Eye size={10} />
                      <span>Details</span>
                    </button>

                    <button
                      type="button"
                      disabled={isOffline}
                      onClick={() => {
                        if (!isOffline) {
                          onNavigateControl(robot.id);
                        }
                      }}
                      title={isOffline ? "Robot is offline" : `Take manual teleoperation control of ${robot.name}`}
                      style={{
                        ...primaryBtnStyle,
                        opacity: isOffline ? 0.45 : 1,
                        cursor: isOffline ? "not-allowed" : "pointer",
                        background: isOffline ? "rgba(127,127,127,0.3)" : "#28704b",
                      }}
                    >
                      <Gamepad2 size={11} />
                      <span>Control</span>
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* 4. ROBOT DETAILS DRAWER */}
      <AnimatePresence>
        {selectedRobot && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 50,
              background: "rgba(0, 0, 0, 0.65)",
              backdropFilter: "blur(6px)",
              WebkitBackdropFilter: "blur(6px)",
              display: "flex",
              justifyContent: "flex-end",
              overflow: "hidden",
            }}
            onClick={() => setSelectedRobotId(null)}
          >
            <motion.aside
              initial={{ x: "100%", opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "100%", opacity: 0 }}
              transition={{ type: "spring", damping: 26, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "360px",
                maxWidth: "88%",
                height: "100%",
                background: cardSurface,
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                borderLeft: `1px solid ${border}`,
                boxShadow: "-8px 0 28px rgba(0,0,0,0.55)",
                display: "flex",
                flexDirection: "column",
                boxSizing: "border-box",
                zIndex: 51,
                position: "relative",
                overflow: "hidden",
              }}
            >
              {/* Drawer Header - Fixed non-scrolling header with solid background */}
              <div
                style={{
                  padding: "12px 14px",
                  borderBottom: `1px solid ${border}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  background: cardSurface,
                  flexShrink: 0,
                  zIndex: 2,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Bot size={15} color="#10b981" />
                  <span style={{ fontSize: "11px", fontWeight: 800, color: foreground }}>
                    Robot Specifications & Status
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedRobotId(null)}
                  aria-label="Close details drawer"
                  style={{
                    background: "transparent",
                    border: `1px solid ${border}`,
                    borderRadius: "6px",
                    width: "26px",
                    height: "26px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    color: foreground,
                  }}
                >
                  <X size={13} />
                </button>
              </div>

              {/* Drawer Body Content - Dedicated scroll container */}
              <div
                style={{
                  padding: "14px",
                  display: "grid",
                  gap: "12px",
                  overflowY: "auto",
                  flex: 1,
                  minHeight: 0,
                  scrollbarWidth: "thin",
                }}
              >
                {/* Visual Identity & Hero */}
                <div
                  style={{
                    ...glassCardStyle,
                    padding: "14px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    textAlign: "center",
                  }}
                >
                  <img
                    src={robotImage}
                    alt={selectedRobot.name}
                    style={{
                      height: "150px",
                      objectFit: "contain",
                      filter:
                        selectedRobot.status === "Offline"
                          ? "grayscale(0.5) opacity(0.85)"
                          : "drop-shadow(0 4px 10px rgba(0,0,0,0.3))",
                      marginBottom: "10px",
                    }}
                  />
                  <div style={{ fontSize: "15px", fontWeight: 900, color: foreground }}>
                    {selectedRobot.name}
                  </div>
                  <div style={{ fontSize: "9px", color: muted, fontWeight: 600, marginTop: "2px" }}>
                    ID: <strong>{selectedRobot.id}</strong> · Model: {selectedRobot.model}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "7px",
                      marginTop: "9px",
                    }}
                  >
                    {/* Status Pill */}
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "8.5px",
                        fontWeight: 800,
                        padding: "2px 8px",
                        borderRadius: "10px",
                        background:
                          selectedRobot.status === "Online"
                            ? "rgba(16, 185, 129, 0.15)"
                            : selectedRobot.status === "Charging"
                            ? "rgba(59, 130, 246, 0.15)"
                            : "rgba(239, 68, 68, 0.15)",
                        color: getStatusColor(selectedRobot.status),
                        border: `1px solid ${getStatusColor(selectedRobot.status)}40`,
                      }}
                    >
                      <span
                        style={{
                          width: "6px",
                          height: "6px",
                          borderRadius: "50%",
                          background: getStatusColor(selectedRobot.status),
                        }}
                      />
                      {selectedRobot.status}
                    </div>

                    {/* Health Pill */}
                    <div style={getHealthBadge(selectedRobot.health)}>
                      {selectedRobot.health}
                    </div>
                  </div>
                </div>

                {/* Battery & Charging Bar */}
                <div style={{ ...glassCardStyle, padding: "10px 12px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: "9px",
                      fontWeight: 700,
                      color: foreground,
                      marginBottom: "6px",
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                      {selectedRobot.charging ? (
                        <BatteryCharging size={13} color="#3b82f6" />
                      ) : (
                        <Battery size={13} color="#10b981" />
                      )}
                      Battery Capacity
                    </span>
                    <span style={{ fontWeight: 900, fontSize: "11px" }}>
                      {selectedRobot.battery}% {selectedRobot.charging && "(Charging)"}
                    </span>
                  </div>
                  <div
                    style={{
                      height: "8px",
                      borderRadius: "4px",
                      background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.min(100, Math.max(0, selectedRobot.battery))}%`,
                        height: "100%",
                        borderRadius: "4px",
                        background:
                          selectedRobot.battery < 25
                            ? "#ef4444"
                            : selectedRobot.battery < 50
                            ? "#f59e0b"
                            : "#10b981",
                        transition: "width 0.3s ease",
                      }}
                    />
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginTop: "6px",
                      fontSize: "7.5px",
                      color: muted,
                    }}
                  >
                    <span>Status: {selectedRobot.charging ? "Docked & Charging" : "Discharging (Battery)"}</span>
                    <span>Est. Runtime: {Math.round((selectedRobot.battery / 100) * 6)} hrs</span>
                  </div>
                </div>

                {/* Location & Current Task */}
                <div style={{ ...glassCardStyle, padding: "10px 12px" }}>
                  <div style={{ fontSize: "9px", fontWeight: 800, color: foreground, marginBottom: "8px" }}>
                    Operations & Dispatch
                  </div>
                  <div style={{ display: "grid", gap: "6px" }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "8.5px",
                        paddingBottom: "5px",
                        borderBottom: `1px solid ${border}`,
                      }}
                    >
                      <span style={{ color: muted, display: "flex", alignItems: "center", gap: "4px" }}>
                        <Clock size={10} /> Active Task
                      </span>
                      <strong style={{ color: foreground }}>{selectedRobot.task || "Available"}</strong>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "8.5px",
                        paddingBottom: "5px",
                        borderBottom: `1px solid ${border}`,
                      }}
                    >
                      <span style={{ color: muted, display: "flex", alignItems: "center", gap: "4px" }}>
                        <MapPin size={10} /> Current Location
                      </span>
                      <strong style={{ color: foreground }}>{selectedRobot.location}</strong>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "8.5px",
                      }}
                    >
                      <span style={{ color: muted, display: "flex", alignItems: "center", gap: "4px" }}>
                        <Navigation size={10} /> Destination Target
                      </span>
                      <strong style={{ color: foreground }}>
                        {selectedRobot.task.includes("Table") ? selectedRobot.task : "At Standby Waypoint"}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* DIAGNOSTICS SECTION */}
                <div style={{ ...glassCardStyle, padding: "10px 12px" }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: "8px",
                    }}
                  >
                    <span style={{ fontSize: "9px", fontWeight: 800, color: foreground, display: "flex", alignItems: "center", gap: "4px" }}>
                      <Activity size={11} color="#10b981" />
                      Hardware Diagnostics
                    </span>
                    <span
                      style={{
                        fontSize: "7px",
                        fontWeight: 700,
                        color: muted,
                        textTransform: "uppercase",
                        letterSpacing: "0.4px",
                      }}
                    >
                      Simulated
                    </span>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "6px",
                      fontSize: "8px",
                    }}
                  >
                    <div
                      style={{
                        background: surface,
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: `1px solid ${border}`,
                      }}
                    >
                      <div style={{ color: muted }}>Sensor Array:</div>
                      <div style={{ fontWeight: 800, color: "#10b981", marginTop: "2px" }}>
                        Normal (LiDAR + RGB-D)
                      </div>
                    </div>

                    <div
                      style={{
                        background: surface,
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: `1px solid ${border}`,
                      }}
                    >
                      <div style={{ color: muted }}>Motor Drive:</div>
                      <div style={{ fontWeight: 800, color: "#10b981", marginTop: "2px" }}>
                        Normal (Dual Hub)
                      </div>
                    </div>

                    <div
                      style={{
                        background: surface,
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: `1px solid ${border}`,
                      }}
                    >
                      <div style={{ color: muted }}>WiFi / Mesh:</div>
                      <div
                        style={{
                          fontWeight: 800,
                          color: selectedRobot.status === "Offline" ? "#ef4444" : "#10b981",
                          marginTop: "2px",
                        }}
                      >
                        {selectedRobot.status === "Offline" ? "Disconnected" : "Strong (-48 dBm)"}
                      </div>
                    </div>

                    <div
                      style={{
                        background: surface,
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: `1px solid ${border}`,
                      }}
                    >
                      <div style={{ color: muted }}>SLAM Nav:</div>
                      <div style={{ fontWeight: 800, color: "#10b981", marginTop: "2px" }}>
                        Active (Conf: 98%)
                      </div>
                    </div>
                  </div>
                </div>

                {/* RECENT ACTIVITY SECTION */}
                <div style={{ ...glassCardStyle, padding: "10px 12px" }}>
                  <div
                    style={{
                      fontSize: "9px",
                      fontWeight: 800,
                      color: foreground,
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                      marginBottom: "8px",
                    }}
                  >
                    <History size={11} color="#3b82f6" />
                    Recent Activity & Orders
                  </div>

                  {(() => {
                    const robotOrders = data.orders.filter((o) => o.robotId === selectedRobot.id);
                    if (robotOrders.length === 0) {
                      return (
                        <div
                          style={{
                            fontSize: "8px",
                            color: muted,
                            padding: "8px",
                            textAlign: "center",
                            background: surface,
                            borderRadius: "6px",
                          }}
                        >
                          No orders assigned to this robot yet.
                        </div>
                      );
                    }

                    return (
                      <div style={{ display: "grid", gap: "5px" }}>
                        {robotOrders.slice(0, 3).map((order) => (
                          <div
                            key={order.id}
                            style={{
                              background: surface,
                              border: `1px solid ${border}`,
                              borderRadius: "6px",
                              padding: "6px 8px",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              fontSize: "8px",
                            }}
                          >
                            <div>
                              <strong style={{ color: foreground }}>{order.id}</strong> ·{" "}
                              <span style={{ color: muted }}>{order.tableId}</span>
                              <div style={{ color: muted, fontSize: "7.5px", marginTop: "1px" }}>
                                {order.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")}
                              </div>
                            </div>
                            <span
                              style={orderStatusBadgeStyle(order.status)}
                            >
                              {order.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                {/* MAINTENANCE SECTION */}
                <div style={{ ...glassCardStyle, padding: "10px 12px" }}>
                  <div
                    style={{
                      fontSize: "9px",
                      fontWeight: 800,
                      color: foreground,
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                      marginBottom: "6px",
                    }}
                  >
                    <Wrench size={11} color="#f59e0b" />
                    Maintenance & Alerts
                  </div>

                  {(() => {
                    const robotAlerts = data.alerts.filter((a) => a.robotId === selectedRobot.id);
                    if (robotAlerts.length === 0) {
                      return (
                        <div
                          style={{
                            fontSize: "8px",
                            color: muted,
                            padding: "6px 8px",
                            background: surface,
                            borderRadius: "6px",
                          }}
                        >
                          No active alerts. Demo maintenance records nominal.
                        </div>
                      );
                    }

                    return (
                      <div style={{ display: "grid", gap: "4px" }}>
                        {robotAlerts.map((alert) => (
                          <div
                            key={alert.id}
                            style={{
                              background: "rgba(239, 68, 68, 0.1)",
                              border: "1px solid rgba(239, 68, 68, 0.25)",
                              borderRadius: "6px",
                              padding: "6px 8px",
                              fontSize: "8px",
                            }}
                          >
                            <div style={{ fontWeight: 800, color: "#ef4444" }}>{alert.title}</div>
                            <div style={{ color: muted, fontSize: "7.5px", marginTop: "2px" }}>
                              {alert.detail}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                {/* Action buttons in Drawer */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "8px",
                    marginTop: "6px",
                    paddingBottom: "8px",
                  }}
                >
                  <button
                    type="button"
                    disabled={selectedRobot.status === "Offline"}
                    onClick={() => {
                      if (selectedRobot.status !== "Offline") {
                        setSelectedRobotId(null);
                        onNavigateControl(selectedRobot.id);
                      }
                    }}
                    style={{
                      ...primaryBtnStyle,
                      padding: "8px 10px",
                      opacity: selectedRobot.status === "Offline" ? 0.45 : 1,
                      cursor: selectedRobot.status === "Offline" ? "not-allowed" : "pointer",
                    }}
                  >
                    <Gamepad2 size={13} />
                    Open Control
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      showDashboardSuccess(
                        "History Loaded",
                        `Displaying ${data.orders.filter((o) => o.robotId === selectedRobot.id).length} order records for ${selectedRobot.name}.`
                      );
                    }}
                    style={{
                      ...secondaryBtnStyle,
                      padding: "8px 10px",
                    }}
                  >
                    <History size={13} />
                    View History
                  </button>
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* 5. ADD ROBOT MODAL */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 60,
              background: "rgba(0,0,0,0.65)",
              backdropFilter: "blur(5px)",
              WebkitBackdropFilter: "blur(5px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
            }}
            onClick={() => setIsAddModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                ...glassCardStyle,
                width: "420px",
                maxWidth: "96vw",
                padding: "16px",
                boxShadow: "0 12px 36px rgba(0,0,0,0.5)",
                background: cardSurface,
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "12px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Plus size={16} color="#10b981" />
                  <span style={{ fontSize: "12px", fontWeight: 800, color: foreground }}>
                    Register New Robot
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  style={{
                    background: "transparent",
                    border: 0,
                    cursor: "pointer",
                    color: muted,
                  }}
                >
                  <X size={14} />
                </button>
              </div>

              {errorMessage && (
                <div
                  style={{
                    background: "rgba(239, 68, 68, 0.15)",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    color: "#ef4444",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    fontSize: "8.5px",
                    marginBottom: "10px",
                    fontWeight: 600,
                  }}
                >
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleCreateRobot} style={{ display: "grid", gap: "9px" }}>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "8px",
                      fontWeight: 700,
                      color: muted,
                      marginBottom: "3px",
                    }}
                  >
                    Robot ID *
                  </label>
                  <input
                    type="text"
                    required
                    value={newRobotId}
                    onChange={(e) => setNewRobotId(e.target.value.toUpperCase())}
                    placeholder="e.g. ROBOT-04"
                    style={{ ...inputStyle, width: "100%" }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "8px",
                      fontWeight: 700,
                      color: muted,
                      marginBottom: "3px",
                    }}
                  >
                    Robot Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newRobotName}
                    onChange={(e) => setNewRobotName(e.target.value)}
                    placeholder="e.g. Piper, Orion"
                    style={{ ...inputStyle, width: "100%" }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "8px",
                        fontWeight: 700,
                        color: muted,
                        marginBottom: "3px",
                      }}
                    >
                      Model
                    </label>
                    <input
                      type="text"
                      value={newRobotModel}
                      onChange={(e) => setNewRobotModel(e.target.value)}
                      placeholder="ServeBot A1"
                      style={{ ...inputStyle, width: "100%" }}
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "8px",
                        fontWeight: 700,
                        color: muted,
                        marginBottom: "3px",
                      }}
                    >
                      Initial Status
                    </label>
                    <select
                      value={newRobotStatus}
                      onChange={(e) => setNewRobotStatus(e.target.value as RobotStatus)}
                      style={{ ...inputStyle, width: "100%" }}
                    >
                      <option value="Online">Online</option>
                      <option value="Offline">Offline</option>
                      <option value="Charging">Charging</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "8px",
                      fontWeight: 700,
                      color: muted,
                      marginBottom: "3px",
                    }}
                  >
                    Assigned Location
                  </label>
                  <input
                    type="text"
                    value={newRobotLocation}
                    onChange={(e) => setNewRobotLocation(e.target.value)}
                    placeholder="Service area / Kitchen"
                    style={{ ...inputStyle, width: "100%" }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "8px",
                      fontWeight: 700,
                      color: muted,
                      marginBottom: "3px",
                    }}
                  >
                    Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={newRobotNotes}
                    onChange={(e) => setNewRobotNotes(e.target.value)}
                    placeholder="Additional configuration details or assigned section..."
                    style={{
                      ...inputStyle,
                      width: "100%",
                      minHeight: "44px",
                      resize: "none",
                    }}
                  />
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "8px",
                    marginTop: "6px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    style={secondaryBtnStyle}
                  >
                    Cancel
                  </button>
                  <button type="submit" style={primaryBtnStyle}>
                    <Plus size={12} />
                    Add to Fleet
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. EDIT ROBOT MODAL */}
      <AnimatePresence>
        {editingRobot && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 60,
              background: "rgba(0,0,0,0.65)",
              backdropFilter: "blur(5px)",
              WebkitBackdropFilter: "blur(5px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
            }}
            onClick={() => setEditingRobot(null)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                ...glassCardStyle,
                width: "420px",
                maxWidth: "96vw",
                padding: "16px",
                boxShadow: "0 12px 36px rgba(0,0,0,0.5)",
                background: cardSurface,
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "12px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Edit3 size={15} color="#3b82f6" />
                  <span style={{ fontSize: "12px", fontWeight: 800, color: foreground }}>
                    Edit Robot: {editingRobot.name} ({editingRobot.id})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingRobot(null)}
                  style={{
                    background: "transparent",
                    border: 0,
                    cursor: "pointer",
                    color: muted,
                  }}
                >
                  <X size={14} />
                </button>
              </div>

              {errorMessage && (
                <div
                  style={{
                    background: "rgba(239, 68, 68, 0.15)",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    color: "#ef4444",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    fontSize: "8.5px",
                    marginBottom: "10px",
                    fontWeight: 600,
                  }}
                >
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleUpdateRobot} style={{ display: "grid", gap: "9px" }}>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "8px",
                      fontWeight: 700,
                      color: muted,
                      marginBottom: "3px",
                    }}
                  >
                    Robot ID (Read Only)
                  </label>
                  <input
                    type="text"
                    disabled
                    value={editingRobot.id}
                    style={{
                      ...inputStyle,
                      width: "100%",
                      opacity: 0.6,
                      background: surface,
                      cursor: "not-allowed",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "8px",
                      fontWeight: 700,
                      color: muted,
                      marginBottom: "3px",
                    }}
                  >
                    Robot Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    style={{ ...inputStyle, width: "100%" }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "8px",
                        fontWeight: 700,
                        color: muted,
                        marginBottom: "3px",
                      }}
                    >
                      Model
                    </label>
                    <input
                      type="text"
                      value={editModel}
                      onChange={(e) => setEditModel(e.target.value)}
                      style={{ ...inputStyle, width: "100%" }}
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "8px",
                        fontWeight: 700,
                        color: muted,
                        marginBottom: "3px",
                      }}
                    >
                      Status
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as RobotStatus)}
                      style={{ ...inputStyle, width: "100%" }}
                    >
                      <option value="Online">Online</option>
                      <option value="Offline">Offline</option>
                      <option value="Charging">Charging</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "8px",
                        fontWeight: 700,
                        color: muted,
                        marginBottom: "3px",
                      }}
                    >
                      Health State
                    </label>
                    <select
                      value={editHealth}
                      onChange={(e) => setEditHealth(e.target.value as "Healthy" | "Warning" | "Critical")}
                      style={{ ...inputStyle, width: "100%" }}
                    >
                      <option value="Healthy">Healthy</option>
                      <option value="Warning">Warning</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "8px",
                        fontWeight: 700,
                        color: muted,
                        marginBottom: "3px",
                      }}
                    >
                      Battery Level ({editBattery}%)
                    </label>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={editBattery}
                        onChange={(e) => setEditBattery(Number(e.target.value))}
                        style={{ flex: 1, accentColor: "#28704b", cursor: "pointer" }}
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={editBattery}
                        onChange={(e) => setEditBattery(Number(e.target.value))}
                        style={{ ...inputStyle, width: "45px", padding: "2px 4px", textAlign: "center" }}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "8px",
                      fontWeight: 700,
                      color: muted,
                      marginBottom: "3px",
                    }}
                  >
                    Location
                  </label>
                  <input
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    style={{ ...inputStyle, width: "100%" }}
                  />
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "8px",
                    marginTop: "6px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setEditingRobot(null)}
                    style={secondaryBtnStyle}
                  >
                    Cancel
                  </button>
                  <button type="submit" style={primaryBtnStyle}>
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};
