const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const BloodRequest = require('../models/BloodRequest');
const Donation = require('../models/Donation');
const User = require('../models/User');

class ReportService {
  /**
   * Generate donation report data
   */
  static async getDonationReportData(filters = {}) {
    const query = {};
    if (filters.startDate) query.createdAt = { $gte: new Date(filters.startDate) };
    if (filters.endDate) {
      query.createdAt = { ...query.createdAt, $lte: new Date(filters.endDate) };
    }
    if (filters.bloodGroup) query.bloodGroup = filters.bloodGroup;
    if (filters.status) query.status = filters.status;

    const donations = await Donation.find(query)
      .populate('donor', 'name email phone bloodGroup')
      .populate('requester', 'name email phone')
      .populate('bloodRequest', 'bloodGroup urgency')
      .sort({ createdAt: -1 });

    return donations;
  }

  /**
   * Generate request report data
   */
  static async getRequestReportData(filters = {}) {
    const query = {};
    if (filters.startDate) query.createdAt = { $gte: new Date(filters.startDate) };
    if (filters.endDate) {
      query.createdAt = { ...query.createdAt, $lte: new Date(filters.endDate) };
    }
    if (filters.bloodGroup) query.bloodGroup = filters.bloodGroup;
    if (filters.urgency) query.urgency = filters.urgency;
    if (filters.status) query.status = filters.status;

    const requests = await BloodRequest.find(query)
      .populate('requester', 'name email phone')
      .populate('acceptedDonor', 'name email phone bloodGroup')
      .sort({ createdAt: -1 });

    return requests;
  }

  /**
   * Generate Excel report
   */
  static async generateExcel(data, type) {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Report');

    if (type === 'donation_report') {
      worksheet.columns = [
        { header: 'Date', key: 'date', width: 15 },
        { header: 'Donor', key: 'donor', width: 20 },
        { header: 'Blood Group', key: 'bloodGroup', width: 12 },
        { header: 'Requester', key: 'requester', width: 20 },
        { header: 'Status', key: 'status', width: 12 },
      ];

      data.forEach((d) => {
        worksheet.addRow({
          date: d.createdAt?.toLocaleDateString() || '',
          donor: d.donor?.name || 'N/A',
          bloodGroup: d.bloodGroup,
          requester: d.requester?.name || 'N/A',
          status: d.status,
        });
      });
    } else if (type === 'request_report') {
      worksheet.columns = [
        { header: 'Date', key: 'date', width: 15 },
        { header: 'Blood Group', key: 'bloodGroup', width: 12 },
        { header: 'Urgency', key: 'urgency', width: 12 },
        { header: 'Requester', key: 'requester', width: 20 },
        { header: 'Donor', key: 'donor', width: 20 },
        { header: 'Status', key: 'status', width: 12 },
      ];

      data.forEach((d) => {
        worksheet.addRow({
          date: d.createdAt?.toLocaleDateString() || '',
          bloodGroup: d.bloodGroup,
          urgency: d.urgency,
          requester: d.requester?.name || 'N/A',
          donor: d.acceptedDonor?.name || 'Not assigned',
          status: d.status,
        });
      });
    }

    // Style header
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFDC2626' },
    };
    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    return workbook;
  }

  /**
   * Generate PDF report
   */
  static generatePDF(data, type, title) {
    const doc = new PDFDocument({ margin: 40 });

    // Title
    doc.fontSize(20).fillColor('#DC2626').text(title, { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).fillColor('#666').text(`Generated on: ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.moveDown(2);

    // Table headers
    doc.fontSize(10).fillColor('#000');

    if (type === 'donation_report') {
      data.forEach((d, i) => {
        if (doc.y > 700) doc.addPage();
        doc.fontSize(9)
          .text(`${i + 1}. ${d.donor?.name || 'N/A'} (${d.bloodGroup}) → ${d.requester?.name || 'N/A'} | Status: ${d.status} | ${d.createdAt?.toLocaleDateString() || 'N/A'}`);
        doc.moveDown(0.5);
      });
    } else {
      data.forEach((d, i) => {
        if (doc.y > 700) doc.addPage();
        doc.fontSize(9)
          .text(`${i + 1}. ${d.bloodGroup} (${d.urgency}) | Requester: ${d.requester?.name || 'N/A'} | Donor: ${d.acceptedDonor?.name || 'Pending'} | Status: ${d.status}`);
        doc.moveDown(0.5);
      });
    }

    return doc;
  }

  /**
   * Get dashboard statistics
   */
  static async getDashboardStats() {
    const [
      totalDonors,
      totalRequesters,
      totalHospitals,
      totalRequests,
      pendingRequests,
      completedDonations,
      pendingVerifications,
    ] = await Promise.all([
      User.countDocuments({ role: 'donor' }),
      User.countDocuments({ role: 'requester' }),
      User.countDocuments({ role: 'hospital' }),
      BloodRequest.countDocuments(),
      BloodRequest.countDocuments({ status: 'pending' }),
      Donation.countDocuments({ status: 'completed' }),
      User.countDocuments({ verificationStatus: 'pending' }),
    ]);

    // Blood group distribution
    const bloodGroupStats = await User.aggregate([
      { $match: { role: 'donor' } },
      { $group: { _id: '$bloodGroup', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // Urgency distribution
    const urgencyStats = await BloodRequest.aggregate([
      { $group: { _id: '$urgency', count: { $sum: 1 } } },
    ]);

    return {
      totalDonors,
      totalRequesters,
      totalHospitals,
      totalRequests,
      pendingRequests,
      completedDonations,
      pendingVerifications,
      bloodGroupStats,
      urgencyStats,
    };
  }
}

module.exports = ReportService;
