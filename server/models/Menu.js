import mongoose from "mongoose";

const menuSchema = new mongoose.Schema(
  {
    ownerEmail: { type: String, required: true, lowercase: true, index: true },
    menuId: { type: String, required: true },
    name: { type: String, required: true },
    templateId: { type: String, default: "template1" },
    isActive: { type: Boolean, default: true },
    sections: { type: [mongoose.Schema.Types.Mixed], default: [] },
    selectedCategories: { type: mongoose.Schema.Types.Mixed, default: {} },
    selectedDietByCategory: { type: mongoose.Schema.Types.Mixed, default: {} },
    itemsByCategory: { type: mongoose.Schema.Types.Mixed, default: {} },
    customTemplates: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true },
);

menuSchema.index({ ownerEmail: 1, menuId: 1 }, { unique: true });

export const Menu = mongoose.model("Menu", menuSchema);
