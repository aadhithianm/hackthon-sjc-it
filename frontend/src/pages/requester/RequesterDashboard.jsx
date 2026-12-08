import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { requestService, reportService } from '../../services/apiServices';
import { StatsCard, Badge, SkeletonCard } from '../../components/common';
import { Droplets, PlusCircle, ClipboardList, Clock, CheckCircle, AlertTriangle, TrendingUp } from 'lucide-react';

const RequesterDashboard = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [reqRes, statsRes] = await Promise.all([
        requestService.getMyRequests({ page: 1, limit: 5 }),
        reportService.getDashboardStats().catch(() => ({ data: { data: {} } })),
      ]);
      setRequests(reqRes.data.data.requests || []);
      setStats({
        totalRequests: reqRes.data.data.total || 0,
        activeRequests: (reqRes.data.data.requests || []).filter(r => ['pending', 'accepted', 'in_progress'].includes(r.status)).length,
        completedRequests: (reqRes.data.data.requests || []).filter(r => r.status === 'completed').length,
      });
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statusColors = {
    pending: 'pending',
    accepted: 'approved',
    in_progress: 'urgent',
    completed: 'normal',
    expired: 'rejected',
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1,2,3].map(i => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Requester Dashboard
          </h1>
          <p className="text-slate-500 mt-1">Manage your blood requests</p>
        </div>
        <Link
          to="/requester/create"
          className="flex items-center gap-2 px-5 py-3 bg-gradient-primary text-white rounded-2xl font-medium hover:opacity-90 transition-opacity shadow-lg shadow-red-500/20"
        >
          <PlusCircle className="w-5 h-5" /> Create Request
        </Link>
      </div>

      {user?.verificationStatus !== 'approved' && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl"
        >
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <p className="text-sm text-amber-800 dark:text-amber-200">
            Please complete verification to create blood requests.
          </p>
          <Link to="/requester/verification" className="text-sm font-medium text-amber-700 ml-auto">Verify →</Link>
        </motion.div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard icon={ClipboardList} label="Total Requests" value={stats.totalRequests} color="blue" />
        <StatsCard icon={Clock} label="Active Requests" value={stats.activeRequests} color="amber" />
        <StatsCard icon={CheckCircle} label="Fulfilled" value={stats.completedRequests} color="green" />
      </div>

      {/* Recent requests list */}
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Recent Requests</h2>
        {requests.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 text-center">
            <ClipboardList className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">No requests yet</p>
            <Link to="/requester/create" className="text-sm text-red-600 font-medium mt-2 inline-block">
              Create your first request →
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map((request, i) => (
              <motion.div
                key={request._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/50 flex items-center justify-center">
                      <span className="text-red-600 font-bold">{request.bloodGroup}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-slate-900 dark:text-white">{request.bloodGroup} - {request.unitsNeeded} unit(s)</h3>
                        <Badge variant={statusColors[request.status]}>{request.status}</Badge>
                      </div>
                      <p className="text-sm text-slate-500 mt-0.5">Urgency: {request.urgency}</p>
                    </div>
                  </div>
                  {request.acceptedDonor && (
                    <div className="text-right">
                      <p className="text-sm font-medium text-emerald-600">Donor: {request.acceptedDonor.name}</p>
                      <p className="text-xs text-slate-500">{request.acceptedDonor.phone}</p>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RequesterDashboard;
