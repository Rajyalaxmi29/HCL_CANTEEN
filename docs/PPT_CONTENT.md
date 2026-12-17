# Presentation Content — Smart Canteen Ordering & Billing System

> Historical presentation notes for an earlier frontend version. The current project layout and server-backed behavior are documented in [the main README](../README.md).

## Slide 1 — Title and Team

**Smart Canteen Ordering & Billing System**  
HCL JavaScript Team Challenge

- Team Name: **[TEAM NAME]**
- Team Number: **[TEAM NUMBER]**
- Team Members: **[MEMBER NAMES AND ROLL NUMBERS]**
- College: **Geethanjali College of Engineering and Technology**

## Slide 2 — Problem and Real-World Use

Traditional canteens often rely on queues, verbal orders, manual bill totals, handwritten stock records, and delayed sales summaries.

This application lets students/staff browse and filter a live menu, manage a cart, receive an automatic bill, and place a local order. Canteen owners can view order-driven stock, item sales, revenue summaries, and completed order history.

**Target users:** college students and staff ordering food; canteen owners reviewing stock and sales.

## Slide 3 — Technologies and JavaScript Concepts

**Technologies actually used**

- HTML5 and CSS3 for the two pages, menus, modal, and visual design.
- Bootstrap 5.3.3 for responsive layout and modal behavior.
- Vanilla JavaScript (ES6+) for business logic, validation, chart rendering, and DOM updates.
- LocalStorage for same-origin menu/order state and customer cart persistence.
- Google Fonts CDN for Fraunces/Poppins typography.

**Concepts used:** `Map`, arrays/objects, arrow functions, `map`/`filter`/`reduce`, destructuring/spread, template literals, event delegation, DOM manipulation, JSON, `structuredClone()`, and event listeners.

No React, Angular, Vue, TypeScript, Tailwind, or chart library is used. Fetch API is not needed because the app has no API/backend.

## Slide 4 — Workflow / Architecture

```text
Customer Ordering Page (index.html)
  → menu/category selection
  → Map-based cart and quantity/stock validation
  → HCL10 validation + subtotal/discount/GST calculation
  → order placement and bill
  → smartCanteenState + smartCanteenCart in same-origin LocalStorage
  → storage event
  → Owner Dashboard (owner.html): cards, inventory, sales, chart, order history
```

[`placeOrder()`](../public/js/customer/customer.js#L147) rechecks stock, then saves reduced inventory and the order together. [`showBill()`](../public/js/billing.js#L40) renders the saved order details. The owner page reads the same state and refreshes when another same-origin tab changes it.

## Slide 5 — Important JavaScript Logic

Actual excerpts from the project source:

**Billing, coupon, and GST — [../public/js/billing.js](../public/js/billing.js), [calculateBill()](../public/js/billing.js#L23)**

```js
const calculateBill = (items, couponCode = "") => {
    const subtotal = round2(items.reduce((sum, { price, qty }) => sum + price * qty, 0));
    const comboDiscount = round2(calculateComboDiscount(items));
    const afterCombo = round2(subtotal - comboDiscount);
    const couponValid = validateCoupon(couponCode).ok;
    const couponApplied = couponValid && afterCombo >= CONFIG.minimumCouponAmount;
    const discount = couponApplied ? round2(afterCombo * CONFIG.couponRate) : 0;
    const taxableAmount = round2(afterCombo - discount);
    const gst = round2(taxableAmount * CONFIG.gstRate);          // GST always after discounts
    const grandTotal = round2(taxableAmount + gst);
    const couponStatus = !couponCode ? "" : !couponValid ? validateCoupon(couponCode).message
        : couponApplied ? "Coupon applied" : "Coupon not applicable";
    const totalQty = items.reduce((s, i) => s + i.qty, 0);
    return { subtotal, comboDiscount, couponApplied, couponStatus, discount, taxableAmount, gst, grandTotal, totalQty };
};
```

**Cart stock guard — [../public/js/customer/customer.js](../public/js/customer/customer.js), [addToCart()](../public/js/customer/customer.js#L72)**

```js
const addToCart = (id, qty) => {
    const item = getItem(id);
    if (!isValidQty(qty)) return showAlert("Quantity must be a whole number of at least 1.", "warning");
    if (!item || item.stock <= 0) return showAlert("This item is out of stock.", "danger");
    const newQty = (cart.get(id) || 0) + qty;           // same food increases quantity
    if (newQty > item.stock) return showAlert(`Only ${item.stock} ${item.name} available.`, "warning");
    cart.set(id, newQty);
    persistCart();
    renderCart();
    renderMenu();
};
```

**Cart persistence — [../public/js/customer/customer.js](../public/js/customer/customer.js), [../public/js/api.js](../public/js/api.js)**

```js
const persistCart = () => localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([...cart]));
const saveState = state => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
```

**Sales aggregation — [../public/js/owner/owner.js](../public/js/owner/owner.js), [generateSalesReport()](../public/js/owner/owner.js#L5)**

```js
const generateSalesReport = ({ menu, orders }) => {
    const sold = new Map();
    orders.forEach(o => o.items.forEach(({ id, qty }) => sold.set(id, (sold.get(id) || 0) + qty)));
    const rows = menu.map(m => { const qty = sold.get(m.id) || 0; return { ...m, qtySold: qty, sales: round2(m.price * qty) }; });
    const best = rows.reduce((a, b) => (b.sales > a.sales ? b : a), { sales: 0 });
    return rows.map(r => ({ ...r, isTop: best.sales > 0 && r.id === best.id })); // top = highest revenue
};
```

## Slide 6 — Application Screenshots

These are actual screenshots captured from the running pages using isolated test data.

**Customer homepage and menu**

![Customer homepage and menu](screenshots/customer-home-menu.png)

**Cart popup and billing summary**

![Cart popup and billing summary](screenshots/customer-cart-billing.png)

**Generated bill and order confirmation**

![Generated bill](screenshots/customer-generated-bill.png)

**Owner dashboard, inventory, sales, chart, and history**

![Owner dashboard](screenshots/owner-dashboard.png)

## Slide 7 — Live Demo with Sample Inputs

1. Add 2 Veg Biryani, 2 Masala Dosa, and 4 Tea; apply `HCL10`.
   - Subtotal ₹400.00; discount ₹40.00; taxable ₹360.00; GST ₹18.00; total **₹378.00**.
2. Add 1 Masala Dosa and 3 Tea; apply `HCL10`.
   - Subtotal ₹90.00; coupon not applicable; discount ₹0.00; GST ₹4.50; total **₹94.50**.
3. Show owner dashboard after both orders:
   - Stock: Biryani 8, Dosa 7, Tea 13.
   - Sales: Biryani 2 / ₹240.00; Dosa 3 / ₹180.00; Tea 7 / ₹70.00.
   - Revenue ₹472.50; 2 orders; 12 items; top-selling item Veg Biryani.

Sample run is with the combo offer disabled, matching current configuration. The dashboard's total available stock includes all menu items (138 after the sample orders); the sales chart shows gross item sales (₹490.00), while revenue sums order grand totals.

**[PROJECT DEMONSTRATION VIDEO LINK — TO BE INSERTED]**

## Slide 8 — Challenges, Solutions and Future Work

**Observed implementation challenges and existing solutions**  
These points are inferred from the source and tests, not claims about individual team experiences.

- Duplicate cart entries and stock limits: a `Map` maintains one row per item; quantity is checked on cart updates and again before order placement.
- Consistent billing: a shared [`calculateBill()`](../public/js/billing.js#L23) applies coupon eligibility, discounts, rounding, and GST.
- Customer/owner data consistency: both pages use same-origin LocalStorage and listen for storage changes.
- Sales visualization without a chart dependency: owner analytics are rendered as an interactive SVG donut and legend.

**Suggested future work (not currently implemented):** add authenticated server-side persistence for multi-user operation; add owner controls to restock/edit inventory; bundle missing food images locally; make revenue labels distinguish gross sales from order totals; handle corrupted LocalStorage with recovery messaging; add automated browser tests.
