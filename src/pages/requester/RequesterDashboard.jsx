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
  PlusCircle, ClipboardList, CheckCircle2, Phone, Users, XCircle, RefreshCw,
} from 'lucide-react';

const STATUS_STEPS = ['open', 'matched', 'fulfilled'];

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

  const getStepIndex = (status) => {
    if (status === 'fulfilled') return 2;
    if (status === 'matched' || status === 'in_progress') return 1;
    if (status === 'open') return 0;
    return -1;
  };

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
          <h1 className="font-display text-2xl font-semibold text-[#111827]">
            {t.roles.requester} {t.nav.dashboard}
          </h1>
          <p className="text-sm text-[#374151] mt-0.5">{t.common.phoneLocked}</p>
        </div>
        <div className="flex items-center gap-2">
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
        <StatsCard label={t.common.openRequests} value={openCount} />
        <StatsCard label={t.common.matchedActive} value={matchedCount} />
        <StatsCard label={t.common.fulfilled} value={fulfilledCount} />
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={lang === 'ta' ? 'à®•à¯‹à®°à®¿à®•à¯à®•à¯ˆà®•à®³à¯ à®Žà®¤à¯à®µà¯à®®à¯ à®‡à®²à¯à®²à¯ˆ' : 'No requests created yet'}
          description={
            lang === 'ta'
              ? 'à®¤à®¿à®°à¯à®šà¯à®šà®¿ à®•à¯Šà®Ÿà¯ˆà®¯à®¾à®³à®°à¯à®•à®³à¯à®•à¯à®•à¯ à®‰à®Ÿà®©à®Ÿà®¿ à®…à®´à¯ˆà®ªà¯à®ªà¯ à®…à®©à¯à®ªà¯à®ª à®ªà¯à®¤à®¿à®¯ à®•à¯‹à®°à®¿à®•à¯à®•à¯ˆà®¯à¯ˆ à®‰à®°à¯à®µà®¾à®•à¯à®•à®µà¯à®®à¯'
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
            const contact = contactByReq[req.id];
            const stepIdx = getStepIndex(req.status);
            return (
              <Card key={req.id} className="p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="w-12 h-12 rounded-[10px] bg-[#FDF2F4] border border-[#F2C0CA] flex items-center justify-center font-mono-tabular font-semibold text-base text-[#860D23] flex-shrink-0">
                      {req.blood_group}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-medium text-base text-[#111827]">
                          {req.hospital_name || req.locality}
                        </h2>
                        <Badge variant={req.urgency}>{t.urgency[req.urgency]}</Badge>
                        <Badge variant={req.status}>{t.status[req.status]}</Badge>
                      </div>
                      <p className="text-xs text-[#374151] mt-1 font-mono-tabular">
                        {req.units_needed} {t.common.unitsLabel} Â· {req.locality} Â·{' '}
                        {formatDistanceToNow(req.created_at, lang)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => loadMatches(req.id)}>
                      <Users className="w-3.5 h-3.5" strokeWidth={1.75} /> {t.actions.rankedDonors}
                    </Button>

                    {['matched', 'in_progress', 'fulfilled'].includes(req.status) && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-[#0F766E] bg-[#F0FDFA] text-[#115E59]"
                        onClick={() => revealContact(req.id)}
                      >
                        <Phone className="w-3.5 h-3.5" strokeWidth={1.75} /> {t.actions.revealContact}
                      </Button>
                    )}

                    {['matched', 'in_progress'].includes(req.status) && (
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => handleStatus(req.id, 'fulfilled')}
                        disabled={busyId === req.id}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} /> {t.actions.confirmFulfilled}
                      </Button>
                    )}

                    {['open', 'matched'].includes(req.status) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStatus(req.id, 'cancelled')}
                        disabled={busyId === req.id}
                      >
                        <XCircle className="w-3.5 h-3.5" strokeWidth={1.75} /> {t.actions.cancelRequest}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Status progression strip: Open -> Matched -> Fulfilled */}
                {stepIdx >= 0 && (
                  <div className="grid grid-cols-3 gap-2 pt-1" aria-label="Request progress">
                    {STATUS_STEPS.map((st, idx) => {
                      const active = idx <= stepIdx;
                      return (
                        <div key={st} className="space-y-1">
                          <div
                            className={`h-1.5 rounded-full ${
                              active ? 'bg-[#0F766E]' : 'bg-[#DFE5EE]'
                            }`}
                          />
                          <p
                            className={`text-[11px] font-medium ${
                              active ? 'text-[#111827]' : 'text-[#4B5563]'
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
                  <div className="p-3 rounded-[8px] bg-[#F0FDFA] border border-[#99F6E4] text-sm flex flex-wrap items-center justify-between gap-2 text-[#115E59]">
                    <span>
                      {t.roles.donor}: <strong>{contact.donor_name}</strong> ({contact.donor_blood_group})
                    </span>
                    <a
                      href={`tel:${contact.donor_phone}`}
                      className="font-mono-tabular font-semibold text-[#A3122D] underline inline-flex items-center gap-1"
                    >
                      <Phone className="w-3.5 h-3.5" strokeWidth={1.75} /> {contact.donor_phone}
                    </a>
                  </div>
                )}

                {matches && (
                  <div className="pt-3 border-t border-[#DDE3EC] space-y-2">
                    <p className="text-xs font-medium text-[#374151]">
                      {t.actions.rankedDonors} ({matches.length})
                    </p>
                    {matches.length === 0 ? (
                      <p className="text-xs text-[#4B5563]">
                        No eligible donors found within {req.search_radius_km} km.
                      </p>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-2">
                        {matches.slice(0, 6).map((m, idx) => (
                          <div
                            key={m.donor_id}
                            className="p-2.5 rounded-[8px] bg-[#F4F6F9] border border-[#DDE3EC] flex items-center justify-between text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-medium text-[#111827] block truncate">
                                #{idx + 1} {m.display_name} Â·{' '}
                                <span className="font-mono-tabular text-[#A3122D]">{m.blood_group}</span>
                              </span>
                              <p className="text-[#374151] truncate">
                                {m.locality} Â· <span className="font-mono-tabular">{m.distance_km} km</span>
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
    </div>
  );
};

export default RequesterDashboard;
