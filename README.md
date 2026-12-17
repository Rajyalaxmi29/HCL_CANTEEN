# HCL Smart Canteen

HCL Smart Canteen is a full-stack digital canteen system for browsing menus, managing inventory, placing orders, processing canteen billing, and viewing owner sales data. The repository combines a vanilla JavaScript customer/owner interface with a Node.js and Express REST API backed by MongoDB.

## Features

- Owner signup and login with signed, HTTP-only session cookies
- Customer menu browsing, search, categories, dietary filters, cart, and ratings
- Menu templates, restaurant profile, logo, and menu setup
- Inventory and menu-item management
- Atomic order creation with stock validation
- Combo discounts, coupon validation, GST calculation, and UPI/payment information
- Order status tracking and cancellation
- Owner dashboard for revenue, stock, sales, and order history
- QR-based menu access
- MongoDB audit trail and idempotency support
- LocalStorage migration through the API

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript (ES6+) |
| Backend | Node.js, Express.js 5 |
| Database | MongoDB, Mongoose 8 |
| Authentication | Node.js `crypto`, signed HTTP-only cookies |
| API support | CORS, JSON middleware, REST, idempotency keys |
| Configuration | `dotenv` |
| Package manager | npm |

## Application URLs

| Page or service | Local URL |
|---|---|
| Customer application | `http://localhost:5000/` or `/canteen/index.html` |
| Owner dashboard | `http://localhost:5000/dashboard` |
| Health check | `http://localhost:5000/api/health` |
| Phase 1/legacy API | `http://localhost:5000/api/...` |
| Versioned API | `http://localhost:5000/api/v1/...` |

The Express server serves the UI from `public/` and exposes all APIs on the same port. The `/canteen` URL prefix remains available for compatibility.

## Project Structure

```text
HCL_CANTEEN/
├── api/
│   └── index.js             # Vercel serverless entry point
├── public/
│   ├── index.html           # Customer ordering page
│   ├── owner.html           # Owner login, menu builder, and dashboard
│   ├── assets/
│   │   └── images/          # Food, background, and payment QR images
│   ├── css/
│   │   ├── shared.css
│   │   ├── customer.css
│   │   └── owner.css
│   └── js/
│       ├── api.js           # Express API client and formatting helpers
│       ├── config.js        # Shared UI configuration and helpers
│       ├── billing.js
│       ├── customer/
│       │   ├── access.js
│       │   ├── qr.js
│       │   ├── qrcode.js
│       │   └── customer.js
│       └── owner/
│           ├── dashboard.js # Current owner page entry point
│           └── owner.js     # Retained owner script filename
├── server/
│   ├── index.js             # Express app, route handlers, authentication, startup
│   ├── db.js                # MongoDB connection and health status
│   ├── canteenCore.js       # Shared billing, stock, order, and reporting logic
│   ├── seedDefaults.js      # Default owner menu setup
│   ├── controllers/         # v1 item, order, report, audit, and import handlers
│   ├── middleware/          # Database, authentication, idempotency, and error handling
│   ├── models/              # Mongoose schemas
│   ├── routes/v1Routes.js   # Versioned REST API routes
│   ├── scripts/seed.js      # Optional sample database reset and seed
│   └── postman_collection.json
├── docs/                    # Project notes, legacy reports, and screenshots
├── .env                     # Local secrets; ignored by Git
├── .env.example             # Example environment configuration
├── package.json             # Dependencies and npm scripts
└── vercel.json              # Vercel function and routing configuration
```

## Database and MongoDB Connection

The default database name is `smart_canteen`, and the default local MongoDB URI is:

```text
mongodb://127.0.0.1:27017/smart_canteen
```

Create `.env` from `.env.example`:

```powershell
Copy-Item .env.example .env
```

Available variables:

| Variable | Required | Default | Purpose |
|---|---:|---|---|
| `MONGODB_URI` | Yes for database features | `mongodb://127.0.0.1:27017/smart_canteen` | MongoDB connection string |
| `PORT` | No | `5000` | Express server port |
| `SESSION_SECRET` | Recommended | Development secret | Signs owner session cookies |

For a local MongoDB installation, start MongoDB and keep the default URI. For MongoDB Atlas, use a connection string such as:

```text
mongodb+srv://<username>:<password>@<cluster-host>/smart_canteen?retryWrites=true&w=majority
```

Replace placeholders with Atlas credentials and restrict network access appropriately. Do not commit real credentials.

### Database Collections

| Mongoose model | MongoDB collection | Purpose |
|---|---|---|
| `CanteenItem` | `items` | Menu items, prices, stock, categories, and owner |
| `Order` | `orders` | Order lines and billing totals |
| `OwnerAccount` | `owneraccounts` | Owner profiles and authentication |
| `Menu` | `menus` | Menu sections, categories, templates, and item mapping |
| `CustomerCart` | `customercarts` | Customer cart state |
| `Coupon` | `coupons` | Coupon codes and discount rules |
| `AuditLog` | `auditlogs` | Entity change history |
| `IdempotencyKey` | `idempotencykeys` | Duplicate request protection |

The server creates required indexes when MongoDB connects. `npm run seed` creates sample items and default coupons, but it is destructive for matching seeded data; back up existing data before running it.

## Installation and Local Setup

### Prerequisites

- Node.js 18 or newer
- npm
- MongoDB Community Server or MongoDB Atlas

### Steps

```powershell
cd C:\Users\HP\Downloads\HCL_CANTEEN
npm install
Copy-Item .env.example .env
npm start
```

The server attempts to connect to MongoDB for up to five seconds. It can still start when the database is unavailable, but database APIs return HTTP `503` until MongoDB is available.

Open `http://localhost:5000/` for the customer page and `http://localhost:5000/dashboard` for the owner dashboard.

Optional sample seed:

```powershell
npm run seed
```

## npm Scripts

| Script | Command | Purpose |
|---|---|---|
| Development/server | `npm run dev` | Start the Express server |
| Start | `npm start` | Start the application |
| Server | `npm run server` | Start the Express server |
| Seed | `npm run seed` | Reset and seed sample MongoDB data |
| Build check | `npm run build` | Print static-build readiness; this project has no compiling frontend step |

## REST API Summary

The versioned API is available below `/api/v1`.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Database/server health |
| `POST` | `/api/auth/signup` | Create an owner account |
| `POST` | `/api/auth/login` | Login and set owner session |
| `POST` | `/api/auth/logout` | Clear owner session |
| `GET` | `/api/auth/me` | Get the authenticated owner |
| `GET/PUT/POST` | `/api/menus`, `/api/menus/:menuId` | Menu data |
| `GET/POST/PATCH/DELETE` | `/api/v1/items` | Versioned item CRUD |
| `GET/POST/PATCH` | `/api/v1/orders` | Versioned order listing, creation, cancellation |
| `GET` | `/api/v1/reports/sales` | MongoDB sales aggregation |
| `GET` | `/api/v1/auditlogs` | Audit entries |
| `POST` | `/api/v1/import` | Idempotent LocalStorage migration |
| `GET/PUT` | `/api/public/menu`, `/api/public/cart` | Public customer data |
| `POST` | `/api/public/orders` | Customer order creation |

The detailed legacy and versioned collection can be imported from `server/postman_collection.json` in Postman.

## Billing and Order Flow

1. The customer selects items and a quantity.
2. The server validates stock and item prices.
3. The subtotal is calculated from item prices.
4. Eligible combo pricing and coupon discounts are applied.
5. GST is calculated on the taxable amount.
6. Stock is reduced only for a valid atomic order.
7. The order, totals, payment fields, and status are saved to MongoDB.
8. The dashboard reads the order and inventory data.

Use the Postman collection or `GET /api/health` to verify that the API and database are connected.

## QR, UPI, and Storage Notes

- `public/js/customer/qr.js` generates the menu QR in the browser.
- QR access is a convenience gate, not secure authentication.
- UPI QR and UTR fields are part of the demo payment flow; UPI payments are not verified through a payment gateway.
- The owner dashboard requires an owner account/session for protected API operations.
- The static frontend may use browser storage for compatibility or migration, while MongoDB is the application data source for the server.

## Repository Target

The project name and database setup are designed for deployment in the `HCL_CANTEEN_SECOND` repository. Keep environment secrets in `.env`, not in source control. Use HTTPS and a persistent MongoDB service for production deployment.
