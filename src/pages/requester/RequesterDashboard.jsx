import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { requestService } from '../../services/requestService';
import { formatDistanceToNow } from '../../utils/dateUtils';
import { StatsCard, Badge, SkeletonCard, EmptyState } from '../../components/common';
import { toast } from 'sonner';
import {
  PlusCircle, ClipboardList, Clock, CheckCircle2, Phone, Users, XCircle, RefreshCw,
} from 'lucide-react';

const RequesterDashboard = () => {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const userId = user?.id;
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [matchesByReq, setMatchesByReq] = useState({});
  const [contactByReq, setContactByReq] = useState({});
  const [busyId, setBusyId] = useState(null);

  const loadRequests = useCallback(async () => {
    if (!userId) return;
    try {
      const rows = await requestService.getMyRequests(userId);
      setRequests(rows);
    } catch (err) {
      toast.error(err.message || 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return undefined;
    let active = true;
    requestService
      .getMyRequests(userId)
      .then((rows) => {
        if (active) setRequests(rows);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load requests');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const loadMatches = async (reqId) => {
    try {
      const list = await requestService.getRequestMatches(reqId);
      setMatchesByReq((prev) => ({ ...prev, [reqId]: list }));
    } catch (err) {
      toast.error(err.message || 'Failed to load matches');
    }
  };

  const revealContact = async (reqId) => {
    try {
      const contact = await requestService.getMatchedContact(reqId);
      setContactByReq((prev) => ({ ...prev, [reqId]: contact }));
    } catch (err) {
      toast.error(err.message || 'Contact is locked until matched');
    }
  };

  const handleStatus = async (reqId, nextStatus) => {
    setBusyId(reqId);
    try {
      await requestService.transitionStatus(reqId, nextStatus);
      toast.success(`Request marked ${nextStatus}`);
      await loadRequests();
    } catch (err) {
      toast.error(err.message || 'Could not update request');
    } finally {
      setBusyId(null);
    }
  };

  const openCount = requests.filter((r) => r.status === 'open').length;
  const matchedCount = requests.filter((r) => ['matched', 'in_progress'].includes(r.status)).length;
  const fulfilledCount = requests.filter((r) => r.status === 'fulfilled').length;

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.roles.requester} {t.nav.dashboard}</h1>
          <p className="text-sm text-stone-500 mt-0.5">{t.common.phoneLocked}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadRequests}
            className="inline-flex items-center gap-1.5 px-3 py-2.5 border border-stone-300 bg-white rounded-lg text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            <RefreshCw className="w-3.5 h-3.5" /> {t.actions.refresh}
          </button>
          <Link
            to="/requester/create"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-700 text-white rounded-lg text-sm font-semibold hover:bg-red-800"
          >
            <PlusCircle className="w-4 h-4" /> {t.nav.createRequest}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard icon={Clock} label="Open Requests" value={openCount} />
        <StatsCard icon={ClipboardList} label="Matched / Active" value={matchedCount} />
        <StatsCard icon={CheckCircle2} label="Fulfilled" value={fulfilledCount} />
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No requests created yet"
          description="Create an urgent blood request to notify compatible Tiruchirappalli donors immediately."
          action={
            <Link to="/requester/create" className="px-4 py-2 bg-red-700 text-white rounded-lg text-sm font-semibold">
              {t.nav.createRequest}
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const matches = matchesByReq[req.id];
            const contact = contactByReq[req.id];
            return (
              <article key={req.id} className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center font-bold text-lg text-red-800">
                      {req.blood_group}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-bold text-stone-900">
                          {req.hospital_name || req.locality}
                        </h2>
                        <Badge variant={req.urgency}>{t.urgency[req.urgency]}</Badge>
                        <Badge variant={req.status}>{t.status[req.status]}</Badge>
                      </div>
                      <p className="text-xs text-stone-500 mt-1">
                        {req.units_needed} unit(s) · {req.locality} · {formatDistanceToNow(req.created_at, lang)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => loadMatches(req.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-300 rounded-lg text-xs font-semibold text-stone-700 hover:bg-stone-50"
                    >
                      <Users className="w-3.5 h-3.5" /> Ranked Donors
                    </button>

                    {['matched', 'in_progress', 'fulfilled'].includes(req.status) && (
                      <button
                        type="button"
                        onClick={() => revealContact(req.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-emerald-300 bg-emerald-50 rounded-lg text-xs font-semibold text-emerald-900"
                      >
                        <Phone className="w-3.5 h-3.5" /> {t.actions.revealContact}
                      </button>
                    )}

                    {['matched', 'in_progress'].includes(req.status) && (
                      <button
                        type="button"
                        onClick={() => handleStatus(req.id, 'fulfilled')}
                        disabled={busyId === req.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 text-white rounded-lg text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> {t.actions.confirmFulfilled}
                      </button>
                    )}

                    {['open', 'matched'].includes(req.status) && (
                      <button
                        type="button"
                        onClick={() => handleStatus(req.id, 'cancelled')}
                        disabled={busyId === req.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-300 text-stone-700 rounded-lg text-xs font-semibold hover:bg-stone-100 disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" /> {t.actions.cancelRequest}
                      </button>
                    )}
                  </div>
                </div>

                {contact && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Matched Donor: <strong>{contact.donor_name}</strong> ({contact.donor_blood_group})
                    </span>
                    <a href={`tel:${contact.donor_phone}`} className="font-bold text-red-700 underline inline-flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" /> {contact.donor_phone}
                    </a>
                  </div>
                )}

                {matches && (
                  <div className="pt-3 border-t border-stone-100 space-y-2">
                    <p className="text-xs font-semibold text-stone-600">
                      Ranked Compatible Donors ({matches.length})
                    </p>
                    {matches.length === 0 ? (
                      <p className="text-xs text-stone-500">No eligible donors found within {req.search_radius_km} km.</p>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-2">
                        {matches.slice(0, 6).map((m, idx) => (
                          <div key={m.donor_id} className="p-2.5 rounded-lg bg-stone-50 border border-stone-200 flex items-center justify-between text-xs">
                            <div>
                              <span className="font-semibold text-stone-900">
                                #{idx + 1} {m.display_name} ({m.blood_group})
                              </span>
                              <p className="text-stone-500">{m.locality} · {m.distance_km} km</p>
                            </div>
                            <Badge variant={m.response === 'accepted' ? 'fulfilled' : 'default'}>
                              {m.response}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RequesterDashboard;
