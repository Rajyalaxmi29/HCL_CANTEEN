# Smart Canteen Ordering & Billing System

> Historical setup notes for an earlier frontend-only version. The current layout and setup instructions are in [the main README](../README.md).

HCL JavaScript Team Challenge. A customer ordering page (`index.html`) and an owner dashboard (`owner.html`) sharing data through LocalStorage.

## Technologies
HTML5, CSS3, Bootstrap 5 (CDN), Vanilla JavaScript (ES6+), LocalStorage. No frameworks, backend or chart libraries.

## Folder structure
```
smart-canteen/
├── index.html, owner.html
├── css/  style.css (shared theme), customer.css, owner.css
├── js/   data.js (CONFIG + defaults), storage.js, billing.js, customer.js, owner.js, qr.js, vendor/qrcode.js
├── assets/images/  biryani.jpg, dosa.jpg, tea.jpg (add your own; an inline SVG fallback shows if missing)
└── README.md
```

## Setup
Serve the folder from one origin (both pages must share LocalStorage):
```
cd smart-canteen
python3 -m http.server 8000      # or: npx serve   /  VS Code Live Server
```
Open http://localhost:8000/index.html and http://localhost:8000/owner.html. Bootstrap loads from a CDN, so internet access is needed.
To reset all data, run `localStorage.removeItem("smartCanteenState")` in the browser console and refresh.

## Menu QR code (QR-only access)
Opening `index.html` directly shows only the QR code; the menu, cart and hero stay hidden. Scanning the QR opens `index.html?qr=TOKEN#menu`, which unlocks the menu for that browser session (`../public/js/customer/access.js`, change `QR_TOKEN` to issue a new code). This is a front-end gate only, not real security. It is generated in the browser by `../public/js/customer/qr.js` (MIT-licensed `qrcode-generator` in `../public/js/customer/`), so it needs no internet or backend.
Phones cannot open `localhost`. Serve with `python3 -m http.server 8000`, then either open the site via your computer's LAN address (e.g. `http://192.168.1.10:8000`) or type that address in the box under the QR and press **Update QR**. You can also set `menuBaseUrl` in `../public/js/config.js`.

## Cart, search, ratings and UPI payment
- **Cart button** sits beside the title in the navbar on every screen size and shows the item count.
- **Search bar** above the menu filters by name, description or category across the whole menu. Clicking a category clears the search.
- **Ratings:** every food shows a star rating and the number of ratings. The averages in `META` (`rating`, `votes` in `../public/js/config.js`) are sample values. A customer can click the stars to add their own rating; it is saved in this browser (`smartCanteenRatings`) and included in the average.
- **Payment method:** choose *Pay at counter* (places the order directly) or *Pay with UPI*. UPI opens a panel with the amount, the supplied static Paytm UPI QR, an "Open UPI app" button and a 12-digit UTR field. The order is saved with `paymentMethod`, `paymentStatus` and `paymentRef`, and shows on the bill and in the owner's order history.
- **Set your UPI ID:** the payment QR image is `../public/assets/images/upi-payment-qr.png`; its UPI ID and payee name are set in `CONFIG` (`../public/js/config.js`). The static QR does not contain the order amount, so customers must enter the displayed amount after scanning. The **Open UPI app** link includes the exact bill amount.
- **Limitation:** there is no payment gateway or backend, so the payment is not verified. The customer enters the UTR from their UPI app and the app only checks its format and that it was not reused. Real verification needs a payment gateway with a server.

## Workflow
1. Customer adds items (Map-based cart), optionally applies coupon, clicks Place Order.
2. The latest inventory is read, stock is revalidated, the bill is calculated, stock is reduced, and the order and inventory are saved together.
3. The bill modal opens. The cart and coupon reset.
4. The owner dashboard reads the same state and shows revenue, inventory, sales, chart and order history. A `storage` event keeps open tabs in sync.

## Billing order
Subtotal → combo discount (if enabled) → coupon check → coupon discount → taxable amount → GST 5% → grand total. All amounts are rounded with `round2()`; display strings come from `formatMoney()`.
**Assumption:** coupon eligibility (≥ ₹300) is checked on the subtotal *after* the combo discount. To change it, edit `calculateBill()` in `../public/js/billing.js` (one commented line).

## Enabling the combo offer
In `../public/js/config.js` set `comboEnabled: true` and refresh. 1 Veg Biryani + 1 Tea = ₹115 (saves ₹15 per combo, multiple combos supported via `Math.min(biryaniQty, teaQty)`).

## JavaScript concepts used
let/const, arrays/objects, Map (cart), arrow functions, template literals, destructuring, spread, map/filter/find/reduce, Math.min, event listeners and delegation, DOM manipulation, LocalStorage + JSON, input validation.

## Test cases (combo disabled)
| Order | Input | Result |
|---|---|---|
| 1 | Biryani 2, Dosa 2, Tea 4, HCL10 | Subtotal 400.00, Discount 40.00, Taxable 360.00, GST 18.00, Total 378.00 |
| 2 | Dosa 1, Tea 3, HCL10 | Subtotal 90.00, "Coupon not applicable", GST 4.50, Total 94.50 |

After both: stock Biryani 8, Dosa 7, Tea 13. Sales: 240.00 / 180.00 / 70.00. Dashboard: revenue ₹472.50, orders 2, items sold 12, stock 28, top item Veg Biryani.
Combo (enabled): Biryani 1 + Tea 1 → 130.00, combo 15.00, taxable 115.00, GST 5.75, total 120.75.

## LocalStorage limitations
Data lives only in one browser on one device, can be cleared by the user, is limited to roughly 5 MB, and is not secure. The owner dashboard has no authentication. It is a frontend demo, not a real admin portal.
