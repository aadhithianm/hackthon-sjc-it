import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { adminService } from '../../services/apiServices';
import { Badge } from '../../components/common';
import { toast } from 'sonner';
import {
  Building2, Search, CheckCircle, XCircle, Eye, FileText,
  ChevronLeft, ChevronRight, Loader2, X, ExternalLink, RotateCcw,
} from 'lucide-react';

const HospitalApprovals = () => {
  const [hospitals, setHospitals] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [filter, setFilter] = useState('pending');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchHospitals = useCallback(async () => {
    setLoading(true);
    try {
      const params = { status: filter, page, limit: 10 };
      if (search) params.search = search;
      const res = await adminService.getHospitals(params);
      setHospitals(res.data.data.hospitals);
      setTotal(res.data.data.total);
      setPages(res.data.data.pages);
    } catch (err) {
      toast.error('Failed to load hospitals');
    } finally {
      setLoading(false);
    }
  }, [filter, search, page]);

  useEffect(() => { fetchHospitals(); }, [fetchHospitals]);

  const handleApprove = async (id) => {
    setActionLoading(id);
    try {
      await adminService.updateHospitalVerification(id, { status: 'approved' });
      toast.success('Hospital approved');
      fetchHospitals();
    } catch (err) {
      toast.error('Failed to approve hospital');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    if (!selectedHospital) return;
    setActionLoading(selectedHospital._id);
    try {
      await adminService.updateHospitalVerification(selectedHospital._id, { status: 'rejected', reason: rejectReason });
      toast.success('Hospital rejected');
      setShowRejectModal(false);
      setRejectReason('');
      fetchHospitals();
    } catch (err) {
      toast.error('Failed to reject hospital');
    } finally {
      setActionLoading(null);
    }
  };

  const tabs = [
    { value: 'pending', label: 'Pending', count: null },
    { value: 'approved', label: 'Approved', count: null },
    { value: 'rejected', label: 'Rejected', count: null },
    { value: 'all', label: 'All', count: null },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Building2 className="w-6 h-6 text-emerald-500" /> Hospital Approvals
        </h1>
        <p className="text-sm text-slate-500 mt-1">{total} hospitals found</p>
      </div>

      {/* Tabs & Search */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
            {tabs.map(tab => (
              <button key={tab.value} onClick={() => { setFilter(tab.value); setPage(1); }}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${filter === tab.value ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                {tab.label}
              </button>
            ))}
          </div>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search hospital name, license..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none" />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Hospital</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">License</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Location</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Submitted</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Documents</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Status</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                [...Array(4)].map((_, i) => (
                  <tr key={i}>{[...Array(7)].map((_, j) => (
                    <td key={j} className="px-4 py-4"><div className="h-4 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" /></td>
                  ))}</tr>
                ))
              ) : hospitals.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-slate-400">No hospitals found</td></tr>
              ) : (
                hospitals.map((h) => (
                  <motion.tr key={h._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center">
                          <Building2 className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white">{h.hospitalName || h.name}</p>
                          <p className="text-xs text-slate-500">{h.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300 font-mono text-xs">{h.licenseNumber || '—'}</td>
                    <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400 max-w-[200px] truncate">{h.location?.address || '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{new Date(h.createdAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      {h.documents?.length > 0 ? (
                        <button onClick={() => { setSelectedHospital(h); setShowDocModal(true); }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700">
                          <FileText className="w-3.5 h-3.5" /> {h.documents.length} doc{h.documents.length > 1 ? 's' : ''}
                        </button>
                      ) : <span className="text-xs text-slate-400">None</span>}
                    </td>
                    <td className="px-4 py-3"><Badge variant={h.verificationStatus}>{h.verificationStatus}</Badge></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {h.verificationStatus === 'pending' && (
                          <>
                            <button onClick={() => handleApprove(h._id)} disabled={actionLoading === h._id}
                              className="p-1.5 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-slate-400 hover:text-emerald-600 transition-colors" title="Approve">
                              {actionLoading === h._id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                            </button>
                            <button onClick={() => { setSelectedHospital(h); setRejectReason(''); setShowRejectModal(true); }}
                              className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 text-slate-400 hover:text-red-600 transition-colors" title="Reject">
                              <XCircle className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {h.verificationStatus === 'rejected' && (
                          <button onClick={() => handleApprove(h._id)} disabled={actionLoading === h._id}
                            className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/30 text-slate-400 hover:text-blue-600 transition-colors" title="Re-approve">
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs text-slate-500">Page {page} of {pages}</p>
            <div className="flex gap-1">
              <button onClick={() => setPage(p => p - 1)} disabled={page <= 1}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
              <button onClick={() => setPage(p => p + 1)} disabled={page >= pages}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>

      {/* Document Preview Modal */}
      <AnimatePresence>
        {showDocModal && selectedHospital && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowDocModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Documents</h3>
                <button onClick={() => setShowDocModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"><X className="w-5 h-5 text-slate-400" /></button>
              </div>
              <div className="space-y-3">
                {selectedHospital.documents?.map((doc, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                    <FileText className="w-5 h-5 text-slate-500" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-white capitalize">{doc.type?.replace(/_/g, ' ')}</p>
                      <p className="text-xs text-slate-500">{new Date(doc.uploadedAt).toLocaleDateString()}</p>
                    </div>
                    <Badge variant={doc.status}>{doc.status}</Badge>
                    {doc.url && (
                      <a href={doc.url} target="_blank" rel="noopener noreferrer"
                        className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-blue-500">
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                ))}
                {(!selectedHospital.documents || selectedHospital.documents.length === 0) && (
                  <p className="text-sm text-slate-400 text-center py-4">No documents uploaded</p>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reject Modal */}
      <AnimatePresence>
        {showRejectModal && selectedHospital && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowRejectModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800" onClick={e => e.stopPropagation()}>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Reject Hospital</h3>
              <p className="text-sm text-slate-500 mb-4">Rejecting <strong>{selectedHospital.hospitalName || selectedHospital.name}</strong></p>
              <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={3}
                placeholder="Reason for rejection..."
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-red-500 outline-none resize-none" />
              <div className="flex justify-end gap-3 mt-4">
                <button onClick={() => setShowRejectModal(false)} className="px-4 py-2.5 text-sm text-slate-600">Cancel</button>
                <button onClick={handleReject} disabled={actionLoading}
                  className="px-6 py-2.5 bg-red-600 text-white rounded-xl text-sm font-medium flex items-center gap-2">
                  {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                  Reject
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default HospitalApprovals;
