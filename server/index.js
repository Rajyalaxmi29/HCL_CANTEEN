import "dotenv/config";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import { connectToMongoDB, getDbStatus, isDbConnected } from "./db.js";
import { OwnerAccount } from "./models/OwnerAccount.js";
import { Menu } from "./models/Menu.js";
import { Order } from "./models/Order.js";
import { CustomerCart } from "./models/CustomerCart.js";
import { CanteenItem } from "./models/CanteenItem.js";
import { Coupon } from "./models/Coupon.js";
import { AuditLog } from "./models/AuditLog.js";
import { IdempotencyKey } from "./models/IdempotencyKey.js";
import { v1Router } from "./routes/v1Routes.js";
import { v1ErrorHandler } from "./middleware/errorHandler.js";
import { listAuditLogs } from "./controllers/auditController.js";
import { importData } from "./controllers/importController.js";
import { seedOwnerDataIfEmpty } from "./seedDefaults.js";
import {
  cancelAtomicCanteenOrder,
  createAtomicCanteenOrder,
  ensureDefaultCoupons,
  findCanteenItem,
  formatCanteenItem,
  getSalesReportData,
  recordAuditLog,
  round2,
  syncCanteenItemsToActiveMenus,
  syncMenuItemsToCollection,
  toPaise,
} from "./canteenCore.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const canteenPublicDir = path.resolve(__dirname, "../public");

const app = express();
const PORT = Number(process.env.PORT || 5000);
const SESSION_COOKIE = "canteen_session";
const CUSTOMER_COOKIE = "canteen_customer_id";
const SESSION_SECRET = process.env.SESSION_SECRET || "smart-canteen-dev-session-secret";

const BUILT_IN_TEMPLATES = [
  { id: "template1", name: "Classic", baseTemplate: "template1" },
  { id: "template2", name: "Modern", baseTemplate: "template2" },
  { id: "template3", name: "Midnight", baseTemplate: "template3" },
  { id: "template4", name: "Fresh", baseTemplate: "template4" },
  { id: "template5", name: "Elegant", baseTemplate: "template5" },
  { id: "template6", name: "Minimal", baseTemplate: "template6" },
];

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "15mb" }));

let initPromise = null;
async function ensureInitialized() {
  if (isDbConnected()) return;
  if (!initPromise) {
    initPromise = (async () => {
      await connectToMongoDB();
      if (isDbConnected()) {
        await ensureDefaultCoupons();
        await CanteenItem.updateMany({ isDeleted: { $exists: false } }, { $set: { isDeleted: false } });
        await Order.updateMany({ isDeleted: { $exists: false } }, { $set: { isDeleted: false } });
        await Promise.all([
          CanteenItem.syncIndexes(),
          Order.syncIndexes(),
          Coupon.syncIndexes(),
          AuditLog.syncIndexes(),
          IdempotencyKey.syncIndexes(),
        ]).catch((err) => console.error("Index sync warning:", err));
      }
    })().finally(() => {
      if (!isDbConnected()) initPromise = null;
    });
  }
  await initPromise;
}

app.use(async (req, _res, next) => {
  if (
    req.path.startsWith("/api")
    || req.path.startsWith("/items")
    || req.path.startsWith("/orders")
    || req.path.startsWith("/reports")
    || req.path.startsWith("/auditlogs")
    || req.path.startsWith("/import")
  ) {
    await ensureInitialized();
  }
  next();
});

app.use("/canteen", express.static(canteenPublicDir));
app.use(express.static(canteenPublicDir));

const template1Path = path.resolve(canteenPublicDir, "assets/images/template1.png");
const template1BgPath = path.resolve(canteenPublicDir, "assets/images/template1_bg.png");
app.get("/canteen/assets/images/template1.png", (_req, res) => res.sendFile(template1Path));
app.get("/template1.png", (_req, res) => res.sendFile(template1Path));
const sendTemplate1Bg = (_req, res) => {
  res.type("image/jpeg");
  res.sendFile(template1BgPath);
};
app.get("/canteen/assets/images/template1_bg.png", sendTemplate1Bg);
app.get("/canteen/template1_bg.png", sendTemplate1Bg);
app.get("/template1_bg.png", sendTemplate1Bg);

app.get("/", (_req, res) => res.redirect("/canteen/index.html"));
app.get("/dashboard", (_req, res) => res.sendFile(path.join(canteenPublicDir, "owner.html")));

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash).split(":");
  if (!salt || !keyHex) return false;
  const keyBuffer = Buffer.from(keyHex, "hex");
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

function signToken(email) {
  const payload = Buffer.from(JSON.stringify({ email, iat: Date.now() })).toString("base64url");
  const signature = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string") return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof parsed?.email === "string" ? parsed.email : null;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const map = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    map[key] = decodeURIComponent(value);
  }
  return map;
}

function isSecureRequest(req) {
  return Boolean(
    process.env.VERCEL
    || process.env.NODE_ENV === "production"
    || req?.secure
    || req?.headers?.["x-forwarded-proto"] === "https",
  );
}

function setSessionCookie(res, email, req) {
  const token = signToken(email);
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureRequest(req),
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function clearSessionCookie(res, req) {
  res.clearCookie(SESSION_COOKIE, { path: "/", sameSite: "lax", secure: isSecureRequest(req) });
}

function formatOwnerResponse(account) {
  return {
    email: account.email,
    restaurantName: account.restaurantName || "",
    tagline: account.tagline || "",
    description: account.description || "",
    highlight: account.highlight || "",
    nameFontStyle: account.nameFontStyle || "elegant",
    logoUrl: account.logoUrl || null,
    selectedTemplate: account.selectedTemplate || "template1",
    menuSetupCompleted: Boolean(account.menuSetupCompleted),
  };
}

function formatMenuDoc(doc) {
  return {
    id: doc.menuId,
    name: doc.name,
    templateId: doc.templateId,
    sections: doc.sections || [],
    selectedCategories: doc.selectedCategories || {},
    selectedDietByCategory: doc.selectedDietByCategory || {},
    itemsByCategory: doc.itemsByCategory || {},
  };
}

function formatOrderDoc(doc) {
  return {
    id: doc.orderNumber,
    createdAt: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt),
    tableId: doc.tableId || "COUNTER",
    items: (doc.items || []).map((item) => ({
      name: item.name,
      quantity: item.quantity,
      price: item.price,
      category: item.category,
    })),
    status: doc.status,
    robotId: null,
    grandTotal: typeof doc.grandTotal === "number" ? doc.grandTotal : 0,
  };
}

function requireDb(req, res, next) {
  if (!isDbConnected()) {
    const status = getDbStatus();
    return res.status(503).json({
      error: "MongoDB is not connected. Set MONGODB_URI in .env or start local MongoDB.",
      details: status.error,
    });
  }
  return next();
}

async function requireAuth(req, res, next) {
  try {
    const cookies = parseCookies(req.headers.cookie);
    const email = verifyToken(cookies[SESSION_COOKIE]);
    if (!email) {
      return res.status(401).json({ error: "Authentication required." });
    }
    const account = await OwnerAccount.findOne({ email: email.toLowerCase() });
    if (!account) {
      clearSessionCookie(res, req);
      return res.status(401).json({ error: "Account not found." });
    }
    req.owner = account;
    return next();
  } catch (error) {
    console.error("Auth lookup error:", error);
    return res.status(500).json({ error: "Could not verify session with MongoDB." });
  }
}

app.get("/api/health", (_req, res) => {
  const db = getDbStatus();
  res.status(db.connected ? 200 : 503).json({ ok: db.connected, ...db });
});

app.post("/api/auth/signup", requireDb, async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const restaurantName = String(req.body?.restaurantName || "").trim();
    const tagline = String(req.body?.tagline || "").trim();

    if (!email || !email.includes("@")) {
      return res.status(400).json({ error: "Enter a valid email ID." });
    }
    if (!password) {
      return res.status(400).json({ error: "Enter your password." });
    }

    const existing = await OwnerAccount.findOne({ email });
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists. Switch to Login." });
    }

    const account = await OwnerAccount.create({
      email,
      passwordHash: hashPassword(password),
      restaurantName,
      tagline,
      menuSetupCompleted: false,
    });

    await seedOwnerDataIfEmpty(email, restaurantName);
    setSessionCookie(res, email, req);
    return res.status(201).json({ owner: formatOwnerResponse(account) });
  } catch (error) {
    console.error("Signup error:", error);
    return res.status(500).json({ error: "Could not create account in MongoDB." });
  }
});

app.post("/api/auth/login", requireDb, async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const restaurantName = String(req.body?.restaurantName || "").trim();
    const tagline = String(req.body?.tagline || "").trim();

    if (!email || !password) {
      return res.status(400).json({ error: "Email ID and password are required." });
    }

    const account = await OwnerAccount.findOne({ email });

    if (!account || !verifyPassword(password, account.passwordHash)) {
      return res.status(401).json({ error: "Invalid email or password. Please sign up first." });
    }

    let accountDirty = false;
    if (!account.menuSetupCompleted) {
      account.menuSetupCompleted = true;
      accountDirty = true;
    }
    if (restaurantName) {
      account.restaurantName = restaurantName;
      accountDirty = true;
    }
    if (tagline) {
      account.tagline = tagline;
      accountDirty = true;
    }
    if (accountDirty) {
      await account.save();
    }

    await seedOwnerDataIfEmpty(email, account.restaurantName);
    await Menu.updateOne({ ownerEmail: email, isActive: true }, { $set: { updatedAt: new Date() } });
    setSessionCookie(res, email, req);
    return res.json({ owner: formatOwnerResponse(account) });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ error: "Could not authenticate against MongoDB." });
  }
});

app.post("/api/auth/logout", (req, res) => {
  clearSessionCookie(res, req);
  res.json({ ok: true });
});

app.get("/api/auth/me", requireDb, requireAuth, (req, res) => {
  res.json({ owner: formatOwnerResponse(req.owner) });
});

app.patch("/api/owner/profile", requireDb, requireAuth, async (req, res) => {
  try {
    const updates = req.body || {};
    const fields = ["restaurantName", "tagline", "description", "highlight", "nameFontStyle", "logoUrl", "selectedTemplate", "menuSetupCompleted"];
    for (const field of fields) {
      if (field in updates) {
        req.owner[field] = updates[field];
      }
    }
    await req.owner.save();
    res.json({ owner: formatOwnerResponse(req.owner) });
  } catch (error) {
    console.error("Profile update error:", error);
    res.status(500).json({ error: "Could not update owner profile." });
  }
});

app.get("/api/menus", requireDb, requireAuth, async (req, res) => {
  try {
    await seedOwnerDataIfEmpty(req.owner.email, req.owner.restaurantName);
    const docs = await Menu.find({ ownerEmail: req.owner.email }).sort({ createdAt: 1 });
    const activeDoc = docs.find((d) => d.isActive) ?? docs[0];
    const customTemplates = docs.flatMap((d) => d.customTemplates || []);
    res.json({
      menus: docs.map(formatMenuDoc),
      activeMenuId: activeDoc?.menuId || "main-menu",
      templates: [...BUILT_IN_TEMPLATES, ...customTemplates],
    });
  } catch (error) {
    console.error("Fetch menus error:", error);
    res.status(500).json({ error: "Could not load menus from MongoDB." });
  }
});

app.put("/api/menus/:menuId", requireDb, requireAuth, async (req, res) => {
  try {
    const menuId = req.params.menuId;
    const { name, templateId, sections, selectedCategories, selectedDietByCategory, itemsByCategory, setActive } = req.body || {};

    if (setActive) {
      await Menu.updateMany({ ownerEmail: req.owner.email }, { $set: { isActive: false } });
    }

    const updated = await Menu.findOneAndUpdate(
      { ownerEmail: req.owner.email, menuId },
      {
        $set: {
          ...(name !== undefined ? { name } : {}),
          ...(templateId !== undefined ? { templateId } : {}),
          ...(sections !== undefined ? { sections } : {}),
          ...(selectedCategories !== undefined ? { selectedCategories } : {}),
          ...(selectedDietByCategory !== undefined ? { selectedDietByCategory } : {}),
          ...(itemsByCategory !== undefined ? { itemsByCategory } : {}),
          ...(setActive ? { isActive: true } : {}),
        },
      },
      { new: true, upsert: true },
    );

    if (templateId && BUILT_IN_TEMPLATES.some((t) => t.id === templateId)) {
      req.owner.selectedTemplate = templateId;
      await req.owner.save();
    }

    await syncMenuItemsToCollection(updated);

    res.json({ menu: formatMenuDoc(updated) });
  } catch (error) {
    console.error("Save menu error:", error);
    res.status(500).json({ error: "Could not save menu in MongoDB." });
  }
});

app.post("/api/menus", requireDb, requireAuth, async (req, res) => {
  try {
    const { id, name, templateId, sections, selectedCategories, selectedDietByCategory, itemsByCategory } = req.body || {};
    const menuId = id || `menu-${Date.now()}`;

    await Menu.updateMany({ ownerEmail: req.owner.email }, { $set: { isActive: false } });

    const created = await Menu.create({
      ownerEmail: req.owner.email,
      menuId,
      name: name || "New Canteen Menu",
      templateId: templateId || "template1",
      isActive: true,
      sections: sections || [],
      selectedCategories: selectedCategories || {},
      selectedDietByCategory: selectedDietByCategory || {},
      itemsByCategory: itemsByCategory || {},
      customTemplates: [],
    });

    await syncMenuItemsToCollection(created);
    res.status(201).json({ menu: formatMenuDoc(created) });
  } catch (error) {
    console.error("Create menu error:", error);
    res.status(500).json({ error: "Could not create menu in MongoDB." });
  }
});

app.post("/api/templates", requireDb, requireAuth, async (req, res) => {
  try {
    const { name, baseTemplate } = req.body || {};
    if (!name || !baseTemplate) {
      return res.status(400).json({ error: "Template name and baseTemplate are required." });
    }
    const templateObj = {
      id: `custom-${Date.now()}`,
      name: String(name).trim(),
      baseTemplate: String(baseTemplate),
    };
    const activeMenu = await Menu.findOne({ ownerEmail: req.owner.email, isActive: true });
    if (activeMenu) {
      activeMenu.customTemplates = [...(activeMenu.customTemplates || []), templateObj];
      await activeMenu.save();
    }
    res.status(201).json({ template: templateObj });
  } catch (error) {
    console.error("Create template error:", error);
    res.status(500).json({ error: "Could not save custom template." });
  }
});

app.patch("/api/inventory/:itemId", requireDb, requireAuth, async (req, res) => {
  try {
    const itemId = decodeURIComponent(req.params.itemId || "");
    const { stock, restockBy } = req.body || {};

    const menuDocs = await Menu.find({ ownerEmail: req.owner.email }).sort({ isActive: -1, updatedAt: -1 });

    if (menuDocs.length === 0) {
      return res.status(404).json({ error: "Active menu not found." });
    }

    let targetMenu = null;
    let updatedItemsByCategory = null;

    for (const menuDoc of menuDocs) {
      let found = false;
      const candidateItems = { ...(menuDoc.itemsByCategory || {}) };
      for (const [key, list] of Object.entries(candidateItems)) {
        if (!Array.isArray(list)) continue;
        candidateItems[key] = list.map((item) => {
          if (!item || item.id !== itemId) return item;
          found = true;
          const currentStock = typeof item.stock === "number" && Number.isFinite(item.stock) ? item.stock : 0;
          let nextStock = currentStock;
          if (typeof stock === "number" && Number.isFinite(stock) && stock >= 0) {
            nextStock = Math.floor(stock);
          } else if (typeof restockBy === "number" && Number.isFinite(restockBy) && restockBy > 0) {
            nextStock = currentStock + Math.floor(restockBy);
          }
          return { ...item, stock: nextStock };
        });
      }
      if (found) {
        targetMenu = menuDoc;
        updatedItemsByCategory = candidateItems;
        break;
      }
    }

    if (!targetMenu || !updatedItemsByCategory) {
      return res.status(404).json({ error: "Food item not found in active menu." });
    }

    const updatedDoc = await Menu.findOneAndUpdate(
      { _id: targetMenu._id },
      { $set: { itemsByCategory: updatedItemsByCategory } },
      { new: true },
    );

    await syncMenuItemsToCollection(updatedDoc || targetMenu);
    await recordAuditLog({
      action: "STOCK_UPDATED",
      entityType: "item",
      entityId: itemId,
      actor: req.owner.email,
      details: { stock, restockBy },
    });

    res.json({ menu: formatMenuDoc(updatedDoc || targetMenu) });
  } catch (error) {
    console.error("Inventory update error:", error);
    res.status(500).json({
      error: "Could not update inventory stock in MongoDB.",
      details: error instanceof Error ? error.message : String(error),
    });
  }
});

app.get("/api/orders", requireDb, requireAuth, async (req, res) => {
  try {
    await seedOwnerDataIfEmpty(req.owner.email, req.owner.restaurantName);
    const docs = await Order.find({ ownerEmail: req.owner.email }).sort({ createdAt: -1 });
    res.json({ orders: docs.map(formatOrderDoc) });
  } catch (error) {
    console.error("Fetch orders error:", error);
    res.status(500).json({ error: "Could not load orders from MongoDB." });
  }
});

app.post("/api/orders", requireDb, requireAuth, async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (items.length === 0) {
      return res.status(400).json({ error: "Order must include at least one item." });
    }
    const orderNumber = String(req.body?.orderNumber || Math.floor(1000 + Math.random() * 9000));
    const created = await Order.create({
      ownerEmail: req.owner.email,
      orderNumber,
      tableId: String(req.body?.tableId || "COUNTER"),
      items,
      status: req.body?.status || "Pending",
    });
    res.status(201).json({ order: formatOrderDoc(created) });
  } catch (error) {
    console.error("Create order error:", error);
    res.status(500).json({ error: "Could not create order in MongoDB." });
  }
});

app.patch("/api/orders/:id", requireDb, requireAuth, async (req, res) => {
  try {
    const orderNumber = req.params.id;
    const status = String(req.body?.status || "");
    const allowed = ["Pending", "Preparing", "Ready", "Out for delivery", "Completed", "Cancelled"];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: "Invalid order status." });
    }

    const updated = await Order.findOneAndUpdate(
      { ownerEmail: req.owner.email, orderNumber },
      { $set: { status } },
      { new: true },
    );

    if (!updated) {
      return res.status(404).json({ error: `Order #${orderNumber} not found.` });
    }

    res.json({ order: formatOrderDoc(updated) });
  } catch (error) {
    console.error("Update order error:", error);
    res.status(500).json({ error: "Could not update order in MongoDB." });
  }
});

app.delete("/api/orders/reset", requireDb, requireAuth, async (req, res) => {
  try {
    await Order.deleteMany({ ownerEmail: req.owner.email });
    res.json({ orders: [] });
  } catch (error) {
    console.error("Reset orders error:", error);
    res.status(500).json({ error: "Could not clear orders in MongoDB." });
  }
});

function ensureCustomerId(req, res) {
  const cookies = parseCookies(req.headers.cookie);
  const existing = cookies[CUSTOMER_COOKIE];
  if (existing && /^[a-zA-Z0-9_-]{8,80}$/.test(existing)) {
    return existing;
  }
  const customerId = crypto.randomUUID();
  res.cookie(CUSTOMER_COOKIE, customerId, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureRequest(req),
    path: "/",
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
  return customerId;
}

async function resolvePublicContext(req) {
  const requestedOwner = String(req.query?.owner || req.body?.owner || "").trim().toLowerCase();
  const cookies = parseCookies(req.headers.cookie);
  const sessionEmail = verifyToken(cookies[SESSION_COOKIE]);

  let menuDoc = null;
  if (requestedOwner) {
    menuDoc = (await Menu.findOne({ ownerEmail: requestedOwner, isActive: true }).sort({ updatedAt: -1 }))
      || (await Menu.findOne({ ownerEmail: requestedOwner }).sort({ updatedAt: -1 }));
  }
  if (!menuDoc && sessionEmail) {
    menuDoc = (await Menu.findOne({ ownerEmail: sessionEmail.toLowerCase(), isActive: true }).sort({ updatedAt: -1 }))
      || (await Menu.findOne({ ownerEmail: sessionEmail.toLowerCase() }).sort({ updatedAt: -1 }));
  }
  if (!menuDoc) {
    menuDoc = (await Menu.findOne({ isActive: true }).sort({ updatedAt: -1 }))
      || (await Menu.findOne().sort({ updatedAt: -1 }));
  }

  let ownerAccount = null;
  if (menuDoc) {
    ownerAccount = await OwnerAccount.findOne({ email: menuDoc.ownerEmail });
  } else if (requestedOwner || sessionEmail) {
    ownerAccount = await OwnerAccount.findOne({ email: requestedOwner || sessionEmail.toLowerCase() });
  } else {
    ownerAccount = await OwnerAccount.findOne().sort({ updatedAt: -1 });
  }

  return { menuDoc, ownerAccount };
}

function extractPublicMenuItems(menuDoc) {
  if (!menuDoc) return [];
  const seen = new Set();
  const items = [];
  const itemsMap = menuDoc.itemsByCategory || {};

  const pushEntry = (key, rawItem, fallbackCategory) => {
    if (!rawItem || !rawItem.id) return;
    const uniqueKey = `${key}:${rawItem.id}`;
    if (seen.has(uniqueKey)) return;
    seen.add(uniqueKey);
    const price = Number(rawItem.price);
    const hasStock = typeof rawItem.stock === "number" && Number.isFinite(rawItem.stock);
    items.push({
      id: String(rawItem.id),
      name: String(rawItem.name || "Food Item"),
      price: Number.isFinite(price) ? price : 0,
      category: String(rawItem.category || fallbackCategory || "General"),
      foodType: String(rawItem.foodType || "General"),
      description: String(rawItem.description || ""),
      image: typeof rawItem.image === "string" ? rawItem.image : "",
      stock: hasStock ? Math.max(0, Math.floor(rawItem.stock)) : null,
      trackedStock: hasStock,
      initialStock: typeof rawItem.initialStock === "number" && Number.isFinite(rawItem.initialStock)
        ? Math.max(0, Math.floor(rawItem.initialStock))
        : (hasStock ? Math.max(0, Math.floor(rawItem.stock)) : null),
    });
  };

  for (const section of menuDoc.sections || []) {
    for (const category of section.categories || []) {
      const keys = section.supportsDiet
        ? [`${category}-Veg`, `${category}-Non-Veg`]
        : [`${category}-General`];
      for (const key of keys) {
        const list = itemsMap[key];
        if (!Array.isArray(list)) continue;
        for (const item of list) pushEntry(key, item, category);
      }
    }
  }

  for (const [key, list] of Object.entries(itemsMap)) {
    if (!Array.isArray(list)) continue;
    const fallbackCategory = key.replace(/-(Veg|Non-Veg|General)$/, "");
    for (const item of list) pushEntry(key, item, fallbackCategory);
  }

  return items;
}

function formatCustomerOrderResponse(doc) {
  const items = (doc.items || []).map((item) => ({
    id: item.id || item.name,
    name: item.name,
    price: item.price,
    qty: item.quantity,
    amount: item.amount || round2(item.price * item.quantity),
    category: item.category || "General",
  }));
  const fallbackSubtotal = round2(items.reduce((sum, item) => sum + item.amount, 0));
  const subtotal = doc.subtotal > 0 ? doc.subtotal : fallbackSubtotal;
  const discount = Number(doc.discount || 0);
  const taxableAmount = doc.taxableAmount > 0 ? doc.taxableAmount : round2(subtotal - discount);
  const gst = doc.gst > 0 ? doc.gst : round2(taxableAmount * 0.05);
  const grandTotal = doc.grandTotal > 0 ? doc.grandTotal : round2(taxableAmount + gst);
  const totalQty = doc.totalQty > 0 ? doc.totalQty : items.reduce((sum, item) => sum + item.qty, 0);

  return {
    id: doc.orderNumber,
    date: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt),
    items,
    subtotal,
    comboCount: Number(doc.comboCount || 0),
    comboDiscount: Number(doc.comboDiscount || 0),
    couponCode: doc.couponCode || "",
    discount,
    taxableAmount,
    gst,
    grandTotal,
    totalQty,
    paymentMethod: doc.paymentMethod || "Pay at Counter",
    paymentStatus: doc.paymentStatus || "Due at counter",
    paymentRef: doc.paymentRef || "",
    status: doc.status || "Completed",
  };
}

function buildPublicMenuItemsWithStore(menuDoc, canteenItems) {
  const formatStoreItem = (ci) => ({
    id: ci.legacyId || String(ci._id),
    name: ci.name,
    price: ci.price,
    category: ci.category || "General",
    foodType: ci.foodType || "General",
    description: ci.description || "",
    image: ci.image || "",
    stock: ci.trackedStock !== false ? ci.stock : null,
    trackedStock: ci.trackedStock !== false,
    initialStock: ci.initialStock,
  });

  if (!menuDoc) {
    return canteenItems.map(formatStoreItem);
  }

  const fromMenu = extractPublicMenuItems(menuDoc);
  const byLegacy = new Map();
  const byName = new Map();
  for (const ci of canteenItems) {
    if (ci.legacyId) byLegacy.set(ci.legacyId, ci);
    byName.set(ci.name.trim().toLowerCase(), ci);
  }

  const merged = [];
  const matchedStoreIds = new Set();

  for (const item of fromMenu) {
    const matched = byLegacy.get(item.id) || byName.get(item.name.trim().toLowerCase());
    if (!matched) continue;
    matchedStoreIds.add(String(matched._id));
    merged.push({
      ...item,
      name: matched.name,
      price: matched.price,
      category: matched.category || item.category,
      foodType: matched.foodType || item.foodType,
      description: matched.description ?? item.description,
      image: matched.image ?? item.image,
      stock: matched.trackedStock !== false ? matched.stock : null,
      trackedStock: matched.trackedStock !== false,
      initialStock: matched.initialStock,
    });
  }

  for (const ci of canteenItems) {
    if (!matchedStoreIds.has(String(ci._id))) {
      merged.push(formatStoreItem(ci));
    }
  }

  return merged;
}

app.get("/api/public/menu", requireDb, async (req, res) => {
  try {
    ensureCustomerId(req, res);
    const { menuDoc, ownerAccount } = await resolvePublicContext(req);
    const ownerEmail = menuDoc?.ownerEmail || ownerAccount?.email || "";
    const canteenItems = await CanteenItem.find({
      ...(ownerEmail ? { ownerEmail } : { ownerEmail: "" }),
      isDeleted: { $ne: true },
    }).sort({ createdAt: 1 });
    const items = buildPublicMenuItemsWithStore(menuDoc, canteenItems);
    const categories = Array.from(new Set(items.map((item) => item.category).filter(Boolean)));
    const couponDocs = await Coupon.find({ active: true }).sort({ code: 1 });

    res.json({
      ok: true,
      ownerEmail,
      restaurantName: ownerAccount?.restaurantName || "Smart Canteen",
      tagline: ownerAccount?.tagline || "",
      menuId: menuDoc?.menuId || null,
      menuName: menuDoc?.name || "Menu",
      menuUpdatedAt: menuDoc?.updatedAt instanceof Date ? menuDoc.updatedAt.toISOString() : null,
      menuBaseUrl: ownerAccount?.menuBaseUrl || "",
      coupons: couponDocs.map((c) => ({
        code: c.code,
        discountRate: c.discountRate,
        minSubtotal: c.minSubtotal,
      })),
      categories,
      items,
    });
  } catch (error) {
    console.error("Public menu fetch error:", error);
    res.status(500).json({ error: "Could not load live menu from MongoDB." });
  }
});

app.patch("/api/public/menu-base", requireDb, async (req, res) => {
  try {
    const { menuBaseUrl } = req.body || {};
    let { ownerAccount } = await resolvePublicContext(req);
    const nextUrl = String(menuBaseUrl || "").trim();
    if (nextUrl) {
      let parsed;
      try {
        parsed = new URL(nextUrl);
      } catch {
        return res.status(400).json({ error: "Enter a full address starting with http:// or https://" });
      }
      if (!/^https?:$/.test(parsed.protocol)) {
        return res.status(400).json({ error: "Enter a full address starting with http:// or https://" });
      }
    }
    if (!ownerAccount) {
      ownerAccount = await OwnerAccount.findOneAndUpdate(
        { email: "owner@smartcanteen.local" },
        {
          $setOnInsert: {
            email: "owner@smartcanteen.local",
            passwordHash: hashPassword("smart-canteen-default"),
            restaurantName: "Smart Canteen",
          },
          $set: { menuBaseUrl: nextUrl },
        },
        { upsert: true, new: true },
      );
    } else {
      ownerAccount.menuBaseUrl = nextUrl;
      await ownerAccount.save();
    }
    res.json({ ok: true, menuBaseUrl: ownerAccount.menuBaseUrl });
  } catch (error) {
    console.error("Update menu base URL error:", error);
    res.status(500).json({ error: "Could not save QR base URL in MongoDB." });
  }
});

app.get("/api/public/cart", requireDb, async (req, res) => {
  try {
    const customerId = ensureCustomerId(req, res);
    const { menuDoc, ownerAccount } = await resolvePublicContext(req);
    const rawOwner = menuDoc?.ownerEmail || ownerAccount?.email || "";
    const cartOwner = rawOwner || "system";

    const canteenItems = await CanteenItem.find({
      ...(rawOwner ? { ownerEmail: rawOwner } : { ownerEmail: "" }),
      isDeleted: { $ne: true },
    }).sort({ createdAt: 1 });
    const menuItems = buildPublicMenuItemsWithStore(menuDoc, canteenItems);
    const menuById = new Map(menuItems.map((item) => [item.id, item]));
    const cartDoc = await CustomerCart.findOne({ customerId, ownerEmail: cartOwner });
    if (!cartDoc) {
      return res.json({ items: [] });
    }

    const validated = [];
    for (const entry of cartDoc.items || []) {
      const menuItem = menuById.get(entry.itemId);
      if (!menuItem || typeof menuItem.stock !== "number" || menuItem.stock <= 0) continue;
      const qty = Math.floor(Number(entry.qty));
      if (!Number.isFinite(qty) || qty < 1) continue;
      const clampedQty = Math.min(qty, menuItem.stock);
      validated.push({ id: menuItem.id, qty: clampedQty });
    }

    if (validated.length !== (cartDoc.items || []).length) {
      await CustomerCart.findOneAndUpdate(
        { customerId, ownerEmail: cartOwner },
        { $set: { items: validated.map((v) => ({ itemId: v.id, qty: v.qty })) } },
      );
    }

    res.json({ items: validated });
  } catch (error) {
    console.error("Fetch cart error:", error);
    res.status(500).json({ error: "Could not load cart from MongoDB." });
  }
});

app.put("/api/public/cart", requireDb, async (req, res) => {
  try {
    const customerId = ensureCustomerId(req, res);
    const { menuDoc, ownerAccount } = await resolvePublicContext(req);
    const rawOwner = menuDoc?.ownerEmail || ownerAccount?.email || "";
    const cartOwner = rawOwner || "system";

    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const canteenItems = await CanteenItem.find({
      ...(rawOwner ? { ownerEmail: rawOwner } : { ownerEmail: "" }),
      isDeleted: { $ne: true },
    }).sort({ createdAt: 1 });
    const menuById = new Map(buildPublicMenuItemsWithStore(menuDoc, canteenItems).map((item) => [item.id, item]));
    const nextItems = [];
    for (const entry of rawItems) {
      const itemId = String(entry?.id || "").trim();
      const qty = Math.floor(Number(entry?.qty));
      const menuItem = menuById.get(itemId);
      if (!menuItem || !Number.isFinite(qty) || qty < 1) continue;
      if (typeof menuItem.stock !== "number" || menuItem.stock <= 0) continue;
      const clamped = Math.min(qty, menuItem.stock);
      nextItems.push({ itemId, qty: clamped });
    }

    await CustomerCart.findOneAndUpdate(
      { customerId, ownerEmail: cartOwner },
      { $set: { items: nextItems } },
      { upsert: true, new: true },
    );

    res.json({ items: nextItems.map((i) => ({ id: i.itemId, qty: i.qty })) });
  } catch (error) {
    console.error("Save cart error:", error);
    res.status(500).json({ error: "Could not save cart in MongoDB." });
  }
});

app.post("/api/public/orders", requireDb, async (req, res) => {
  try {
    const customerId = ensureCustomerId(req, res);
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const couponCode = String(req.body?.couponCode || "").trim().toUpperCase();
    const paymentMethod = req.body?.paymentMethod === "UPI" ? "UPI" : "Pay at Counter";
    const paymentRef = String(req.body?.paymentRef || "").trim();
    const idempotencyKey = String(req.get("Idempotency-Key") || "").trim();

    const { menuDoc, ownerAccount } = await resolvePublicContext(req);
    if (menuDoc) {
      await syncMenuItemsToCollection(menuDoc);
    }

    const ownerEmail = menuDoc?.ownerEmail || ownerAccount?.email || "system";
    const result = await createAtomicCanteenOrder({
      itemsInput: rawItems,
      couponCode,
      paymentMethod,
      paymentRef,
      ownerEmail,
      actor: `customer:${customerId}`,
      idempotencyKey,
      method: req.method,
      path: req.path,
    });

    if (result.statusCode === 201) {
      await CustomerCart.findOneAndUpdate(
        { customerId, ownerEmail },
        { $set: { items: [] } },
      );
    }

    res.status(result.statusCode).json(result.body);
  } catch (error) {
    console.error("Place public order error:", error);
    res.status(500).json({ error: "Could not place order in MongoDB." });
  }
});

app.get("/api/public/owner-summary", requireDb, async (req, res) => {
  try {
    const { menuDoc, ownerAccount } = await resolvePublicContext(req);
    const ownerEmail = menuDoc?.ownerEmail || ownerAccount?.email || "";
    const canteenItems = await CanteenItem.find({
      ...(ownerEmail ? { ownerEmail } : { ownerEmail: "" }),
      isDeleted: { $ne: true },
    }).sort({ createdAt: 1 });
    const menuItems = buildPublicMenuItemsWithStore(menuDoc, canteenItems);
    const orderDocs = ownerEmail
      ? await Order.find({ ownerEmail, isDeleted: { $ne: true } }).sort({ createdAt: -1 })
      : await Order.find({ isDeleted: { $ne: true } }).sort({ createdAt: -1 });

    const salesReport = await getSalesReportData(ownerEmail);

    const formattedMenu = menuItems.map((item) => {
      const sold = salesReport.quantityByItem[item.name] || 0;
      const remaining = item.trackedStock ? (item.stock ?? 0) : 0;
      const initial = item.initialStock !== null ? item.initialStock : remaining + sold;
      return {
        id: item.id,
        name: item.name,
        price: item.price,
        initialStock: initial,
        stock: item.trackedStock ? remaining : null,
        trackedStock: item.trackedStock,
        category: item.category || "General",
        foodType: item.foodType || "General",
        description: item.description || "",
        image: item.image || "",
      };
    });

    res.json({
      ok: true,
      restaurantName: ownerAccount?.restaurantName || "Smart Canteen",
      tagline: ownerAccount?.tagline || "",
      menu: formattedMenu,
      salesReport,
      orders: orderDocs.map(formatCustomerOrderResponse),
    });
  } catch (error) {
    console.error("Public owner summary error:", error);
    res.status(500).json({ error: "Could not load canteen summary from MongoDB." });
  }
});

// ═══════════════════════════════════════════════════════════════
// Phase 2 Core REST APIs (/items, /orders, /orders/:id/cancel, /reports/sales)
// Mounted on both root paths and /api/* aliases
// ═══════════════════════════════════════════════════════════════

const listItemsHandler = async (_req, res) => {
  try {
    const docs = await CanteenItem.find({ isDeleted: { $ne: true } }).sort({ createdAt: 1 });
    res.json({ items: docs.map(formatCanteenItem) });
  } catch (error) {
    console.error("List items error:", error);
    res.status(500).json({ error: "Could not list items from MongoDB." });
  }
};

const getItemHandler = async (req, res) => {
  try {
    const doc = await findCanteenItem(req.params.id);
    if (!doc) return res.status(404).json({ error: "Item not found." });
    res.json({ item: formatCanteenItem(doc) });
  } catch (error) {
    console.error("Get item error:", error);
    res.status(500).json({ error: "Could not fetch item from MongoDB." });
  }
};

const createItemHandler = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const price = Number(req.body?.price);
    const stock = req.body?.stock !== undefined ? Number(req.body.stock) : 0;
    const category = String(req.body?.category || "General").trim() || "General";
    const foodType = String(req.body?.foodType || "General").trim() || "General";
    const description = String(req.body?.description || "");
    const image = typeof req.body?.image === "string" ? req.body.image : "";

    if (!name) return res.status(400).json({ error: "Item name is required." });
    if (!Number.isFinite(price) || price < 0) return res.status(400).json({ error: "Valid non-negative price is required." });
    if (!Number.isInteger(stock) || stock < 0) return res.status(400).json({ error: "Stock must be a non-negative integer." });

    const { menuDoc, ownerAccount } = await resolvePublicContext(req);
    const ownerEmail = menuDoc?.ownerEmail || ownerAccount?.email || "";

    const duplicate = await findCanteenItem(name, ownerEmail);
    if (duplicate) {
      return res.status(409).json({ error: `Item "${name}" already exists.` });
    }

    const created = await CanteenItem.create({
      name,
      ownerEmail,
      price,
      pricePaise: toPaise(price),
      stock,
      initialStock: stock,
      trackedStock: true,
      category,
      foodType,
      description,
      image,
    });

    if (menuDoc) {
      const key = `${category}-${foodType === "General" ? "General" : foodType}`;
      const nextMap = { ...(menuDoc.itemsByCategory || {}) };
      const entry = {
        id: created.legacyId || String(created._id),
        name: created.name,
        category: created.category,
        price: created.price,
        stock: created.stock,
        initialStock: created.initialStock,
        trackedStock: true,
        foodType: created.foodType,
        description: created.description,
        image: created.image,
      };
      nextMap[key] = [...(Array.isArray(nextMap[key]) ? nextMap[key] : []), entry];
      await Menu.findByIdAndUpdate(menuDoc._id, { $set: { itemsByCategory: nextMap } });
    }

    await recordAuditLog({
      action: "ITEM_CREATED",
      entityType: "item",
      entityId: String(created._id),
      details: { name: created.name, price: created.price, stock: created.stock },
    });

    res.status(201).json({ item: formatCanteenItem(created) });
  } catch (error) {
    if (error && typeof error === "object" && error.code === 11000) {
      return res.status(409).json({ error: "An item with that name already exists." });
    }
    console.error("Create item error:", error);
    res.status(500).json({ error: "Could not create item in MongoDB." });
  }
};

const updateItemHandler = async (req, res) => {
  try {
    const existing = await findCanteenItem(req.params.id);
    if (!existing) return res.status(404).json({ error: "Item not found." });

    const updates = {};
    if (req.body?.name !== undefined) {
      const nextName = String(req.body.name || "").trim();
      if (!nextName) return res.status(400).json({ error: "Item name cannot be empty." });
      const dup = await findCanteenItem(nextName, existing.ownerEmail || "");
      if (dup && String(dup._id) !== String(existing._id)) {
        return res.status(409).json({ error: `Item "${nextName}" already exists.` });
      }
      updates.name = nextName;
    }
    if (req.body?.price !== undefined) {
      const nextPrice = Number(req.body.price);
      if (!Number.isFinite(nextPrice) || nextPrice < 0) {
        return res.status(400).json({ error: "Price must be a valid non-negative number." });
      }
      updates.price = nextPrice;
      updates.pricePaise = toPaise(nextPrice);
    }
    if (req.body?.stock !== undefined) {
      const nextStock = Number(req.body.stock);
      if (!Number.isInteger(nextStock) || nextStock < 0) {
        return res.status(400).json({ error: "Stock must be a non-negative integer." });
      }
      updates.stock = nextStock;
      updates.trackedStock = true;
    }
    if (req.body?.category !== undefined) updates.category = String(req.body.category || "General").trim();
    if (req.body?.foodType !== undefined) updates.foodType = String(req.body.foodType || "General").trim();
    if (req.body?.description !== undefined) updates.description = String(req.body.description || "");
    if (req.body?.image !== undefined) updates.image = String(req.body.image || "");

    const updated = await CanteenItem.findByIdAndUpdate(existing._id, { $set: updates }, { new: true });
    await syncCanteenItemsToActiveMenus(updated.ownerEmail);

    await recordAuditLog({
      action: "ITEM_UPDATED",
      entityType: "item",
      entityId: String(updated._id),
      details: { previous: { name: existing.name, price: existing.price, stock: existing.stock }, updates },
    });

    res.json({ item: formatCanteenItem(updated) });
  } catch (error) {
    if (error && typeof error === "object" && error.code === 11000) {
      return res.status(409).json({ error: "An item with that name already exists." });
    }
    console.error("Update item error:", error);
    res.status(500).json({ error: "Could not update item in MongoDB." });
  }
};

const deleteItemHandler = async (req, res) => {
  try {
    const existing = await findCanteenItem(req.params.id);
    if (!existing) return res.status(404).json({ error: "Item not found." });

    const oldSnapshot = { name: existing.name, price: existing.price, stock: existing.stock, isDeleted: false };
    await CanteenItem.findByIdAndUpdate(existing._id, { $set: { isDeleted: true } });

    const menuQuery = existing.ownerEmail ? { ownerEmail: existing.ownerEmail } : {};
    const menus = await Menu.find(menuQuery);
    const idCandidates = new Set([String(existing._id), existing.legacyId].filter(Boolean));
    const lowerName = existing.name.trim().toLowerCase();
    for (const menuDoc of menus) {
      let changed = false;
      const nextMap = { ...(menuDoc.itemsByCategory || {}) };
      for (const [key, list] of Object.entries(nextMap)) {
        if (!Array.isArray(list)) continue;
        const filtered = list.filter((raw) => {
          if (!raw) return false;
          const matchId = raw.id && idCandidates.has(String(raw.id));
          const matchName = raw.name && String(raw.name).trim().toLowerCase() === lowerName;
          return !(matchId || matchName);
        });
        if (filtered.length !== list.length) {
          nextMap[key] = filtered;
          changed = true;
        }
      }
      if (changed) {
        await Menu.findByIdAndUpdate(menuDoc._id, { $set: { itemsByCategory: nextMap } });
      }
    }
    await recordAuditLog({
      collection: "items",
      recordId: String(existing._id),
      action: "DELETE",
      oldValue: oldSnapshot,
      newValue: { ...oldSnapshot, isDeleted: true },
      entityType: "item",
      entityId: String(existing._id),
      details: { name: existing.name, price: existing.price, stock: existing.stock },
    });

    res.json({ ok: true, deletedId: String(existing._id), name: existing.name, isDeleted: true });
  } catch (error) {
    console.error("Delete item error:", error);
    res.status(500).json({ error: "Could not delete item in MongoDB." });
  }
};

app.get("/items", requireDb, listItemsHandler);
app.get("/api/items", requireDb, listItemsHandler);
app.get("/items/:id", requireDb, getItemHandler);
app.get("/api/items/:id", requireDb, getItemHandler);
app.post("/items", requireDb, createItemHandler);
app.post("/api/items", requireDb, createItemHandler);
app.put("/items/:id", requireDb, updateItemHandler);
app.patch("/items/:id", requireDb, updateItemHandler);
app.put("/api/items/:id", requireDb, updateItemHandler);
app.patch("/api/items/:id", requireDb, updateItemHandler);
app.delete("/items/:id", requireDb, deleteItemHandler);
app.delete("/api/items/:id", requireDb, deleteItemHandler);

app.get("/orders", requireDb, async (req, res) => {
  try {
    const statusFilter = {
      isDeleted: { $ne: true },
      ...(req.query?.status ? { status: String(req.query.status) } : {}),
    };
    const docs = await Order.find(statusFilter).sort({ createdAt: -1 });
    res.json({ orders: docs.map(formatCustomerOrderResponse) });
  } catch (error) {
    console.error("List orders error:", error);
    res.status(500).json({ error: "Could not load orders from MongoDB." });
  }
});

app.post("/orders", requireDb, async (req, res) => {
  try {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const couponCode = String(req.body?.couponCode || "").trim().toUpperCase();
    const paymentMethod = req.body?.paymentMethod === "UPI" ? "UPI" : "Pay at Counter";
    const paymentRef = String(req.body?.paymentRef || "").trim();
    const idempotencyKey = String(req.get("Idempotency-Key") || "").trim();
    const { menuDoc, ownerAccount } = await resolvePublicContext(req);
    const ownerEmail = menuDoc?.ownerEmail || ownerAccount?.email || "system";

    const result = await createAtomicCanteenOrder({
      itemsInput: rawItems,
      couponCode,
      paymentMethod,
      paymentRef,
      ownerEmail,
      actor: "api",
      idempotencyKey,
      method: req.method,
      path: req.path,
    });

    res.status(result.statusCode).json(result.body);
  } catch (error) {
    console.error("Create order error:", error);
    res.status(500).json({ error: "Could not place order in MongoDB." });
  }
});

const cancelOrderHandler = async (req, res) => {
  try {
    const idempotencyKey = String(req.get("Idempotency-Key") || "").trim();
    const result = await cancelAtomicCanteenOrder(req.params.id, {
      actor: "api",
      idempotencyKey,
      method: req.method,
      path: req.originalUrl,
    });
    res.status(result.statusCode).json(result.body);
  } catch (error) {
    console.error("Cancel order error:", error);
    res.status(500).json({ error: "Could not cancel order in MongoDB." });
  }
};

app.patch("/orders/:id/cancel", requireDb, cancelOrderHandler);
app.patch("/api/orders/:id/cancel", requireDb, cancelOrderHandler);

const salesReportHandler = async (req, res) => {
  try {
    const ownerEmail = req.query?.owner ? String(req.query.owner) : "";
    const report = await getSalesReportData(ownerEmail);
    res.json(report);
  } catch (error) {
    console.error("Sales report error:", error);
    res.status(500).json({ error: "Could not generate sales report from MongoDB." });
  }
};

app.get("/reports/sales", requireDb, salesReportHandler);
app.get("/api/reports/sales", requireDb, salesReportHandler);
app.get("/auditlogs", requireDb, listAuditLogs);
app.post("/import", requireDb, importData);

// Versioned Phase 2 REST API (/api/v1/*) with standard envelopes, idempotency & central error handler
app.use("/api/v1", v1Router);
app.use("/api/v1", v1ErrorHandler);

async function startServer() {
  await ensureInitialized();
  app.listen(PORT, () => {
    console.log(`Smart Canteen API server listening on http://localhost:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  void startServer();
}

export default app;
