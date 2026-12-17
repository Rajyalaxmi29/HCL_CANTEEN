import { Router } from "express";
import { requireDbV1 } from "../middleware/requireDb.js";
import { withIdempotency } from "../middleware/idempotency.js";
import {
  createItem,
  getItem,
  listItems,
  softDeleteItem,
  updateItem,
} from "../controllers/itemsController.js";
import { cancelOrder, createOrder, listOrders } from "../controllers/ordersController.js";
import { getSalesReport } from "../controllers/reportsController.js";
import { listAuditLogs } from "../controllers/auditController.js";
import { importData } from "../controllers/importController.js";

export const v1Router = Router();

v1Router.use(requireDbV1);

// Items CRUD (soft delete on DELETE)
v1Router.get("/items", listItems);
v1Router.get("/items/:id", getItem);
v1Router.post("/items", withIdempotency, createItem);
v1Router.put("/items/:id", updateItem);
v1Router.patch("/items/:id", updateItem);
v1Router.delete("/items/:id", softDeleteItem);

// Orders (atomic stock + combo + coupon + GST + cancel)
v1Router.get("/orders", listOrders);
v1Router.post("/orders", withIdempotency, createOrder);
v1Router.patch("/orders/:id/cancel", withIdempotency, cancelOrder);

// Sales report (MongoDB aggregation pipeline)
v1Router.get("/reports/sales", getSalesReport);

// Audit trail
v1Router.get("/auditlogs", listAuditLogs);

// One-time / idempotent LocalStorage migration
v1Router.post("/import", withIdempotency, importData);
