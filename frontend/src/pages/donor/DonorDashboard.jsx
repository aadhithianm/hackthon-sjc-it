import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { requestService, userService, donationService } from '../../services/apiServices';
import { StatsCard, Badge, SkeletonCard } from '../../components/common';
import { Droplets, Heart, Clock, MapPin, Shield, ToggleLeft, ToggleRight, AlertTriangle } from 'lucide-react';

const DonorDashboard = () => {
  const { user, updateUser } = useAuth();
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [reqRes, histRes] = await Promise.all([
        requestService.getDonorRequests({ page: 1, limit: 5, status: 'pending' }),
        donationService.getHistory({ page: 1, limit: 5 }),
      ]);
      setRequests(reqRes.data.data.requests || []);
      setStats({
        totalDonations: user?.totalDonations || 0,
        pendingRequests: reqRes.data.data.total || 0,
        reliability: user?.reliabilityScore || 100,
      });
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAvailability = async () => {
    try {
      const response = await userService.toggleAvailability();
      updateUser({ isAvailable: response.data.data.isAvailable });
    } catch (error) {
      console.error('Failed to toggle availability:', error);
    }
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
      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Welcome back, {user?.name?.split(' ')[0]}! 👋
          </h1>
          <p className="text-slate-500 mt-1">Here's your donation overview</p>
        </div>

        {/* Availability toggle */}
        <button
          onClick={handleToggleAvailability}
          className={`flex items-center gap-3 px-5 py-3 rounded-2xl border transition-all ${
            user?.isAvailable
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400'
              : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500'
          }`}
        >
          {user?.isAvailable ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6" />}
          <span className="font-medium text-sm">
            {user?.isAvailable ? 'Available' : 'Unavailable'}
          </span>
        </button>
      </div>

      {/* Verification warning */}
      {user?.verificationStatus !== 'approved' && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl"
        >
          <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
              Account verification {user?.verificationStatus}
            </p>
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
              Complete verification to start accepting blood requests.
            </p>
          </div>
          <Link to="/donor/verification" className="text-sm font-medium text-amber-700 hover:text-amber-800">
            Verify →
          </Link>
        </motion.div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard icon={Heart} label="Total Donations" value={stats.totalDonations} color="red" />
        <StatsCard icon={Droplets} label="Active Requests" value={stats.pendingRequests} color="blue" />
        <StatsCard icon={Shield} label="Reliability Score" value={`${stats.reliability}%`} color="green" />
      </div>

      {/* Active blood requests */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Active Blood Requests</h2>
          <Link to="/donor/requests" className="text-sm text-red-600 hover:text-red-700 font-medium">
            View all →
          </Link>
        </div>

        {requests.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 text-center">
            <Droplets className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500">No active blood requests nearby</p>
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map((request, i) => (
              <motion.div
                key={request._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 hover:shadow-lg transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/50 flex items-center justify-center">
                      <span className="text-red-600 font-bold text-lg">{request.bloodGroup}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-slate-900 dark:text-white">
                          {request.bloodGroup} Blood Needed
                        </h3>
                        <Badge variant={request.urgency}>{request.urgency}</Badge>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-slate-500 mt-1">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{request.location?.address || 'Nearby'}</span>
                        <span>·</span>
                        <span>{request.unitsNeeded} unit(s)</span>
                      </div>
                    </div>
                  </div>
                  <Link
                    to={`/donor/requests`}
                    className="px-4 py-2 bg-gradient-primary text-white text-sm font-medium rounded-xl hover:opacity-90 transition-opacity"
                  >
                    View
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DonorDashboard;
