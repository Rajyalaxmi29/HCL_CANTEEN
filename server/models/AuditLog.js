import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    collection: { type: String, default: "" },
    recordId: { type: String, default: "", index: true },
    action: { type: String, required: true },
    oldValue: { type: mongoose.Schema.Types.Mixed, default: null },
    newValue: { type: mongoose.Schema.Types.Mixed, default: null },
    time: { type: Date, default: Date.now, index: true },
    entityType: { type: String, required: true },
    entityId: { type: String, required: true },
    actor: { type: String, default: "system" },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    createdAt: { type: Date, default: Date.now, index: true },
  },
  { versionKey: false, suppressReservedKeysWarning: true, collection: "auditlogs" },
);

auditLogSchema.index({ recordId: 1, time: -1 });

export const AuditLog = mongoose.model("AuditLog", auditLogSchema);
