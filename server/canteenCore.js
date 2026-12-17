import crypto from "node:crypto";
import mongoose from "mongoose";
import { CanteenItem } from "./models/CanteenItem.js";
import { Coupon } from "./models/Coupon.js";
import { AuditLog } from "./models/AuditLog.js";
import { IdempotencyKey } from "./models/IdempotencyKey.js";
import { Order } from "./models/Order.js";
import { Menu } from "./models/Menu.js";

export const COMBO_PRICE = 115;
export const COMBO_PRICE_PAISE = 11500;
export const GST_RATE = 0.05;

export const toPaise = (rupees) => Math.round(Number(rupees || 0) * 100);
export const fromPaise = (paise) => Math.round(Number(paise || 0)) / 100;
export const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const formatYyyyMmDd = (date = new Date()) =>
  (date instanceof Date ? date : new Date(date)).toISOString().slice(0, 10);

export async function ensureDefaultCoupons() {
  const defaults = [
    { code: "HCL10", discountRate: 0.1, minSubtotal: 300, active: true },
    { code: "GCET10", discountRate: 0.1, minSubtotal: 300, active: true },
  ];
  for (const coupon of defaults) {
    await Coupon.updateOne(
      { code: coupon.code },
      { $setOnInsert: coupon },
      { upsert: true },
    );
  }
}

export async function recordAuditLog({
  collection = "",
  recordId = "",
  action,
  oldValue = null,
  newValue = null,
  entityType = "",
  entityId = "",
  actor = "system",
  details = {},
}) {
  try {
    const resolvedCollection = collection || (entityType === "order" ? "orders" : entityType === "item" ? "items" : entityType);
    const resolvedRecordId = String(recordId || entityId || "");
    const now = new Date();
    await AuditLog.create({
      collection: resolvedCollection,
      recordId: resolvedRecordId,
      action,
      oldValue,
      newValue,
      time: now,
      entityType: entityType || resolvedCollection,
      entityId: resolvedRecordId,
      actor,
      details,
      createdAt: now,
    });
  } catch (error) {
    console.error("Audit log error:", error);
  }
}

export function formatCanteenItem(doc) {
  return {
    id: String(doc._id),
    legacyId: doc.legacyId || "",
    name: doc.name,
    price: doc.price,
    pricePaise: typeof doc.pricePaise === "number" && doc.pricePaise > 0 ? doc.pricePaise : toPaise(doc.price),
    stock: doc.stock,
    initialStock: doc.initialStock,
    trackedStock: doc.trackedStock !== false,
    category: doc.category || "General",
    foodType: doc.foodType || "General",
    description: doc.description || "",
    image: doc.image || "",
    isDeleted: Boolean(doc.isDeleted),
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : undefined,
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : undefined,
  };
}

export async function findCanteenItem(identifier, ownerEmail = null, includeDeleted = false) {
  const raw = String(identifier || "").trim();
  if (!raw) return null;
  const scope = {
    ...(ownerEmail !== null && ownerEmail !== undefined
      ? { ownerEmail: String(ownerEmail).trim().toLowerCase() }
      : {}),
    ...(includeDeleted ? {} : { isDeleted: { $ne: true } }),
  };

  if (mongoose.Types.ObjectId.isValid(raw)) {
    const byId = await CanteenItem.findOne({ _id: raw, ...scope });
    if (byId) return byId;
  }
  const byLegacy = await CanteenItem.findOne({ legacyId: raw, ...scope });
  if (byLegacy) return byLegacy;

  const escaped = raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return CanteenItem.findOne({ name: new RegExp(`^${escaped}$`, "i"), ...scope });
}

export async function syncMenuItemsToCollection(menuDoc) {
  if (!menuDoc) return;
  const itemsMap = menuDoc.itemsByCategory || {};
  const ownerEmail = String(menuDoc.ownerEmail || "").toLowerCase();

  const activeLegacyIds = [];
  for (const [key, list] of Object.entries(itemsMap)) {
    if (!Array.isArray(list)) continue;
    const fallbackCategory = key.replace(/-(Veg|Non-Veg|General)$/, "");
    for (const rawItem of list) {
      if (!rawItem || !rawItem.name) continue;
      const cleanName = String(rawItem.name).trim();
      const price = Number(rawItem.price);
      if (!cleanName || !Number.isFinite(price) || price < 0) continue;
      if (rawItem.id) activeLegacyIds.push(String(rawItem.id));

      const hasStock = typeof rawItem.stock === "number" && Number.isFinite(rawItem.stock);
      const escaped = cleanName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      let existing = rawItem.id
        ? await CanteenItem.findOne({ ownerEmail, legacyId: String(rawItem.id), isDeleted: { $ne: true } })
        : null;
      if (!existing) {
        existing = await CanteenItem.findOne({ ownerEmail, name: new RegExp(`^${escaped}$`, "i"), isDeleted: { $ne: true } });
      }

      if (existing) {
        const updateFields = {
          name: cleanName,
          price,
          pricePaise: toPaise(price),
          category: String(rawItem.category || fallbackCategory || existing.category || "General"),
          foodType: String(rawItem.foodType || existing.foodType || "General"),
          description: String(rawItem.description || ""),
          image: typeof rawItem.image === "string" ? rawItem.image : existing.image,
          isDeleted: false,
          ...(rawItem.id ? { legacyId: String(rawItem.id) } : {}),
          ...(ownerEmail ? { ownerEmail } : {}),
        };
        if (hasStock) {
          updateFields.stock = Math.max(0, Math.floor(rawItem.stock));
          updateFields.trackedStock = true;
          if (!existing.trackedStock) {
            updateFields.initialStock = Math.max(0, Math.floor(rawItem.stock));
          }
        }
        await CanteenItem.findByIdAndUpdate(existing._id, { $set: updateFields });
      } else {
        await CanteenItem.create({
          name: cleanName,
          legacyId: rawItem.id ? String(rawItem.id) : "",
          ownerEmail,
          price,
          pricePaise: toPaise(price),
          stock: hasStock ? Math.max(0, Math.floor(rawItem.stock)) : 0,
          initialStock: hasStock ? Math.max(0, Math.floor(rawItem.stock)) : 0,
          trackedStock: hasStock,
          category: String(rawItem.category || fallbackCategory || "General"),
          foodType: String(rawItem.foodType || "General"),
          description: String(rawItem.description || ""),
          image: typeof rawItem.image === "string" ? rawItem.image : "",
          isDeleted: false,
        });
      }
    }
  }

  if (ownerEmail) {
    await CanteenItem.updateMany(
      {
        ownerEmail,
        legacyId: { $ne: "", $nin: activeLegacyIds },
        isDeleted: { $ne: true },
      },
      { $set: { isDeleted: true } },
    );
  }
}

export async function syncCanteenItemsToActiveMenus(ownerEmail = "") {
  const allItems = await CanteenItem.find({ isDeleted: { $ne: true } });
  const byLegacy = new Map();
  const byName = new Map();
  for (const item of allItems) {
    if (item.legacyId) byLegacy.set(item.legacyId, item);
    byName.set(item.name.trim().toLowerCase(), item);
  }

  const query = ownerEmail ? { ownerEmail: ownerEmail.toLowerCase() } : {};
  const menus = await Menu.find(query);
  for (const menuDoc of menus) {
    let changed = false;
    const updatedMap = { ...(menuDoc.itemsByCategory || {}) };
    for (const [key, list] of Object.entries(updatedMap)) {
      if (!Array.isArray(list)) continue;
      updatedMap[key] = list.map((raw) => {
        if (!raw) return raw;
        const matched =
          (raw.id && byLegacy.get(String(raw.id)))
          || (raw.name && byName.get(String(raw.name).trim().toLowerCase()));
        if (!matched) return raw;
        changed = true;
        return {
          ...raw,
          name: matched.name,
          price: String(matched.price),
          ...(matched.trackedStock !== false
            ? { stock: matched.stock, initialStock: matched.initialStock }
            : {}),
        };
      });
    }
    if (changed) {
      await Menu.findOneAndUpdate(
        { _id: menuDoc._id },
        { $set: { itemsByCategory: updatedMap } },
      );
    }
  }
}

function isVegBiryani(line) {
  const name = String(line.name || "").trim().toLowerCase();
  return name === "veg biryani" || line.legacyId === "F101" || line.id === "F101";
}

function isTea(line) {
  const name = String(line.name || "").trim().toLowerCase();
  return name === "tea" || line.legacyId === "F103" || line.id === "F103";
}

export async function calculateOrderBilling(lines, couponCode = "") {
  const subtotalPaise = lines.reduce((sum, line) => sum + toPaise(line.price) * line.qty, 0);

  let biryaniQty = 0;
  let biryaniPricePaise = 0;
  let teaQty = 0;
  let teaPricePaise = 0;

  for (const line of lines) {
    if (isVegBiryani(line)) {
      biryaniQty += line.qty;
      biryaniPricePaise = toPaise(line.price);
    } else if (isTea(line)) {
      teaQty += line.qty;
      teaPricePaise = toPaise(line.price);
    }
  }

  const comboCount = Math.min(biryaniQty, teaQty);
  const comboSavingPaise = comboCount > 0
    ? Math.max(0, comboCount * (biryaniPricePaise + teaPricePaise - COMBO_PRICE_PAISE))
    : 0;
  const afterComboPaise = subtotalPaise - comboSavingPaise;

  const normalizedCoupon = String(couponCode || "").trim().toUpperCase();
  let couponApplied = false;
  let discountPaise = 0;
  let appliedCode = "";

  if (normalizedCoupon) {
    const couponDoc = await Coupon.findOne({ code: normalizedCoupon, active: true });
    if (couponDoc && afterComboPaise >= toPaise(couponDoc.minSubtotal)) {
      couponApplied = true;
      appliedCode = couponDoc.code;
      discountPaise = Math.round(afterComboPaise * couponDoc.discountRate);
    }
  }

  const taxablePaise = afterComboPaise - discountPaise;
  const gstPaise = Math.round(taxablePaise * GST_RATE);
  const grandTotalPaise = taxablePaise + gstPaise;
  const totalQty = lines.reduce((sum, line) => sum + line.qty, 0);

  return {
    subtotal: fromPaise(subtotalPaise),
    comboCount,
    comboPrice: COMBO_PRICE,
    comboDiscount: fromPaise(comboSavingPaise),
    afterCombo: fromPaise(afterComboPaise),
    couponApplied,
    couponCode: appliedCode,
    discount: fromPaise(discountPaise),
    taxableAmount: fromPaise(taxablePaise),
    gst: fromPaise(gstPaise),
    grandTotal: fromPaise(grandTotalPaise),
    grandTotalPaise,
    totalQty,
  };
}

export async function createAtomicCanteenOrder({
  itemsInput,
  couponCode = "",
  paymentMethod = "Pay at Counter",
  paymentRef = "",
  ownerEmail = "system",
  actor = "customer",
  idempotencyKey = "",
  method = "POST",
  path = "/orders",
}) {
  if (idempotencyKey) {
    const existingIdem = await IdempotencyKey.findOne({ key: idempotencyKey });
    if (existingIdem) {
      return {
        statusCode: existingIdem.statusCode,
        body: existingIdem.responseBody,
        replayed: true,
      };
    }
  }

  if (!Array.isArray(itemsInput) || itemsInput.length === 0) {
    return {
      statusCode: 400,
      errorCode: "VALIDATION_ERROR",
      body: { error: "Order must include at least one item." },
    };
  }

  if (paymentMethod === "UPI") {
    if (!/^\d{12}$/.test(paymentRef)) {
      return {
        statusCode: 400,
        errorCode: "VALIDATION_ERROR",
        body: { error: "Enter the 12-digit UPI reference (UTR) number from your payment app." },
      };
    }
    const dupRef = await Order.findOne({
      ownerEmail,
      paymentRef,
      status: { $ne: "Cancelled" },
      isDeleted: { $ne: true },
    });
    if (dupRef) {
      return {
        statusCode: 409,
        errorCode: "DUPLICATE",
        body: { error: "This reference number was already used for another order." },
      };
    }
  }

  const itemScopeOwner = ownerEmail && ownerEmail !== "system" ? ownerEmail : null;
  const requestedMap = new Map();
  for (const entry of itemsInput) {
    const identifier = String(entry?.itemId || entry?.id || entry?.name || "").trim();
    const qty = Number(entry?.qty ?? entry?.quantity);
    if (!identifier || !Number.isInteger(qty) || qty < 1) {
      return {
        statusCode: 400,
        errorCode: "VALIDATION_ERROR",
        body: { error: "Each item requires a valid identifier and integer qty >= 1." },
      };
    }
    const doc = await findCanteenItem(identifier, itemScopeOwner);
    if (!doc) {
      return {
        statusCode: 404,
        errorCode: "NOT_FOUND",
        body: { error: `Item "${identifier}" not found in MongoDB items collection.`, stockAdjusted: true },
      };
    }
    const key = String(doc._id);
    const existing = requestedMap.get(key) || { doc, qty: 0 };
    existing.qty += qty;
    requestedMap.set(key, existing);
  }

  const reservations = [];
  const rollbackReservations = async () => {
    for (const resv of reservations) {
      if (resv.trackedStock) {
        await CanteenItem.findByIdAndUpdate(resv.doc._id, { $inc: { stock: resv.qty } });
      }
    }
  };

  for (const { doc, qty } of requestedMap.values()) {
    const updated = await CanteenItem.findOneAndUpdate(
      { _id: doc._id, stock: { $gte: qty }, isDeleted: { $ne: true } },
      { $inc: { stock: -qty } },
      { new: true },
    );
    if (!updated) {
      await rollbackReservations();
      return {
        statusCode: 409,
        errorCode: "OUT_OF_STOCK",
        body: {
          error: `Insufficient stock for "${doc.name}".`,
          itemName: doc.name,
          stockAdjusted: true,
        },
      };
    }
    reservations.push({ doc: updated, qty, trackedStock: true });
  }

  const billingLines = reservations.map(({ doc, qty }) => ({
    id: String(doc._id),
    legacyId: doc.legacyId || "",
    name: doc.name,
    price: doc.price,
    qty,
    category: doc.category || "General",
  }));

  const bill = await calculateOrderBilling(billingLines, couponCode);
  const now = new Date();
  const orderNumber = `ORD-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

  const orderItems = billingLines.map((line) => ({
    id: line.legacyId || line.id,
    name: line.name,
    quantity: line.qty,
    price: line.price,
    pricePaise: toPaise(line.price),
    amount: round2(line.price * line.qty),
    amountPaise: toPaise(line.price) * line.qty,
    category: line.category,
  }));

  const resolvedOwnerEmail = ownerEmail || reservations[0]?.doc?.ownerEmail || "system";

  const created = await Order.create({
    ownerEmail: resolvedOwnerEmail,
    orderNumber,
    orderDate: formatYyyyMmDd(now),
    createdAt: now,
    tableId: "COUNTER",
    items: orderItems,
    subtotal: bill.subtotal,
    comboCount: bill.comboCount,
    comboPrice: bill.comboPrice,
    comboDiscount: bill.comboDiscount,
    couponCode: bill.couponCode,
    discount: bill.discount,
    taxableAmount: bill.taxableAmount,
    gst: bill.gst,
    grandTotal: bill.grandTotal,
    grandTotalPaise: bill.grandTotalPaise,
    totalQty: bill.totalQty,
    paymentMethod,
    paymentStatus: paymentMethod === "UPI" ? "Paid" : "Due at counter",
    paymentRef: paymentMethod === "UPI" ? paymentRef : "",
    isDeleted: false,
    status: "Completed",
  });

  await syncCanteenItemsToActiveMenus(resolvedOwnerEmail);

  const responseOrder = {
    _id: String(created._id),
    id: created.orderNumber,
    orderNumber: created.orderNumber,
    orderDate: created.orderDate,
    date: created.createdAt instanceof Date ? created.createdAt.toISOString() : String(created.createdAt),
    createdAt: created.createdAt instanceof Date ? created.createdAt.toISOString() : String(created.createdAt),
    items: orderItems.map((i) => ({
      id: i.id,
      name: i.name,
      price: i.price,
      qty: i.quantity,
      quantity: i.quantity,
      amount: i.amount,
      category: i.category,
    })),
    subtotal: created.subtotal,
    comboCount: created.comboCount,
    comboDiscount: created.comboDiscount,
    couponCode: created.couponCode,
    discount: created.discount,
    taxableAmount: created.taxableAmount,
    gst: created.gst,
    grandTotal: created.grandTotal,
    grandTotalPaise: created.grandTotalPaise,
    totalQty: created.totalQty,
    paymentMethod: created.paymentMethod,
    paymentStatus: created.paymentStatus,
    paymentRef: created.paymentRef,
    status: created.status,
  };

  await recordAuditLog({
    collection: "orders",
    recordId: String(created._id),
    action: "CREATE",
    oldValue: null,
    newValue: { orderNumber: created.orderNumber, grandTotal: created.grandTotal, items: orderItems },
    entityType: "order",
    entityId: created.orderNumber,
    actor,
    details: { orderObjectId: String(created._id), grandTotal: created.grandTotal, items: orderItems },
  });

  const responseBody = { order: responseOrder };

  if (idempotencyKey) {
    try {
      await IdempotencyKey.create({
        key: idempotencyKey,
        method,
        path,
        statusCode: 201,
        responseBody,
      });
    } catch {
      // Ignore duplicate idempotency write races.
    }
  }

  return { statusCode: 201, body: responseBody };
}

export async function cancelAtomicCanteenOrder(idOrOrderNumber, {
  actor = "system",
  idempotencyKey = "",
  method = "PATCH",
  path = "/orders/cancel",
} = {}) {
  if (idempotencyKey) {
    const existingIdem = await IdempotencyKey.findOne({ key: idempotencyKey });
    if (existingIdem) {
      return { statusCode: existingIdem.statusCode, body: existingIdem.responseBody, replayed: true };
    }
  }

  const raw = String(idOrOrderNumber || "").trim();
  if (!raw) {
    return { statusCode: 400, errorCode: "VALIDATION_ERROR", body: { error: "Order ID is required." } };
  }

  const lookupQuery = mongoose.Types.ObjectId.isValid(raw)
    ? { $or: [{ _id: raw }, { orderNumber: raw }], isDeleted: { $ne: true } }
    : { orderNumber: raw, isDeleted: { $ne: true } };

  const existing = await Order.findOne(lookupQuery);
  if (!existing) {
    return { statusCode: 404, errorCode: "NOT_FOUND", body: { error: `Order "${raw}" not found.` } };
  }

  const cancelled = await Order.findOneAndUpdate(
    { _id: existing._id, status: { $ne: "Cancelled" }, isDeleted: { $ne: true } },
    { $set: { status: "Cancelled", cancelledAt: new Date() } },
    { new: true },
  );

  if (!cancelled) {
    return {
      statusCode: 409,
      errorCode: "ALREADY_CANCELLED",
      body: { error: "Order has already been cancelled." },
    };
  }

  const restored = [];
  const cancelScopeOwner = cancelled.ownerEmail && cancelled.ownerEmail !== "system" ? cancelled.ownerEmail : null;
  for (const item of cancelled.items || []) {
    const doc = await findCanteenItem(item.id || item.name, cancelScopeOwner, true);
    if (doc && doc.trackedStock !== false) {
      const updatedItem = await CanteenItem.findByIdAndUpdate(
        doc._id,
        { $inc: { stock: item.quantity } },
        { new: true },
      );
      restored.push({ name: doc.name, quantityRestored: item.quantity, newStock: updatedItem?.stock });
    }
  }

  await syncCanteenItemsToActiveMenus(cancelled.ownerEmail);

  await recordAuditLog({
    collection: "orders",
    recordId: String(cancelled._id),
    action: "CANCEL",
    oldValue: { status: existing.status },
    newValue: { status: "Cancelled", restoredItems: restored },
    entityType: "order",
    entityId: cancelled.orderNumber,
    actor,
    details: {
      orderObjectId: String(cancelled._id),
      grandTotalExcluded: cancelled.grandTotal,
      restoredItems: restored,
    },
  });

  const responseBody = {
    order: {
      _id: String(cancelled._id),
      id: cancelled.orderNumber,
      orderNumber: cancelled.orderNumber,
      status: cancelled.status,
      cancelledAt: cancelled.cancelledAt instanceof Date ? cancelled.cancelledAt.toISOString() : cancelled.cancelledAt,
      grandTotal: cancelled.grandTotal,
    },
    restoredItems: restored,
  };

  if (idempotencyKey) {
    try {
      await IdempotencyKey.create({
        key: idempotencyKey,
        method,
        path,
        statusCode: 200,
        responseBody,
      });
    } catch {
      // Ignore duplicate idempotency write races.
    }
  }

  return { statusCode: 200, body: responseBody };
}

export async function getSalesReportData(ownerEmail = "") {
  const matchStage = {
    ...(ownerEmail ? { ownerEmail: ownerEmail.toLowerCase() } : {}),
    status: { $ne: "Cancelled" },
    isDeleted: { $ne: true },
  };

  const summaryPipeline = [
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalRevenuePaise: {
          $sum: {
            $cond: [
              { $gt: ["$grandTotalPaise", 0] },
              "$grandTotalPaise",
              { $round: [{ $multiply: ["$grandTotal", 100] }, 0] },
            ],
          },
        },
        averageOrderValuePaise: {
          $avg: {
            $cond: [
              { $gt: ["$grandTotalPaise", 0] },
              "$grandTotalPaise",
              { $round: [{ $multiply: ["$grandTotal", 100] }, 0] },
            ],
          },
        },
      },
    },
  ];

  const itemsPipeline = [
    { $match: matchStage },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.name",
        quantitySold: { $sum: "$items.quantity" },
      },
    },
    { $sort: { quantitySold: -1, _id: 1 } },
  ];

  const [summaryRows, itemRows] = await Promise.all([
    Order.aggregate(summaryPipeline),
    Order.aggregate(itemsPipeline),
  ]);

  const summary = summaryRows[0] || {
    totalOrders: 0,
    totalRevenuePaise: 0,
    averageOrderValuePaise: 0,
  };

  const itemsSold = itemRows.map((row) => ({
    name: row._id,
    quantitySold: row.quantitySold,
  }));
  const totalItemsSold = itemsSold.reduce((acc, row) => acc + row.quantitySold, 0);
  const quantityByItem = Object.fromEntries(itemsSold.map((r) => [r.name, r.quantitySold]));

  return {
    totalOrders: summary.totalOrders,
    totalItemsSold,
    totalRevenue: fromPaise(summary.totalRevenuePaise),
    averageOrderValue: fromPaise(Math.round(summary.averageOrderValuePaise || 0)),
    quantityByItem,
    itemsSold,
    pipelines: { summaryPipeline, itemsPipeline },
  };
}

export async function importLocalStorageData(payload = {}, actor = "import") {
  const rawMenu = Array.isArray(payload.menu)
    ? payload.menu
    : Array.isArray(payload.items)
      ? payload.items
      : [];
  const rawOrders = Array.isArray(payload.orders) ? payload.orders : [];

  let importedItems = 0;
  let skippedItems = 0;
  let importedOrders = 0;
  let skippedOrders = 0;

  for (const entry of rawMenu) {
    const name = String(entry?.name || "").trim();
    const price = Number(entry?.price);
    const stock = entry?.stock !== undefined ? Number(entry.stock) : 0;
    if (!name || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
      skippedItems += 1;
      continue;
    }

    const existing = await findCanteenItem(name, "");
    if (existing) {
      skippedItems += 1;
      continue;
    }

    const created = await CanteenItem.create({
      name,
      legacyId: entry?.id ? String(entry.id) : "",
      ownerEmail: "",
      price,
      pricePaise: toPaise(price),
      stock,
      initialStock: typeof entry?.initialStock === "number" ? Math.max(0, Math.floor(entry.initialStock)) : stock,
      trackedStock: true,
      category: String(entry?.category || "General"),
      foodType: String(entry?.foodType || "General"),
      description: String(entry?.description || ""),
      image: typeof entry?.image === "string" ? entry.image : "",
      isDeleted: false,
    });
    importedItems += 1;

    await recordAuditLog({
      collection: "items",
      recordId: String(created._id),
      action: "CREATE",
      oldValue: null,
      newValue: { name: created.name, price: created.price, stock: created.stock },
      entityType: "item",
      entityId: String(created._id),
      actor,
    });
  }

  for (const rawOrder of rawOrders) {
    const orderNumber = String(rawOrder?.id || rawOrder?.orderNumber || "").trim();
    if (!orderNumber) {
      skippedOrders += 1;
      continue;
    }
    const existingOrder = await Order.findOne({ ownerEmail: "system", orderNumber });
    if (existingOrder) {
      skippedOrders += 1;
      continue;
    }

    const orderItems = Array.isArray(rawOrder?.items)
      ? rawOrder.items.map((i) => ({
          id: String(i?.id || ""),
          name: String(i?.name || "Item"),
          quantity: Math.max(1, Math.floor(Number(i?.qty ?? i?.quantity ?? 1))),
          price: Number(i?.price || 0),
          pricePaise: toPaise(i?.price || 0),
          amount: round2(Number(i?.amount || Number(i?.price || 0) * Number(i?.qty ?? i?.quantity ?? 1))),
          amountPaise: toPaise(i?.amount || Number(i?.price || 0) * Number(i?.qty ?? i?.quantity ?? 1)),
          category: String(i?.category || "General"),
        }))
      : [];

    const createdAt = rawOrder?.date ? new Date(rawOrder.date) : new Date();
    const grandTotal = Number(rawOrder?.grandTotal || 0);
    const created = await Order.create({
      ownerEmail: "system",
      orderNumber,
      orderDate: formatYyyyMmDd(createdAt),
      createdAt,
      tableId: "COUNTER",
      items: orderItems,
      subtotal: Number(rawOrder?.subtotal || 0),
      comboCount: Number(rawOrder?.comboCount || 0),
      comboPrice: COMBO_PRICE,
      comboDiscount: Number(rawOrder?.comboDiscount || 0),
      couponCode: String(rawOrder?.couponCode || ""),
      discount: Number(rawOrder?.discount || 0),
      taxableAmount: Number(rawOrder?.taxableAmount || 0),
      gst: Number(rawOrder?.gst || 0),
      grandTotal,
      grandTotalPaise: toPaise(grandTotal),
      totalQty: Number(rawOrder?.totalQty || orderItems.reduce((s, i) => s + i.quantity, 0)),
      paymentMethod: String(rawOrder?.paymentMethod || "Pay at Counter"),
      paymentStatus: String(rawOrder?.paymentStatus || "Due at counter"),
      paymentRef: String(rawOrder?.paymentRef || ""),
      status: rawOrder?.status === "Cancelled" ? "Cancelled" : "Completed",
      isDeleted: false,
    });
    importedOrders += 1;

    await recordAuditLog({
      collection: "orders",
      recordId: String(created._id),
      action: "CREATE",
      oldValue: null,
      newValue: { orderNumber: created.orderNumber, grandTotal: created.grandTotal },
      entityType: "order",
      entityId: String(created._id),
      actor,
    });
  }

  return { importedItems, skippedItems, importedOrders, skippedOrders };
}
