import { CanteenItem } from "../models/CanteenItem.js";
import { AppError } from "../middleware/errorHandler.js";
import {
  findCanteenItem,
  formatCanteenItem,
  recordAuditLog,
  syncCanteenItemsToActiveMenus,
  toPaise,
} from "../canteenCore.js";

export async function listItems(_req, res, next) {
  try {
    const docs = await CanteenItem.find({ isDeleted: { $ne: true } }).sort({ createdAt: 1 });
    res.json({ success: true, data: docs.map(formatCanteenItem) });
  } catch (error) {
    next(error);
  }
}

export async function getItem(req, res, next) {
  try {
    const doc = await findCanteenItem(req.params.id);
    if (!doc) {
      throw new AppError(404, "NOT_FOUND", "Item not found.");
    }
    res.json({ success: true, data: formatCanteenItem(doc) });
  } catch (error) {
    next(error);
  }
}

export async function createItem(req, res, next) {
  try {
    const name = String(req.body?.name || "").trim();
    const price = Number(req.body?.price);
    const stock = req.body?.stock !== undefined ? Number(req.body.stock) : 0;
    const category = String(req.body?.category || "General").trim() || "General";
    const foodType = String(req.body?.foodType || "General").trim() || "General";
    const description = String(req.body?.description || "");
    const image = typeof req.body?.image === "string" ? req.body.image : "";

    if (!name) throw new AppError(400, "VALIDATION_ERROR", "Item name is required.");
    if (!Number.isFinite(price) || price < 0) {
      throw new AppError(400, "VALIDATION_ERROR", "Valid non-negative price is required.");
    }
    if (!Number.isInteger(stock) || stock < 0) {
      throw new AppError(400, "VALIDATION_ERROR", "Stock must be a non-negative integer.");
    }

    const duplicate = await findCanteenItem(name, "");
    if (duplicate) {
      throw new AppError(409, "DUPLICATE", `Item "${name}" already exists.`);
    }

    const created = await CanteenItem.create({
      name,
      price,
      pricePaise: toPaise(price),
      stock,
      initialStock: stock,
      trackedStock: true,
      category,
      foodType,
      description,
      image,
      isDeleted: false,
    });

    const formatted = formatCanteenItem(created);
    await recordAuditLog({
      collection: "items",
      recordId: formatted.id,
      action: "CREATE",
      oldValue: null,
      newValue: { name: created.name, price: created.price, stock: created.stock },
      entityType: "item",
      entityId: formatted.id,
      actor: "api-v1",
    });

    res.status(201).json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
}

export async function updateItem(req, res, next) {
  try {
    const existing = await findCanteenItem(req.params.id);
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Item not found.");
    }

    const updates = {};
    if (req.body?.name !== undefined) {
      const nextName = String(req.body.name || "").trim();
      if (!nextName) throw new AppError(400, "VALIDATION_ERROR", "Item name cannot be empty.");
      const dup = await findCanteenItem(nextName, existing.ownerEmail || "");
      if (dup && String(dup._id) !== String(existing._id)) {
        throw new AppError(409, "DUPLICATE", `Item "${nextName}" already exists.`);
      }
      updates.name = nextName;
    }
    if (req.body?.price !== undefined) {
      const nextPrice = Number(req.body.price);
      if (!Number.isFinite(nextPrice) || nextPrice < 0) {
        throw new AppError(400, "VALIDATION_ERROR", "Price must be a valid non-negative number.");
      }
      updates.price = nextPrice;
      updates.pricePaise = toPaise(nextPrice);
    }
    if (req.body?.stock !== undefined) {
      const nextStock = Number(req.body.stock);
      if (!Number.isInteger(nextStock) || nextStock < 0) {
        throw new AppError(400, "VALIDATION_ERROR", "Stock must be a non-negative integer.");
      }
      updates.stock = nextStock;
      updates.trackedStock = true;
    }
    if (req.body?.category !== undefined) updates.category = String(req.body.category || "General").trim();
    if (req.body?.foodType !== undefined) updates.foodType = String(req.body.foodType || "General").trim();
    if (req.body?.description !== undefined) updates.description = String(req.body.description || "");
    if (req.body?.image !== undefined) updates.image = String(req.body.image || "");

    const oldSnapshot = { name: existing.name, price: existing.price, stock: existing.stock };
    const updated = await CanteenItem.findByIdAndUpdate(existing._id, { $set: updates }, { new: true });
    await syncCanteenItemsToActiveMenus(updated.ownerEmail);

    const formatted = formatCanteenItem(updated);
    await recordAuditLog({
      collection: "items",
      recordId: formatted.id,
      action: "UPDATE",
      oldValue: oldSnapshot,
      newValue: { name: updated.name, price: updated.price, stock: updated.stock },
      entityType: "item",
      entityId: formatted.id,
      actor: "api-v1",
      details: { previous: oldSnapshot, updates },
    });

    res.json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
}

export async function softDeleteItem(req, res, next) {
  try {
    const existing = await findCanteenItem(req.params.id);
    if (!existing) {
      throw new AppError(404, "NOT_FOUND", "Item not found.");
    }

    const oldSnapshot = { name: existing.name, price: existing.price, stock: existing.stock, isDeleted: false };
    await CanteenItem.findByIdAndUpdate(existing._id, { $set: { isDeleted: true } });

    await recordAuditLog({
      collection: "items",
      recordId: String(existing._id),
      action: "DELETE",
      oldValue: oldSnapshot,
      newValue: { ...oldSnapshot, isDeleted: true },
      entityType: "item",
      entityId: String(existing._id),
      actor: "api-v1",
    });

    res.json({
      success: true,
      data: { id: String(existing._id), name: existing.name, isDeleted: true },
    });
  } catch (error) {
    next(error);
  }
}
