import { getSalesReportData } from "../canteenCore.js";

export async function getSalesReport(req, res, next) {
  try {
    const ownerEmail = req.query?.owner ? String(req.query.owner) : "";
    const report = await getSalesReportData(ownerEmail);
    res.json({
      success: true,
      data: report,
    });
  } catch (error) {
    next(error);
  }
}
