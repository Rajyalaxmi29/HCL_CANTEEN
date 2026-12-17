export class AppError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function mapStatusToCode(statusCode, rawCode) {
  if (rawCode) return rawCode;
  if (statusCode === 400) return "VALIDATION_ERROR";
  if (statusCode === 404) return "NOT_FOUND";
  if (statusCode === 409) return "CONFLICT";
  return "INTERNAL_ERROR";
}

export function v1ErrorHandler(err, req, res, _next) {
  const statusCode = err?.statusCode || (err?.code === 11000 ? 409 : 500);
  const code = err?.code === 11000
    ? "DUPLICATE"
    : mapStatusToCode(statusCode, typeof err?.code === "string" ? err.code : undefined);
  const message = err?.code === 11000
    ? "A record with that unique value already exists."
    : err?.message || "Unexpected server error.";

  console.error(`[API Error] ${req.method} ${req.originalUrl} -> ${statusCode} (${code}):`, message);
  res.status(statusCode).json({
    success: false,
    error: { code, message },
  });
}
