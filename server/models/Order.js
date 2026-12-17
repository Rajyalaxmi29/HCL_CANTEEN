import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    id: { type: String, default: "" },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
    pricePaise: { type: Number, default: 0, min: 0 },
    amount: { type: Number, default: 0 },
    amountPaise: { type: Number, default: 0 },
    category: { type: String, default: "General" },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    ownerEmail: { type: String, default: "system", lowercase: true, index: true },
    orderNumber: { type: String, required: true },
    orderDate: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    createdAt: { type: Date, default: Date.now },
    tableId: { type: String, default: "COUNTER" },
    items: { type: [orderItemSchema], default: [] },
    subtotal: { type: Number, default: 0 },
    comboCount: { type: Number, default: 0 },
    comboPrice: { type: Number, default: 115 },
    comboDiscount: { type: Number, default: 0 },
    couponCode: { type: String, default: "" },
    discount: { type: Number, default: 0 },
    taxableAmount: { type: Number, default: 0 },
    gst: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    grandTotalPaise: { type: Number, default: 0 },
    totalQty: { type: Number, default: 0 },
    paymentMethod: { type: String, default: "Pay at Counter" },
    paymentStatus: { type: String, default: "Due at counter" },
    paymentRef: { type: String, default: "" },
    cancelledAt: { type: Date, default: null },
    isDeleted: { type: Boolean, default: false, index: true },
    status: {
      type: String,
      enum: ["Pending", "Preparing", "Ready", "Out for delivery", "Completed", "Cancelled"],
      default: "Completed",
    },
  },
  { timestamps: false },
);

orderSchema.index({ ownerEmail: 1, orderNumber: 1 }, { unique: true });
orderSchema.index({ status: 1, createdAt: -1 });

export const Order = mongoose.model("Order", orderSchema);
