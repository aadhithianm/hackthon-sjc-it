import { useState } from 'react';
import { motion } from 'framer-motion';
import { reportService } from '../../services/apiServices';
import { toast } from 'sonner';
import {
  BarChart3, Download, FileSpreadsheet, FileText, Calendar,
  Droplets, Building2, Loader2, Activity,
} from 'lucide-react';

const BLOOD_GROUPS = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const reportTypes = [
  {
    id: 'donation_report',
    title: 'Donation History Report',
    description: 'Complete donation records with donor and requester details',
    icon: Activity,
    color: 'from-emerald-500 to-green-600',
  },
  {
    id: 'request_report',
    title: 'Blood Request Report',
    description: 'All blood requests with status, urgency, and donor assignments',
    icon: Droplets,
    color: 'from-red-500 to-rose-600',
  },
];

const ReportsAnalytics = () => {
  const [selectedReport, setSelectedReport] = useState('donation_report');
  const [format, setFormat] = useState('excel');
  const [exporting, setExporting] = useState(false);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    bloodGroup: '',
    status: '',
    urgency: '',
  });

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await reportService.generateReport({
        type: selectedReport,
        format,
        filters,
      });

      // Create download link
      const blob = new Blob([res.data], {
        type: format === 'excel'
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'application/pdf',
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${selectedReport}_${Date.now()}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success(`Report exported as ${format.toUpperCase()}`);
    } catch (err) {
      toast.error('Failed to generate report');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-indigo-500" /> Reports & Analytics
        </h1>
        <p className="text-sm text-slate-500 mt-1">Generate and export detailed reports</p>
      </div>

      {/* Report Type Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reportTypes.map((report) => (
          <motion.button
            key={report.id}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setSelectedReport(report.id)}
            className={`p-5 rounded-2xl border-2 text-left transition-all ${
              selectedReport === report.id
                ? 'border-red-500 bg-red-50 dark:bg-red-950/20 shadow-lg'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-red-300 dark:hover:border-red-700'
            }`}
          >
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${report.color} flex items-center justify-center`}>
                <report.icon className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">{report.title}</h3>
                <p className="text-sm text-slate-500 mt-0.5">{report.description}</p>
              </div>
            </div>
            {selectedReport === report.id && (
              <motion.div layoutId="selected-indicator"
                className="mt-3 h-1 bg-gradient-to-r from-red-500 to-rose-500 rounded-full" />
            )}
          </motion.button>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-slate-400" /> Report Filters
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Start Date</label>
            <input type="date" value={filters.startDate}
              onChange={(e) => setFilters(f => ({ ...f, startDate: e.target.value }))}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-red-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">End Date</label>
            <input type="date" value={filters.endDate}
              onChange={(e) => setFilters(f => ({ ...f, endDate: e.target.value }))}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-red-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Blood Group</label>
            <select value={filters.bloodGroup}
              onChange={(e) => setFilters(f => ({ ...f, bloodGroup: e.target.value }))}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-red-500">
              <option value="">All Blood Groups</option>
              {BLOOD_GROUPS.filter(Boolean).map(bg => <option key={bg} value={bg}>{bg}</option>)}
            </select>
          </div>
          {selectedReport === 'donation_report' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Status</label>
              <select value={filters.status}
                onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-red-500">
                <option value="">All Statuses</option>
                <option value="scheduled">Scheduled</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          )}
          {selectedReport === 'request_report' && (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Urgency</label>
                <select value={filters.urgency}
                  onChange={(e) => setFilters(f => ({ ...f, urgency: e.target.value }))}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-red-500">
                  <option value="">All Urgencies</option>
                  <option value="normal">Normal</option>
                  <option value="urgent">Urgent</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Status</label>
                <select value={filters.status}
                  onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none focus:ring-2 focus:ring-red-500">
                  <option value="">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="accepted">Accepted</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="expired">Expired</option>
                </select>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Export Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Download className="w-5 h-5 text-slate-400" /> Export Format
        </h3>
        <div className="flex gap-4 mb-6">
          <button onClick={() => setFormat('excel')}
            className={`flex-1 p-4 rounded-xl border-2 flex items-center gap-3 transition-all ${
              format === 'excel' ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20' : 'border-slate-200 dark:border-slate-800 hover:border-emerald-300'
            }`}>
            <FileSpreadsheet className={`w-8 h-8 ${format === 'excel' ? 'text-emerald-600' : 'text-slate-400'}`} />
            <div className="text-left">
              <p className={`font-semibold ${format === 'excel' ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300'}`}>Excel (.xlsx)</p>
              <p className="text-xs text-slate-500">Spreadsheet format</p>
            </div>
          </button>
          <button onClick={() => setFormat('pdf')}
            className={`flex-1 p-4 rounded-xl border-2 flex items-center gap-3 transition-all ${
              format === 'pdf' ? 'border-red-500 bg-red-50 dark:bg-red-950/20' : 'border-slate-200 dark:border-slate-800 hover:border-red-300'
            }`}>
            <FileText className={`w-8 h-8 ${format === 'pdf' ? 'text-red-600' : 'text-slate-400'}`} />
            <div className="text-left">
              <p className={`font-semibold ${format === 'pdf' ? 'text-red-700 dark:text-red-400' : 'text-slate-700 dark:text-slate-300'}`}>PDF (.pdf)</p>
              <p className="text-xs text-slate-500">Document format</p>
            </div>
          </button>
        </div>

        <button onClick={handleExport} disabled={exporting}
          className="w-full py-3.5 bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-xl font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 text-sm">
          {exporting ? (
            <><Loader2 className="w-5 h-5 animate-spin" /> Generating Report...</>
          ) : (
            <><Download className="w-5 h-5" /> Generate & Download Report</>
          )}
        </button>
      </div>
    </div>
  );
};

export default ReportsAnalytics;
