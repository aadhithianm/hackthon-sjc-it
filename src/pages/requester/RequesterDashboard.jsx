import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { requestService } from '../../services/requestService';
import { formatDistanceToNow } from '../../utils/dateUtils';
import { StatsCard, Badge, SkeletonCard, EmptyState, Card } from '../../components/common';
import { Button } from '../../components/ui/Button';
import { toast } from 'sonner';
import {
  PlusCircle, ClipboardList, CheckCircle2, Phone, Users, XCircle, RefreshCw, ArrowRight,
} from 'lucide-react';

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
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#111827] dark:text-[#F3F4F6]">
            {t.roles.requester} {t.nav.dashboard}
          </h1>
          <p className="text-sm text-[#374151] dark:text-[#CBD5E1] mt-0.5">
            {t.common.phoneLocked}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadRequests}>
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} /> {t.actions.refresh}
          </Button>
          <Link to="/requester/create">
            <Button size="sm">
              <PlusCircle className="w-4 h-4" strokeWidth={1.75} /> {t.nav.createRequest}
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard
          label={t.common.openRequests}
          value={openCount}
          tone={openCount > 0 ? 'crimson' : 'neutral'}
        />
        <StatsCard label={t.common.matchedActive} value={matchedCount} />
        <StatsCard label={t.common.fulfilled} value={fulfilledCount} tone="teal" />
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={lang === 'ta' ? 'கோரிக்கைகள் எதுவும் இல்லை' : 'No requests created yet'}
          description={
            lang === 'ta'
              ? 'திருச்சி கொடையாளர்களுக்கு உடனடி அழைப்பு அனுப்ப புதிய கோரிக்கையை உருவாக்கவும்'
              : 'Create an urgent blood request to notify compatible Tiruchirappalli donors immediately.'
          }
          action={
            <Link to="/requester/create">
              <Button>{t.nav.createRequest}</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const matches = matchesByReq[req.id];
            const isExpanded = Boolean(expandedMatches[req.id]);
            const contact = contactByReq[req.id];
            const stepIdx = getStepIndex(req.status);
            return (
              <Card key={req.id} className="p-4 sm:p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="w-12 h-12 rounded-[10px] bg-[#FDF2F4] dark:bg-[#2B121B] border border-[#F2C0CA] dark:border-[#6E1D34] flex items-center justify-center font-mono-tabular font-semibold text-base text-[#860D23] dark:text-[#FDA4AF] flex-shrink-0">
                      {req.blood_group}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-medium text-base text-[#111827] dark:text-[#F3F4F6]">
                          {req.hospital_name || req.locality}
                        </h2>
                        <Badge variant={req.urgency}>{t.urgency[req.urgency]}</Badge>
                        <Badge variant={req.status}>{t.status[req.status]}</Badge>
                      </div>
                      <p className="text-xs text-[#374151] dark:text-[#CBD5E1] mt-1 font-mono-tabular">
                        {req.units_needed} {t.common.unitsLabel} · {req.locality} ·{' '}
                        {formatDistanceToNow(req.created_at, lang)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      aria-expanded={isExpanded}
                      onClick={() => toggleMatches(req.id)}
                    >
                      <Users className="w-3.5 h-3.5" strokeWidth={1.75} /> {t.actions.rankedDonors}
                    </Button>

                    {['matched', 'in_progress'].includes(req.status) && (
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => handleStatus(req.id, 'fulfilled')}
                        disabled={busyId === req.id}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />{' '}
                        {t.actions.confirmFulfilled}
                      </Button>
                    )}

                    {['open', 'matched'].includes(req.status) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatus(req.id, 'cancelled')}
                        disabled={busyId === req.id}
                      >
                        <XCircle className="w-3.5 h-3.5" strokeWidth={1.75} />{' '}
                        {t.actions.cancelRequest}
                      </Button>
                    )}
                  </div>
                </div>

                {stepIdx >= 0 && (
                  <div className="grid grid-cols-3 gap-2 pt-1" aria-label="Request progress">
                    {STATUS_STEPS.map((st, idx) => {
                      const active = idx <= stepIdx;
                      return (
                        <div key={st} className="space-y-1">
                          <div
                            className={`h-1.5 rounded-full ${
                              active
                                ? 'bg-[#0F766E] dark:bg-[#14B8A6]'
                                : 'bg-[#DFE5EE] dark:bg-[#222B3A]'
                            }`}
                          />
                          <p
                            className={`text-[11px] font-medium ${
                              active
                                ? 'text-[#111827] dark:text-[#F3F4F6]'
                                : 'text-[#4B5563] dark:text-[#94A3B8]'
                            }`}
                          >
                            {t.status[st]}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {contact && (
                  <div className="p-3 rounded-[8px] bg-[#F0FDFA] dark:bg-[#0E2926] border border-[#99F6E4] dark:border-[#115E59] text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[#115E59] dark:text-[#5EEAD4]">
                    <span>
                      {t.roles.donor}: <strong>{contact.donor_name}</strong> (
                      {contact.donor_blood_group})
                    </span>
                    <a
                      href={`tel:${contact.donor_phone}`}
                      className="font-mono-tabular font-semibold text-[#A3122D] dark:text-[#FDA4AF] underline inline-flex items-center gap-1 min-h-9"
                    >
                      <Phone className="w-3.5 h-3.5" strokeWidth={1.75} /> {contact.donor_phone}
                    </a>
                  </div>
                )}

                {matches && isExpanded && (
                  <div className="pt-3 border-t border-[#DDE3EC] dark:border-[#252F3F] space-y-2">
                    <p className="text-xs font-medium text-[#374151] dark:text-[#CBD5E1]">
                      {t.actions.rankedDonors} ({matches.length})
                    </p>
                    {matches.length === 0 ? (
                      <p className="text-xs text-[#4B5563] dark:text-[#94A3B8]">
                        No eligible donors found within {req.search_radius_km} km.
                      </p>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-2">
                        {matches.slice(0, 6).map((m, idx) => (
                          <div
                            key={m.donor_id}
                            className="p-2.5 rounded-[8px] bg-[#F4F6F9] dark:bg-[#1A222E] border border-[#DDE3EC] dark:border-[#252F3F] flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-medium text-[#111827] dark:text-[#F3F4F6] block truncate">
                                #{idx + 1} {m.display_name} ·{' '}
                                <span className="font-mono-tabular text-[#A3122D] dark:text-[#FDA4AF]">
                                  {m.blood_group}
                                </span>
                              </span>
                              <p className="text-[#374151] dark:text-[#CBD5E1] truncate">
                                {m.locality} ·{' '}
                                <span className="font-mono-tabular">{m.distance_km} km</span>
                              </p>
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
              </Card>
            );
          })}
        </div>
      )}

      <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#EAEEF4] dark:bg-[#1A222E]">
        <p className="text-sm text-[#374151] dark:text-[#CBD5E1]">
          {lang === 'ta'
            ? 'அவசர தேவை உள்ளதா? உடனடியாக பொருந்தும் கொடையாளர்களை தேடுங்கள்'
            : 'Need urgent blood for another patient or ward?'}
        </p>
        <Link to="/requester/create" className="w-full sm:w-auto flex-shrink-0">
          <Button size="sm" className="w-full sm:w-auto">
            {t.nav.createRequest} <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
          </Button>
        </Link>
      </Card>
    </div>
  );
};

export default RequesterDashboard;
