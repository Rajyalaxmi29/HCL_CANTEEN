import mongoose from "mongoose";

const ownerAccountSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    restaurantName: { type: String, default: "" },
    tagline: { type: String, default: "" },
    description: { type: String, default: "" },
    highlight: { type: String, default: "" },
    nameFontStyle: {
      type: String,
      enum: ["elegant", "classic", "modern", "bold", "minimal"],
      default: "elegant",
    },
    logoUrl: { type: String, default: null },
    selectedTemplate: { type: String, default: "template1" },
    menuSetupCompleted: { type: Boolean, default: false },
    menuBaseUrl: { type: String, default: "" },
  },
  { timestamps: true },
);

export const OwnerAccount = mongoose.model("OwnerAccount", ownerAccountSchema);
