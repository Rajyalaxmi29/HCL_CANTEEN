import mongoose from "mongoose";

const canteenItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    legacyId: { type: String, default: "", index: true },
    ownerEmail: { type: String, default: "", lowercase: true, index: true },
    price: { type: Number, required: true, min: 0 },
    pricePaise: { type: Number, default: 0, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    initialStock: { type: Number, default: 0, min: 0 },
    trackedStock: { type: Boolean, default: true },
    category: { type: String, default: "General" },
    foodType: { type: String, default: "General" },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true, collection: "items" },
);

canteenItemSchema.index(
  { ownerEmail: 1, name: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } },
);

export const CanteenItem = mongoose.model("CanteenItem", canteenItemSchema);
