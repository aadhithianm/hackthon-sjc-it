import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { adminService } from '../../services/apiServices';
import { Badge } from '../../components/common';
import { toast } from 'sonner';
import {
  Droplets, Search, Filter, ChevronLeft, ChevronRight, Eye,
  Clock, AlertTriangle, Zap, MapPin, X, User,
} from 'lucide-react';

const STATUSES = ['pending', 'accepted', 'in_progress', 'completed', 'expired'];
const URGENCIES = ['normal', 'urgent', 'critical'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const statusConfig = {
  pending: { color: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300', dot: 'bg-amber-400' },
  accepted: { color: 'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300', dot: 'bg-blue-400' },
  in_progress: { color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300', dot: 'bg-indigo-400' },
  completed: { color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300', dot: 'bg-emerald-400' },
  expired: { color: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400', dot: 'bg-slate-400' },
};

const urgencyIcons = { normal: Clock, urgent: AlertTriangle, critical: Zap };

const BloodRequestsMonitor = () => {
  const [requests, setRequests] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

  const [filters, setFilters] = useState({
    status: '', urgency: '', bloodGroup: '', startDate: '', endDate: '',
    page: 1, limit: 10, sortBy: 'createdAt', sortOrder: 'desc',
  });

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => { if (v) params[k] = v; });
      const res = await adminService.getAllRequests(params);
      setRequests(res.data.data.requests);
      setTotal(res.data.data.total);
      setPages(res.data.data.pages);
    } catch (err) {
      toast.error('Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  const handleFilterChange = (key, value) => {
    setFilters(f => ({ ...f, [key]: value, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({ status: '', urgency: '', bloodGroup: '', startDate: '', endDate: '', page: 1, limit: 10, sortBy: 'createdAt', sortOrder: 'desc' });
  };

  const activeFilters = [filters.status, filters.urgency, filters.bloodGroup, filters.startDate, filters.endDate].filter(Boolean).length;

  const handleSort = (field) => {
    setFilters(f => ({
      ...f,
      sortBy: field,
      sortOrder: f.sortBy === field && f.sortOrder === 'asc' ? 'desc' : 'asc',
    }));
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Droplets className="w-6 h-6 text-red-500" /> Blood Requests Monitor
          </h1>
          <p className="text-sm text-slate-500 mt-1">{total} request{total !== 1 ? 's' : ''} total</p>
        </div>
        <button onClick={fetchRequests} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
          Refresh
        </button>
      </div>

      {/* Quick Status Filters */}
      <div className="flex flex-wrap gap-2">
        <button onClick={() => handleFilterChange('status', '')}
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${!filters.status ? 'bg-red-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 hover:bg-slate-200'}`}>
          All
        </button>
        {STATUSES.map(s => {
          const cfg = statusConfig[s] || {};
          return (
            <button key={s} onClick={() => handleFilterChange('status', s)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors capitalize ${filters.status === s ? cfg.color + ' ring-2 ring-offset-1' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 hover:bg-slate-200'}`}>
              {s.replace('_', ' ')}
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
        <div className="flex gap-3">
          <button onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors ${activeFilters > 0 ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-600' : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600'}`}>
            <Filter className="w-4 h-4" /> Advanced {activeFilters > 0 && <span className="w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">{activeFilters}</span>}
          </button>
        </div>
        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <select value={filters.urgency} onChange={(e) => handleFilterChange('urgency', e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none capitalize">
                  <option value="">All Urgencies</option>
                  {URGENCIES.map(u => <option key={u} value={u} className="capitalize">{u}</option>)}
                </select>
                <select value={filters.bloodGroup} onChange={(e) => handleFilterChange('bloodGroup', e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none">
                  <option value="">All Blood Groups</option>
                  {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                </select>
                <input type="date" value={filters.startDate} onChange={(e) => handleFilterChange('startDate', e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none" placeholder="Start date" />
                <input type="date" value={filters.endDate} onChange={(e) => handleFilterChange('endDate', e.target.value)}
                  className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none" placeholder="End date" />
              </div>
              {activeFilters > 0 && (
                <button onClick={clearFilters} className="text-xs text-red-500 mt-2 hover:underline">Clear filters</button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase cursor-pointer" onClick={() => handleSort('bloodGroup')}>Blood Group</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Requester</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase cursor-pointer" onClick={() => handleSort('urgency')}>Urgency</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Location</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Accepted Donor</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase cursor-pointer" onClick={() => handleSort('createdAt')}>Created</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>{[...Array(8)].map((_, j) => (
                    <td key={j} className="px-4 py-3"><div className="h-4 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" /></td>
                  ))}</tr>
                ))
              ) : requests.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-slate-400">No requests found</td></tr>
              ) : (
                requests.map((req) => {
                  const UrgencyIcon = urgencyIcons[req.urgency] || Clock;
                  const cfg = statusConfig[req.status] || statusConfig.pending;
                  return (
                    <motion.tr key={req._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3">
                        <span className="text-lg font-bold text-red-600">{req.bloodGroup}</span>
                        {req.unitsNeeded > 1 && <span className="text-xs text-slate-400 ml-1">×{req.unitsNeeded}</span>}
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white text-sm">{req.requester?.name || 'Unknown'}</p>
                          <p className="text-xs text-slate-500">{req.requester?.phone || ''}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium capitalize ${req.urgency === 'critical' ? 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300' : req.urgency === 'urgent' ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
                          <UrgencyIcon className="w-3 h-3" /> {req.urgency}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs text-slate-600 dark:text-slate-400 max-w-[150px] truncate block">{req.location?.address || '—'}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium capitalize ${cfg.color}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                          {req.status?.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {req.acceptedDonor ? (
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white">{req.acceptedDonor.name}</p>
                            <p className="text-xs text-red-500 font-semibold">{req.acceptedDonor.bloodGroup}</p>
                          </div>
                        ) : <span className="text-xs text-slate-400">—</span>}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{new Date(req.createdAt).toLocaleString()}</td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => { setSelectedRequest(req); setShowDetailModal(true); }}
                          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-blue-500">
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs text-slate-500">Page {filters.page} of {pages} ({total} total)</p>
            <div className="flex gap-1">
              <button onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))} disabled={filters.page <= 1}
                className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
              <button onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))} disabled={filters.page >= pages}
                className="p-2 rounded-lg hover:bg-slate-100 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {showDetailModal && selectedRequest && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowDetailModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-lg shadow-2xl border border-slate-200 dark:border-slate-800" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Request Details</h3>
                <button onClick={() => setShowDetailModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"><X className="w-5 h-5 text-slate-400" /></button>
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-3xl font-bold text-red-600">{selectedRequest.bloodGroup}</span>
                  <div>
                    <span className="capitalize text-sm font-medium px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600">{selectedRequest.status?.replace('_', ' ')}</span>
                    <span className="capitalize text-sm font-medium px-2.5 py-1 rounded-full ml-1 bg-slate-100 dark:bg-slate-800 text-slate-600">{selectedRequest.urgency}</span>
                  </div>
                </div>
                <DetailRow label="Units Needed" value={selectedRequest.unitsNeeded} />
                <DetailRow label="Requester" value={selectedRequest.requester?.name || '—'} />
                <DetailRow label="Requester Email" value={selectedRequest.requester?.email || '—'} />
                <DetailRow label="Location" value={selectedRequest.location?.address || '—'} />
                <DetailRow label="Created" value={new Date(selectedRequest.createdAt).toLocaleString()} />
                <DetailRow label="Expires" value={selectedRequest.expiresAt ? new Date(selectedRequest.expiresAt).toLocaleString() : '—'} />
                {selectedRequest.acceptedDonor && (
                  <>
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800" />
                    <DetailRow label="Accepted Donor" value={selectedRequest.acceptedDonor.name} />
                    <DetailRow label="Donor Blood Group" value={selectedRequest.acceptedDonor.bloodGroup} />
                    <DetailRow label="Donor Phone" value={selectedRequest.acceptedDonor.phone || '—'} />
                  </>
                )}
                {selectedRequest.notes && <DetailRow label="Notes" value={selectedRequest.notes} />}
                <DetailRow label="Notified Donors" value={selectedRequest.notifiedDonors?.length || 0} />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const DetailRow = ({ label, value }) => (
  <div className="flex items-start justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
    <span className="text-xs text-slate-500">{label}</span>
    <span className="text-sm font-medium text-slate-900 dark:text-white text-right max-w-[60%]">{String(value)}</span>
  </div>
);

export default BloodRequestsMonitor;
