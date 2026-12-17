import { getDbStatus, isDbConnected } from "../db.js";

export function requireDb(_req, res, next) {
  if (!isDbConnected()) {
    const status = getDbStatus();
    return res.status(503).json({
      success: false,
      error: "MongoDB is not connected. Set MONGODB_URI in .env or start local MongoDB.",
      details: status.error,
    });
  }
  return next();
}

export function requireDbV1(_req, res, next) {
  if (!isDbConnected()) {
    const status = getDbStatus();
    return res.status(503).json({
      success: false,
      error: {
        code: "DB_UNAVAILABLE",
        message: status.error || "MongoDB is not connected. Set MONGODB_URI in .env or start local MongoDB.",
      },
    });
  }
  return next();
}
