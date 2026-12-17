// Customer page logic connected dynamically to Express + MongoDB
const cart = new Map();       // foodId -> quantity
let couponCode = "";          // currently applied coupon text
let activeCat = "All";        // selected menu category tab
let isPlacing = false;        // blocks duplicate submissions
let searchTerm = "";          // text typed in the menu search bar

let liveMenuState = {
    restaurantName: "Smart Canteen",
    menuUpdatedAt: null,
    categories: buildCategoriesList([]),
    items: [],
    loaded: false,
    signature: "",
};

const menuSyncChannel = typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel("smart_canteen_updates")
    : null;

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (id) => document.getElementById(id);
const getItem = (id) => liveMenuState.items.find((m) => m.id === id) || null;
const isItemOutOfStock = (item) => !item || typeof item.stock !== "number" || item.stock <= 0;
const maxSelectableQty = (item) => (item && typeof item.stock === "number" ? Math.max(0, item.stock) : 0);

const showAlert = (msg, type = "success") => {
    const open = $("cart").classList.contains("show");
    $(open ? "cartAlert" : "alertBox").innerHTML =
        `<div class="alert alert-${type} alert-dismissible fade show">${esc(msg)}<button class="btn-close" data-bs-dismiss="alert"></button></div>`;
};

const isValidQty = (q) => Number.isInteger(q) && q >= 1;

const persistCart = () => {
    const items = [...cart].map(([id, qty]) => ({ id, qty }));
    void apiSaveCart(items).catch(() => {
        // Cart sync error handled silently unless placing order.
    });
};

const buildMenuSignature = (data) => {
    const itemSnap = (data.items || []).map((i) => ({
        id: i.id,
        name: i.name,
        price: i.price,
        category: i.category,
        foodType: i.foodType,
        stock: i.stock,
        trackedStock: i.trackedStock,
        imageLen: typeof i.image === "string" ? i.image.length : 0,
    }));
    return JSON.stringify({
        restaurantName: data.restaurantName,
        menuUpdatedAt: data.menuUpdatedAt,
        categories: data.categories,
        items: itemSnap,
    });
};

const tabOn = (c) => !searchTerm.trim() && c === activeCat;

const renderTabs = () => {
    $("categoryTabs").innerHTML = liveMenuState.categories.map(([c, ic]) =>
        `<button class="cat-tab ${tabOn(c) ? "active" : ""}" data-act="cat" data-cat="${esc(c)}" aria-pressed="${tabOn(c)}"><span class="cat-tab-icon" aria-hidden="true">${ic}</span><span>${esc(c)}</span></button>`
    ).join("");
};

const renderMenu = () => {
    renderTabs();
    const term = searchTerm.trim().toLowerCase();
    const [, catIcon] = liveMenuState.categories.find(([category]) => category === activeCat) || liveMenuState.categories[0];
    const icon = term ? "🔍" : catIcon;
    const heading = term ? `Results for “${esc(searchTerm.trim())}”` : activeCat === "All" ? "Today's Menu" : esc(activeCat);
    const matches = (m) => [m.name, m.description, m.category, m.foodType].some((t) => (t || "").toLowerCase().includes(term));

    $("menuHeading").innerHTML = `<span class="menu-heading-rule"></span><h2><span aria-hidden="true">${icon}</span>${heading}</h2><span class="menu-heading-rule"></span>`;

    if (!liveMenuState.loaded) {
        $("menuGrid").innerHTML = `<p class="text-muted text-center">Loading menu from database…</p>`;
        return;
    }

    const shown = liveMenuState.items.filter((m) =>
        term ? matches(m) : (activeCat === "All" || m.category === activeCat)
    );

    $("menuGrid").innerHTML = shown.map((item) => {
        const { id, name, price, stock, description, category, foodType } = item;
        const out = isItemOutOfStock(item);
        const qty = cart.get(id) || 0;
        const imgSrc = getItemImageSrc(item);
        const descText = description || (foodType && foodType !== "General" ? `${category} · ${foodType}` : category);
        const stockLabel = out
            ? '<span class="badge bg-danger">Not Available</span>'
            : `Total available: ${stock}`;

        return `<div class="col-12 col-md-6"><article class="card menu-item hoverable h-100 ${out ? "sold-out" : ""}">
        <img class="food-circle" src="${esc(imgSrc)}" alt="${esc(name)}" onerror="nextImg(this,'${esc(category)}')">
        <div class="menu-item-info">
        <div class="menu-item-heading"><h3>${esc(name)}</h3><span class="price-pill">${formatMoney(price)}</span></div>
        <p class="food-desc">${esc(descText)}</p>
        <div class="menu-item-stock">${stockLabel}</div>
        </div><div class="menu-item-actions">${out ? "" : qty
            ? `<div class="menu-item-quantity" aria-label="${esc(name)} quantity controls">
            <button class="btn btn-outline-secondary btn-sm qty-btn" data-act="card-dec" data-id="${esc(id)}" aria-label="Decrease ${esc(name)} quantity">−</button>
            <span class="menu-item-quantity-value" aria-live="polite">${qty}</span>
            <button class="btn btn-outline-secondary btn-sm qty-btn" data-act="card-inc" data-id="${esc(id)}" aria-label="Increase ${esc(name)} quantity">+</button></div>`
            : `<button class="btn btn-primary btn-sm menu-add" data-act="add" data-id="${esc(id)}">Add to Cart</button>`}</div>
        </article></div>`;
    }).join("") || `<p class="text-muted text-center">${
        liveMenuState.items.length === 0
            ? "Menu has no items yet. Items added by the canteen owner will appear here automatically."
            : term
                ? `No items match “${esc(searchTerm.trim())}”. Try another name.`
                : "No items in this category."
    }</p>`;
};

const getCartItems = () =>
    [...cart]
        .map(([id, qty]) => {
            const item = getItem(id);
            if (!item) return null;
            return { id, name: item.name, price: item.price, qty, image: getItemImageSrc(item), category: item.category };
        })
        .filter(Boolean);

const addToCart = (id, qty) => {
    const item = getItem(id);
    if (!isValidQty(qty)) return showAlert("Quantity must be a whole number of at least 1.", "warning");
    if (!item || isItemOutOfStock(item)) return showAlert("This item is not available.", "danger");
    const newQty = (cart.get(id) || 0) + qty;
    if (newQty > maxSelectableQty(item)) {
        return showAlert(`Only ${item.stock} ${item.name} available.`, "warning");
    }
    cart.set(id, newQty);
    persistCart();
    renderCart();
    renderMenu();
};

const updateQuantity = (id, qty) => {
    const item = getItem(id);
    if (!item) {
        cart.delete(id);
        persistCart();
        renderCart();
        renderMenu();
        return showAlert("This item was removed from the menu.", "warning");
    }
    if (!isValidQty(qty)) {
        renderCart();
        return showAlert("Quantity must be a whole number of at least 1. Use Remove to delete.", "warning");
    }
    if (qty > maxSelectableQty(item)) {
        renderCart();
        return showAlert(`Only ${item.stock} ${item.name} available.`, "warning");
    }
    cart.set(id, qty);
    persistCart();
    renderCart();
    renderMenu();
};

const removeFromCart = (id) => {
    cart.delete(id);
    persistCart();
    renderCart();
    renderMenu();
};

const renderCart = () => {
    const items = getCartItems();
    const bill = calculateBill(items, couponCode);
    $("cart").classList.toggle("cart-empty-state", items.length === 0);
    $("cartCount").textContent = $("totalQty").textContent = bill.totalQty;
    $("cartItems").innerHTML = items.length ? items.map(({ id, name, price, qty, image, category }) => `
        <article class="cart-item">
        <img class="cart-item-image" src="${esc(image)}" alt="" onerror="nextImg(this,'${esc(category)}')">
        <div class="cart-item-content">
        <div class="cart-item-heading"><strong>${esc(name)}</strong><strong>${formatMoney(price * qty)}</strong></div>
        <small class="cart-item-unit">${formatMoney(price)} each</small>
        <div class="cart-item-controls"><div class="cart-quantity">
        <button class="btn btn-outline-secondary btn-sm" data-act="dec" data-id="${esc(id)}" aria-label="Decrease ${esc(name)} quantity">−</button>
        <input class="form-control form-control-sm" type="number" min="1" value="${qty}" aria-label="${esc(name)} quantity" data-act="cart-input" data-id="${esc(id)}">
        <button class="btn btn-outline-secondary btn-sm" data-act="inc" data-id="${esc(id)}" aria-label="Increase ${esc(name)} quantity">+</button></div>
        <button class="btn btn-outline-danger btn-sm cart-remove" data-act="remove" data-id="${esc(id)}" aria-label="Remove ${esc(name)} from cart">Remove</button></div>
        </div></article>`).join("")
        : '<div class="cart-empty"><span aria-hidden="true">🛍️</span><strong>Your cart is empty</strong><p>Choose something delicious from the menu.</p></div>';

    const cls = bill.couponApplied ? "text-success" : "text-danger";
    $("couponMsg").innerHTML = couponCode ? `<span class="${cls}">${esc(bill.couponStatus)}</span> <a href="#" data-act="remove-coupon">Remove coupon</a>` : "";
    const row = (l, v, c = "") => `<div class="d-flex justify-content-between ${c}"><span>${l}</span><span>${formatMoney(v)}</span></div>`;
    $("billSummary").innerHTML = row("Subtotal", bill.subtotal)
        + (CONFIG.comboEnabled ? row("Combo Savings", -bill.comboDiscount, "text-success") : "")
        + row("Coupon Discount", -bill.discount)
        + row("Taxable Amount", bill.taxableAmount)
        + row(`GST (${CONFIG.gstRate * 100}%)`, bill.gst)
        + row("Grand Total", bill.grandTotal, "fw-bold fs-5 border-top pt-2 mt-2");

    const placeOrderButton = $("placeOrderBtn");
    if (items.length && placeOrderButton.classList.contains("is-order-success")) {
        placeOrderButton.classList.remove("is-order-success");
        placeOrderButton.querySelector(".place-order-label").textContent = orderBtnLabel();
        placeOrderButton.removeAttribute("aria-label");
    }
    setOrderBtnLabel();
    placeOrderButton.disabled = items.length === 0;
};

const getPayMethod = () => (document.querySelector('input[name="payMethod"]:checked') || {}).value || "Counter";
const orderBtnLabel = () => (getPayMethod() === "UPI" ? "Pay with UPI" : "Place Order");
const setOrderBtnLabel = () => {
    const btn = $("placeOrderBtn");
    if (!btn.classList.contains("is-order-success")) {
        btn.querySelector(".place-order-label").textContent = orderBtnLabel();
    }
};

const applyCoupon = () => {
    const code = $("couponInput").value.trim().toUpperCase();
    const { ok, message } = validateCoupon(code);
    if (!ok) {
        couponCode = "";
        renderCart();
        return showAlert(message, "danger");
    }
    couponCode = code;
    renderCart();
};

const revalidateCart = () => {
    let changed = false;
    cart.forEach((qty, id) => {
        const item = getItem(id);
        if (!item || isItemOutOfStock(item)) {
            cart.delete(id);
            changed = true;
        } else if (qty > maxSelectableQty(item)) {
            cart.set(id, maxSelectableQty(item));
            changed = true;
        }
    });
    if (changed) persistCart();
    return changed;
};

const refreshLiveMenu = async (forceRender = false) => {
    try {
        const data = await apiFetchPublicMenu();
        if (data && Array.isArray(data.coupons) && data.coupons.length) {
            CONFIG.coupons = data.coupons;
            CONFIG.couponCode = data.coupons.map((c) => c.code);
        }
        const sig = buildMenuSignature(data);
        if (!forceRender && liveMenuState.loaded && sig === liveMenuState.signature) {
            return;
        }

        const categoryNames = Array.isArray(data.categories) ? data.categories : [];
        const categories = buildCategoriesList(categoryNames);
        if (!categories.some(([cat]) => cat === activeCat)) {
            activeCat = "All";
        }

        liveMenuState = {
            restaurantName: data.restaurantName || "Smart Canteen",
            menuUpdatedAt: data.menuUpdatedAt || null,
            categories,
            items: Array.isArray(data.items) ? data.items : [],
            loaded: true,
            signature: sig,
        };

        const brand = document.querySelector(".navbar-brand");
        if (brand) {
            brand.textContent = "🍽️ Smart Canteen";
        }

        revalidateCart();
        renderMenu();
        renderCart();
    } catch (err) {
        if (!liveMenuState.loaded) {
            $("menuGrid").innerHTML = `<div class="alert alert-danger text-center">${esc(err instanceof Error ? err.message : "Could not load menu from server.")}</div>`;
        }
    }
};

const placeOrder = async (payment = { method: "Pay at Counter", status: "Due at counter" }) => {
    if (isPlacing) return false;
    if (cart.size === 0) {
        showAlert("Your cart is empty.", "warning");
        return false;
    }

    isPlacing = true;
    $("placeOrderBtn").disabled = true;
    const upiConfirmBtn = $("upiConfirmBtn");
    if (upiConfirmBtn) upiConfirmBtn.disabled = true;

    try {
        const itemsPayload = [...cart].map(([id, qty]) => ({ id, qty }));
        const { order } = await apiPlacePublicOrder({
            items: itemsPayload,
            couponCode,
            paymentMethod: payment.method,
            paymentRef: payment.ref || "",
        });

        cart.clear();
        couponCode = "";
        $("couponInput").value = "";
        $("cartAlert").innerHTML = "";
        $("alertBox").innerHTML = "";
        await refreshLiveMenu(true);
        renderCart();

        if (menuSyncChannel) {
            menuSyncChannel.postMessage({ type: "order-placed" });
        }

        const cartModal = bootstrap.Modal.getOrCreateInstance($("cart"));
        const orderButton = $("placeOrderBtn");
        orderButton.classList.add("is-order-success");
        orderButton.querySelector(".place-order-label").textContent = "Order Placed";
        orderButton.setAttribute("aria-label", `Order ${order.id} placed`);

        let closeTimer;
        $("cart").addEventListener("hidden.bs.modal", () => {
            window.clearTimeout(closeTimer);
            showBill(order);
            const confirmation = document.createElement("div");
            confirmation.className = "alert alert-success order-confirmation";
            confirmation.setAttribute("role", "status");
            confirmation.setAttribute("aria-atomic", "true");
            confirmation.textContent = `Order ${order.id} placed successfully!`;
            $("billBody").prepend(confirmation);
        }, { once: true });
        closeTimer = window.setTimeout(() => cartModal.hide(), 1250);
        return true;
    } catch (err) {
        const status = err && typeof err === "object" ? err.status : 0;
        const payload = err && typeof err === "object" ? err.payload : null;
        const msg = err instanceof Error ? err.message : "Could not place order.";
        if (status === 409 && payload && payload.stockAdjusted) {
            await refreshLiveMenu(true);
            showAlert(msg, "danger");
        } else if (payment.method === "UPI" && $("cart").classList.contains("upi-view")) {
            $("upiError").textContent = msg;
        } else {
            showAlert(msg, "danger");
        }
        $("placeOrderBtn").disabled = cart.size === 0;
        return false;
    } finally {
        isPlacing = false;
        if (upiConfirmBtn) upiConfirmBtn.disabled = false;
    }
};

const showUpiView = (on) => $("cart").classList.toggle("upi-view", on);

const openUpiPanel = () => {
    if (!/^[\w.-]{2,}@[A-Za-z]{2,}$/.test(CONFIG.upiId || "")) {
        return showAlert("UPI is not set up. Add a valid upiId in js/config.js.", "danger");
    }
    const bill = calculateBill(getCartItems(), couponCode);
    const uri = `upi://pay?pa=${CONFIG.upiId}&pn=${encodeURIComponent(CONFIG.upiName)}&am=${bill.grandTotal.toFixed(2)}&cu=INR&tn=${encodeURIComponent("Smart Canteen order")}`;
    $("upiAmount").textContent = formatMoney(bill.grandTotal);
    $("upiIdText").textContent = CONFIG.upiId;
    $("upiAppLink").href = uri;
    $("upiRef").value = "";
    $("upiError").textContent = "";
    $("upiQr").innerHTML = '<img src="assets/images/upi-payment-qr.png" alt="Paytm UPI payment QR for BUMIREDDY VENKATA CHANDU">';
    showUpiView(true);
};

const confirmUpi = async () => {
    const ref = $("upiRef").value.trim();
    if (!/^\d{12}$/.test(ref)) {
        $("upiError").textContent = "Enter the 12-digit UPI reference (UTR) number from your payment app.";
        return;
    }
    const placed = await placeOrder({ method: "UPI", status: "Paid", ref });
    if (placed) {
        showUpiView(false);
    }
};

const cancelPendingOrder = () => {
    if (cart.size === 0) {
        showUpiView(false);
        return showAlert("There is no pending order to cancel.", "info");
    }
    if (!window.confirm("Cancel this order before payment? Your cart items will be cleared.")) return;
    cart.clear();
    couponCode = "";
    $("couponInput").value = "";
    $("upiRef").value = "";
    $("upiError").textContent = "";
    persistCart();
    showUpiView(false);
    renderMenu();
    renderCart();
    $("cartAlert").innerHTML = '<div class="alert alert-warning py-2 mb-0" role="status">Order cancelled before payment. Your cart is now empty.</div>';
};

const startCheckout = () => {
    if (cart.size === 0) return showAlert("Your cart is empty.", "warning");
    if (getPayMethod() === "UPI") return openUpiPanel();
    void placeOrder();
};

document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act]");
    if (!t) return;
    const { act, id } = t.dataset;
    if (act === "cat") {
        activeCat = t.dataset.cat;
        searchTerm = "";
        $("menuSearch").value = "";
        renderMenu();
    } else if (act === "card-inc") {
        updateQuantity(id, (cart.get(id) || 0) + 1);
    } else if (act === "card-dec") {
        if ((cart.get(id) || 0) > 1) updateQuantity(id, cart.get(id) - 1);
        else removeFromCart(id);
    } else if (act === "add") {
        addToCart(id, 1);
    } else if (act === "inc") {
        updateQuantity(id, (cart.get(id) || 0) + 1);
    } else if (act === "dec") {
        if ((cart.get(id) || 0) > 1) updateQuantity(id, cart.get(id) - 1);
        else removeFromCart(id);
    } else if (act === "remove") {
        removeFromCart(id);
    } else if (act === "remove-coupon") {
        e.preventDefault();
        couponCode = "";
        $("couponInput").value = "";
        renderCart();
    }
});

document.addEventListener("change", (e) => {
    const t = e.target;
    const { act, id } = t.dataset;
    if (act === "cart-input") updateQuantity(id, Number(t.value));
});

$("cart").addEventListener("show.bs.modal", () => document.body.classList.add("cart-modal-open"));
$("cart").addEventListener("hidden.bs.modal", () => document.body.classList.remove("cart-modal-open"));
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("cart").classList.contains("show")) {
        bootstrap.Modal.getOrCreateInstance($("cart")).hide();
    }
});

$("applyCouponBtn").addEventListener("click", applyCoupon);
$("placeOrderBtn").addEventListener("click", startCheckout);
$("upiConfirmBtn").addEventListener("click", () => { void confirmUpi(); });
$("upiBackBtn").addEventListener("click", () => showUpiView(false));
$("cancelOrderBtn").addEventListener("click", cancelPendingOrder);
$("upiCancelOrderBtn").addEventListener("click", cancelPendingOrder);
$("upiRef").addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "");
    $("upiError").textContent = "";
});
$("menuSearch").addEventListener("input", (e) => {
    searchTerm = e.target.value;
    renderMenu();
});
document.querySelectorAll('input[name="payMethod"]').forEach((r) => r.addEventListener("change", setOrderBtnLabel));
$("cart").addEventListener("hidden.bs.modal", () => showUpiView(false));

const initCustomerPage = async () => {
    renderMenu();
    renderCart();
    await refreshLiveMenu(true);
    try {
        const cartRes = await apiFetchCart();
        if (cartRes && Array.isArray(cartRes.items)) {
            cart.clear();
            cartRes.items.forEach((entry) => {
                if (entry && entry.id && isValidQty(entry.qty)) {
                    cart.set(entry.id, entry.qty);
                }
            });
            revalidateCart();
            renderMenu();
            renderCart();
        }
    } catch {
        // Ignore cart hydration failure if DB temporarily offline.
    }
};

window.addEventListener("focus", () => { void refreshLiveMenu(); });
document.addEventListener("visibilitychange", () => {
    if (!document.hidden) void refreshLiveMenu();
});
if (menuSyncChannel) {
    menuSyncChannel.addEventListener("message", () => {
        void refreshLiveMenu();
    });
}
window.setInterval(() => {
    if (!document.hidden) void refreshLiveMenu();
}, 3500);

void initCustomerPage();
