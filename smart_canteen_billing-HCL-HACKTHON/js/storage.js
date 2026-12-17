// Formatting helpers and Express + MongoDB REST API client
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const formatMoney = (n) => `₹${round2(n).toFixed(2)}`;

const resolveApiBase = () => {
    if (typeof window !== "undefined" && window.location) {
        const { protocol, port } = window.location;
        if ((protocol === "http:" || protocol === "https:") && (port === "5000" || port === "5174" || port === "")) {
            return "";
        }
    }
    return "http://localhost:5000";
};

const API_BASE = resolveApiBase();

const apiRequest = async (path, options = {}) => {
    const response = await fetch(`${API_BASE}${path}`, {
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {}),
        },
        ...options,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
        const error = new Error(
            (payload && typeof payload.error === "string" && payload.error)
                || `Request failed with status ${response.status}`,
        );
        error.status = response.status;
        error.payload = payload;
        throw error;
    }
    return payload;
};

const apiFetchPublicMenu = () => apiRequest("/api/public/menu");
const apiUpdateMenuBaseUrl = (menuBaseUrl) =>
    apiRequest("/api/public/menu-base", {
        method: "PATCH",
        body: JSON.stringify({ menuBaseUrl }),
    });
const apiFetchCart = () => apiRequest("/api/public/cart");
const apiSaveCart = (items) =>
    apiRequest("/api/public/cart", {
        method: "PUT",
        body: JSON.stringify({ items }),
    });
const apiPlacePublicOrder = (orderPayload) =>
    apiRequest("/api/public/orders", {
        method: "POST",
        body: JSON.stringify(orderPayload),
    });
const apiCancelOrder = (orderId) =>
    apiRequest(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: "PATCH",
    });
const apiFetchOwnerSummary = () => apiRequest("/api/public/owner-summary");
