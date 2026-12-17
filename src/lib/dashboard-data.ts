export type OrderStatus = "Pending" | "Preparing" | "Ready" | "Out for delivery" | "Completed" | "Cancelled";
export type RobotStatus = "Online" | "Offline" | "Charging";
export type AlertStatus = "Open" | "Acknowledged" | "Resolved";
export type Severity = "Critical" | "High" | "Medium" | "Low";

export interface OrderItem {
  name: string;
  quantity: number;
  price: number;
  category: string;
}

export interface DashboardOrder {
  id: string;
  createdAt: string;
  tableId: string;
  items: OrderItem[];
  status: OrderStatus;
  robotId: string | null;
  grandTotal?: number;
}

export interface DashboardRobot {
  id: string;
  name: string;
  model: string;
  status: RobotStatus;
  battery: number;
  health: "Healthy" | "Warning" | "Critical";
  task: string;
  location: string;
  charging: boolean;
}

export interface DashboardTable {
  id: string;
  capacity: number;
  status: "Available" | "Occupied" | "Reserved";
  location: string;
  shape?: "square" | "round" | "rectangle";
  zone?: string;
  positionX?: number;
  positionY?: number;
  accessibility?: "Clear" | "Restricted";
  serviceStatus?: "In Service" | "Maintenance" | "Cleaning";
}

export interface DashboardAlert {
  id: string;
  title: string;
  detail: string;
  severity: Severity;
  status: AlertStatus;
  createdAt: string;
  robotId: string | null;
  tableId: string | null;
  resolutionNote: string;
}

export interface ControlCommand {
  id: string;
  robotId: string;
  action: string;
  status: "Completed" | "Stopped";
  createdAt: string;
}

export interface DashboardData {
  orders: DashboardOrder[];
  robots: DashboardRobot[];
  tables: DashboardTable[];
  alerts: DashboardAlert[];
  controlHistory: ControlCommand[];
}

export const emptyDashboardData: DashboardData = {
  orders: [],
  robots: [],
  tables: [],
  alerts: [],
  controlHistory: [],
};

export function orderTotal(order: DashboardOrder): number {
  if (typeof order.grandTotal === "number" && Number.isFinite(order.grandTotal) && order.grandTotal > 0) {
    return order.grandTotal;
  }
  return order.items.reduce((total, item) => total + item.quantity * item.price, 0);
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount);
}
