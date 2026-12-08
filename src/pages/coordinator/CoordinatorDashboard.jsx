import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { coordinatorService } from '../../services/coordinatorService';
import { requestService } from '../../services/requestService';
import { useLanguage } from '../../context/LanguageContext';
import { formatDistanceToNow } from '../../utils/dateUtils';
import { StatsCard, Badge, SkeletonCard } from '../../components/common';
import { toast } from 'sonner';
import {
  Activity, AlertTriangle, Clock, CheckCircle2, RefreshCw, Trash2, Phone, PlusCircle,
} from 'lucide-react';

const CoordinatorDashboard = () => {
  const { lang, t } = useLanguage();
  const [metrics, setMetrics] = useState(null);
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [sweeping, setSweeping] = useState(false);
  const [contacts, setContacts] = useState({});

  const loadAll = useCallback(async () => {
    try {
      const [m, reqs] = await Promise.all([
        coordinatorService.getCoordinatorMetrics(),
        coordinatorService.getAllRequests(statusFilter ? { status: statusFilter } : {}),
      ]);
      setMetrics(m);
      setRequests(reqs);
    } catch (err) {
      toast.error(err.message || 'Failed to load coordinator metrics');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    let active = true;
    Promise.all([
      coordinatorService.getCoordinatorMetrics(),
      coordinatorService.getAllRequests(statusFilter ? { status: statusFilter } : {}),
    ])
      .then(([m, reqs]) => {
        if (!active) return;
        setMetrics(m);
        setRequests(reqs);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load coordinator metrics');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  const handleSweepExpired = async () => {
    setSweeping(true);
    try {
      const count = await coordinatorService.expireStaleRequests();
      toast.success(`Expired ${count} stale request(s)`);
      await loadAll();
    } catch (err) {
      toast.error(err.message || 'Sweep failed');
    } finally {
      setSweeping(false);
    }
  };

  const handleStatus = async (reqId, nextStatus) => {
    try {
      await requestService.transitionStatus(reqId, nextStatus);
      toast.success(`Updated request to ${nextStatus}`);
      await loadAll();
    } catch (err) {
      toast.error(err.message || 'Transition failed');
    }
  };

  const handleContact = async (reqId) => {
    try {
      const c = await requestService.getMatchedContact(reqId);
      setContacts((prev) => ({ ...prev, [reqId]: c }));
    } catch (err) {
      toast.error(err.message || 'Could not fetch contact');
    }
  };

  if (loading && !metrics) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.nav.coordinator}</h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Live triage for Tiruchirappalli open requests, unmatched urgency &amp; response times.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSweepExpired}
            disabled={sweeping}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-amber-300 bg-amber-50 text-amber-900 rounded-lg text-xs font-semibold hover:bg-amber-100 disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t.actions.sweepExpired} ({metrics?.expired_pending_sweep || 0})
          </button>
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-stone-300 bg-white rounded-lg text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            <RefreshCw className="w-3.5 h-3.5" /> {t.actions.refresh}
          </button>
          <Link
            to="/coordinator/create"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-700 text-white rounded-lg text-xs font-semibold hover:bg-red-800"
          >
            <PlusCircle className="w-3.5 h-3.5" /> {t.nav.createRequest}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard icon={Activity} label="Open Requests" value={metrics?.open_requests ?? 0} />
        <StatsCard
          icon={AlertTriangle}
          label="Unmatched Critical / Urgent"
          value={`${metrics?.unmatched_critical ?? 0} / ${metrics?.unmatched_urgent ?? 0}`}
        />
        <StatsCard
          icon={Clock}
          label="Avg Response Time"
          value={`${metrics?.avg_response_minutes ?? 0} min`}
        />
        <StatsCard
          icon={CheckCircle2}
          label="Eligible Donors"
          value={`${metrics?.eligible_donors ?? 0} / ${metrics?.total_donors ?? 0}`}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {['', 'open', 'matched', 'in_progress', 'fulfilled', 'expired', 'cancelled'].map((st) => (
          <button
            key={st || 'all'}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
              statusFilter === st
                ? 'bg-red-700 text-white border-red-700'
                : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-50'
            }`}
          >
            {st ? t.status[st] : 'All'}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-stone-200 divide-y divide-stone-100">
        {requests.length === 0 ? (
          <div className="p-8 text-center text-sm text-stone-500">No requests match this filter.</div>
        ) : (
          requests.map((req) => (
            <div key={req.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center font-bold text-red-800">
                  {req.blood_group}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-stone-900 text-sm">
                      {req.hospital_name || req.locality}
                    </span>
                    <Badge variant={req.urgency}>{t.urgency[req.urgency]}</Badge>
                    <Badge variant={req.status}>{t.status[req.status]}</Badge>
                  </div>
                  <p className="text-xs text-stone-500 mt-1">
                    {req.units_needed} unit(s) · {req.locality} · {formatDistanceToNow(req.created_at, lang)}
                  </p>
                  {contacts[req.id] && (
                    <p className="text-xs text-emerald-800 mt-1 font-medium">
                      Requester: {contacts[req.id].requester_name} ({contacts[req.id].requester_phone}) · Donor:{' '}
                      {contacts[req.id].donor_name} ({contacts[req.id].donor_phone})
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {['matched', 'in_progress', 'fulfilled'].includes(req.status) && !contacts[req.id] && (
                  <button
                    type="button"
                    onClick={() => handleContact(req.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-stone-300 rounded-lg text-xs font-semibold text-stone-700 hover:bg-stone-50"
                  >
                    <Phone className="w-3.5 h-3.5" /> Contacts
                  </button>
                )}
                {['matched', 'in_progress'].includes(req.status) && (
                  <button
                    type="button"
                    onClick={() => handleStatus(req.id, 'fulfilled')}
                    className="px-3 py-1.5 bg-emerald-700 text-white rounded-lg text-xs font-semibold hover:bg-emerald-800"
                  >
                    {t.actions.confirmFulfilled}
                  </button>
                )}
                {['open', 'matched'].includes(req.status) && (
                  <button
                    type="button"
                    onClick={() => handleStatus(req.id, 'cancelled')}
                    className="px-3 py-1.5 border border-stone-300 text-stone-700 rounded-lg text-xs font-semibold hover:bg-stone-100"
                  >
                    {t.actions.cancelRequest}
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default CoordinatorDashboard;
