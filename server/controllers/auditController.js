import { AuditLog } from "../models/AuditLog.js";

export async function listAuditLogs(req, res, next) {
  try {
    const recordId = String(req.query?.recordId || "").trim();
    const filter = recordId
      ? { $or: [{ recordId }, { entityId: recordId }] }
      : {};
    const logs = await AuditLog.find(filter).sort({ time: -1, createdAt: -1 }).limit(200);
    res.json({ success: true, data: logs });
  } catch (error) {
    next(error);
  }
}
