import "dotenv/config";
import mongoose from "mongoose";
import { connectToMongoDB } from "../db.js";
import { CanteenItem } from "../models/CanteenItem.js";
import { Order } from "../models/Order.js";
import { AuditLog } from "../models/AuditLog.js";
import { IdempotencyKey } from "../models/IdempotencyKey.js";
import { Coupon } from "../models/Coupon.js";
import { ensureDefaultCoupons, recordAuditLog, toPaise } from "../canteenCore.js";

const SAMPLE_ITEMS = [
  { name: "Veg Biryani", legacyId: "F101", price: 120, stock: 10, category: "Meals", foodType: "Veg" },
  { name: "Masala Dosa", legacyId: "F102", price: 60, stock: 10, category: "Meals", foodType: "Veg" },
  { name: "Tea", legacyId: "F103", price: 10, stock: 20, category: "Drinks", foodType: "General" },
];

async function runSeed() {
  await connectToMongoDB();
  if (mongoose.connection.readyState !== 1) {
    console.error("Cannot seed: MongoDB is not connected.");
    process.exit(1);
  }

  await CanteenItem.syncIndexes();
  await Order.syncIndexes();
  await Coupon.syncIndexes();
  await AuditLog.syncIndexes();
  await IdempotencyKey.syncIndexes();

  await CanteenItem.deleteMany({ ownerEmail: "" });
  await Order.deleteMany({ ownerEmail: "system" });
  await AuditLog.deleteMany({});
  await IdempotencyKey.deleteMany({});
  await ensureDefaultCoupons();

  for (const item of SAMPLE_ITEMS) {
    const created = await CanteenItem.create({
      ...item,
      ownerEmail: "",
      pricePaise: toPaise(item.price),
      initialStock: item.stock,
      trackedStock: true,
      isDeleted: false,
    });
    await recordAuditLog({
      collection: "items",
      recordId: String(created._id),
      action: "CREATE",
      oldValue: null,
      newValue: { name: created.name, price: created.price, stock: created.stock },
      entityType: "item",
      entityId: String(created._id),
      actor: "seed",
    });
  }

  console.log("Database reset to Phase 2 sample data: Veg Biryani (120, 10), Masala Dosa (60, 10), Tea (10, 20), coupon HCL10.");
  await mongoose.disconnect();
}

void runSeed();
