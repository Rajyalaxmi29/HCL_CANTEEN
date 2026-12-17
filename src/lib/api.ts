import type { ManagedMenu, ManagedTemplate } from "@/components/ui/menu-management";
import type { DashboardOrder, OrderStatus } from "@/lib/dashboard-data";

export interface OwnerProfile {
  email: string;
  restaurantName: string;
  tagline: string;
  description: string;
  highlight: string;
  nameFontStyle: "elegant" | "classic" | "modern" | "bold" | "minimal";
  logoUrl: string | null;
  selectedTemplate: string;
  menuSetupCompleted?: boolean;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof (payload as { error: unknown }).error === "string"
        ? (payload as { error: string }).error
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return payload as T;
}

export function apiGetHealth(): Promise<{ ok: boolean; connected: boolean; error?: string | null }> {
  return requestJson("/api/health");
}

export function apiAuthMe(): Promise<{ owner: OwnerProfile }> {
  return requestJson("/api/auth/me");
}

export async function apiLogin(input: {
  email: string;
  password: string;
  restaurantName?: string;
  tagline?: string;
}): Promise<{ owner: OwnerProfile }> {
  const result = await requestJson<{ owner: OwnerProfile }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
  notifyMenuSync("auth-changed");
  return result;
}

export async function apiSignup(input: {
  email: string;
  password: string;
  restaurantName?: string;
  tagline?: string;
}): Promise<{ owner: OwnerProfile }> {
  const result = await requestJson<{ owner: OwnerProfile }>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify(input),
  });
  notifyMenuSync("auth-changed");
  return result;
}

export async function apiLogout(): Promise<{ ok: boolean }> {
  const result = await requestJson<{ ok: boolean }>("/api/auth/logout", {
    method: "POST",
  });
  notifyMenuSync("auth-changed");
  return result;
}

export function apiUpdateProfile(updates: Partial<OwnerProfile>): Promise<{ owner: OwnerProfile }> {
  return requestJson("/api/owner/profile", {
    method: "PATCH",
    body: JSON.stringify(updates),
  });
}

export function apiGetMenus(): Promise<{
  menus: ManagedMenu[];
  activeMenuId: string;
  templates: ManagedTemplate[];
}> {
  return requestJson("/api/menus");
}

function notifyMenuSync(type: string) {
  if (typeof BroadcastChannel !== "undefined") {
    try {
      const ch = new BroadcastChannel("smart_canteen_updates");
      ch.postMessage({ type });
      ch.close();
    } catch {
      // BroadcastChannel unavailable or blocked.
    }
  }
}

export async function apiSaveMenu(
  menuId: string,
  menu: Partial<ManagedMenu> & { setActive?: boolean },
): Promise<{ menu: ManagedMenu }> {
  const result = await requestJson<{ menu: ManagedMenu }>(`/api/menus/${encodeURIComponent(menuId)}`, {
    method: "PUT",
    body: JSON.stringify(menu),
  });
  notifyMenuSync("menu-updated");
  return result;
}

export async function apiCreateMenu(menu: ManagedMenu): Promise<{ menu: ManagedMenu }> {
  const result = await requestJson<{ menu: ManagedMenu }>("/api/menus", {
    method: "POST",
    body: JSON.stringify(menu),
  });
  notifyMenuSync("menu-updated");
  return result;
}

export function apiCreateTemplate(input: {
  name: string;
  baseTemplate: string;
}): Promise<{ template: ManagedTemplate }> {
  return requestJson("/api/templates", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function apiUpdateInventoryStock(
  itemId: string,
  payload: { stock?: number; restockBy?: number },
): Promise<{ menu: ManagedMenu }> {
  const result = await requestJson<{ menu: ManagedMenu }>(`/api/inventory/${encodeURIComponent(itemId)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  notifyMenuSync("menu-updated");
  return result;
}

export function apiGetOrders(): Promise<{ orders: DashboardOrder[] }> {
  return requestJson("/api/orders");
}

export function apiUpdateOrderStatus(orderId: string, status: OrderStatus): Promise<{ order: DashboardOrder }> {
  return requestJson(`/api/orders/${encodeURIComponent(orderId)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export function apiResetOrders(): Promise<{ orders: DashboardOrder[] }> {
  return requestJson("/api/orders/reset", {
    method: "DELETE",
  });
}
