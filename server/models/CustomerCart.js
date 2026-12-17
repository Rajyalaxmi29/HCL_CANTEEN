import mongoose from "mongoose";

const cartItemSchema = new mongoose.Schema(
  {
    itemId: { type: String, required: true },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const customerCartSchema = new mongoose.Schema(
  {
    customerId: { type: String, required: true, index: true },
    ownerEmail: { type: String, required: true, lowercase: true, index: true },
    items: { type: [cartItemSchema], default: [] },
  },
  { timestamps: true },
);

customerCartSchema.index({ customerId: 1, ownerEmail: 1 }, { unique: true });

export const CustomerCart = mongoose.model("CustomerCart", customerCartSchema);
