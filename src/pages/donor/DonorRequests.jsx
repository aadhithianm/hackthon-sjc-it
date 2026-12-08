import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { requestService } from '../../services/requestService';
import { getDonationEligibility } from '../../utils/trichyLocations';
import { getTimeRemaining } from '../../utils/dateUtils';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { buttonVariants } from '../../lib/buttonStyles';
import { Row } from '../../components/ui/Row';
import { Segmented } from '../../components/ui/Segmented';
import { Empty } from '../../components/ui/Empty';
import { SkeletonRows } from '../../components/ui/Skeleton';
import { Banner } from '../../components/ui/Banner';
import { toast } from 'sonner';

const DonorRequests = () => {
  const { user, refreshProfile } = useAuth();
  const { lang, t } = useLanguage();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [contacts, setContacts] = useState({});
  const [declinedIds, setDeclinedIds] = useState([]);
  const [filter, setFilter] = useState('all');

  const eligibility = getDonationEligibility(user?.last_donation_date);

  const hydrateAssignedContacts = useCallback(async (rows) => {
    const assigned = rows.filter(
      (r) => r.is_assigned_to_me && ['matched', 'in_progress', 'fulfilled'].includes(r.status)
    );
    if (assigned.length === 0) return;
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

    const unsubscribe = requestService.subscribeToPublicWardBoard(() => {
      if (active) loadFeed();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [hydrateAssignedContacts, loadFeed]);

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
      toast.success(lang === 'ta' ? 'வழியில் என குறிக்கப்பட்டது' : 'Marked en route');
      await loadFeed();
    } catch (err) {
      toast.error(err.message || 'Status update failed');
    } finally {
      setBusyId(null);
    }
  };

  const filteredRequests = requests.filter((req) => {
    if (declinedIds.includes(req.id) && !req.is_assigned_to_me) return false;
    if (filter === 'assigned') return req.is_assigned_to_me;
    if (filter === 'critical') return req.urgency === 'critical';
    return true;
  });

  if (loading) {
    return <SkeletonRows count={5} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[var(--rule-structural)] pb-4">
        <div>
          <h1 className="font-display font-bold text-[28px] sm:text-[36px] leading-tight tracking-[-0.02em] text-[var(--ink)]">
            {t.nav.requests}
          </h1>
          <p className="text-sm text-[var(--ink-2)] mt-1">
            {lang === 'ta'
              ? 'அவசரம், இரத்த பொருத்தம் மற்றும் தூரத்தின் அடிப்படையில் வரிசைப்படுத்தப்பட்டது'
              : 'Ranked by urgency, ABO/Rh compatibility, and Tiruchirappalli distance.'}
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
          {t.actions.refresh}
        </Button>
      </div>

      {!user?.is_available && (
        <Banner
          variant="wait"
          role="status"
          message={t.common.pausedWarning}
          action={
            <Link
              to="/donor"
              className="text-xs font-semibold underline underline-offset-4 text-[var(--ink)]"
            >
              {t.nav.dashboard} →
            </Link>
          }
        />
      )}

      {!eligibility.eligible && (
        <Banner
          variant="wait"
          role="status"
          title={t.common.cooldownActive}
          message={`${eligibility.daysRemaining} day(s) remaining before next donation.`}
        />
      )}

      {requests.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented
            variant="underline"
            ariaLabel="Filter donor requests"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: `${t.common.all} (${requests.length})` },
              {
                value: 'assigned',
                label: `${t.common.assignedToMe} (${requests.filter((r) => r.is_assigned_to_me).length})`,
              },
              {
                value: 'critical',
                label: `${t.urgency.critical} (${requests.filter((r) => r.urgency === 'critical').length})`,
              },
            ]}
          />
          {declinedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setDeclinedIds([])}
              className="text-xs underline underline-offset-4 text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
            >
              {t.donorPage.restoreDeclined} ({declinedIds.length})
            </button>
          )}
        </div>
      )}

      {filteredRequests.length === 0 ? (
        <Empty
          title={lang === 'ta' ? 'பொருந்தும் கோரிக்கைகள் இல்லை' : 'No matching requests'}
          description={
            lang === 'ta'
              ? 'தற்போது உங்கள் இரத்த வகைக்கு பொருந்தும் திறந்த கோரிக்கைகள் இல்லை.'
              : 'No open compatible blood requests match this filter right now.'
          }
          action={
            filter !== 'all' ? (
              <Button variant="outline" size="sm" onClick={() => setFilter('all')}>
                {t.common.all}
              </Button>
            ) : (
              <Link
                to="/donor/profile"
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                {t.nav.profile}
              </Link>
            )
          }
        />
      ) : (
        <div className="border-t-2 border-[var(--rule-structural)] bg-[var(--surface)]">
          {filteredRequests.map((req, idx) => {
            const timeLeft = getTimeRemaining(req.expires_at, lang);
            const contact = contacts[req.id];
            const hospitalLabel = req.hospital_name || req.locality;
            const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              `${hospitalLabel}, ${req.locality}, Tiruchirappalli`
            )}`;

            const inlineExpanded =
              req.is_assigned_to_me && contact ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="text-xs font-semibold text-[var(--ok)]">
                      {t.common.contactUnlocked}
                    </p>
                    <p className="text-[var(--ink)]">
                      <strong>{contact.requester_name}</strong> ·{' '}
                      {contact.hospital_name || contact.locality}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={`tel:${contact.requester_phone}`}
                      className="font-mono-tabular font-semibold text-[var(--ink)] underline underline-offset-4 hover:text-[var(--signal)]"
                    >
                      {contact.requester_phone}
                    </a>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[var(--ink)] underline underline-offset-4 hover:text-[var(--signal)]"
                    >
                      {t.actions.directions} →
                    </a>
                  </div>
                </div>
              ) : req.notes ? (
                <p className="text-xs text-[var(--ink-2)]">{req.notes}</p>
              ) : null;

            return (
              <Row
                key={req.id}
                style={{ animationDelay: `${idx * 30}ms` }}
                className="wb-row-stagger"
                bloodGroup={req.blood_group}
                title={hospitalLabel}
                subtitle={`${req.locality} · ${req.requester_first_name}`}
                meta={`${req.distance_km} ${t.common.kmAway} · ${req.units_needed} ${t.common.unitsLabel} · ${timeLeft.text}`}
                status={
                  <>
                    <Badge variant={req.urgency}>{t.urgency[req.urgency]}</Badge>
                    <Badge variant={req.status}>{t.status[req.status]}</Badge>
                    <Badge variant="default">
                      {req.compatibility_rank === 1
                        ? t.common.exactMatch
                        : t.common.compatibleMatch}
                    </Badge>
                  </>
                }
                actions={
                  <>
                    {req.status === 'open' && !timeLeft.expired && (
                      <>
                        <Button
                          variant={req.urgency === 'critical' ? 'signal' : 'primary'}
                          size="sm"
                          onClick={() => handleAccept(req.id)}
                          disabled={
                            busyId === req.id || !eligibility.eligible || !user?.is_available
                          }
                        >
                          {t.actions.accept}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setDeclinedIds((prev) =>
                              prev.includes(req.id) ? prev : [...prev, req.id]
                            )
                          }
                          disabled={busyId === req.id}
                        >
                          {t.actions.decline}
                        </Button>
                      </>
                    )}
                    {req.is_assigned_to_me && req.status === 'matched' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleInProgress(req.id)}
                        disabled={busyId === req.id}
                      >
                        {t.actions.startTransit}
                      </Button>
                    )}
                  </>
                }
                expanded={inlineExpanded}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DonorRequests;
