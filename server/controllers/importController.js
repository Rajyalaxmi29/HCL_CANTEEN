import { AppError } from "../middleware/errorHandler.js";
import { importLocalStorageData } from "../canteenCore.js";

export async function importData(req, res, next) {
  try {
    const body = req.body;
    if (!body || typeof body !== "object") {
      throw new AppError(400, "VALIDATION_ERROR", "JSON body with menu/items or orders is required.");
    }
    const result = await importLocalStorageData(body, "api-v1-import");
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}
