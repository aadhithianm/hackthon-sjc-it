import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { requestService } from '../../services/requestService';
import { getDonationEligibility } from '../../utils/trichyLocations';
import { getTimeRemaining } from '../../utils/dateUtils';
import { Badge, EmptyState, SkeletonCard } from '../../components/common';
import { toast } from 'sonner';
import { Droplets, MapPin, Clock, CheckCircle2, Phone, Loader2, Navigation, RefreshCw } from 'lucide-react';

const DonorRequests = () => {
  const { user, refreshProfile } = useAuth();
  const { lang, t } = useLanguage();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [contacts, setContacts] = useState({});

  const eligibility = getDonationEligibility(user?.last_donation_date);

  const loadFeed = useCallback(async () => {
    try {
      const rows = await requestService.getDonorFeed();
      setRequests(rows);
    } catch (err) {
      toast.error(err.message || 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    requestService
      .getDonorFeed()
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
  }, []);

  const handleAccept = async (requestId) => {
    setBusyId(requestId);
    try {
      await requestService.acceptRequest(requestId);
      toast.success('Matched! Requester contact unlocked.');
      await loadFeed();
      const contact = await requestService.getMatchedContact(requestId);
      setContacts((prev) => ({ ...prev, [requestId]: contact }));
    } catch (err) {
      toast.error(err.message || 'Unable to accept request');
    } finally {
      setBusyId(null);
    }
  };

  const handleInProgress = async (requestId) => {
    setBusyId(requestId);
    try {
      await requestService.transitionStatus(requestId, 'in_progress');
      toast.success('Updated status to In Progress');
      await loadFeed();
    } catch (err) {
      toast.error(err.message || 'Status update failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleRevealContact = async (requestId) => {
    try {
      const contact = await requestService.getMatchedContact(requestId);
      setContacts((prev) => ({ ...prev, [requestId]: contact }));
    } catch (err) {
      toast.error(err.message || 'Contact not available');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.nav.requests}</h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Ranked by urgency, blood compatibility, and Tiruchirappalli distance.
          </p>
        </div>
        <button
          type="button"
          onClick={() => { loadFeed(); refreshProfile(); }}
          className="inline-flex items-center gap-1.5 px-3 py-2 border border-stone-300 bg-white rounded-lg text-xs font-semibold text-stone-700 hover:bg-stone-50"
        >
          <RefreshCw className="w-3.5 h-3.5" /> {t.actions.refresh}
        </button>
      </div>

      {!eligibility.eligible && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
          <strong>{t.common.cooldownActive}:</strong> You can donate again in {eligibility.daysRemaining} day(s).
        </div>
      )}

      {requests.length === 0 ? (
        <EmptyState
          icon={Droplets}
          title="No matching requests"
          description="No open compatible blood requests are currently within range."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const timeLeft = getTimeRemaining(req.expires_at, lang);
            const contact = contacts[req.id];
            return (
              <article key={req.id} className="bg-white rounded-xl border border-stone-200 p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center font-bold text-lg text-red-800 flex-shrink-0">
                      {req.blood_group}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-bold text-stone-900">
                          {req.hospital_name || req.locality}
                        </h2>
                        <Badge variant={req.urgency}>{t.urgency[req.urgency]}</Badge>
                        <Badge variant={req.status}>{t.status[req.status]}</Badge>
                        <Badge variant="default">
                          {req.compatibility_rank === 1 ? t.common.exactMatch : t.common.compatibleMatch}
                        </Badge>
                      </div>
                      <p className="text-xs text-stone-600 mt-1.5 flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {req.locality}
                        </span>
                        <span>· {req.distance_km} km</span>
                        <span>· {req.units_needed} unit(s)</span>
                        <span>· Requester: {req.requester_first_name}</span>
                      </p>
                      {req.notes && <p className="text-xs text-stone-500 mt-2">{req.notes}</p>}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    {req.status === 'open' && (
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold ${timeLeft.expired ? 'text-red-700' : 'text-amber-700'}`}>
                        <Clock className="w-3.5 h-3.5" /> {timeLeft.text}
                      </span>
                    )}

                    {req.status === 'open' && !timeLeft.expired && (
                      <button
                        type="button"
                        onClick={() => handleAccept(req.id)}
                        disabled={busyId === req.id || !eligibility.eligible || !user?.is_available}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-red-700 text-white rounded-lg text-sm font-semibold hover:bg-red-800 disabled:opacity-50"
                      >
                        {busyId === req.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                        {t.actions.iCanDonate}
                      </button>
                    )}

                    {req.is_assigned_to_me && req.status === 'matched' && (
                      <button
                        type="button"
                        onClick={() => handleInProgress(req.id)}
                        disabled={busyId === req.id}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-700 text-white rounded-lg text-sm font-semibold hover:bg-indigo-800 disabled:opacity-50"
                      >
                        <Navigation className="w-4 h-4" /> {t.actions.startTransit}
                      </button>
                    )}
                  </div>
                </div>

                {req.is_assigned_to_me && (
                  <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                    {contact ? (
                      <div className="text-sm text-stone-800 flex items-center gap-2">
                        <Phone className="w-4 h-4 text-emerald-700" />
                        <span>
                          <strong>{contact.requester_name}</strong>:{' '}
                          <a href={`tel:${contact.requester_phone}`} className="font-bold text-red-700 underline">
                            {contact.requester_phone}
                          </a>
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRevealContact(req.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" /> {t.actions.revealContact}
                      </button>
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

export default DonorRequests;
