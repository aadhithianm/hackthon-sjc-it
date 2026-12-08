const ReportService = require('../services/reportService');
const { asyncHandler, successResponse, errorResponse } = require('../utils/helpers');

// Get dashboard stats
exports.getDashboardStats = asyncHandler(async (req, res) => {
  try {
    const stats = await ReportService.getDashboardStats();
    return successResponse(res, 200, 'Dashboard statistics', stats);
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});

// Generate report
exports.generateReport = asyncHandler(async (req, res) => {
  try {
    const { type, format = 'excel', filters = {} } = req.body;

    let data;
    if (type === 'donation_report') {
      data = await ReportService.getDonationReportData(filters);
    } else if (type === 'request_report') {
      data = await ReportService.getRequestReportData(filters);
    } else {
      return errorResponse(res, 400, 'Invalid report type');
    }

    if (format === 'excel') {
      const workbook = await ReportService.generateExcel(data, type);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename=${type}_${Date.now()}.xlsx`);
      return workbook.xlsx.write(res).then(() => res.end());
    }

    if (format === 'pdf') {
      const doc = ReportService.generatePDF(data, type, `${type.replace('_', ' ').toUpperCase()}`);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=${type}_${Date.now()}.pdf`);
      doc.pipe(res);
      doc.end();
      return;
    }

    return errorResponse(res, 400, 'Invalid format. Use excel or pdf.');
  } catch (error) {
    return errorResponse(res, 400, error.message);
  }
});
