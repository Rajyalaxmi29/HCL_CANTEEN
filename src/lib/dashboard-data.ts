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

const now = Date.now();
const minutesAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

export const initialDashboardData: DashboardData = {
  orders: [
    { id: "1001", createdAt: minutesAgo(12), tableId: "T05", items: [{ name: "Chicken Biryani", quantity: 2, price: 14, category: "Biryani" }, { name: "Lassi", quantity: 1, price: 4, category: "Beverages" }], status: "Preparing", robotId: "RB-01" },
    { id: "1002", createdAt: minutesAgo(21), tableId: "T07", items: [{ name: "Paneer Tikka", quantity: 1, price: 12, category: "Starters" }, { name: "Naan", quantity: 2, price: 3, category: "Main Course" }], status: "Ready", robotId: null },
    { id: "1003", createdAt: minutesAgo(38), tableId: "T03", items: [{ name: "Masala Dosa", quantity: 2, price: 9, category: "Main Course" }, { name: "Chai", quantity: 2, price: 3, category: "Beverages" }], status: "Out for delivery", robotId: "RB-02" },
    { id: "1004", createdAt: minutesAgo(65), tableId: "T01", items: [{ name: "Veg Biryani", quantity: 1, price: 12, category: "Biryani" }, { name: "Gulab Jamun", quantity: 2, price: 5, category: "Desserts" }], status: "Completed", robotId: "RB-01" },
    { id: "1005", createdAt: minutesAgo(103), tableId: "T09", items: [{ name: "Butter Chicken", quantity: 1, price: 17, category: "Main Course" }, { name: "Naan", quantity: 2, price: 3, category: "Main Course" }], status: "Completed", robotId: "RB-03" },
    { id: "1006", createdAt: minutesAgo(144), tableId: "T02", items: [{ name: "Mango Lassi", quantity: 2, price: 4, category: "Beverages" }], status: "Cancelled", robotId: null },
    { id: "1007", createdAt: minutesAgo(172), tableId: "T04", items: [{ name: "Chicken Biryani", quantity: 1, price: 14, category: "Biryani" }], status: "Pending", robotId: null },
  ],
  robots: [
    { id: "RB-01", name: "Robot 01", model: "ServeBot A1", status: "Online", battery: 86, health: "Healthy", task: "Preparing order #1001", location: "Table 05", charging: false },
    { id: "RB-02", name: "Robot 02", model: "ServeBot A1", status: "Online", battery: 74, health: "Healthy", task: "Delivering order #1003", location: "Main aisle", charging: false },
    { id: "RB-03", name: "Robot 03", model: "ServeBot A1", status: "Online", battery: 58, health: "Healthy", task: "Available", location: "Service area", charging: false },
    { id: "RB-04", name: "Robot 04", model: "ServeBot A1", status: "Charging", battery: 42, health: "Warning", task: "Charging", location: "Docking station", charging: true },
  ],
  tables: Array.from({ length: 10 }, (_, index) => {
    const id = `T${String(index + 1).padStart(2, "0")}`;
    return { id, capacity: index < 4 ? 2 : 4, status: ["T03", "T04", "T05", "T07", "T09"].includes(id) ? "Occupied" : "Available", location: `Dining area · ${id}` };
  }),
  alerts: [
    { id: "AL-001", title: "Robot 04 battery low", detail: "Battery at 42% · Returning to Docking station A", severity: "Medium", status: "Open", createdAt: minutesAgo(2), robotId: "RB-04", tableId: null, resolutionNote: "" },
    { id: "AL-002", title: "Obstruction in Main Aisle", detail: "Serving path blocked near Table T03 / T04", severity: "High", status: "Open", createdAt: minutesAgo(4), robotId: "RB-02", tableId: "T03", resolutionNote: "" },
    { id: "AL-003", title: "Order #1002 awaiting delivery", detail: "Kitchen pickup ready · Table T07", severity: "Medium", status: "Acknowledged", createdAt: minutesAgo(6), robotId: null, tableId: "T07", resolutionNote: "" },
    { id: "AL-004", title: "Table T09 needs assistance", detail: "Guest pressed call button for service", severity: "Low", status: "Open", createdAt: minutesAgo(12), robotId: null, tableId: "T09", resolutionNote: "" },
    { id: "AL-005", title: "LiDAR sensor proximity alert", detail: "Object detected within 0.3m safety boundary", severity: "Critical", status: "Acknowledged", createdAt: minutesAgo(18), robotId: "RB-01", tableId: "T05", resolutionNote: "Obstacle cleared by floor staff" },
  ],
  controlHistory: [],
};

const STORAGE_KEY = "roboworkz.dashboard.demo.v1";

export function loadDashboardData(): DashboardData {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return initialDashboardData;

  try {
    const parsed: unknown = JSON.parse(saved);
    if (
      typeof parsed === "object" && parsed !== null &&
      "orders" in parsed && Array.isArray(parsed.orders) &&
      "robots" in parsed && Array.isArray(parsed.robots) &&
      "tables" in parsed && Array.isArray(parsed.tables) &&
      "alerts" in parsed && Array.isArray(parsed.alerts) &&
      "controlHistory" in parsed && Array.isArray(parsed.controlHistory)
    ) {
      const savedData = parsed as DashboardData;
      return {
        ...savedData,
        robots: savedData.robots.map((robot) =>
          /\bidle\b/i.test(robot.task) ? { ...robot, task: "Available" } : robot
        ),
      };
    }
    console.error("Saved dashboard demo data has an invalid shape; using the built-in demo dataset.");
  } catch (error) {
    console.error("Could not load saved dashboard demo data; using the built-in demo dataset.", error);
  }
  return initialDashboardData;
}

export function saveDashboardData(data: DashboardData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function orderTotal(order: DashboardOrder): number {
  return order.items.reduce((total, item) => total + item.quantity * item.price, 0);
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(amount);
}
