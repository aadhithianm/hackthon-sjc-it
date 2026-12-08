import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { requestService } from '../../services/requestService';
import { getDonationEligibility } from '../../utils/trichyLocations';
import { getTimeRemaining } from '../../utils/dateUtils';
import { Badge, EmptyState, SkeletonCard, Card } from '../../components/common';
import { Button } from '../../components/ui/Button';
import { toast } from 'sonner';
import { Droplets, MapPin, Clock, CheckCircle2, Phone, Loader2, Navigation, RefreshCw, ArrowRight } from 'lucide-react';

const DonorRequests = () => {
  const { user, refreshProfile } = useAuth();
  const { lang, t } = useLanguage();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [contacts, setContacts] = useState({});

  const eligibility = getDonationEligibility(user?.last_donation_date);

  const hydrateAssignedContacts = useCallback(async (rows) => {
    const assigned = rows.filter((r) => r.is_assigned_to_me && ['matched', 'in_progress', 'fulfilled'].includes(r.status));
    const entries = await Promise.all(
      assigned.map(async (r) => {
        try {
          const c = await requestService.getMatchedContact(r.id);
          return [r.id, c];
        } catch {
          return null;
        }
      })
    );
    const next = {};
    for (const entry of entries) {
      if (entry) next[entry[0]] = entry[1];
    }
    if (Object.keys(next).length > 0) {
      setContacts((prev) => ({ ...prev, ...next }));
    }
  }, []);

  const loadFeed = useCallback(async () => {
    try {
      const rows = await requestService.getDonorFeed();
      setRequests(rows);
      await hydrateAssignedContacts(rows);
    } catch (err) {
      toast.error(err.message || 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, [hydrateAssignedContacts]);

  useEffect(() => {
    let active = true;
    requestService
      .getDonorFeed()
      .then((rows) => {
        if (!active) return;
        setRequests(rows);
        hydrateAssignedContacts(rows);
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
  }, [hydrateAssignedContacts]);

  const handleAccept = async (requestId) => {
    setBusyId(requestId);
    try {
      await requestService.acceptRequest(requestId);
      toast.success(lang === 'ta' ? 'பொருத்தம் உறுதியானது' : 'Matched — requester contact unlocked');
      await loadFeed();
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
      toast.success(lang === 'ta' ? 'நிலை மாற்றப்பட்டது' : 'Marked en route');
      await loadFeed();
    } catch (err) {
      toast.error(err.message || 'Status update failed');
    } finally {
      setBusyId(null);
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#111827]">{t.nav.requests}</h1>
          <p className="text-sm text-[#374151] mt-0.5">
            {lang === 'ta'
              ? 'அவசரம், இரத்த பொருத்தம் மற்றும் தூரத்தின் அடிப்படையில் வரிசைப்படுத்தப்பட்டது'
              : 'Ranked by urgency, blood compatibility, and distance across Tiruchirappalli'}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            loadFeed();
            refreshProfile();
          }}
        >
          <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
          {t.actions.refresh}
        </Button>
      </div>

      {!eligibility.eligible && (
        <Card className="p-4 bg-[#FFFBEB] border-[#FDE68A] text-sm text-[#92400E]">
          <strong>{t.common.cooldownActive}:</strong> {eligibility.daysRemaining} day(s) remaining before next donation.
        </Card>
      )}

      {requests.length === 0 ? (
        <EmptyState
          icon={Droplets}
          title={lang === 'ta' ? 'பொருந்தும் கோரிக்கைகள் இல்லை' : 'No matching requests'}
          description={
            lang === 'ta'
              ? 'தற்போது உங்கள் இரத்த வகைக்கு பொருந்தும் திறந்த கோரிக்கைகள் இல்லை'
              : 'No open compatible blood requests are currently within range.'
          }
          action={
            <Link to="/donor/profile">
              <Button variant="outline" size="sm">Update Tiruchirappalli locality</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const timeLeft = getTimeRemaining(req.expires_at, lang);
            const contact = contacts[req.id];
            return (
              <Card key={req.id} className="p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="w-12 h-12 rounded-[10px] bg-[#FDF2F4] border border-[#F2C0CA] flex items-center justify-center font-mono-tabular font-semibold text-base text-[#860D23] flex-shrink-0">
                      {req.blood_group}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base font-medium text-[#111827]">
                          {req.hospital_name || req.locality}
                        </h2>
                        <Badge variant={req.urgency}>{t.urgency[req.urgency]}</Badge>
                        <Badge variant={req.status}>{t.status[req.status]}</Badge>
                        <Badge variant="default">
                          {req.compatibility_rank === 1 ? t.common.exactMatch : t.common.compatibleMatch}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#374151] mt-1.5 flex items-center gap-2 flex-wrap font-mono-tabular">
                        <span className="inline-flex items-center gap-1 font-sans">
                          <MapPin className="w-3.5 h-3.5 text-[#4B5563]" strokeWidth={1.75} />
                          {req.locality}
                        </span>
                        <span>· {req.distance_km} km</span>
                        <span>· {req.units_needed} {t.common.unitsLabel}</span>
                        <span className="font-sans">· {req.requester_first_name}</span>
                      </p>
                      {req.notes && <p className="text-xs text-[#374151] mt-2">{req.notes}</p>}
                    </div>
                  </div>

                  <div className="flex flex-col sm:items-end gap-2">
                    {req.status === 'open' && (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-mono-tabular font-medium ${
                          timeLeft.expired ? 'text-[#A3122D]' : 'text-[#92400E]'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" strokeWidth={1.75} />
                        {timeLeft.text}
                      </span>
                    )}

                    {req.status === 'open' && !timeLeft.expired && (
                      <Button
                        onClick={() => handleAccept(req.id)}
                        disabled={busyId === req.id || !eligibility.eligible || !user?.is_available}
                      >
                        {busyId === req.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                        )}
                        {t.actions.iCanDonate}
                      </Button>
                    )}

                    {req.is_assigned_to_me && req.status === 'matched' && (
                      <Button
                        variant="secondary"
                        onClick={() => handleInProgress(req.id)}
                        disabled={busyId === req.id}
                      >
                        <Navigation className="w-4 h-4" strokeWidth={1.75} />
                        {t.actions.startTransit}
                      </Button>
                    )}
                  </div>
                </div>

                {req.is_assigned_to_me && contact && (
                  <div className="p-3 rounded-[8px] bg-[#F0FDFA] border border-[#99F6E4] flex flex-wrap items-center justify-between gap-3 text-sm text-[#115E59]">
                    <span>
                      <strong>{contact.requester_name}</strong> · {contact.hospital_name || contact.locality}
                    </span>
                    <a
                      href={`tel:${contact.requester_phone}`}
                      className="font-mono-tabular font-semibold text-[#A3122D] underline inline-flex items-center gap-1.5"
                    >
                      <Phone className="w-4 h-4" strokeWidth={1.75} /> {contact.requester_phone}
                    </a>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Card className="p-4 flex flex-wrap items-center justify-between gap-3 bg-[#EAEEF4]">
        <p className="text-sm text-[#374151]">
          {lang === 'ta'
            ? 'உங்கள் பகுதி அல்லது கிடைக்கும் நிலையை மாற்ற வேண்டுமா?'
            : 'Keep your Tiruchirappalli neighborhood up to date for faster emergency dispatch.'}
        </p>
        <Link to="/donor/profile">
          <Button variant="outline" size="sm">
            {t.nav.profile} <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
          </Button>
        </Link>
      </Card>
    </div>
  );
};

export default DonorRequests;
