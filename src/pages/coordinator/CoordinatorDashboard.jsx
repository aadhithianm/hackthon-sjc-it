import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { coordinatorService } from '../../services/coordinatorService';
import { requestService } from '../../services/requestService';
import { useLanguage } from '../../context/LanguageContext';
import { formatDistanceToNow } from '../../utils/dateUtils';
import { StatsCard, Badge, SkeletonCard, Card } from '../../components/common';
import { Button } from '../../components/ui/Button';
import { toast } from 'sonner';
import { RefreshCw, Trash2, Phone, PlusCircle, AlertTriangle, Search } from 'lucide-react';

const CoordinatorDashboard = () => {
  const { lang, t } = useLanguage();
  const [metrics, setMetrics] = useState(null);
  const [requests, setRequests] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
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

    const unsubscribe = coordinatorService.subscribeToAllRequests(() => {
      if (active) loadAll();
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [statusFilter, loadAll]);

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

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleRequests = normalizedQuery
    ? requests.filter((r) =>
        [r.hospital_name, r.locality, r.blood_group, r.notes]
          .filter(Boolean)
          .some((field) => field.toLowerCase().includes(normalizedQuery))
      )
    : requests;

  const urgentUnmatched = requests.filter(
    (r) =>
      r.status === 'open' &&
      ['critical', 'urgent'].includes(r.urgency) &&
      new Date(r.expires_at) > new Date()
  );

  if (loading && !metrics) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  const hasUrgentGap = (metrics?.unmatched_critical ?? 0) + (metrics?.unmatched_urgent ?? 0) > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#111827] dark:text-[#F3F4F6]">
            {t.nav.coordinator}
          </h1>
          <p className="text-sm text-[#374151] dark:text-[#CBD5E1] mt-0.5">
            {lang === 'ta'
              ? 'திருச்சிராப்பள்ளி திறந்த கோரிக்கைகள், அவசர முன்னுரிமை மற்றும் பதிலளிப்பு நேரம்'
              : 'Tiruchirappalli open requests, unmatched urgency, and response times'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSweepExpired}
            disabled={sweeping}
            className="border-[#FDE68A] bg-[#FFFBEB] text-[#92400E] hover:bg-[#FEF3C7] dark:border-[#78350F] dark:bg-[#291F0C] dark:text-[#FCD34D] dark:hover:bg-[#3A2B11]"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
            {t.actions.sweepExpired} ({metrics?.expired_pending_sweep || 0})
          </Button>
          <Button variant="outline" size="sm" onClick={loadAll}>
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} /> {t.actions.refresh}
          </Button>
          <Link to="/coordinator/create">
            <Button size="sm">
              <PlusCircle className="w-3.5 h-3.5" strokeWidth={1.75} /> {t.nav.createRequest}
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard label={t.common.openRequests} value={metrics?.open_requests ?? 0} />
        <StatsCard
          label={t.common.unmatchedUrgent}
          value={`${metrics?.unmatched_critical ?? 0} / ${metrics?.unmatched_urgent ?? 0}`}
          tone={hasUrgentGap ? 'crimson' : 'neutral'}
        />
        <StatsCard
          label={t.common.avgResponse}
          value={`${metrics?.avg_response_minutes ?? 0} min`}
        />
        <StatsCard
          label={t.common.eligibleDonors}
          value={`${metrics?.eligible_donors ?? 0} / ${metrics?.total_donors ?? 0}`}
          tone="teal"
        />
      </div>

      {/* Unmatched Urgency Triage Queue */}
      {urgentUnmatched.length > 0 && (
        <Card className="border-[#F2C0CA] dark:border-[#6E1D34] overflow-hidden">
          <div className="px-4 sm:px-5 py-3 bg-[#FDF2F4] dark:bg-[#2B121B] border-b border-[#F2C0CA] dark:border-[#6E1D34] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-[#860D23] dark:text-[#FDA4AF]">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" strokeWidth={1.75} />
              <span>
                {lang === 'ta'
                  ? `உடனடி கவனம் தேவை (${urgentUnmatched.length})`
                  : `Unmatched urgent triage (${urgentUnmatched.length})`}
              </span>
            </div>
            <Link
              to="/coordinator/create"
              className="text-xs font-medium text-[#A3122D] dark:text-[#FDA4AF] hover:underline whitespace-nowrap"
            >
              {t.nav.createRequest} →
            </Link>
          </div>
          <div className="divide-y divide-[#DDE3EC] dark:divide-[#252F3F]">
            {urgentUnmatched.map((req) => (
              <div
                key={req.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-[8px] bg-[#FDF2F4] dark:bg-[#2B121B] border border-[#F2C0CA] dark:border-[#6E1D34] flex items-center justify-center font-mono-tabular font-semibold text-sm text-[#860D23] dark:text-[#FDA4AF] flex-shrink-0">
                    {req.blood_group}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6]">
                        {req.hospital_name || req.locality}
                      </span>
                      <Badge variant={req.urgency}>{t.urgency[req.urgency]}</Badge>
                    </div>
                    <p className="text-xs text-[#374151] dark:text-[#CBD5E1] font-mono-tabular mt-0.5">
                      {req.units_needed} {t.common.unitsLabel} · {req.locality} · waiting{' '}
                      {formatDistanceToNow(req.created_at, lang)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleStatus(req.id, 'cancelled')}
                  className="w-full sm:w-auto"
                >
                  {t.actions.cancelRequest}
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0"
          role="tablist"
          aria-label="Filter requests by status"
        >
          {['', 'open', 'matched', 'in_progress', 'fulfilled', 'expired', 'cancelled'].map((st) => (
            <button
              key={st || 'all'}
              type="button"
              role="tab"
              aria-selected={statusFilter === st}
              onClick={() => setStatusFilter(st)}
              className={`h-8 px-3 rounded-[8px] text-xs font-medium border whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#A3122D] text-white border-[#A3122D] dark:bg-[#BE123C] dark:border-[#BE123C]'
                  : 'bg-white text-[#374151] border-[#C2CBD9] hover:bg-[#EAEEF4] dark:bg-[#131922] dark:text-[#CBD5E1] dark:border-[#364459] dark:hover:bg-[#1A222E]'
              }`}
            >
              {st ? t.status[st] : t.common.all}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4B5563] dark:text-[#94A3B8] pointer-events-none"
            strokeWidth={1.75}
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label={t.common.searchPlaceholder}
            placeholder={t.common.searchPlaceholder}
            className="bb-input !h-9 !pl-9 text-xs"
          />
        </div>
      </div>

      <Card className="divide-y divide-[#DDE3EC] dark:divide-[#252F3F]">
        {visibleRequests.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#4B5563] dark:text-[#94A3B8]">
            {lang === 'ta' ? 'இந்த வகையில் கோரிக்கைகள் இல்லை' : 'No requests match this filter.'}
          </div>
        ) : (
          visibleRequests.map((req) => (
            <div
              key={req.id}
              className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-11 h-11 rounded-[8px] bg-[#FDF2F4] dark:bg-[#2B121B] border border-[#F2C0CA] dark:border-[#6E1D34] flex items-center justify-center font-mono-tabular font-semibold text-[#860D23] dark:text-[#FDA4AF] flex-shrink-0">
                  {req.blood_group}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-[#111827] dark:text-[#F3F4F6] text-sm">
                      {req.hospital_name || req.locality}
                    </span>
                    <Badge variant={req.urgency}>{t.urgency[req.urgency]}</Badge>
                    <Badge variant={req.status}>{t.status[req.status]}</Badge>
                  </div>
                  <p className="text-xs text-[#374151] dark:text-[#CBD5E1] mt-1 font-mono-tabular">
                    {req.units_needed} {t.common.unitsLabel} · {req.locality} ·{' '}
                    {formatDistanceToNow(req.created_at, lang)}
                  </p>
                  {contacts[req.id] && (
                    <p className="text-xs text-[#115E59] dark:text-[#5EEAD4] mt-1.5 font-medium">
                      {t.roles.requester}: {contacts[req.id].requester_name} (
                      {contacts[req.id].requester_phone}) · {t.roles.donor}:{' '}
                      {contacts[req.id].donor_name} ({contacts[req.id].donor_phone})
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {['matched', 'in_progress', 'fulfilled'].includes(req.status) &&
                  !contacts[req.id] && (
                    <Button variant="outline" size="sm" onClick={() => handleContact(req.id)}>
                      <Phone className="w-3.5 h-3.5" strokeWidth={1.75} />{' '}
                      {t.actions.revealContact}
                    </Button>
                  )}
                {req.status === 'matched' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleStatus(req.id, 'in_progress')}
                  >
                    {t.actions.startTransit}
                  </Button>
                )}
                {['matched', 'in_progress'].includes(req.status) && (
                  <Button
                    variant="success"
                    size="sm"
                    onClick={() => handleStatus(req.id, 'fulfilled')}
                  >
                    {t.actions.confirmFulfilled}
                  </Button>
                )}
                {['open', 'matched'].includes(req.status) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleStatus(req.id, 'cancelled')}
                  >
                    {t.actions.cancelRequest}
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </Card>
    </div>
  );
};

export default CoordinatorDashboard;
