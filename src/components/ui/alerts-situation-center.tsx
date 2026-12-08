import React, { useState, useMemo } from "react";
import {
  AlertTriangle,
  AlertOctagon,
  Info,
  CheckCircle2,
  Bell,
  Search,
  Bot,
  Utensils,
  Clock,
  X,
  ShieldAlert,
  Eye,
} from "lucide-react";
import type {
  DashboardData,
  Severity,
  AlertStatus,
} from "@/lib/dashboard-data";

const getLocalDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
interface AlertsSituationCenterProps {
  data: DashboardData;
  foreground: string;
  muted: string;
  border: string;
  cardSurface?: string;
  isDark: boolean;
}

export const AlertsSituationCenter: React.FC<AlertsSituationCenterProps> = ({
  data,
  foreground,
  muted,
  border,
  cardSurface,
  isDark,
}) => {
  const alertBoxSurface = cardSurface || (isDark ? "rgba(255, 255, 255, 0.08)" : "#f8fafc");
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [viewHistoryModal, setViewHistoryModal] = useState<boolean>(false);
  const [historyPeriod, setHistoryPeriod] = useState<"Today" | "Yesterday" | "Custom">("Today");
  const [historyDateKey, setHistoryDateKey] = useState(() => getLocalDateKey(new Date()));
  const [historyCustomDate, setHistoryCustomDate] = useState(historyDateKey);

  // Stats
  const stats = useMemo(() => {
    const openCount = data.alerts.filter((a) => a.status === "Open").length;
    const criticalCount = data.alerts.filter((a) => a.severity === "Critical").length;
    const acknowledgedCount = data.alerts.filter((a) => a.status === "Acknowledged").length;
    const resolvedCount = data.alerts.filter((a) => a.status === "Resolved").length;
    return { openCount, criticalCount, acknowledgedCount, resolvedCount };
  }, [data.alerts]);

  const filteredAlerts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return data.alerts.filter((alert) => {
      const matchSearch =
        !q ||
        alert.id.toLowerCase().includes(q) ||
        alert.title.toLowerCase().includes(q) ||
        alert.detail.toLowerCase().includes(q) ||
        (alert.robotId && alert.robotId.toLowerCase().includes(q)) ||
        (alert.tableId && alert.tableId.toLowerCase().includes(q));
      const matchSeverity = severityFilter === "All" || alert.severity === severityFilter;
      const matchStatus = statusFilter === "All" || alert.status === statusFilter;
      return matchSearch && matchSeverity && matchStatus;
    });
  }, [data.alerts, searchQuery, severityFilter, statusFilter]);

  const historyAlerts = historyDateKey
    ? data.alerts.filter((alert) => {
        const createdAt = new Date(alert.createdAt);
        if (Number.isNaN(createdAt.getTime())) return false;
        return getLocalDateKey(createdAt) === historyDateKey;
      })
    : [];

  const getSeverityColor = (sev: Severity) => {
    switch (sev) {
      case "Critical": return "#ef4444";
      case "High": return "#f97316";
      case "Medium": return "#f59e0b";
      case "Low":
      default: return "#3b82f6";
    }
  };

  const getSeverityIcon = (sev: Severity) => {
    switch (sev) {
      case "Critical": return <AlertOctagon size={12} />;
      case "High": return <AlertTriangle size={12} />;
      case "Medium": return <ShieldAlert size={12} />;
      case "Low":
      default: return <Info size={12} />;
    }
  };

  const getStatusColor = (status: AlertStatus) => {
    switch (status) {
      case "Open": return "#f59e0b";
      case "Acknowledged": return "#3b82f6";
      case "Resolved": return "#10b981";
    }
  };

  const timeAgo = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    return `${Math.floor(mins / 60)}h ago`;
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "6px",
        height: "100%",
        boxSizing: "border-box",
        overflow: "hidden",
      }}
    >
      {/* ─── TOP STATS ROW ─── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
          gap: "6px",
          flexShrink: 0,
        }}
      >
        {/* Open */}
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === "Open" ? "All" : "Open")}
          style={{
            background: alertBoxSurface,
            border: `1px solid ${statusFilter === "Open" ? "#f59e0b" : border}`,
            borderLeft: "3.5px solid #f59e0b",
            borderRadius: "10px",
            padding: "8px 12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            cursor: "pointer",
            textAlign: "left",
            backdropFilter: "blur(12px)",
          }}
        >
          <div>
            <div style={{ fontSize: "7.5px", color: muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px" }}>Open Alerts</div>
            <div style={{ fontSize: "16px", fontWeight: 900, color: foreground, marginTop: "2px", lineHeight: 1 }}>{stats.openCount}</div>
            <div style={{ fontSize: "7px", color: "#f59e0b", marginTop: "3px", fontWeight: 600 }}>Pending</div>
          </div>
          <div style={{ width: "28px", height: "28px", borderRadius: "8px", background: alertBoxSurface, display: "flex", alignItems: "center", justifyContent: "center", color: "#f59e0b", flexShrink: 0 }}>
            <Bell size={14} />
          </div>
        </button>

        {/* Critical */}
        <button
          type="button"
          onClick={() => setSeverityFilter(severityFilter === "Critical" ? "All" : "Critical")}
          style={{
            background: alertBoxSurface,
            border: `1px solid ${severityFilter === "Critical" ? "#ef4444" : border}`,
            borderLeft: "3.5px solid #ef4444",
            borderRadius: "10px",
            padding: "8px 12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            cursor: "pointer",
            textAlign: "left",
            backdropFilter: "blur(12px)",
          }}
        >
          <div>
            <div style={{ fontSize: "7.5px", color: muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px" }}>Critical</div>
            <div style={{ fontSize: "16px", fontWeight: 900, color: foreground, marginTop: "2px", lineHeight: 1 }}>{stats.criticalCount}</div>
            <div style={{ fontSize: "7px", color: "#ef4444", marginTop: "3px", fontWeight: 600 }}>Requires Action</div>
          </div>
          <div style={{ width: "28px", height: "28px", borderRadius: "8px", background: alertBoxSurface, display: "flex", alignItems: "center", justifyContent: "center", color: "#ef4444", flexShrink: 0 }}>
            <AlertOctagon size={14} />
          </div>
        </button>

        {/* Acknowledged */}
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === "Acknowledged" ? "All" : "Acknowledged")}
          style={{
            background: alertBoxSurface,
            border: `1px solid ${statusFilter === "Acknowledged" ? "#3b82f6" : border}`,
            borderLeft: "3.5px solid #3b82f6",
            borderRadius: "10px",
            padding: "8px 12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            cursor: "pointer",
            textAlign: "left",
            backdropFilter: "blur(12px)",
          }}
        >
          <div>
            <div style={{ fontSize: "7.5px", color: muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px" }}>Acknowledged</div>
            <div style={{ fontSize: "16px", fontWeight: 900, color: foreground, marginTop: "2px", lineHeight: 1 }}>{stats.acknowledgedCount}</div>
            <div style={{ fontSize: "7px", color: "#3b82f6", marginTop: "3px", fontWeight: 600 }}>In Progress</div>
          </div>
          <div style={{ width: "28px", height: "28px", borderRadius: "8px", background: alertBoxSurface, display: "flex", alignItems: "center", justifyContent: "center", color: "#3b82f6", flexShrink: 0 }}>
            <Info size={14} />
          </div>
        </button>

        {/* Resolved */}
        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === "Resolved" ? "All" : "Resolved")}
          style={{
            background: alertBoxSurface,
            border: `1px solid ${statusFilter === "Resolved" ? "#10b981" : border}`,
            borderLeft: "3.5px solid #10b981",
            borderRadius: "10px",
            padding: "8px 12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            cursor: "pointer",
            textAlign: "left",
            backdropFilter: "blur(12px)",
          }}
        >
          <div>
            <div style={{ fontSize: "7.5px", color: muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px" }}>Resolved</div>
            <div style={{ fontSize: "16px", fontWeight: 900, color: foreground, marginTop: "2px", lineHeight: 1 }}>{stats.resolvedCount}</div>
            <div style={{ fontSize: "7px", color: "#10b981", marginTop: "3px", fontWeight: 600 }}>Today</div>
          </div>
          <div style={{ width: "28px", height: "28px", borderRadius: "8px", background: alertBoxSurface, display: "flex", alignItems: "center", justifyContent: "center", color: "#10b981", flexShrink: 0 }}>
            <CheckCircle2 size={14} />
          </div>
        </button>
      </div>

      {/* ─── SEARCH & FILTERS ROW ─── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          flexShrink: 0,
        }}
      >
        <div style={{ position: "relative", flex: 1, maxWidth: "280px" }}>
          <Search size={11} color={muted} style={{ position: "absolute", left: "8px", top: "50%", transform: "translateY(-50%)" }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search alert, robot, table ID..."
            style={{
              width: "100%",
              padding: "5px 8px 5px 24px",
              border: `1px solid ${border}`,
              borderRadius: "7px",
              background: alertBoxSurface,
              color: foreground,
              fontSize: "8.5px",
              outline: "none",
              boxSizing: "border-box",
              fontFamily: "inherit",
            }}
          />
        </div>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          style={{
            padding: "5px 7px",
            border: `1px solid ${border}`,
            borderRadius: "7px",
            background: alertBoxSurface,
            color: foreground,
            fontSize: "8.5px",
            outline: "none",
            fontFamily: "inherit",
            cursor: "pointer",
          }}
        >
          <option value="All">All Severities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            padding: "5px 7px",
            border: `1px solid ${border}`,
            borderRadius: "7px",
            background: alertBoxSurface,
            color: foreground,
            fontSize: "8.5px",
            outline: "none",
            fontFamily: "inherit",
            cursor: "pointer",
          }}
        >
          <option value="All">All Statuses</option>
          <option value="Open">Open</option>
          <option value="Acknowledged">Acknowledged</option>
          <option value="Resolved">Resolved</option>
        </select>

        <div style={{ marginLeft: "auto", fontSize: "8px", color: muted }}>
          {filteredAlerts.length} alert{filteredAlerts.length !== 1 ? "s" : ""}
        </div>

        <button
          type="button"
          onClick={() => setViewHistoryModal(true)}
          style={{
            padding: "5px 10px",
            border: `1px solid ${border}`,
            borderRadius: "7px",
            background: alertBoxSurface,
            color: foreground,
            fontSize: "8px",
            fontWeight: 700,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "4px",
            fontFamily: "inherit",
          }}
        >
          <Eye size={10} />
          View All
        </button>
      </div>

      {/* ─── MAIN TWO-COLUMN LAYOUT ─── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr)",
          gap: "6px",
          flex: 1,
          minHeight: 0,
        }}
      >
        {/* Alert messages */}
        <div
          style={{
            background: alertBoxSurface,
            border: `1px solid ${border}`,
            borderRadius: "10px",
            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",
            boxShadow: "0 4px 16px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.10)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          {/* List Header */}
          <div
            style={{
              padding: "8px 12px",
              borderBottom: `1px solid ${border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexShrink: 0,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <Bell size={12} color="#f59e0b" />
              <strong style={{ fontSize: "9px", color: foreground }}>Alerts</strong>
              <span
                style={{
                  background: "rgba(245,158,11,0.18)",
                  color: "#f59e0b",
                  fontSize: "7px",
                  fontWeight: 800,
                  padding: "1px 5px",
                  borderRadius: "8px",
                  border: "1px solid rgba(245,158,11,0.3)",
                }}
              >
                {filteredAlerts.length}
              </span>
            </div>
            <span style={{ fontSize: "7.5px", color: muted }}>Latest messages</span>
          </div>

          {/* Alert Rows */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              scrollbarWidth: "thin",
            }}
          >
            {filteredAlerts.length === 0 ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  height: "100%",
                  color: muted,
                  fontSize: "8.5px",
                  gap: "6px",
                  opacity: 0.7,
                }}
              >
                <CheckCircle2 size={22} />
                <span>No alerts match your filter</span>
              </div>
            ) : (
              filteredAlerts.map((alert, idx) => {
                const sevColor = getSeverityColor(alert.severity);
                const statusColor = getStatusColor(alert.status);

                return (
                  <article
                    key={alert.id}
                    style={{
                      padding: "8px 12px",
                      borderBottom: `1px solid ${idx < filteredAlerts.length - 1 ? border : "transparent"}`,
                      background: alertBoxSurface,
                      transition: "background 0.12s ease",
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                    }}
                  >
                    {/* Row 1: Severity icon + title + status badge */}
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <span
                        style={{
                          color: sevColor,
                          display: "flex",
                          alignItems: "center",
                          flexShrink: 0,
                        }}
                      >
                        {getSeverityIcon(alert.severity)}
                      </span>
                      <span
                        style={{
                          flex: 1,
                          fontSize: "8.5px",
                          fontWeight: 800,
                          color: foreground,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {alert.title}
                      </span>
                      <span
                        style={{
                          fontSize: "6.5px",
                          fontWeight: 800,
                          padding: "1.5px 5px",
                          borderRadius: "5px",
                          color: statusColor,
                          background: `${statusColor}1a`,
                          border: `1px solid ${statusColor}40`,
                          flexShrink: 0,
                        }}
                      >
                        {alert.status}
                      </span>
                    </div>

                    {/* Row 2: Description */}
                    <div
                      style={{
                        fontSize: "7.5px",
                        color: muted,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        paddingLeft: "18px",
                      }}
                    >
                      {alert.detail}
                    </div>

                    {/* Row 3: Meta tags + time */}
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "5px",
                        paddingLeft: "18px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "6.5px",
                          fontWeight: 700,
                          padding: "1px 4px",
                          borderRadius: "4px",
                          color: sevColor,
                          background: `${sevColor}14`,
                          border: `1px solid ${sevColor}30`,
                        }}
                      >
                        {alert.severity}
                      </span>
                      {alert.robotId && (
                        <span style={{ fontSize: "7px", color: muted, display: "flex", alignItems: "center", gap: "2px" }}>
                          <Bot size={9} /> {alert.robotId}
                        </span>
                      )}
                      {alert.tableId && (
                        <span style={{ fontSize: "7px", color: muted, display: "flex", alignItems: "center", gap: "2px" }}>
                          <Utensils size={9} /> {alert.tableId}
                        </span>
                      )}
                      <span style={{ marginLeft: "auto", fontSize: "7px", color: muted, display: "flex", alignItems: "center", gap: "2px" }}>
                        <Clock size={9} />
                        {timeAgo(alert.createdAt)}
                      </span>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>

      </div>

      {/* ─── VIEW ALL MODAL ─── */}
      {viewHistoryModal && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 100,
            background: "rgba(0,0,0,0.7)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => setViewHistoryModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "600px",
              maxWidth: "96%",
              maxHeight: "460px",
              background: alertBoxSurface,
              border: `1px solid ${border}`,
              borderRadius: "12px",
              padding: "14px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <strong style={{ fontSize: "11px", color: foreground }}>
                Alert History ({historyAlerts.length})
              </strong>
              <button
                type="button"
                onClick={() => setViewHistoryModal(false)}
                style={{ background: "transparent", border: 0, color: muted, cursor: "pointer", padding: 0 }}
              >
                <X size={14} />
              </button>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", color: muted, fontSize: "8px" }}>
                Day
                <select
                  aria-label="Filter alert history by day"
                  value={historyPeriod}
                  onChange={(event) => {
                    const period = event.target.value as "Today" | "Yesterday" | "Custom";
                    setHistoryPeriod(period);
                    if (period === "Custom") {
                      setHistoryDateKey(historyCustomDate);
                    } else {
                      const date = new Date();
                      if (period === "Yesterday") date.setDate(date.getDate() - 1);
                      setHistoryDateKey(getLocalDateKey(date));
                    }
                  }}
                  style={{ padding: "4px 6px", border: `1px solid ${border}`, borderRadius: "6px", background: alertBoxSurface, color: foreground, fontSize: "8px" }}
                >
                  <option value="Today">Today</option>
                  <option value="Yesterday">Yesterday</option>
                  <option value="Custom">Choose date</option>
                </select>
                {historyPeriod === "Custom" && (
                  <input
                    type="date"
                    aria-label="Choose alert history date"
                    value={historyCustomDate}
                    onChange={(event) => {
                      setHistoryCustomDate(event.target.value);
                      setHistoryDateKey(event.target.value);
                    }}
                    style={{ padding: "4px 6px", border: `1px solid ${border}`, borderRadius: "6px", background: alertBoxSurface, color: foreground, fontSize: "8px" }}
                  />
                )}
              </label>
              <span style={{ color: muted, fontSize: "8px" }}>
                {historyDateKey || "Choose a date"} · {historyAlerts.length} alert{historyAlerts.length !== 1 ? "s" : ""}
              </span>
            </div>
            <div style={{ flex: 1, overflowY: "auto", display: "grid", gap: "5px" }}>
              {historyAlerts.length > 0 ? historyAlerts.map((alert) => (
                <article
                  key={alert.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "16px 1fr auto auto",
                    alignItems: "center",
                    gap: "8px",
                    padding: "7px 9px",
                    borderRadius: "7px",
                    background: alertBoxSurface,
                    border: `1px solid ${border}`,
                    fontSize: "8.5px",
                  }}
                >
                  <span style={{ color: getSeverityColor(alert.severity) }}>
                    <AlertTriangle size={12} />
                  </span>
                  <div>
                    <strong style={{ color: foreground }}>{alert.title}</strong>
                    <div style={{ color: muted, fontSize: "7.5px" }}>
                      {alert.detail} · {alert.robotId ?? "No robot"} · {alert.tableId ?? "No table"}
                    </div>
                  </div>
                  <span style={{ color: muted, fontSize: "7.5px" }}>
                    {new Date(alert.createdAt).toLocaleString()}
                  </span>
                  <span
                    style={{
                      padding: "2px 6px",
                      borderRadius: "5px",
                      fontSize: "7px",
                      fontWeight: 800,
                      color: getStatusColor(alert.status),
                      background: `${getStatusColor(alert.status)}1a`,
                    }}
                  >
                    {alert.status}
                  </span>
                </article>
              )) : (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "80px", color: muted, fontSize: "8.5px" }}>
                  No alerts recorded for {historyDateKey || "the selected date"}.
                </div>
              )}

            </div>
          </div>
        </div>
      )}
    </div>
  );
};
