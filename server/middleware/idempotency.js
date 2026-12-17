import { IdempotencyKey } from "../models/IdempotencyKey.js";

export async function withIdempotency(req, res, next) {
  const key = String(req.get("Idempotency-Key") || "").trim();
  if (!key) return next();

  try {
    const existing = await IdempotencyKey.findOne({ key });
    if (existing) {
      return res.status(existing.statusCode).json(existing.responseBody);
    }

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        IdempotencyKey.create({
          key,
          method: req.method,
          path: req.originalUrl,
          statusCode: res.statusCode,
          responseBody: body,
        }).catch(() => {
          // Ignore parallel duplicate key write races.
        });
      }
      return originalJson(body);
    };

    return next();
  } catch (error) {
    return next(error);
  }
}
