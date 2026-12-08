import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { adminService } from '../../services/apiServices';
import { SkeletonCard, Badge } from '../../components/common';
import {
  Users, Heart, Building2, Droplets, CheckCircle, Clock, Activity,
  TrendingUp, AlertTriangle, BarChart3, MapPin, Shield
} from 'lucide-react';

const BLOOD_GROUP_COLORS = {
  'A+': '#ef4444', 'A-': '#f97316', 'B+': '#3b82f6', 'B-': '#6366f1',
  'AB+': '#8b5cf6', 'AB-': '#a855f7', 'O+': '#10b981', 'O-': '#14b8a6',
};

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOverview();
  }, []);

  const fetchOverview = async () => {
    try {
      const res = await adminService.getSystemOverview();
      setData(res.data.data);
    } catch (err) {
      console.error('Failed to load overview:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Dashboard</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  const s = data?.stats || {};

  const statCards = [
    { label: 'Total Users', value: s.totalUsers || 0, icon: Users, color: 'from-blue-500 to-indigo-600', change: '+12%' },
    { label: 'Active Donors', value: s.activeDonors || 0, icon: Heart, color: 'from-red-500 to-rose-600', change: '+8%' },
    { label: 'Hospitals', value: s.totalHospitals || 0, icon: Building2, color: 'from-emerald-500 to-green-600', change: '+3%' },
    { label: 'Blood Requests', value: s.totalRequests || 0, icon: Droplets, color: 'from-purple-500 to-violet-600', change: '+15%' },
    { label: 'Completed Donations', value: s.completedDonations || 0, icon: CheckCircle, color: 'from-teal-500 to-cyan-600' },
    { label: 'Pending Verifications', value: s.pendingVerifications || 0, icon: Clock, color: 'from-amber-500 to-orange-600', alert: true },
    { label: 'Active Requests', value: s.activeRequests || 0, icon: Activity, color: 'from-pink-500 to-rose-600' },
    { label: 'Requesters', value: s.totalRequesters || 0, icon: TrendingUp, color: 'from-sky-500 to-blue-600' },
  ];

  const requestStats = data?.requestStats || [];
  const totalReqs = requestStats.reduce((a, b) => a + b.count, 0) || 1;

  const statusColors = {
    pending: 'bg-amber-500',
    accepted: 'bg-blue-500',
    in_progress: 'bg-indigo-500',
    completed: 'bg-emerald-500',
    expired: 'bg-slate-400',
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">System overview and analytics</p>
        </div>
        <button onClick={fetchOverview} className="px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-sm font-medium hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
          Refresh
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className={`bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 hover:shadow-lg transition-shadow ${card.alert && card.value > 0 ? 'ring-2 ring-amber-400/50' : ''}`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center`}>
                <card.icon className="w-5 h-5 text-white" />
              </div>
              {card.change && (
                <span className="text-xs font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full">
                  {card.change}
                </span>
              )}
            </div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{card.value.toLocaleString()}</p>
            <p className="text-sm text-slate-500 mt-0.5">{card.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Blood Group Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800"
        >
          <div className="flex items-center gap-2 mb-5">
            <BarChart3 className="w-5 h-5 text-red-500" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Blood Group Distribution</h3>
          </div>
          <div className="space-y-3">
            {(data?.bloodGroupStats || []).map((bg) => {
              const max = Math.max(...(data?.bloodGroupStats || []).map(b => b.count));
              const pct = max > 0 ? (bg.count / max) * 100 : 0;
              return (
                <div key={bg._id} className="flex items-center gap-3">
                  <span className="w-10 text-sm font-bold text-slate-700 dark:text-slate-300">{bg._id}</span>
                  <div className="flex-1 h-8 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.8, delay: 0.4 }}
                      className="h-full rounded-lg flex items-center px-2"
                      style={{ backgroundColor: BLOOD_GROUP_COLORS[bg._id] || '#6b7280', minWidth: '32px' }}
                    >
                      <span className="text-xs font-bold text-white">{bg.count}</span>
                    </motion.div>
                  </div>
                </div>
              );
            })}
            {(!data?.bloodGroupStats || data.bloodGroupStats.length === 0) && (
              <p className="text-sm text-slate-400 text-center py-4">No donor data available</p>
            )}
          </div>
        </motion.div>

        {/* Request Success Rate */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800"
        >
          <div className="flex items-center gap-2 mb-5">
            <TrendingUp className="w-5 h-5 text-emerald-500" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Request Status Breakdown</h3>
          </div>
          <div className="space-y-3">
            {requestStats.map((st) => {
              const pct = ((st.count / totalReqs) * 100).toFixed(1);
              return (
                <div key={st._id} className="flex items-center gap-3">
                  <span className="w-24 text-sm font-medium text-slate-600 dark:text-slate-400 capitalize">{(st._id || 'unknown').replace('_', ' ')}</span>
                  <div className="flex-1 h-7 bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.8, delay: 0.5 }}
                      className={`h-full rounded-lg flex items-center justify-end px-2 ${statusColors[st._id] || 'bg-slate-400'}`}
                      style={{ minWidth: '40px' }}
                    >
                      <span className="text-xs font-bold text-white">{pct}%</span>
                    </motion.div>
                  </div>
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 w-8 text-right">{st.count}</span>
                </div>
              );
            })}
            {requestStats.length === 0 && (
              <p className="text-sm text-slate-400 text-center py-4">No request data available</p>
            )}
          </div>
        </motion.div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Donor Activity by Location */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800"
        >
          <div className="flex items-center gap-2 mb-5">
            <MapPin className="w-5 h-5 text-blue-500" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Donor Locations</h3>
          </div>
          <div className="space-y-2">
            {(data?.locationStats || []).map((loc, i) => (
              <div key={i} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <span className="text-sm text-slate-700 dark:text-slate-300 truncate">{loc._id}</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white ml-2">{loc.count}</span>
              </div>
            ))}
            {(!data?.locationStats || data.locationStats.length === 0) && (
              <p className="text-sm text-slate-400 text-center py-4">No location data</p>
            )}
          </div>
        </motion.div>

        {/* Recent Registrations */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800"
        >
          <div className="flex items-center gap-2 mb-5">
            <Shield className="w-5 h-5 text-violet-500" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Recent Registrations</h3>
          </div>
          <div className="space-y-2">
            {(data?.recentRegistrations || []).map((user) => (
              <div key={user._id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center flex-shrink-0">
                    <span className="text-xs font-bold text-white">{user.name?.charAt(0)}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{user.name}</p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Badge variant={user.verificationStatus === 'approved' ? 'approved' : 'pending'}>
                    {user.verificationStatus}
                  </Badge>
                  <span className="text-xs text-slate-400 capitalize px-2 py-0.5 bg-slate-100 dark:bg-slate-700 rounded-full">{user.role}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Activity Log */}
      {data?.recentActivity?.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800"
        >
          <div className="flex items-center gap-2 mb-5">
            <Activity className="w-5 h-5 text-amber-500" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Recent Admin Activity</h3>
          </div>
          <div className="space-y-2">
            {data.recentActivity.map((log) => (
              <div key={log._id} className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <div className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    <span className="font-medium">{log.admin?.name || 'Admin'}</span>{' '}
                    <span className="text-slate-500">{log.action.replace(/_/g, ' ')}</span>{' '}
                    {log.targetName && <span className="font-medium">— {log.targetName}</span>}
                  </p>
                </div>
                <span className="text-xs text-slate-400 flex-shrink-0">{new Date(log.createdAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default AdminDashboard;
