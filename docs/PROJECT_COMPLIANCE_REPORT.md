# HCL JavaScript Challenge — Compliance and Technical Audit

> Historical audit of an earlier LocalStorage-only version. It does not describe the current server-backed application; see [the main README](../README.md).

## Executive summary

The project is a working, two-page HTML/CSS/Bootstrap 5 and vanilla JavaScript application. No prohibited JavaScript framework or build system was found. All eight common challenge rules are supported by source evidence; the key order, billing, stock, persistence, and responsive flows were also exercised in an isolated browser origin.

The two required sample orders produced the specified totals, stock levels, and sales figures. Important caveats: owner inventory is view-only, the combo offer is implemented but disabled, local food-image filenames are missing for several menu items, and the dashboard's “Total Revenue” and gross item-sales metrics use different definitions.

No existing application logic or saved LocalStorage data was changed. Browser tests used `http://127.0.0.1:8001`, a separate test origin; screenshots in `screenshots/` are actual captures from that test run.

## Technology compliance

| Technology | Finding |
|---|---|
| HTML5 | Used by [index.html](index.html) and [owner.html](owner.html). |
| CSS3 | Used by the shared theme and page-specific stylesheets: [../public/css/shared.css](../public/css/shared.css), [../public/css/customer.css](../public/css/customer.css), and [../public/css/owner.css](../public/css/owner.css). |
| Bootstrap 5 | Bootstrap 5.3.3 CSS and bundle are loaded from jsDelivr. Bootstrap provides the responsive grid and modal behavior. |
| Vanilla JavaScript (ES6+) | All application state, calculations, validation, UI updates, charts, and interactions are implemented in the five local JavaScript files. |
| DOM manipulation | Implemented with DOM queries, event listeners/delegation, and dynamic `innerHTML` rendering. |
| LocalStorage | Used for shared menu/order state and the persistent customer cart. |
| Fetch API | Not used. There is no backend/API in this static application, so a Fetch request is not required for its current workflows. |
| Prohibited frameworks | No React, Angular, Vue, jQuery, TypeScript, Tailwind, or charting library was found in the project source. No package manifest or bundler configuration is present. |
| Other external resources | Google Fonts (Fraunces/Poppins) and food-photo fallback URLs are referenced. Bootstrap and remote fallback photos require internet access; local fallback SVGs are available for failed photos. |

`node --check` completed successfully for all five project JavaScript files. There is no automated unit-test runner or package script in the project.

## Actual project structure

```text
smart-canteen/
├── index.html
├── owner.html
├── README.md
├── assets/
│   └── images/
│       ├── bg.png
│       ├── bosco.png
│       ├── burrata.png
│       ├── jersey.png
│       ├── larossa.png
│       ├── margherita.png
│       └── panna.png
├── css/
│   ├── customer.css
│   ├── owner.css
│   └── style.css
├── js/
│   ├── billing.js
│   ├── customer.js
│   ├── data.js
│   ├── owner.js
│   └── storage.js
└── screenshots/
    ├── customer-cart-billing.png
    ├── customer-generated-bill.png
    ├── customer-home-menu.png
    └── owner-dashboard.png
```

There is no `package.json`, TypeScript configuration, Tailwind configuration, server code, or automated test directory. [README.md](README.md) describes `biryani.jpg`, `dosa.jpg`, and `tea.jpg` as assets to add; those files are not currently present.

## Common rules verification

| # | Requirement | Status | Actual implementation and evidence | Issue / note |
|---|---|---|---|---|
| 1 | Working frontend application, not only static pages | **PASS** | [`renderMenu()`](../public/js/customer/customer.js#L39), cart actions, billing, [`placeOrder()`](../public/js/customer/customer.js#L147), and owner rendering are executable JavaScript in [../public/js/customer/customer.js](../public/js/customer/customer.js), [../public/js/billing.js](../public/js/billing.js), and [../public/js/owner/owner.js](../public/js/owner/owner.js). Both pages were opened and exercised in a browser. | State is browser-local; there is no server or cross-device service. |
| 2 | Calculations and business logic in JavaScript | **PASS** | [`calculateBill()`](../public/js/billing.js#L23) and [`calculateComboDiscount()`](../public/js/billing.js#L4) in [../public/js/billing.js](../public/js/billing.js); [`placeOrder()`](../public/js/customer/customer.js#L147) in [../public/js/customer/customer.js](../public/js/customer/customer.js); [`generateSalesReport()`](../public/js/owner/owner.js#L5) in [../public/js/owner/owner.js](../public/js/owner/owner.js). | No backend calculation layer exists. |
| 3 | Dynamic UI updates through DOM manipulation | **PASS** | Menu, cart, bill, dashboard cards, reports, and order history are rendered from state using DOM APIs and templates. Storage events refresh the other open page. | Rendering uses `innerHTML`; see the data-safety note below. |
| 4 | Form validation; invalid input and duplicates handled | **PASS** | [`isValidQty()`](../public/js/customer/customer.js#L16), [`addToCart()`](../public/js/customer/customer.js#L72), [`updateQuantity()`](../public/js/customer/customer.js#L83), and [`applyCoupon()`](../public/js/customer/customer.js#L129) validate quantity, stock, and coupon code. `Map` keeps one cart entry per food ID and increments its quantity. Tests rejected an invalid code, fractional/zero quantities, and an over-stock addition. | No separate registration/checkout form is present; validation applies to the actual coupon and quantity inputs. |
| 5 | Bootstrap 5 responsive layout at 375, 768, and 1200 px | **PASS** | Bootstrap 5.3.3 grid and responsive CSS are used. Customer and owner pages had no document-level horizontal overflow at all three tested widths. Owner summary cards laid out as 2/3/5 columns; inventory tables use an internal responsive wrapper. | Wide tables may scroll inside their own wrapper on small screens; the page itself did not overflow. |
| 6 | LocalStorage persistence across refresh | **PASS** | `smartCanteenState` stores menu and orders; `smartCanteenCart` stores `[foodId, quantity]` pairs. A cart quantity survived reload, and the owner page reflected orders saved by the customer page on the same origin. | Both pages must be served from the same origin. Data is not shared across browsers/devices and is not server-backed. |
| 7 | Meaningful success and error messages | **PASS** | [`showAlert()`](../public/js/customer/customer.js#L10) reports invalid coupon, quantity, and stock errors. Successful order placement displays an order ID and “placed successfully” status in the generated bill. | Storage parse failures are silently reset/removed rather than reported; see limitations. |
| 8 | Test sample inputs and demonstrate important features | **PASS** | Both mandatory sample orders and additional validation, persistence, cart, stock, responsive, and owner-dashboard flows were tested in a browser. | Results below are from an isolated test origin, not the user's saved origin. No automated test suite exists. |

## Customer and owner functionality

| Feature | Status | Evidence / qualification |
|---|---|---|
| Dynamic food menu | **PASS** | Menu data comes from `DEFAULT_STATE`; [`renderMenu()`](../public/js/customer/customer.js#L39) renders current stock and prices. Twelve items are shown to customers. |
| Categories and filtering | **PASS** | [`renderTabs()`](../public/js/customer/customer.js#L34) and [`renderMenu()`](../public/js/customer/customer.js#L39) filter through `CATEGORIES` and `META`; the Meals filter showed the two meal items in the browser. |
| Add to cart and quantity increment/decrement | **PASS** | Menu and cart controls update a `Map`; cart count, menu controls, and bill summary update dynamically. |
| Duplicate cart-item handling | **PASS** | Adding the same food again increments its existing quantity rather than creating a second cart row. Verified: one row, quantity 2. |
| Stock validation | **PASS** | Add/update actions reject quantities above stock. [`placeOrder()`](../public/js/customer/customer.js#L147) re-reads current inventory and adjusts/rejects a cart if stock changed before checkout. |
| Remove items | **PASS** | Remove action deletes the item, updates the cart and persisted cart key; verified to reach an empty cart. |
| Centered glass cart popup | **PASS** | Bootstrap modal with translucent glass styling in [../public/css/customer.css](../public/css/customer.css). At 375/768/1200 px the panel remained centered and within the viewport. Escape closed it and body scrolling was locked while open. A click-outside close is provided by Bootstrap's default backdrop behavior but was not separately exercised. |
| Coupon validation | **PASS** | [`validateCoupon()`](../public/js/billing.js#L14) accepts case-insensitive `HCL10`, and [`calculateBill()`](../public/js/billing.js#L23) applies the configured minimum. Invalid coupon and valid-but-below-minimum cases were verified. |
| Automatic billing / GST | **PASS** | [`calculateBill()`](../public/js/billing.js#L23) computes subtotal, discounts, taxable amount, 5% GST, and grand total; [`formatMoney()`](../public/js/api.js#L3) displays two decimal places. |
| Order placement and bill generation | **PASS** | [`placeOrder()`](../public/js/customer/customer.js#L147) saves valid orders and [`showBill()`](../public/js/billing.js#L40) renders the bill with a success confirmation and order ID. |
| Automatic stock reduction | **PASS** | Stock is decremented only after latest-stock validation, then the updated menu and order are saved together. |
| LocalStorage persistence and page communication | **PASS** | Customer and owner pages read the same-origin `smartCanteenState`; `storage` event handlers refresh other open tabs. |
| Owner dashboard | **PASS** | Five summary cards, inventory, item-wise sales report, SVG donut chart, and order history are dynamically rendered by [../public/js/owner/owner.js](../public/js/owner/owner.js). |
| Inventory management | **PARTIAL** | Owner can inspect initial, sold, remaining stock and availability. There is no manual add/edit/restock control; stock changes automatically from completed customer orders only. |
| Item-wise sales report | **PASS, with definition caveat** | [`generateSalesReport()`](../public/js/owner/owner.js#L5) reports unit price × units sold, before coupon discount and GST. |
| Total revenue | **PASS, with definition caveat** | Dashboard “Total Revenue” sums order `grandTotal`, which includes GST and reflects discounts. It is not the same measure as gross item sales. |
| Top-selling item | **PASS** | Highest item-wise gross sales amount is marked; the sample orders correctly identify Veg Biryani at ₹240.00. |
| Completed order history | **PASS** | Successful orders are stored and listed with totals and a View Bill action. Orders have no separate status field; only successfully saved orders enter this list. |
| Surprise combo offer | **IMPLEMENTED, DISABLED** | [`calculateComboDiscount()`](../public/js/billing.js#L4) supports one Veg Biryani + one Tea for ₹115 (₹15 saving), but `CONFIG.comboEnabled` in [../public/js/config.js](../public/js/config.js#L9) is `false`; it is not active in the current app and was not enabled during the sample tests. |
| Cold Coffee | **PARTIAL / intentional display difference** | `F113` remains in default data and the owner inventory/sales report, but [`renderMenu()`](../public/js/customer/customer.js#L39) excludes it from the customer-facing menu. |

## Billing-rule verification

| Challenge rule | Actual source behavior | Result |
|---|---|---|
| Coupon `HCL10` | `CONFIG.couponCode` in [`CONFIG`](../public/js/config.js#L4) is `HCL10`; [`validateCoupon()`](../public/js/billing.js#L14) trims and uppercases input. | **PASS** |
| 10% coupon discount | `CONFIG.couponRate` is `0.10`; discount is calculated on the eligible amount. | **PASS** |
| Minimum subtotal ₹300 | `CONFIG.minimumCouponAmount` is `300`; current combo-disabled behavior checks subtotal directly. If combo is enabled, eligibility is checked after combo discount. | **PASS in current configuration; clarify threshold semantics if combo is enabled** |
| GST 5% after discounts | `gstRate` is `0.05`; GST is calculated on `taxableAmount` after combo and coupon discounts. | **PASS** |
| Currency displayed to two decimals | [`formatMoney()`](../public/js/api.js#L3) uses `toFixed(2)` after [`round2()`](../public/js/api.js#L2). | **PASS** |
| Prevent orders above available stock | Cart updates validate against stock; [`placeOrder()`](../public/js/customer/customer.js#L147) rechecks the latest saved inventory. | **PASS** |
| Reduce stock only after successful validation | Inventory is reduced after revalidation and saved with the order. | **PASS** |
| Combo: 1 Veg Biryani + 1 Tea = ₹115 | Code calculates a ₹15 saving per pair when enabled. The current flag is false. | **Implemented, not active/tested as an order** |

## Executed browser test results

All tests below used a separate `127.0.0.1:8001` origin. The existing `127.0.0.1:8000` browser storage was not read, cleared, or overwritten.

| Test | Expected | Actual | Status |
|---|---|---|---|
| Sample order 1: 2 Veg Biryani, 2 Masala Dosa, 4 Tea, `HCL10` | Subtotal ₹400.00; discount ₹40.00; taxable ₹360.00; GST ₹18.00; total ₹378.00 | ₹400.00 / ₹40.00 / ₹360.00 / ₹18.00 / ₹378.00. Order saved; stock became Biryani 8, Dosa 8, Tea 16. | **PASS** |
| Sample order 2: 1 Masala Dosa, 3 Tea, `HCL10` | Subtotal ₹90.00; coupon not applicable; discount ₹0.00; GST ₹4.50; total ₹94.50 | ₹90.00; “Coupon not applicable”; ₹0.00; ₹4.50; ₹94.50. | **PASS** |
| Stock after both sample orders | Biryani 8; Dosa 7; Tea 13 | Biryani 8; Dosa 7; Tea 13. | **PASS** |
| Item sales after both orders | Biryani 2 / ₹240.00; Dosa 3 / ₹180.00; Tea 7 / ₹70.00 | Exact match in owner sales table. | **PASS** |
| Dashboard totals after both orders | Revenue ₹472.50; 2 orders; 12 items; top seller Veg Biryani | ₹472.50; 2; 12; Veg Biryani. Total available stock across all 13 products was 138. | **PASS** |
| Empty-cart order | No order saved; user receives a message | Place Order was disabled; invoking the handler displayed “Your cart is empty.”; order count remained 2. | **PASS** |
| Invalid coupon (`NOPE`) | Reject coupon and show error | “Invalid coupon code”; no discount applied. | **PASS** |
| Valid coupon below minimum (sample 2) | Coupon not applicable | “Coupon not applicable”; discount ₹0.00. | **PASS** |
| Duplicate item | One cart row with increased quantity | One row with quantity 2 after adding the same food twice. | **PASS** |
| Invalid quantity (1.5 and 0) | Reject and retain prior valid quantity | Both values rejected with a warning; previous quantity 2 was restored. | **PASS** |
| Quantity above stock | Reject the over-stock addition | At stock 2, the third unit was rejected with “Only 2 Veg Biryani available.” | **PASS** |
| Stock changed before order | Do not place an order above new stock | With cart quantity 2 and latest stock 1, no order was saved; cart adjusted to 1 and a warning was shown. | **PASS** |
| Cart persistence | Cart quantity survives refresh | `smartCanteenCart` retained `[["F101",1]]` and the page rendered count 1 after reload. | **PASS** |
| Remove cart item | Item and cart count clear | Cart became `[]`, count 0, and no item rows remained. | **PASS** |
| Responsive pages | No horizontal page overflow at 375/768/1200 px | Customer and owner pages had no document-level horizontal overflow at all three widths. | **PASS** |
| Cart modal position and keyboard | Centered panel, scroll lock, Escape close | At widths 375/768/1200, dialog stayed within viewport; body overflow was hidden; Escape closed the modal. | **PASS** |
| Combo order | Verify active ₹115 combo | Not run because the default feature flag is disabled. | **NOT VERIFIED** |

The owner chart sums gross item sales to ₹490.00 for the sample orders (₹240 + ₹180 + ₹70); the summary card shows ₹472.50 because it sums order totals after discounts and including GST. The values reconcile to their respective definitions, but the chart label “Total Sales” should be made more explicit.

## Technical implementation details

### Important files and functions

| File | Purpose and actual functions |
|---|---|
| [index.html](index.html) | Customer ordering page, category/menu hosts, cart modal, bill modal, and script loading. |
| [owner.html](owner.html) | Owner dashboard summary cards, inventory/sales/history tables, chart host, and bill modal. |
| [../public/js/config.js](../public/js/config.js) | [`CONFIG`](../public/js/config.js#L4), [`DEFAULT_STATE`](../public/js/config.js#L13), [`CATEGORIES`](../public/js/config.js#L33), [`META`](../public/js/config.js#L34), image URLs and [`nextImg()`](../public/js/config.js#L66). Current default menu contains 13 products. |
| [../public/js/api.js](../public/js/api.js) | [`initializeData()`](../public/js/api.js#L6), [`loadState()`](../public/js/api.js#L9), [`saveState()`](../public/js/api.js#L23), [`round2()`](../public/js/api.js#L2), and [`formatMoney()`](../public/js/api.js#L3). |
| [../public/js/billing.js](../public/js/billing.js) | [`calculateComboDiscount()`](../public/js/billing.js#L4), [`validateCoupon()`](../public/js/billing.js#L14), [`calculateBill()`](../public/js/billing.js#L23), and [`showBill()`](../public/js/billing.js#L40). |
| [../public/js/customer/customer.js](../public/js/customer/customer.js) | [`renderTabs()`](../public/js/customer/customer.js#L34), [`renderMenu()`](../public/js/customer/customer.js#L39), [`addToCart()`](../public/js/customer/customer.js#L72), [`updateQuantity()`](../public/js/customer/customer.js#L83), [`applyCoupon()`](../public/js/customer/customer.js#L129), [`revalidateCart()`](../public/js/customer/customer.js#L138), [`placeOrder()`](../public/js/customer/customer.js#L147), plus delegated click/change handlers. |
| [../public/js/owner/owner.js](../public/js/owner/owner.js) | [`generateSalesReport()`](../public/js/owner/owner.js#L5), [`renderDashboard()`](../public/js/owner/owner.js#L13), [`renderInventory()`](../public/js/owner/owner.js#L29), [`renderSales()`](../public/js/owner/owner.js#L79), [`donutChart()`](../public/js/owner/owner.js#L40), [`renderOrderHistory()`](../public/js/owner/owner.js#L133), and [`renderAll()`](../public/js/owner/owner.js#L140). |
| [../public/css/shared.css](../public/css/shared.css) | Shared page background, theme, cards, and base styles. |
| [../public/css/customer.css](../public/css/customer.css) | Customer menu, cart glass styling, responsive rules, and order confirmation animation. |
| [../public/css/owner.css](../public/css/owner.css) | Owner summary cards, glass tables, SVG chart and responsive chart styles. |
| [README.md](README.md) | Setup, workflow, billing notes, and sample test cases; some asset/stock details are stale as noted below. |

### Data structures and page communication

- `smartCanteenState`: `{ menu: [...], orders: [...] }`. Each menu item has `id`, `name`, `price`, `initialStock`, and current `stock`. Each saved order records its ID/date, item rows, subtotal, discounts, taxable amount, GST, grand total, and quantity.
- `smartCanteenCart`: JSON encoding of cart `Map` entries, e.g. `[["F101",2],["F103",1]]`.
- Cart contents are held in a `Map` keyed by food ID. Coupon text, selected category, and order-in-progress lock are in-memory only.
- Customer and owner pages communicate by reading/writing the same keys on the same origin. `storage` event listeners update the other open tab; this does not provide synchronization across separate devices or browsers.

### JavaScript concepts observed

`const`/`let`, arrow functions, arrays and objects, `Map`, `map`/`filter`/`find`/`reduce`, destructuring, spread syntax, template literals, delegated DOM events, LocalStorage with JSON serialization, `structuredClone()`, Bootstrap modal events, and SVG markup generated from sales data.

## Issues, limitations, and corrections to consider

1. **Missing local food photos:** The repository contains six product PNGs plus `bg.png`, but menu metadata names several absent JPG files such as `biryani.jpg`, `dosa.jpg`, `tea.jpg`, `burger.jpg`, `fries.jpg`, and `salad.jpg`. Browser runs produced local 404s before the configured remote-photo or inline-SVG fallback. The README's asset list is therefore incomplete/out of date; remote photo fallback also means those images depend on internet.
2. **Inventory is view-only:** The dashboard shows stock and order-driven reductions but has no manual stock edit/restock workflow. Add one only if the challenge rubric expects direct owner inventory management.
3. **Sales terminology:** Item-wise sales and donut totals are gross unit-price × quantity before discounts and GST; the “Total Revenue” card sums order grand totals after discount and including GST. Label these separately to avoid comparing ₹490.00 with ₹472.50 as though they were the same metric.
4. **Combo/coupon threshold:** When combo is enabled, coupon eligibility uses the amount after combo savings. Confirm whether the challenge defines the ₹300 minimum against the original subtotal or the post-combo amount.
5. **Corrupted LocalStorage:** [`loadState()`](../public/js/api.js#L9) silently replaces malformed saved state with defaults, and [`loadSavedCart()`](../public/js/customer/customer.js#L18) silently removes malformed cart data. This can discard recoverable data without notifying the user. Preserve a backup or show an explicit recovery message before resetting.
6. **User-controlled HTML:** Several templates interpolate saved menu/order values into `innerHTML`. For a deployed version, treat LocalStorage data as untrusted and render text safely rather than inserting raw values.
7. **No server-side persistence/authentication:** LocalStorage is browser-local and editable by the user. This is acceptable for a frontend challenge demo but is not a multi-user production canteen system.
8. **README mismatch:** After the sample orders the three sample products have total remaining stock 28, but the dashboard's “Total Available Stock” sums all products and correctly displays 138. Update the README to distinguish sample-item stock from total catalog stock.
9. **Automated regression suite:** No test runner or tests are included. The browser checks in this audit passed, but they are manual/in-session checks, not a persistent automated suite.

No application corrections were made as part of this audit. The requested source-code submission document was not created.

## Validation performed

- Inspected all HTML, CSS, JavaScript, README, and bundled project assets.
- Searched source for prohibited frameworks/libraries and Fetch usage.
- Ran `node --check` on [../public/js/config.js](../public/js/config.js), [../public/js/api.js](../public/js/api.js), [../public/js/billing.js](../public/js/billing.js), [../public/js/customer/customer.js](../public/js/customer/customer.js), and [../public/js/owner/owner.js](../public/js/owner/owner.js); all passed.
- Exercised sample orders and validation flows in an isolated browser origin.
- Checked both pages at 375 px, 768 px, and 1200 px and captured four real screenshots in `screenshots/`.
