import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { requestService, verificationService, reportService } from '../../services/apiServices';
import { StatsCard, SkeletonCard, Badge } from '../../components/common';
import { Building2, PlusCircle, Activity, CheckSquare, BarChart3, Droplets, Users, Clock } from 'lucide-react';

const HospitalDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({});
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [reqRes, statsRes] = await Promise.all([
        requestService.getAllRequests({ page: 1, limit: 5 }),
        reportService.getDashboardStats().catch(() => ({ data: { data: {} } })),
      ]);
      setRequests(reqRes.data.data.requests || []);
      setStats(statsRes.data.data || {});
    } catch (err) {
      console.error('Error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="grid grid-cols-1 md:grid-cols-4 gap-4">{[1,2,3,4].map(i => <SkeletonCard key={i}/>)}</div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{user?.hospitalName || 'Hospital'} Dashboard</h1>
          <p className="text-slate-500 mt-1">Manage blood requests and donor verification</p>
        </div>
        <Link to="/hospital/create-request" className="flex items-center gap-2 px-5 py-3 bg-gradient-primary text-white rounded-2xl font-medium hover:opacity-90 transition-opacity shadow-lg shadow-red-500/20">
          <PlusCircle className="w-5 h-5" /> New Request
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard icon={Droplets} label="Total Requests" value={stats.totalRequests || 0} color="red" />
        <StatsCard icon={Activity} label="Pending" value={stats.pendingRequests || 0} color="amber" />
        <StatsCard icon={CheckSquare} label="Pending Verifications" value={stats.pendingVerifications || 0} color="blue" />
        <StatsCard icon={Users} label="Completed Donations" value={stats.completedDonations || 0} color="green" />
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Recent Requests</h3>
        <div className="space-y-3">
          {requests.map((r, i) => (
            <motion.div key={r._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }}
              className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-50 dark:bg-red-950/50 flex items-center justify-center">
                  <span className="text-red-600 font-bold text-sm">{r.bloodGroup}</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{r.requester?.name || 'Unknown'}</p>
                  <p className="text-xs text-slate-500">{r.unitsNeeded} unit(s) · {r.urgency}</p>
                </div>
              </div>
              <Badge variant={r.status === 'completed' ? 'approved' : r.status === 'pending' ? 'pending' : 'default'}>{r.status}</Badge>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HospitalDashboard;
