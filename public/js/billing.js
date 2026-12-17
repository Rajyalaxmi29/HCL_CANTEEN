// Billing logic. items = [{ id, name, price, qty }]

// Combo: 1 Veg Biryani + 1 Tea = comboPrice (₹115). Applies automatically as many times as possible.
const isComboBiryani = (i) => {
    const n = String(i?.name || "").trim().toLowerCase();
    return n === "veg biryani" || i?.id === COMBO_ITEMS.main;
};
const isComboTea = (i) => {
    const n = String(i?.name || "").trim().toLowerCase();
    return n === "tea" || i?.id === COMBO_ITEMS.drink;
};
const calculateComboDiscount = items => {
    if (!CONFIG.comboEnabled) return 0;
    const biryaniItems = items.filter(isComboBiryani);
    const teaItems = items.filter(isComboTea);
    const biryaniQty = biryaniItems.reduce((sum, i) => sum + i.qty, 0);
    const teaQty = teaItems.reduce((sum, i) => sum + i.qty, 0);
    const comboCount = Math.min(biryaniQty, teaQty);
    if (comboCount <= 0) return 0;
    const biryaniPrice = Number(biryaniItems[0]?.price || 0);
    const teaPrice = Number(teaItems[0]?.price || 0);
    const pair = biryaniPrice + teaPrice;
    return Math.max(0, round2(comboCount * (pair - CONFIG.comboPrice)));
};

// Returns matching coupon rule from MongoDB-synced CONFIG.coupons or fallback CONFIG defaults
const getCouponRule = code => {
    const entered = (code || "").trim().toUpperCase();
    if (!entered) return null;
    if (Array.isArray(CONFIG.coupons) && CONFIG.coupons.length) {
        return CONFIG.coupons.find(c => String(c.code || "").toUpperCase() === entered) || null;
    }
    if (Array.isArray(CONFIG.couponCode) && CONFIG.couponCode.includes(entered)) {
        return { code: entered, discountRate: CONFIG.couponRate, minSubtotal: CONFIG.minimumCouponAmount };
    }
    return null;
};

// Returns { ok, message } - checks the code against live MongoDB coupons
const validateCoupon = code => {
    const entered = (code || "").trim().toUpperCase();
    if (!entered) return { ok: false, message: "Please enter a coupon code" };
    if (!getCouponRule(entered)) return { ok: false, message: "Invalid coupon code" };
    return { ok: true, message: "" };
};

// ASSUMPTION (easy to change): coupon eligibility is checked on the subtotal AFTER the combo discount.
// To check against the original subtotal instead, replace `afterCombo` with `subtotal` below.
const calculateBill = (items, couponCode = "") => {
    const subtotal = round2(items.reduce((sum, { price, qty }) => sum + price * qty, 0));
    const comboDiscount = round2(calculateComboDiscount(items));
    const afterCombo = round2(subtotal - comboDiscount);
    const couponRule = getCouponRule(couponCode);
    const couponValid = Boolean(couponRule);
    const minAmount = couponRule ? Number(couponRule.minSubtotal || 0) : CONFIG.minimumCouponAmount;
    const rate = couponRule ? Number(couponRule.discountRate || 0) : CONFIG.couponRate;
    const couponApplied = couponValid && afterCombo >= minAmount;
    const discount = couponApplied ? round2(afterCombo * rate) : 0;
    const taxableAmount = round2(afterCombo - discount);
    const gst = round2(taxableAmount * CONFIG.gstRate);          // GST always after discounts
    const grandTotal = round2(taxableAmount + gst);
    const couponStatus = !couponCode ? "" : !couponValid ? validateCoupon(couponCode).message
        : couponApplied ? "Coupon applied" : `Minimum subtotal of ${formatMoney(minAmount)} required for ${couponCode.trim().toUpperCase()}.`;
    const totalQty = items.reduce((s, i) => s + i.qty, 0);
    return { subtotal, comboDiscount, couponApplied, couponStatus, discount, taxableAmount, gst, grandTotal, totalQty };
};

// Fills the bill modal (modal markup exists on both pages)
const showBill = order => {
    const rows = order.items.map(({ name, price, qty, amount }) =>
        `<tr><td>${name}</td><td class="text-end">${formatMoney(price)}</td><td class="text-end">${qty}</td><td class="text-end">${formatMoney(amount)}</td></tr>`).join("");
    const line = (label, v, cls = "") => `<div class="d-flex justify-content-between ${cls}"><span>${label}</span><span>${formatMoney(v)}</span></div>`;
    document.getElementById("billBody").innerHTML = `
        <p class="mb-1"><strong>Order ID:</strong> ${order.id}</p>
        <p class="mb-1"><strong>Date:</strong> ${new Date(order.date).toLocaleString()}</p>
        ${order.paymentMethod ? `<p><strong>Payment:</strong> ${order.paymentMethod}${order.paymentStatus ? ` – ${order.paymentStatus}` : ""}${order.paymentRef ? ` (Ref ${order.paymentRef})` : ""}</p>` : ""}
        <div class="table-responsive"><table class="table table-sm"><thead><tr><th>Item</th><th class="text-end">Price</th><th class="text-end">Qty</th><th class="text-end">Amount</th></tr></thead><tbody>${rows}</tbody></table></div>
        ${line("Subtotal", order.subtotal)}
        ${order.comboDiscount ? line("Combo Savings", -order.comboDiscount, "text-success") : ""}
        ${line(`Coupon Discount${order.couponCode ? ` (${order.couponCode})` : ""}`, -order.discount)}
        ${line("Taxable Amount", order.taxableAmount)}
        ${line(`GST (${CONFIG.gstRate * 100}%)`, order.gst)}
        ${line("Grand Total", order.grandTotal, "fw-bold fs-5 border-top pt-2 mt-2")}`;
    bootstrap.Modal.getOrCreateInstance(document.getElementById("billModal")).show();
};
