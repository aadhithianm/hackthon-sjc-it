import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { requestService } from '../../services/requestService';
import { getDonationEligibility } from '../../utils/trichyLocations';
import { getTimeRemaining } from '../../utils/dateUtils';
import { Badge, EmptyState, SkeletonCard, Card } from '../../components/common';
import { Button } from '../../components/ui/Button';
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
      toast.success(lang === 'ta' ? 'à®ªà¯Šà®°à¯à®¤à¯à®¤à®®à¯ à®‰à®±à¯à®¤à®¿à®¯à®¾à®©à®¤à¯' : 'Matched â€” requester contact unlocked');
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
      toast.success(lang === 'ta' ? 'à®¨à®¿à®²à¯ˆ à®®à®¾à®±à¯à®±à®ªà¯à®ªà®Ÿà¯à®Ÿà®¤à¯' : 'Marked en route');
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#111827]">{t.nav.requests}</h1>
          <p className="text-sm text-[#374151] mt-0.5">
            {lang === 'ta'
              ? 'à®…à®µà®šà®°à®®à¯, à®‡à®°à®¤à¯à®¤ à®ªà¯Šà®°à¯à®¤à¯à®¤à®®à¯ à®®à®±à¯à®±à¯à®®à¯ à®¤à¯‚à®°à®¤à¯à®¤à®¿à®©à¯ à®…à®Ÿà®¿à®ªà¯à®ªà®Ÿà¯ˆà®¯à®¿à®²à¯ à®µà®°à®¿à®šà¯ˆà®ªà¯à®ªà®Ÿà¯à®¤à¯à®¤à®ªà¯à®ªà®Ÿà¯à®Ÿà®¤à¯'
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
          title={lang === 'ta' ? 'à®ªà¯Šà®°à¯à®¨à¯à®¤à¯à®®à¯ à®•à¯‹à®°à®¿à®•à¯à®•à¯ˆà®•à®³à¯ à®‡à®²à¯à®²à¯ˆ' : 'No matching requests'}
          description={
            lang === 'ta'
              ? 'à®¤à®±à¯à®ªà¯‹à®¤à¯ à®‰à®™à¯à®•à®³à¯ à®‡à®°à®¤à¯à®¤ à®µà®•à¯ˆà®•à¯à®•à¯ à®ªà¯Šà®°à¯à®¨à¯à®¤à¯à®®à¯ à®¤à®¿à®±à®¨à¯à®¤ à®•à¯‹à®°à®¿à®•à¯à®•à¯ˆà®•à®³à¯ à®‡à®²à¯à®²à¯ˆ'
              : 'No open compatible blood requests are currently within range.'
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
                        <span>Â· {req.distance_km} km</span>
                        <span>Â· {req.units_needed} {t.common.unitsLabel}</span>
                        <span className="font-sans">Â· {req.requester_first_name}</span>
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

                {req.is_assigned_to_me && (
                  <div className="pt-3 border-t border-[#DDE3EC] flex flex-wrap items-center justify-between gap-3">
                    {contact ? (
                      <div className="text-sm text-[#111827] flex items-center gap-2">
                        <Phone className="w-4 h-4 text-[#0F766E]" strokeWidth={1.75} />
                        <span>
                          <strong>{contact.requester_name}</strong> Â·{' '}
                          <a
                            href={`tel:${contact.requester_phone}`}
                            className="font-mono-tabular font-semibold text-[#A3122D] underline"
                          >
                            {contact.requester_phone}
                          </a>
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRevealContact(req.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A3122D] hover:underline cursor-pointer"
                      >
                        <Phone className="w-3.5 h-3.5" strokeWidth={1.75} /> {t.actions.revealContact}
                      </button>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DonorRequests;
