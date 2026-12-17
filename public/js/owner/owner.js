// Owner dashboard logic (HCL view) connected dynamically to Express + MongoDB
const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let latestOwnerSummary = { menu: [], orders: [] };

const generateSalesReport = ({ menu, orders }) => {
    const sold = new Map();
    orders.forEach((o) =>
        (o.items || []).forEach(({ id, name, qty }) => {
            const key = id || name;
            sold.set(key, (sold.get(key) || 0) + qty);
        })
    );
    const rows = menu.map((m) => {
        const qty = sold.get(m.id) || sold.get(m.name) || 0;
        return { ...m, qtySold: qty, sales: round2(m.price * qty) };
    });
    const best = rows.reduce((a, b) => (b.sales > a.sales ? b : a), { sales: 0 });
    return rows.map((r) => ({ ...r, isTop: best.sales > 0 && r.id === best.id }));
};

const renderDashboard = (state) => {
    const activeOrders = state.orders.filter((o) => o.status !== "Cancelled");
    const report = generateSalesReport({ menu: state.menu, orders: activeOrders });
    const revenue = state.salesReport
        ? state.salesReport.totalRevenue
        : round2(activeOrders.reduce((s, o) => s + (o.grandTotal || 0), 0));
    const itemsSold = report.reduce((s, r) => s + r.qtySold, 0);
    const stock = state.menu.reduce((s, m) => s + (typeof m.stock === "number" ? m.stock : 0), 0);
    const topByQty = report.reduce((a, b) => (b.qtySold > a.qtySold ? b : a), { qtySold: 0, name: "—" });
    const cards = [
        ["Total Revenue", formatMoney(revenue), '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M7 9h.01M17 15h.01"/></svg>'],
        ["Total Orders", activeOrders.length, '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>'],
        ["Total Items Sold", itemsSold, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 2 10h14l2-10M8 10l4-7 4 7M12 10v6"/></svg>'],
        ["Total Available Stock", stock, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4.5 7.8 7.5 4.4 7.5-4.4M12 12.2V21"/></svg>'],
        ["Most Sold (Qty)", topByQty.qtySold > 0 ? esc(topByQty.name) : "—", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4"/></svg>'],
    ];
    $("summaryCards").innerHTML = cards.map(([label, value, icon]) =>
        `<div class="col-6 col-md-4 col-xl"><div class="card stat-card h-100"><div class="card-body"><span class="icon">${icon}</span><div class="stat-label">${label}</div><div class="value">${value}</div></div></div></div>`
    ).join("");
};

const renderInventory = ({ menu }) => {
    $("inventoryBody").innerHTML = menu.length ? menu.map((m) => {
        const tracked = m.trackedStock && typeof m.stock === "number";
        const remaining = tracked ? m.stock : "—";
        const initial = tracked ? m.initialStock : "—";
        const sold = tracked ? Math.max(0, m.initialStock - m.stock) : "—";
        const statusBadge = !tracked
            ? '<span class="badge bg-secondary">Untracked</span>'
            : m.stock > 0
                ? '<span class="badge bg-success">Available</span>'
                : '<span class="badge bg-danger">Out of Stock</span>';
        return `<tr><td>${esc(m.id)}</td><td>${esc(m.name)}</td><td>${formatMoney(m.price)}</td><td>${initial}</td><td>${sold}</td><td>${remaining}</td><td>${statusBadge}</td></tr>`;
    }).join("") : '<tr><td colspan="7" class="text-center text-muted">No menu items yet.</td></tr>';
};

const DONUT_COLORS = ["#37306B", "#5B4B9A", "#6C5CE7", "#7E6BC4", "#8B7BB8", "#4F46E5", "#7664B5", "#574A90", "#9A88C4", "#6455A5", "#7C3AED", "#A48BC6", "#423779"];

const donutChart = (data) => {
    const total = data.reduce((sum, r) => sum + r.sales, 0);
    if (!data.length || total <= 0) return '<div class="donut-empty">No sales yet.</div>';

    const size = 240, center = 120, radius = 82, strokeWidth = 26;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    const segments = data.map((r, index) => {
        const color = DONUT_COLORS[index % DONUT_COLORS.length];
        const percentage = r.sales / total;
        const length = percentage * circumference;
        const start = offset;
        offset += length;
        const label = esc(r.name);
        const amount = formatMoney(r.sales);
        return `<circle class="donut-segment" data-segment-index="${index}" cx="${center}" cy="${center}" r="${radius}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-dasharray="${length.toFixed(3)} ${circumference.toFixed(3)}" transform="rotate(-90 ${center} ${center})" style="--segment-offset:${-start.toFixed(3)}px;--segment-circumference:${circumference.toFixed(3)}px;--segment-delay:${(index * 0.045).toFixed(3)}s"><title>${label}: ${amount} (${(percentage * 100).toFixed(1)}%)</title></circle>`;
    }).join("");
    const legend = data.map((r, index) => {
        const color = DONUT_COLORS[index % DONUT_COLORS.length];
        const percentage = ((r.sales / total) * 100).toFixed(1);
        const label = esc(r.name);
        return `<button type="button" class="donut-legend-item" data-segment-index="${index}" aria-pressed="false" aria-label="${label}: ${formatMoney(r.sales)}, ${percentage}% of sales" style="--legend-delay:${(index * 45).toFixed(0)}ms"><span class="donut-swatch" style="--segment-color:${color}" aria-hidden="true"></span><span class="donut-label">${label}</span><span class="donut-amount"><strong>${formatMoney(r.sales)}</strong><small>${percentage}%</small></span></button>`;
    }).join("");
    return `<div class="donut-layout">
        <div class="donut-visual">
            <svg class="donut-svg" viewBox="0 0 ${size} ${size}" role="img" aria-label="Sales breakdown by menu item">
                <circle class="donut-track" cx="${center}" cy="${center}" r="${radius}" fill="none" stroke-width="${strokeWidth}"></circle>
                ${segments}
            </svg>
            <div class="donut-center" aria-live="polite" aria-atomic="true">
                <span class="donut-center-label">Total Sales</span>
                <strong class="donut-center-value">${formatMoney(total)}</strong>
                <small class="donut-center-meta">${data.length} selling item${data.length === 1 ? "" : "s"}</small>
            </div>
        </div>
        <div class="donut-legend" aria-label="Sales by menu item">${legend}</div>
    </div>`;
};

const renderSales = (state) => {
    const activeOrders = state.orders.filter((o) => o.status !== "Cancelled");
    const report = generateSalesReport({ menu: state.menu, orders: activeOrders });
    $("salesBody").innerHTML = report.length ? report.map((r) =>
        `<tr><td>${esc(r.name)}</td><td>${r.qtySold}</td><td>${formatMoney(r.sales)}</td><td>${r.isTop ? '<span class="badge badge-top">Top Seller</span>' : ""}</td></tr>`
    ).join("") : '<tr><td colspan="4" class="text-center text-muted">No menu items yet.</td></tr>';
    const data = report.filter((r) => r.sales > 0);
    const chartHost = $("salesChart");
    chartHost.innerHTML = donutChart(data);
    const chart = chartHost.querySelector(".donut-layout");
    if (!chart) return;

    const centerLabel = chart.querySelector(".donut-center-label");
    const centerValue = chart.querySelector(".donut-center-value");
    const centerMeta = chart.querySelector(".donut-center-meta");
    const totalSales = data.reduce((sum, item) => sum + item.sales, 0);
    let activeIndex = null, selectedIndex = null;
    const updateHighlight = (index) => {
        const contentChanged = activeIndex !== index;
        activeIndex = index;
        const active = index === null ? null : data[index];
        chart.querySelectorAll("[data-segment-index]").forEach((element) => {
            const isActive = Number(element.dataset.segmentIndex) === index;
            element.classList.toggle("is-active", isActive);
            if (element.matches(".donut-legend-item")) element.setAttribute("aria-pressed", String(selectedIndex === Number(element.dataset.segmentIndex)));
        });
        if (contentChanged) {
            centerLabel.textContent = active ? active.name : "Total Sales";
            centerValue.textContent = formatMoney(active ? active.sales : totalSales);
            centerMeta.textContent = active ? `${((active.sales / totalSales) * 100).toFixed(1)}% of sales` : `${data.length} selling item${data.length === 1 ? "" : "s"}`;
        }
    };
    const indexFromEvent = (event) => {
        const target = event.target.closest("[data-segment-index]");
        return target && chart.contains(target) ? Number(target.dataset.segmentIndex) : null;
    };
    chart.addEventListener("pointerover", (event) => {
        const index = indexFromEvent(event);
        if (index !== null) updateHighlight(index);
    });
    chart.addEventListener("pointerleave", () => updateHighlight(selectedIndex));
    chart.addEventListener("focusin", (event) => {
        const index = indexFromEvent(event);
        if (index !== null) updateHighlight(index);
    });
    chart.addEventListener("focusout", (event) => {
        if (!chart.contains(event.relatedTarget)) updateHighlight(selectedIndex);
    });
    chart.addEventListener("click", (event) => {
        const target = event.target.closest("[data-segment-index]");
        if (!target) return;
        const index = Number(target.dataset.segmentIndex);
        selectedIndex = selectedIndex === index ? null : index;
        updateHighlight(selectedIndex);
    });
};

const renderOrderHistory = ({ orders }) => {
    $("historyBody").innerHTML = orders.length ? orders.map((o, i) => {
        const isCancelled = o.status === "Cancelled";
        const statusBadge = isCancelled
            ? '<span class="badge bg-danger">Cancelled</span>'
            : '<span class="badge bg-success">Completed</span>';
        const cancelBtn = isCancelled
            ? ""
            : `<button class="btn btn-sm btn-outline-danger ms-1" data-cancel-id="${esc(o.id)}">Cancel</button>`;
        return `<tr><td>${esc(o.id)}</td><td>${new Date(o.date).toLocaleString()}</td><td>${o.totalQty}</td>
        <td>${formatMoney(o.subtotal)}</td><td>${formatMoney((o.discount || 0) + (o.comboDiscount || 0))}</td><td>${formatMoney(o.gst)}</td><td>${formatMoney(o.grandTotal)}</td><td>${esc(o.paymentMethod || "—")}</td><td>${statusBadge}</td>
        <td><button class="btn btn-sm btn-primary" data-index="${i}">View Bill</button>${cancelBtn}</td></tr>`;
    }).join("")
        : '<tr><td colspan="10" class="text-center text-muted">No orders yet.</td></tr>';
};

const renderAll = async () => {
    try {
        const summary = await apiFetchOwnerSummary();
        latestOwnerSummary = {
            menu: Array.isArray(summary.menu) ? summary.menu : [],
            orders: Array.isArray(summary.orders) ? summary.orders : [],
            salesReport: summary.salesReport || null,
        };
        renderDashboard(latestOwnerSummary);
        renderInventory(latestOwnerSummary);
        renderSales(latestOwnerSummary);
        renderOrderHistory(latestOwnerSummary);
    } catch {
        $("historyBody").innerHTML = '<tr><td colspan="10" class="text-center text-danger">Could not load owner summary from server.</td></tr>';
    }
};

$("historyBody").addEventListener("click", async (e) => {
    const cancelBtn = e.target.closest("[data-cancel-id]");
    if (cancelBtn) {
        const orderId = cancelBtn.dataset.cancelId;
        if (!window.confirm(`Cancel order ${orderId}? Stock will be restored.`)) return;
        try {
            await apiCancelOrder(orderId);
            await renderAll();
        } catch (err) {
            window.alert(err instanceof Error ? err.message : "Could not cancel order.");
        }
        return;
    }
    const b = e.target.closest("[data-index]");
    if (b) {
        const order = latestOwnerSummary.orders[Number(b.dataset.index)];
        if (order) showBill(order);
    }
});

if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel("smart_canteen_updates");
    channel.addEventListener("message", () => { void renderAll(); });
}
window.addEventListener("focus", () => { void renderAll(); });
window.setInterval(() => {
    if (!document.hidden) void renderAll();
}, 4000);

void renderAll();
