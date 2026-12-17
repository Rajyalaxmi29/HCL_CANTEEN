import { Order } from "../models/Order.js";
import { AppError } from "../middleware/errorHandler.js";
import {
  cancelAtomicCanteenOrder,
  createAtomicCanteenOrder,
  round2,
} from "../canteenCore.js";

function formatOrderV1(doc) {
  const items = (doc.items || []).map((item) => ({
    id: item.id || item.name,
    name: item.name,
    price: item.price,
    qty: item.quantity,
    amount: item.amount || round2(item.price * item.quantity),
    category: item.category || "General",
  }));
  return {
    _id: String(doc._id),
    id: doc.orderNumber,
    orderNumber: doc.orderNumber,
    orderDate: doc.orderDate || (doc.createdAt instanceof Date ? doc.createdAt.toISOString().slice(0, 10) : ""),
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt),
    items,
    subtotal: doc.subtotal || 0,
    comboCount: doc.comboCount || 0,
    comboDiscount: doc.comboDiscount || 0,
    couponCode: doc.couponCode || "",
    discount: doc.discount || 0,
    taxableAmount: doc.taxableAmount || 0,
    gst: doc.gst || 0,
    grandTotal: doc.grandTotal || 0,
    grandTotalPaise: doc.grandTotalPaise || 0,
    totalQty: doc.totalQty || 0,
    paymentMethod: doc.paymentMethod || "Pay at Counter",
    paymentStatus: doc.paymentStatus || "Due at counter",
    paymentRef: doc.paymentRef || "",
    status: doc.status || "Completed",
    cancelledAt: doc.cancelledAt instanceof Date ? doc.cancelledAt.toISOString() : null,
  };
}

export async function listOrders(req, res, next) {
  try {
    const filter = {
      isDeleted: { $ne: true },
      ...(req.query?.status ? { status: String(req.query.status) } : {}),
    };
    const docs = await Order.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: docs.map(formatOrderV1) });
  } catch (error) {
    next(error);
  }
}

export async function createOrder(req, res, next) {
  try {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const couponCode = String(req.body?.couponCode || "").trim().toUpperCase();
    const paymentMethod = req.body?.paymentMethod === "UPI" ? "UPI" : "Pay at Counter";
    const paymentRef = String(req.body?.paymentRef || "").trim();
    const ownerEmail = String(req.body?.ownerEmail || "system").trim().toLowerCase() || "system";

    const result = await createAtomicCanteenOrder({
      itemsInput: rawItems,
      couponCode,
      paymentMethod,
      paymentRef,
      ownerEmail,
      actor: "api-v1",
      method: req.method,
      path: req.originalUrl,
    });

    if (result.statusCode >= 400) {
      throw new AppError(
        result.statusCode,
        result.errorCode,
        result.body?.error || "Could not create order.",
      );
    }

    res.status(201).json({ success: true, data: result.body.order });
  } catch (error) {
    next(error);
  }
}

export async function cancelOrder(req, res, next) {
  try {
    const result = await cancelAtomicCanteenOrder(req.params.id, {
      actor: "api-v1",
      method: req.method,
      path: req.originalUrl,
    });

    if (result.statusCode >= 400) {
      throw new AppError(
        result.statusCode,
        result.errorCode,
        result.body?.error || "Could not cancel order.",
      );
    }

    res.json({ success: true, data: result.body });
  } catch (error) {
    next(error);
  }
}
