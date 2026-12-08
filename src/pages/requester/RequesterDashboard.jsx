import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { requestService } from '../../services/requestService';
import { formatDistanceToNow } from '../../utils/dateUtils';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { buttonVariants } from '../../lib/buttonStyles';
import { Stat } from '../../components/ui/Stat';
import { Row } from '../../components/ui/Row';
import { Empty } from '../../components/ui/Empty';
import { SkeletonRows } from '../../components/ui/Skeleton';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { toast } from 'sonner';

const STATUS_STEPS = ['open', 'matched', 'fulfilled'];

const RequesterDashboard = () => {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const userId = user?.id;
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [matchesByReq, setMatchesByReq] = useState({});
  const [expandedMatches, setExpandedMatches] = useState({});
  const [contactByReq, setContactByReq] = useState({});
  const [busyId, setBusyId] = useState(null);
  const [confirmCancelId, setConfirmCancelId] = useState(null);

  const hydrateContactsAndMatches = useCallback(async (rows) => {
    const matchedRows = rows.filter((r) =>
      ['matched', 'in_progress', 'fulfilled'].includes(r.status)
    );
    const openRows = rows.filter((r) => r.status === 'open').slice(0, 3);

    const contactEntries = await Promise.all(
      matchedRows.map(async (r) => {
        try {
          const c = await requestService.getMatchedContact(r.id);
          return [r.id, c];
        } catch {
          return null;
        }
      })
    );
    const nextContacts = {};
    for (const entry of contactEntries) {
      if (entry) nextContacts[entry[0]] = entry[1];
    }
    if (Object.keys(nextContacts).length > 0) {
      setContactByReq((prev) => ({ ...prev, ...nextContacts }));
    }

    const matchEntries = await Promise.all(
      openRows.map(async (r) => {
        try {
          const list = await requestService.getRequestMatches(r.id);
          return [r.id, list];
        } catch {
          return null;
        }
      })
    );
    const nextMatches = {};
    const autoExpanded = {};
    for (const entry of matchEntries) {
      if (entry) {
        nextMatches[entry[0]] = entry[1];
        autoExpanded[entry[0]] = true;
      }
    }
    if (Object.keys(nextMatches).length > 0) {
      setMatchesByReq((prev) => ({ ...prev, ...nextMatches }));
      setExpandedMatches((prev) => ({ ...autoExpanded, ...prev }));
    }
  }, []);

  const loadRequests = useCallback(async () => {
    if (!userId) return;
    try {
      const rows = await requestService.getMyRequests(userId);
      setRequests(rows);
      await hydrateContactsAndMatches(rows);
    } catch (err) {
      toast.error(err.message || 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, [userId, hydrateContactsAndMatches]);

  useEffect(() => {
    if (!userId) return undefined;
    let active = true;
    requestService
      .getMyRequests(userId)
      .then((rows) => {
        if (!active) return;
        setRequests(rows);
        hydrateContactsAndMatches(rows);
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load requests');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsubscribe = requestService.subscribeToRequesterUpdates(userId, () => {
      if (active) loadRequests();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [userId, hydrateContactsAndMatches, loadRequests]);

  const toggleMatches = async (reqId) => {
    if (matchesByReq[reqId]) {
      setExpandedMatches((prev) => ({ ...prev, [reqId]: !prev[reqId] }));
      return;
    }
    try {
      const list = await requestService.getRequestMatches(reqId);
      setMatchesByReq((prev) => ({ ...prev, [reqId]: list }));
      setExpandedMatches((prev) => ({ ...prev, [reqId]: true }));
    } catch (err) {
      toast.error(err.message || 'Failed to load matches');
    }
  };

  const handleStatus = async (reqId, nextStatus) => {
    setBusyId(reqId);
    try {
      await requestService.transitionStatus(reqId, nextStatus);
      toast.success(`Request marked ${nextStatus}`);
      setConfirmCancelId(null);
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

  const getStepIndex = (status) => {
    if (status === 'fulfilled') return 2;
    if (status === 'matched' || status === 'in_progress') return 1;
    if (status === 'open') return 0;
    return -1;
  };

  if (loading) {
    return <SkeletonRows count={4} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[var(--rule-structural)] pb-4">
        <div>
          <h1 className="font-display font-bold text-[28px] sm:text-[36px] leading-tight tracking-[-0.02em] text-[var(--ink)]">
            {t.roles.requester} {t.nav.dashboard}
          </h1>
          <p className="text-sm text-[var(--ink-2)] mt-1">{t.common.phoneLocked}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadRequests}>
            {t.actions.refresh}
          </Button>
          <Link to="/request" className={buttonVariants({ variant: 'signal', size: 'sm' })}>
            {t.nav.createRequest}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 sm:gap-6">
        <Stat
          label={t.common.openRequests}
          value={openCount}
          tone={openCount > 0 ? 'signal' : 'default'}
        />
        <Stat label={t.common.matchedActive} value={matchedCount} />
        <Stat label={t.common.fulfilled} value={fulfilledCount} tone="ok" />
      </div>

      {requests.length === 0 ? (
        <Empty
          title={lang === 'ta' ? 'கோரிக்கைகள் எதுவும் இல்லை' : 'No blood requests logged yet'}
          description={
            lang === 'ta'
              ? 'திருச்சி கொடையாளர்களுக்கு உடனடி அழைப்பு அனுப்ப புதிய கோரிக்கையை உருவாக்கவும்.'
              : 'Dispatch a request to notify nearby 90-day-eligible Tiruchirappalli donors.'
          }
          action={
            <Link to="/request" className={buttonVariants({ variant: 'signal' })}>
              {t.nav.createRequest}
            </Link>
          }
        />
      ) : (
        <div className="border-t-2 border-[var(--rule-structural)] bg-[var(--surface)]">
          {requests.map((req, idx) => {
            const matches = matchesByReq[req.id];
            const isExpanded = Boolean(expandedMatches[req.id]);
            const contact = contactByReq[req.id];
            const stepIdx = getStepIndex(req.status);

            const expandedSection =
              stepIdx >= 0 || contact || (matches && isExpanded) ? (
                <div className="space-y-3">
                  {stepIdx >= 0 && (
                    <div className="grid grid-cols-3 border border-[var(--rule)] bg-[var(--surface)] divide-x divide-[var(--rule)]">
                      {STATUS_STEPS.map((st, sIdx) => {
                        const active = sIdx <= stepIdx;
                        return (
                          <div
                            key={st}
                            className={`px-3 py-2 text-xs ${
                              active ? 'border-t-2 border-t-[var(--ok)] font-semibold text-[var(--ink)]' : 'text-[var(--ink-3)]'
                            }`}
                          >
                            <span className="font-mono-tabular mr-1.5">0{sIdx + 1}</span>
                            {t.status[st]}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {contact && (
                    <div className="p-3 border border-[var(--ok)] bg-[var(--surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
                      <span>
                        <strong className="text-[var(--ok)]">{t.common.contactUnlocked}:</strong>{' '}
                        {contact.donor_name} ({contact.donor_blood_group})
                      </span>
                      <a
                        href={`tel:${contact.donor_phone}`}
                        className="font-mono-tabular font-semibold text-[var(--ink)] underline underline-offset-4 hover:text-[var(--signal)]"
                      >
                        {contact.donor_phone}
                      </a>
                    </div>
                  )}

                  {matches && isExpanded && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-[var(--ink-2)]">
                        {t.actions.rankedDonors} ({matches.length})
                      </p>
                      {matches.length === 0 ? (
                        <p className="text-xs text-[var(--ink-3)]">
                          No eligible donors found within {req.search_radius_km} km.
                        </p>
                      ) : (
                        <div className="border border-[var(--rule)] bg-[var(--surface)] divide-y divide-[var(--rule)]">
                          {matches.slice(0, 6).map((m, mIdx) => (
                            <div
                              key={m.donor_id}
                              className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0 truncate">
                                <span className="font-mono-tabular text-[var(--ink-3)] mr-2">
                                  #{mIdx + 1}
                                </span>
                                <span className="font-semibold text-[var(--ink)]">
                                  {m.display_name}
                                </span>
                                <span className="font-mono-tabular text-[var(--ink-2)] ml-2">
                                  {m.blood_group} · {m.locality} · {m.distance_km} km
                                </span>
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
                </div>
              ) : null;

            return (
              <Row
                key={req.id}
                style={{ animationDelay: `${idx * 30}ms` }}
                className="wb-row-stagger"
                bloodGroup={req.blood_group}
                title={req.hospital_name || req.locality}
                subtitle={req.locality}
                meta={`${req.units_needed} ${t.common.unitsLabel} · ${formatDistanceToNow(req.created_at, lang)}`}
                status={
                  <>
                    <Badge variant={req.urgency}>{t.urgency[req.urgency]}</Badge>
                    <Badge variant={req.status}>{t.status[req.status]}</Badge>
                  </>
                }
                actions={
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      aria-expanded={isExpanded}
                      onClick={() => toggleMatches(req.id)}
                    >
                      {t.actions.rankedDonors}
                    </Button>
                    {['matched', 'in_progress'].includes(req.status) && (
                      <Button
                        variant="ok"
                        size="sm"
                        onClick={() => handleStatus(req.id, 'fulfilled')}
                        disabled={busyId === req.id}
                      >
                        {t.actions.confirmFulfilled}
                      </Button>
                    )}
                    {['open', 'matched'].includes(req.status) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmCancelId(req.id)}
                        disabled={busyId === req.id}
                      >
                        {t.actions.cancelRequest}
                      </Button>
                    )}
                  </>
                }
                expanded={expandedSection}
              />
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmCancelId)}
        title={t.common.cancelConfirmTitle}
        description={t.common.cancelConfirmBody}
        confirmLabel={t.actions.confirmCancel}
        cancelLabel={t.actions.keepRequest}
        busy={Boolean(busyId)}
        onCancel={() => setConfirmCancelId(null)}
        onConfirm={() => confirmCancelId && handleStatus(confirmCancelId, 'cancelled')}
      />
    </div>
  );
};

export default RequesterDashboard;
