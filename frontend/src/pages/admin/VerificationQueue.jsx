import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { verificationService } from '../../services/apiServices';
import { Badge } from '../../components/common';
import { toast } from 'sonner';
import {
  Shield, Search, CheckCircle, XCircle, Eye, FileText,
  ChevronLeft, ChevronRight, Loader2, X, ExternalLink, User,
} from 'lucide-react';

const VerificationQueue = () => {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showDocModal, setShowDocModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchPending = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10 };
      if (roleFilter) params.role = roleFilter;
      const res = await verificationService.getPending(params);
      setUsers(res.data.data.users);
      setTotal(res.data.data.total);
      setPages(res.data.data.pages);
    } catch (err) {
      toast.error('Failed to load verifications');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, page]);

  useEffect(() => { fetchPending(); }, [fetchPending]);

  const handleVerify = async (userId, status) => {
    setActionLoading(userId);
    try {
      await verificationService.updateVerification({ userId, status, reason: status === 'rejected' ? rejectReason : undefined });
      toast.success(`User ${status}`);
      setShowRejectModal(false);
      setRejectReason('');
      fetchPending();
    } catch (err) {
      toast.error(`Failed to ${status} user`);
    } finally {
      setActionLoading(null);
    }
  };

  const roles = [
    { value: '', label: 'All Roles' },
    { value: 'donor', label: 'Donors' },
    { value: 'requester', label: 'Requesters' },
    { value: 'hospital', label: 'Hospitals' },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Shield className="w-6 h-6 text-violet-500" /> Verification Queue
        </h1>
        <p className="text-sm text-slate-500 mt-1">{total} pending verification{total !== 1 ? 's' : ''}</p>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
        <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1 w-fit">
          {roles.map(r => (
            <button key={r.value} onClick={() => { setRoleFilter(r.value); setPage(1); }}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${roleFilter === r.value ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <div className="space-y-3">
                <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded w-3/4 animate-pulse" />
                <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/2 animate-pulse" />
                <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-1/3 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center">
          <Shield className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-lg font-medium text-slate-400">No Pending Verifications</p>
          <p className="text-sm text-slate-400 mt-1">All users have been verified</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {users.map((user, i) => (
            <motion.div
              key={user._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                    <span className="text-lg font-bold text-white">{user.name?.charAt(0)}</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">{user.name}</h3>
                    <p className="text-xs text-slate-500">{user.email}</p>
                  </div>
                </div>
                <span className="capitalize text-xs font-medium px-2.5 py-1 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-600 dark:text-slate-400">{user.role}</span>
              </div>

              {/* Info */}
              <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
                <div className="p-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                  <p className="text-slate-500">Phone</p>
                  <p className="font-medium text-slate-700 dark:text-slate-300">{user.phone}</p>
                </div>
                <div className="p-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                  <p className="text-slate-500">Blood Group</p>
                  <p className="font-medium text-red-600">{user.bloodGroup || '—'}</p>
                </div>
                {user.hospitalName && (
                  <div className="col-span-2 p-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                    <p className="text-slate-500">Hospital</p>
                    <p className="font-medium text-slate-700 dark:text-slate-300">{user.hospitalName}</p>
                  </div>
                )}
              </div>

              {/* Documents */}
              {user.documents?.length > 0 && (
                <div className="mb-4">
                  <p className="text-xs text-slate-500 mb-2">Documents ({user.documents.length})</p>
                  <div className="space-y-1.5">
                    {user.documents.map((doc, di) => (
                      <div key={di} className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                        <FileText className="w-4 h-4 text-slate-400" />
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300 capitalize flex-1">{doc.type?.replace(/_/g, ' ')}</span>
                        <Badge variant={doc.status}>{doc.status}</Badge>
                        {doc.url && (
                          <a href={doc.url} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:text-blue-700">
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Submitted date */}
              <p className="text-xs text-slate-400 mb-4">Submitted {new Date(user.createdAt).toLocaleDateString()}</p>

              {/* Actions */}
              <div className="flex gap-2">
                <button onClick={() => handleVerify(user._id, 'approved')} disabled={actionLoading === user._id}
                  className="flex-1 py-2.5 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 transition-colors disabled:opacity-50">
                  {actionLoading === user._id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                  Approve
                </button>
                <button onClick={() => { setSelectedUser(user); setRejectReason(''); setShowRejectModal(true); }}
                  className="flex-1 py-2.5 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 rounded-xl text-sm font-medium flex items-center justify-center gap-1.5 hover:bg-red-100 dark:hover:bg-red-950/50 transition-colors">
                  <XCircle className="w-4 h-4" /> Reject
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => setPage(p => p - 1)} disabled={page <= 1}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"><ChevronLeft className="w-5 h-5" /></button>
          <span className="text-sm text-slate-500">Page {page} of {pages}</span>
          <button onClick={() => setPage(p => p + 1)} disabled={page >= pages}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"><ChevronRight className="w-5 h-5" /></button>
        </div>
      )}

      {/* Reject Modal */}
      <AnimatePresence>
        {showRejectModal && selectedUser && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowRejectModal(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800" onClick={e => e.stopPropagation()}>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Reject Verification</h3>
              <p className="text-sm text-slate-500 mb-4">Rejecting <strong>{selectedUser.name}</strong></p>
              <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={3}
                placeholder="Reason for rejection (this will be sent to the user)..."
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm outline-none resize-none" />
              <div className="flex justify-end gap-3 mt-4">
                <button onClick={() => setShowRejectModal(false)} className="px-4 py-2.5 text-sm text-slate-600">Cancel</button>
                <button onClick={() => handleVerify(selectedUser._id, 'rejected')} disabled={actionLoading}
                  className="px-6 py-2.5 bg-red-600 text-white rounded-xl text-sm font-medium flex items-center gap-2">
                  {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null} Reject
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default VerificationQueue;
