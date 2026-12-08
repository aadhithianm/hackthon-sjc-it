import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { requestService } from '../../services/apiServices';
import { Badge, EmptyState, SkeletonCard } from '../../components/common';
import { Droplets, MapPin, Clock, CheckCircle, Loader2 } from 'lucide-react';
import { getTimeRemaining } from '../../utils/dateUtils';
import { toast } from 'sonner';

const DonorRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(null);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    try {
      const response = await requestService.getDonorRequests({ page: 1, limit: 20, status: 'pending' });
      setRequests(response.data.data.requests || []);
    } catch (error) {
      console.error('Error loading requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (requestId) => {
    setAccepting(requestId);
    try {
      await requestService.acceptRequest(requestId);
      toast.success('Request accepted! You are now the assigned donor.');
      loadRequests();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to accept request');
    } finally {
      setAccepting(null);
    }
  };

  if (loading) return <div className="space-y-4">{[1,2,3].map(i => <SkeletonCard key={i}/>)}</div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Blood Requests</h1>

      {requests.length === 0 ? (
        <EmptyState icon={Droplets} title="No active requests" description="There are no blood requests matching your profile right now." />
      ) : (
        <div className="space-y-4">
          {requests.map((request, i) => {
            const timeLeft = getTimeRemaining(request.expiresAt);
            return (
              <motion.div
                key={request._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 hover:shadow-lg transition-shadow"
              >
                <div className="flex items-start justify-between flex-wrap gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-red-50 dark:bg-red-950/50 flex items-center justify-center flex-shrink-0">
                      <span className="text-red-600 font-bold text-xl">{request.bloodGroup}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                          {request.bloodGroup} Blood Needed
                        </h3>
                        <Badge variant={request.urgency}>{request.urgency}</Badge>
                      </div>
                      <div className="flex items-center gap-3 text-sm text-slate-500 mt-2 flex-wrap">
                        <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {request.location?.address || 'Nearby'}</span>
                        <span>·</span>
                        <span>{request.unitsNeeded} unit(s)</span>
                      </div>
                      {request.notes && (
                        <p className="text-sm text-slate-500 mt-2 italic">{request.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    {/* Countdown */}
                    <div className={`flex items-center gap-1 text-sm font-medium ${timeLeft.expired ? 'text-red-500' : 'text-amber-600'}`}>
                      <Clock className="w-4 h-4" />
                      <span>{timeLeft.text}</span>
                    </div>

                    {/* Accept button */}
                    {!timeLeft.expired && (
                      <button
                        onClick={() => handleAccept(request._id)}
                        disabled={accepting === request._id}
                        className="flex items-center gap-2 px-6 py-2.5 bg-gradient-primary text-white rounded-xl font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                      >
                        {accepting === request._id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle className="w-4 h-4" />
                        )}
                        Accept
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DonorRequests;
