import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { requestService } from '../../services/requestService';
import { profileService } from '../../services/profileService';
import { donationService } from '../../services/donationService';
import { COOLDOWN_DAYS, getDonationEligibility } from '../../utils/trichyLocations';
import { formatDate, getTimeRemaining } from '../../utils/dateUtils';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Row } from '../../components/ui/Row';
import { Empty } from '../../components/ui/Empty';
import { SkeletonRows } from '../../components/ui/Skeleton';
import { Banner } from '../../components/ui/Banner';
import { toast } from 'sonner';

const DonorDashboard = () => {
  const { user, updateUser } = useAuth();
  const { lang, t } = useLanguage();
  const userId = user?.id;
  const [feed, setFeed] = useState([]);
  const [history, setHistory] = useState([]);
  const [contacts, setContacts] = useState({});
  const [declinedIds, setDeclinedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const hydrateContacts = useCallback(async (rows) => {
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

  const loadAll = useCallback(async () => {
    if (!userId) return;
    try {
      const [feedRows, histRows] = await Promise.all([
        requestService.getDonorFeed(),
        donationService.getDonationHistory(userId, 'donor'),
      ]);
      setFeed(feedRows);
      setHistory(histRows);
      await hydrateContacts(feedRows);
    } catch (err) {
      toast.error(err.message || 'Failed to load donor board');
    } finally {
      setLoading(false);
    }
  }, [userId, hydrateContacts]);

  useEffect(() => {
    if (!userId) return undefined;
    let active = true;
    Promise.all([
      requestService.getDonorFeed(),
      donationService.getDonationHistory(userId, 'donor'),
    ])
      .then(([feedRows, histRows]) => {
        if (!active) return;
        setFeed(feedRows);
        setHistory(histRows);
        hydrateContacts(feedRows);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load donor board');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsubscribe = requestService.subscribeToPublicWardBoard(() => {
      if (active) loadAll();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [userId, hydrateContacts, loadAll]);

  const handleToggle = async () => {
    if (!userId) return;
    setToggling(true);
    try {
      const updated = await profileService.toggleAvailability(userId, user.is_available);
      updateUser({ is_available: updated.is_available });
      toast.success(
        updated.is_available ? t.common.availableToggleOn : t.common.availableToggleOff
      );
    } catch (err) {
      toast.error(err.message || 'Could not update availability');
    } finally {
      setToggling(false);
    }
  };

  const handleAccept = async (requestId) => {
    setBusyId(requestId);
    try {
      await requestService.acceptRequest(requestId);
      toast.success(lang === 'ta' ? 'பொருத்தம் உறுதியானது' : 'Request accepted — contact unlocked');
      await loadAll();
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
      await loadAll();
    } catch (err) {
      toast.error(err.message || 'Status update failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDecline = (requestId) => {
    setDeclinedIds((prev) => (prev.includes(requestId) ? prev : [...prev, requestId]));
  };

  const eligibility = getDonationEligibility(user?.last_donation_date);
  const daysCompleted = eligibility.eligible
    ? COOLDOWN_DAYS
    : Math.max(0, COOLDOWN_DAYS - eligibility.daysRemaining);
  const visibleFeed = feed.filter((r) => !declinedIds.includes(r.id) || r.is_assigned_to_me);

  if (loading) {
    return <SkeletonRows count={4} />;
  }

  return (
    <div className="space-y-6">
      {/* Top: Availability switch + next-eligible date in mono */}
      <section className="border-b-2 border-[var(--rule-structural)] pb-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex items-baseline gap-3 flex-wrap">
            <span className="font-mono-tabular font-semibold text-[32px] sm:text-[44px] leading-none text-[var(--ink)]">
              {user?.blood_group || '—'}
            </span>
            <h1 className="font-display font-bold text-[24px] sm:text-[28px] leading-tight text-[var(--ink)] truncate">
              {user?.full_name}
            </h1>
          </div>
          <p className="text-sm text-[var(--ink-2)]">
            {user?.locality} ·{' '}
            <span className="font-mono-tabular">
              {t.donorPage.nextEligible}:{' '}
              {eligibility.eligible
                ? t.common.ready
                : `${formatDate(eligibility.nextEligibleDate, lang)} (${eligibility.daysRemaining}d · ${daysCompleted}/${COOLDOWN_DAYS})`}
            </span>
          </p>
        </div>

        {/* Large tactile availability switch */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(user?.is_available)}
            onClick={handleToggle}
            disabled={toggling}
            className={`min-h-12 px-5 rounded-[2px] border-2 border-[var(--rule-structural)] flex items-center gap-3 text-sm font-semibold transition-colors duration-150 cursor-pointer ${
              user?.is_available
                ? 'bg-[var(--ok)] text-white border-[var(--ok)]'
                : 'bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--bg)]'
            }`}
          >
            <span
              aria-hidden="true"
              className={`w-2.5 h-2.5 rounded-[1px] ${
                user?.is_available ? 'bg-white' : 'bg-[var(--ink-3)]'
              }`}
            />
            <span>
              {user?.is_available ? t.common.availableToggleOn : t.common.availableToggleOff}
            </span>
          </button>
        </div>
      </section>

      {!eligibility.eligible && (
        <Banner
          variant="wait"
          role="status"
          title={t.common.cooldownActive}
          message={`${eligibility.daysRemaining}d remaining · ${t.donorPage.nextEligible}: ${formatDate(eligibility.nextEligibleDate, lang)}`}
        />
      )}

      {/* Main 12-col split: Requests near you (8) + Donation history 2-col table (4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-8 min-w-0 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-bold text-[var(--ink)]">{t.donorPage.nearYou}</h2>
            <div className="flex items-center gap-4 text-xs">
              {declinedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDeclinedIds([])}
                  className="underline underline-offset-4 text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
                >
                  {t.donorPage.restoreDeclined} ({declinedIds.length})
                </button>
              )}
              <Link
                to="/donor/requests"
                className="font-semibold text-[var(--ink)] underline underline-offset-4 hover:text-[var(--signal)]"
              >
                {t.actions.openFullFeed} →
              </Link>
            </div>
          </div>

          {visibleFeed.length === 0 ? (
            <Empty
              title={
                lang === 'ta'
                  ? 'உங்கள் அருகில் பொருந்தும் கோரிக்கைகள் இல்லை'
                  : 'No compatible requests near your area'
              }
              description={
                lang === 'ta'
                  ? 'திருச்சிராப்பள்ளியில் புதிய தேவை வரும்போது இங்கே உடனடியாக தெரியும்.'
                  : 'New urgent Tiruchirappalli requests matching your blood group appear here live.'
              }
              action={
                <Button variant="outline" size="sm" onClick={loadAll}>
                  {t.actions.refresh}
                </Button>
              }
            />
          ) : (
            <div className="border-t-2 border-[var(--rule-structural)] bg-[var(--surface)]">
              {visibleFeed.map((req, idx) => {
                const contact = contacts[req.id];
                const timeLeft = getTimeRemaining(req.expires_at, lang);
                const hospitalLabel = req.hospital_name || req.locality;
                const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  `${hospitalLabel}, ${req.locality}, Tiruchirappalli`
                )}`;

                const inlineExpanded = req.is_assigned_to_me ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm">
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-[var(--ok)]">
                        {t.common.contactUnlocked}
                      </p>
                      {contact ? (
                        <p className="text-[var(--ink)]">
                          <strong>{contact.requester_name}</strong> ·{' '}
                          {contact.hospital_name || contact.locality}
                        </p>
                      ) : (
                        <p className="text-xs text-[var(--ink-2)]">{t.common.loading}...</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      {contact?.requester_phone && (
                        <a
                          href={`tel:${contact.requester_phone}`}
                          className="font-mono-tabular font-semibold text-[var(--ink)] underline underline-offset-4 hover:text-[var(--signal)]"
                        >
                          {contact.requester_phone}
                        </a>
                      )}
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
                ) : null;

                return (
                  <Row
                    key={req.id}
                    style={{ animationDelay: `${idx * 30}ms` }}
                    className="wb-row-stagger"
                    bloodGroup={req.blood_group}
                    title={hospitalLabel}
                    subtitle={req.locality}
                    meta={`${req.distance_km} ${t.common.kmAway} · ${req.units_needed} ${t.common.unitsLabel} · ${timeLeft.text}`}
                    status={
                      <>
                        <Badge variant={req.urgency}>{t.urgency[req.urgency]}</Badge>
                        <Badge variant={req.status}>{t.status[req.status]}</Badge>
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
                              onClick={() => handleDecline(req.id)}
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
        </section>

        {/* Side: Plain 2-column donation history table */}
        <aside className="lg:col-span-4 min-w-0 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-xl font-bold text-[var(--ink)]">{t.donorPage.historyTitle}</h2>
            <span className="font-mono-tabular text-xs text-[var(--ink-3)]">
              {user?.total_donations || history.length}
            </span>
          </div>

          <div className="border-t-2 border-b border-[var(--rule-structural)] bg-[var(--surface)]">
            {history.length === 0 ? (
              <p className="p-4 text-sm text-[var(--ink-2)]">{t.donorPage.noHistory}</p>
            ) : (
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--rule)] bg-[var(--bg)] text-xs text-[var(--ink-3)]">
                    <th className="py-2.5 px-3 font-medium">{t.donorPage.dateCol}</th>
                    <th className="py-2.5 px-3 font-medium text-right">{t.donorPage.detailCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--rule)]">
                  {history.map((d) => (
                    <tr key={d.id}>
                      <td className="py-2.5 px-3 font-mono-tabular text-xs text-[var(--ink-2)]">
                        {formatDate(d.created_at, lang)}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <span className="font-mono-tabular font-semibold text-[var(--ink)] mr-2">
                          {d.blood_group}
                        </span>
                        <Badge variant={d.status === 'completed' ? 'fulfilled' : 'matched'}>
                          {d.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default DonorDashboard;
