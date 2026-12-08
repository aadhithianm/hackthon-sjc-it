import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { adminService } from '../../services/apiServices';
import { Badge } from '../../components/common';
import { toast } from 'sonner';
import {
  Settings, Activity, Clock, User, Shield, ChevronLeft,
  ChevronRight, Droplets, Building2, CheckCircle, XCircle,
  Ban, Edit, Trash2, UserPlus, FileText, BarChart3,
} from 'lucide-react';

const actionIcons = {
  user_created: UserPlus,
  user_edited: Edit,
  user_suspended: Ban,
  user_banned: Ban,
  user_activated: CheckCircle,
  user_deleted: Trash2,
  hospital_approved: CheckCircle,
  hospital_rejected: XCircle,
  verification_approved: Shield,
  verification_rejected: XCircle,
  report_generated: BarChart3,
  settings_updated: Settings,
};

const actionColors = {
  user_created: 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300',
  user_edited: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  user_suspended: 'bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300',
  user_banned: 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300',
  user_activated: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  user_deleted: 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300',
  hospital_approved: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  hospital_rejected: 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300',
  verification_approved: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  verification_rejected: 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300',
  report_generated: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300',
  settings_updated: 'bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300',
};

const SystemSettings = () => {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');

  useEffect(() => {
    fetchLogs();
  }, [page, actionFilter]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15 };
      if (actionFilter) params.action = actionFilter;
      const res = await adminService.getActivityLogs(params);
      setLogs(res.data.data.logs);
      setTotal(res.data.data.total);
      setPages(res.data.data.pages);
    } catch (err) {
      // Activity logs may fail if empty
      setLogs([]);
    } finally {
      setLoading(false);
    }
  };

  const actionTypes = [
    '', 'user_created', 'user_edited', 'user_suspended', 'user_banned',
    'user_activated', 'user_deleted', 'hospital_approved', 'hospital_rejected',
    'verification_approved', 'verification_rejected',
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-slate-500" /> System Settings
        </h1>
        <p className="text-sm text-slate-500 mt-1">Activity logs and system configuration</p>
      </div>

      {/* System Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">System Status</p>
              <p className="text-xs text-emerald-500 font-medium">● Online</p>
            </div>
          </div>
          <p className="text-xs text-slate-500">All services are running normally</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Request Expiry</p>
              <p className="text-xs text-slate-500 font-medium">10–15 minutes</p>
            </div>
          </div>
          <p className="text-xs text-slate-500">Critical: 15m, Urgent: 12m, Normal: 10m</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Donation Cooldown</p>
              <p className="text-xs text-slate-500 font-medium">90 days</p>
            </div>
          </div>
          <p className="text-xs text-slate-500">Minimum gap between donations</p>
        </motion.div>
      </div>

      {/* Activity Log */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-amber-500" /> Admin Activity Log
            </h3>
            <select value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none capitalize">
              <option value="">All Actions</option>
              {actionTypes.filter(Boolean).map(a => (
                <option key={a} value={a} className="capitalize">{a.replace(/_/g, ' ')}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {loading ? (
            [...Array(5)].map((_, i) => (
              <div key={i} className="p-4 flex items-center gap-3">
                <div className="w-9 h-9 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-100 dark:bg-slate-800 rounded w-3/4 animate-pulse" />
                  <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/2 animate-pulse" />
                </div>
              </div>
            ))
          ) : logs.length === 0 ? (
            <div className="p-12 text-center">
              <Activity className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm text-slate-400">No activity logs yet</p>
              <p className="text-xs text-slate-400 mt-1">Admin actions will appear here</p>
            </div>
          ) : (
            logs.map((log, i) => {
              const ActionIcon = actionIcons[log.action] || Activity;
              const colorClass = actionColors[log.action] || 'bg-slate-100 text-slate-600';
              return (
                <motion.div key={log._id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="p-4 flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${colorClass}`}>
                    <ActionIcon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-700 dark:text-slate-300">
                      <span className="font-medium text-slate-900 dark:text-white">{log.admin?.name || 'System'}</span>
                      {' '}
                      <span className="text-slate-500">{log.action?.replace(/_/g, ' ')}</span>
                      {log.targetName && (
                        <span className="font-medium text-slate-900 dark:text-white"> — {log.targetName}</span>
                      )}
                    </p>
                    {log.details && <p className="text-xs text-slate-500 mt-0.5">{log.details}</p>}
                  </div>
                  <span className="text-xs text-slate-400 flex-shrink-0 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </motion.div>
              );
            })
          )}
        </div>

        {pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs text-slate-500">Page {page} of {pages} ({total} logs)</p>
            <div className="flex gap-1">
              <button onClick={() => setPage(p => p - 1)} disabled={page <= 1}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
              <button onClick={() => setPage(p => p + 1)} disabled={page >= pages}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SystemSettings;
