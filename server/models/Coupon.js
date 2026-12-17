import mongoose from "mongoose";

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    discountRate: { type: Number, required: true, default: 0.1, min: 0, max: 1 },
    minSubtotal: { type: Number, required: true, default: 300, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, collection: "coupons" },
);

export const Coupon = mongoose.model("Coupon", couponSchema);
