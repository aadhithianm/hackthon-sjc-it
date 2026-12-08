import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { coordinatorService } from '../../services/coordinatorService';
import { requestService } from '../../services/requestService';
import { useLanguage } from '../../context/LanguageContext';
import { formatDateTime, formatDistanceToNow, getTimeRemaining } from '../../utils/dateUtils';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { buttonVariants } from '../../lib/buttonStyles';
import { Segmented } from '../../components/ui/Segmented';
import { Stat } from '../../components/ui/Stat';
import { Empty } from '../../components/ui/Empty';
import { SkeletonRows } from '../../components/ui/Skeleton';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { fieldControlClass } from '../../lib/fieldStyles';
import { toast } from 'sonner';

const STATUS_TABS = ['', 'open', 'matched', 'in_progress', 'fulfilled', 'expired', 'cancelled'];

const CoordinatorDashboard = () => {
  const { lang, t } = useLanguage();
  const [metrics, setMetrics] = useState(null);
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [matchesByReq, setMatchesByReq] = useState({});
  const [contacts, setContacts] = useState({});
  const [loading, setLoading] = useState(true);
  const [sweeping, setSweeping] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [confirmCancelId, setConfirmCancelId] = useState(null);

  const loadAll = useCallback(async () => {
    try {
      const [m, reqs] = await Promise.all([
        coordinatorService.getCoordinatorMetrics(),
        coordinatorService.getAllRequests(statusFilter ? { status: statusFilter } : {}),
      ]);
      setMetrics(m);
      setRequests(reqs);
      setSelectedId((prev) => {
        if (prev && reqs.some((r) => r.id === prev)) return prev;
        return reqs[0]?.id ?? null;
      });
    } catch (err) {
      toast.error(err.message || 'Failed to load coordinator ward desk');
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
        setSelectedId((prev) => {
          if (prev && reqs.some((r) => r.id === prev)) return prev;
          return reqs[0]?.id ?? null;
        });
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load coordinator ward desk');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsubscribe = coordinatorService.subscribeToAllRequests(() => {
      if (active) loadAll();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [statusFilter, loadAll]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleRequests = normalizedQuery
    ? requests.filter((r) =>
        [r.hospital_name, r.locality, r.blood_group, r.notes]
          .filter(Boolean)
          .some((field) => field.toLowerCase().includes(normalizedQuery))
      )
    : requests;

  const selected =
    visibleRequests.find((r) => r.id === selectedId) || visibleRequests[0] || null;

  useEffect(() => {
    if (!selected?.id) return;
    let active = true;
    requestService
      .getRequestMatches(selected.id)
      .then((list) => {
        if (active) setMatchesByReq((prev) => ({ ...prev, [selected.id]: list }));
      })
      .catch(() => {});

    if (['matched', 'in_progress', 'fulfilled'].includes(selected.status)) {
      requestService
        .getMatchedContact(selected.id)
        .then((c) => {
          if (active) setContacts((prev) => ({ ...prev, [selected.id]: c }));
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [selected?.id, selected?.status]);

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
    setBusyAction(true);
    try {
      await requestService.transitionStatus(reqId, nextStatus);
      toast.success(`Updated request to ${nextStatus}`);
      setConfirmCancelId(null);
      await loadAll();
    } catch (err) {
      toast.error(err.message || 'Transition failed');
    } finally {
      setBusyAction(false);
    }
  };

  const handleAssignDonor = async (reqId, donorId) => {
    setBusyAction(true);
    try {
      await coordinatorService.assignDonor(reqId, donorId);
      toast.success(lang === 'ta' ? 'கொடையாளர் நியமிக்கப்பட்டார்' : 'Donor assigned to request');
      await loadAll();
    } catch (err) {
      toast.error(err.message || 'Could not assign donor');
    } finally {
      setBusyAction(false);
    }
  };

  const handleSelectRow = (id) => {
    setSelectedId(id);
    setMobileDetailOpen(true);
  };

  if (loading && !metrics) {
    return <SkeletonRows count={6} />;
  }

  const hasUrgentGap = (metrics?.unmatched_critical ?? 0) + (metrics?.unmatched_urgent ?? 0) > 0;
  const selectedMatches = selected ? matchesByReq[selected.id] || [] : [];
  const selectedContact = selected ? contacts[selected.id] : null;
  const selectedTimeLeft = selected ? getTimeRemaining(selected.expires_at, lang) : null;

  const timelineItems = selected
    ? [
        {
          label: t.coordinatorPage.createdStep,
          time: formatDateTime(selected.created_at, lang),
          done: true,
        },
        {
          label: t.coordinatorPage.matchedStep,
          time: selected.matched_at ? formatDateTime(selected.matched_at, lang) : '—',
          done: Boolean(selected.matched_at),
        },
        {
          label: t.coordinatorPage.inProgressStep,
          time: ['in_progress', 'fulfilled'].includes(selected.status) ? t.status.in_progress : '—',
          done: ['in_progress', 'fulfilled'].includes(selected.status),
        },
        {
          label:
            selected.status === 'cancelled' || selected.status === 'expired'
              ? t.coordinatorPage.closedStep
              : t.coordinatorPage.fulfilledStep,
          time: selected.fulfilled_at
            ? formatDateTime(selected.fulfilled_at, lang)
            : ['cancelled', 'expired'].includes(selected.status)
              ? t.status[selected.status]
              : '—',
          done: ['fulfilled', 'cancelled', 'expired'].includes(selected.status),
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Header + actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[var(--rule-structural)] pb-4">
        <div>
          <h1 className="font-display font-bold text-[28px] sm:text-[36px] leading-tight tracking-[-0.02em] text-[var(--ink)]">
            {t.coordinatorPage.title}
          </h1>
          <p className="text-sm text-[var(--ink-2)] mt-1">{t.cityTag}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSweepExpired}
            disabled={sweeping}
          >
            {t.actions.sweepExpired} ({metrics?.expired_pending_sweep || 0})
          </Button>
          <Button variant="outline" size="sm" onClick={loadAll}>
            {t.actions.refresh}
          </Button>
          <Link
            to="/coordinator/create"
            className={buttonVariants({ variant: 'signal', size: 'sm' })}
          >
            {t.nav.createRequest}
          </Link>
        </div>
      </div>

      {/* Metrics row (max 4 ruled stats) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <Stat label={t.common.openRequests} value={metrics?.open_requests ?? 0} />
        <Stat
          label={t.common.unmatchedUrgent}
          value={`${metrics?.unmatched_critical ?? 0} / ${metrics?.unmatched_urgent ?? 0}`}
          tone={hasUrgentGap ? 'signal' : 'default'}
        />
        <Stat label={t.common.avgResponse} value={`${metrics?.avg_response_minutes ?? 0}m`} />
        <Stat
          label={t.common.eligibleDonors}
          value={`${metrics?.eligible_donors ?? 0}/${metrics?.total_donors ?? 0}`}
          tone="ok"
        />
      </div>

      {/* Filter underline tabs + search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <Segmented
          variant="underline"
          ariaLabel="Filter requests by status"
          value={statusFilter}
          onChange={(val) => {
            setStatusFilter(val);
            setMobileDetailOpen(false);
          }}
          options={STATUS_TABS.map((st) => ({
            value: st,
            label: st ? t.status[st] : t.common.all,
          }))}
        />

        <div className="w-full md:w-72">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label={t.common.searchPlaceholder}
            placeholder={t.common.searchPlaceholder}
            className={`${fieldControlClass} h-9 text-xs`}
          />
        </div>
      </div>

      {/* Master-Detail Split: 4 cols left list / 8 cols right detail */}
      {visibleRequests.length === 0 ? (
        <Empty
          title={lang === 'ta' ? 'இந்த வகையில் கோரிக்கைகள் இல்லை' : 'No requests in this queue'}
          description={
            lang === 'ta'
              ? 'வடிகட்டலை மாற்றவும் அல்லது புதிய கோரிக்கையை உருவாக்கவும்.'
              : 'Clear the status filter or dispatch a new blood request.'
          }
          action={
            statusFilter ? (
              <Button variant="outline" size="sm" onClick={() => setStatusFilter('')}>
                {t.common.all}
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 border-t-2 border-b-2 border-[var(--rule-structural)] bg-[var(--surface)]">
          {/* Left queue: 4 cols (hidden on mobile when detail is open) */}
          <div
            className={`lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[var(--rule)] divide-y divide-[var(--rule)] max-h-[680px] overflow-y-auto ${
              mobileDetailOpen ? 'hidden lg:block' : 'block'
            }`}
          >
            {visibleRequests.map((req) => {
              const isSelected = selected?.id === req.id;
              return (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => handleSelectRow(req.id)}
                  className={`w-full text-left px-3.5 py-3 grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-3 transition-colors duration-150 cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--bg)] border-l-2 border-l-[var(--ink)]'
                      : 'hover:bg-[var(--bg)]'
                  }`}
                >
                  <span className="font-mono-tabular font-semibold text-[24px] leading-none text-[var(--ink)]">
                    {req.blood_group}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--ink)] truncate">
                      {req.hospital_name || req.locality}
                    </p>
                    <p className="text-xs font-mono-tabular text-[var(--ink-2)] truncate">
                      {req.units_needed}u · {formatDistanceToNow(req.created_at, lang)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Badge variant={req.status}>{t.status[req.status]}</Badge>
                    {req.urgency === 'critical' && (
                      <span className="font-mono-tabular text-[11px] font-semibold text-[var(--signal)]">
                        {t.urgency.critical}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right detail pane: 8 cols */}
          <div
            className={`lg:col-span-8 p-4 sm:p-6 space-y-6 ${
              mobileDetailOpen ? 'block' : 'hidden lg:block'
            }`}
          >
            {!selected ? (
              <p className="text-sm text-[var(--ink-2)]">{t.coordinatorPage.selectPrompt}</p>
            ) : (
              <>
                <div className="lg:hidden pb-2 border-b border-[var(--rule)]">
                  <button
                    type="button"
                    onClick={() => setMobileDetailOpen(false)}
                    className="text-sm font-semibold text-[var(--ink)] underline underline-offset-4 cursor-pointer"
                  >
                    ← {t.actions.backToQueue}
                  </button>
                </div>

                {/* Request summary */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[var(--rule)] pb-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <span className="font-mono-tabular font-semibold text-[44px] leading-none text-[var(--ink)] shrink-0">
                      {selected.blood_group}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <h2 className="text-xl font-bold text-[var(--ink)]">
                        {selected.hospital_name || selected.locality}
                      </h2>
                      <p className="text-xs font-mono-tabular text-[var(--ink-2)]">
                        {selected.locality} · {selected.units_needed} {t.common.unitsLabel} ·{' '}
                        {selected.search_radius_km} km · {selectedTimeLeft?.text}
                      </p>
                      {selected.notes && (
                        <p className="text-sm text-[var(--ink-2)] pt-1">{selected.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={selected.urgency}>{t.urgency[selected.urgency]}</Badge>
                    <Badge variant={selected.status}>{t.status[selected.status]}</Badge>
                  </div>
                </div>

                {/* Status actions */}
                <div className="flex flex-wrap items-center gap-2">
                  {selected.status === 'matched' && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busyAction}
                      onClick={() => handleStatus(selected.id, 'in_progress')}
                    >
                      {t.actions.startTransit}
                    </Button>
                  )}
                  {['matched', 'in_progress'].includes(selected.status) && (
                    <Button
                      variant="ok"
                      size="sm"
                      disabled={busyAction}
                      onClick={() => handleStatus(selected.id, 'fulfilled')}
                    >
                      {t.actions.confirmFulfilled}
                    </Button>
                  )}
                  {['open', 'matched'].includes(selected.status) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busyAction}
                      onClick={() => setConfirmCancelId(selected.id)}
                    >
                      {t.actions.cancelRequest}
                    </Button>
                  )}
                </div>

                {/* Status timeline */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-normal text-[var(--ink-2)]">
                    {t.coordinatorPage.timelineTitle}
                  </h3>
                  <div className="border border-[var(--rule)] divide-y divide-[var(--rule)]">
                    {timelineItems.map((item) => (
                      <div
                        key={item.label}
                        className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className={`w-2 h-2 rounded-[1px] ${
                              item.done ? 'bg-[var(--ok)]' : 'bg-[var(--rule)]'
                            }`}
                          />
                          <span className={item.done ? 'font-semibold text-[var(--ink)]' : 'text-[var(--ink-3)]'}>
                            {item.label}
                          </span>
                        </div>
                        <span className="font-mono-tabular text-[var(--ink-2)]">{item.time}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Verified contact handoff */}
                {selectedContact && (
                  <div className="p-3 border border-[var(--ok)] bg-[var(--bg)] space-y-1 text-xs">
                    <p className="font-semibold text-[var(--ok)]">
                      {t.coordinatorPage.contactTitle}
                    </p>
                    <p className="text-[var(--ink)]">
                      {t.roles.requester}: <strong>{selectedContact.requester_name}</strong> (
                      <a
                        href={`tel:${selectedContact.requester_phone}`}
                        className="font-mono-tabular underline"
                      >
                        {selectedContact.requester_phone}
                      </a>
                      )
                    </p>
                    {selectedContact.donor_name && (
                      <p className="text-[var(--ink)]">
                        {t.roles.donor}: <strong>{selectedContact.donor_name}</strong> (
                        <a
                          href={`tel:${selectedContact.donor_phone}`}
                          className="font-mono-tabular underline"
                        >
                          {selectedContact.donor_phone}
                        </a>
                        )
                      </p>
                    )}
                  </div>
                )}

                {/* Ranked donor shortlist + assign donor */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-normal text-[var(--ink-2)]">
                    {t.coordinatorPage.donorsTitle} ({selectedMatches.length})
                  </h3>
                  {selectedMatches.length === 0 ? (
                    <p className="text-xs text-[var(--ink-3)] border-t border-b border-[var(--rule)] py-3">
                      No ranked donors matched within {selected.search_radius_km} km.
                    </p>
                  ) : (
                    <div className="border border-[var(--rule)] divide-y divide-[var(--rule)]">
                      {selectedMatches.map((m, idx) => (
                        <div
                          key={m.donor_id}
                          className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <span className="font-mono-tabular text-[var(--ink-3)] mr-2">
                              #{idx + 1}
                            </span>
                            <span className="font-semibold text-[var(--ink)]">
                              {m.display_name}
                            </span>
                            <span className="font-mono-tabular text-[var(--ink-2)] ml-2">
                              {m.blood_group} · {m.locality} · {m.distance_km} km
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={m.response === 'accepted' ? 'fulfilled' : 'default'}>
                              {m.response}
                            </Badge>
                            {selected.status === 'open' && (
                              <Button
                                variant="primary"
                                size="sm"
                                disabled={busyAction}
                                onClick={() => handleAssignDonor(selected.id, m.donor_id)}
                              >
                                {t.actions.assignDonor}
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmCancelId)}
        title={t.common.cancelConfirmTitle}
        description={t.common.cancelConfirmBody}
        confirmLabel={t.actions.confirmCancel}
        cancelLabel={t.actions.keepRequest}
        busy={busyAction}
        onCancel={() => setConfirmCancelId(null)}
        onConfirm={() => confirmCancelId && handleStatus(confirmCancelId, 'cancelled')}
      />
    </div>
  );
};

export default CoordinatorDashboard;
