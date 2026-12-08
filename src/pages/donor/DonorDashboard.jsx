import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { requestService } from '../../services/requestService';
import { profileService } from '../../services/profileService';
import { donationService } from '../../services/donationService';
import { getDonationEligibility } from '../../utils/trichyLocations';
import { formatDate } from '../../utils/dateUtils';
import { StatsCard, Badge, SkeletonCard, EmptyState, Card } from '../../components/common';
import { Button } from '../../components/ui/Button';
import { toast } from 'sonner';
import { Droplets, ToggleLeft, ToggleRight, MapPin, ArrowRight } from 'lucide-react';

const DonorDashboard = () => {
  const { user, updateUser } = useAuth();
  const { lang, t } = useLanguage();
  const userId = user?.id;
  const [feed, setFeed] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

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
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Failed to load donor overview');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const handleToggle = async () => {
    if (!userId) return;
    setToggling(true);
    try {
      const updated = await profileService.toggleAvailability(userId, user.is_available);
      updateUser({ is_available: updated.is_available });
      toast.success(updated.is_available ? t.common.availableToggleOn : t.common.availableToggleOff);
    } catch (err) {
      toast.error(err.message || 'Could not update availability');
    } finally {
      setToggling(false);
    }
  };

  const eligibility = getDonationEligibility(user?.last_donation_date);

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
            {user?.full_name} · <span className="font-mono-tabular text-[#A3122D]">{user?.blood_group}</span>
          </h1>
          <p className="text-sm text-[#374151] mt-0.5">{user?.locality}</p>
        </div>

        <Button
          variant={user?.is_available ? 'outline' : 'secondary'}
          onClick={handleToggle}
          disabled={toggling}
          className={user?.is_available ? 'border-[#0F766E] bg-[#F0FDFA] text-[#115E59]' : ''}
        >
          {user?.is_available ? (
            <ToggleRight className="w-5 h-5" strokeWidth={1.75} />
          ) : (
            <ToggleLeft className="w-5 h-5" strokeWidth={1.75} />
          )}
          <span>{user?.is_available ? t.common.availableToggleOn : t.common.availableToggleOff}</span>
        </Button>
      </div>

      <Card
        className={`p-4 text-sm ${
          eligibility.eligible
            ? 'bg-[#F0FDFA] border-[#99F6E4] text-[#115E59]'
            : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
        }`}
      >
        <p className="font-medium">
          {eligibility.eligible ? t.common.eligibleNow : t.common.cooldownActive}
        </p>
        <p className="text-xs mt-1">
          {eligibility.eligible
            ? (lang === 'ta'
              ? '90 நாட்கள் இடைவெளி முடிந்துள்ளது — நீங்கள் பொருந்தும் கோரிக்கைகளை ஏற்கலாம்'
              : '90-day recovery gap satisfied; you can accept compatible requests immediately.')
            : `${eligibility.daysRemaining}d · ${formatDate(eligibility.nextEligibleDate, lang)}`}
        </p>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard label={t.common.donationsCount} value={user?.total_donations || 0} />
        <StatsCard label={t.common.matchingRequests} value={feed.length} />
        <StatsCard
          label={t.common.recoveryStatus}
          value={eligibility.eligible ? t.common.ready : `${eligibility.daysRemaining}d`}
        />
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[#111827]">{t.nav.requests}</h2>
          <Link
            to="/donor/requests"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#A3122D] hover:underline"
          >
            {t.actions.openFullFeed} <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
          </Link>
        </div>

        {feed.length === 0 ? (
          <EmptyState
            icon={Droplets}
            title={lang === 'ta' ? 'தற்போது பொருந்தும் கோரிக்கைகள் இல்லை' : 'No compatible open requests right now'}
            description={
              lang === 'ta'
                ? 'திருச்சிராப்பள்ளியில் உங்கள் இரத்த வகை தேவைப்படும்போது இங்கே காண்பிக்கப்படும்'
                : 'When a nearby Tiruchirappalli hospital or requester needs your blood type, it appears here.'
            }
          />
        ) : (
          <Card className="divide-y divide-[#DDE3EC]">
            {feed.slice(0, 4).map((req) => (
              <div
                key={req.id}
                className="p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-11 h-11 rounded-[8px] bg-[#FDF2F4] border border-[#F2C0CA] flex items-center justify-center font-mono-tabular font-semibold text-[#860D23] flex-shrink-0">
                    {req.blood_group}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm text-[#111827] truncate">
                        {req.hospital_name || req.locality}
                      </span>
                      <Badge variant={req.urgency}>{t.urgency[req.urgency]}</Badge>
                      <Badge variant={req.status}>{t.status[req.status]}</Badge>
                    </div>
                    <p className="text-xs text-[#374151] mt-1 flex items-center gap-1.5 flex-wrap font-mono-tabular">
                      <MapPin className="w-3.5 h-3.5 text-[#4B5563]" strokeWidth={1.75} />
                      <span>{req.locality}</span>
                      <span>· {req.distance_km} km</span>
                      <span>· {req.units_needed} {t.common.unitsLabel}</span>
                    </p>
                  </div>
                </div>
                <Link to="/donor/requests">
                  <Button size="sm">
                    {req.is_assigned_to_me ? t.actions.manageMatch : t.actions.iCanDonate}
                  </Button>
                </Link>
              </div>
            ))}
          </Card>
        )}
      </section>

      {history.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#111827]">
            {lang === 'ta' ? 'தான வரலாறு' : 'Donation history'}
          </h2>
          <Card className="divide-y divide-[#DDE3EC]">
            {history.map((d) => (
              <div key={d.id} className="p-4 flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular font-semibold text-[#860D23]">{d.blood_group}</span>
                  <span className="text-[#374151]">{formatDate(d.created_at, lang)}</span>
                </div>
                <Badge variant={d.status === 'completed' ? 'fulfilled' : 'matched'}>{d.status}</Badge>
              </div>
            ))}
          </Card>
        </section>
      )}

      <Card className="p-4 flex flex-wrap items-center justify-between gap-3 bg-[#EAEEF4]">
        <p className="text-sm text-[#374151]">
          {lang === 'ta'
            ? 'அவசர கோரிக்கைகளுக்கு உடனடியாக பதிலளிக்க செயல் பட்டியலைத் திறக்கவும்'
            : 'Ready to respond? Open the ranked Trichy action feed to commit with one tap.'}
        </p>
        <Link to="/donor/requests">
          <Button size="sm">
            {t.actions.openFullFeed} <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
          </Button>
        </Link>
      </Card>
    </div>
  );
};

export default DonorDashboard;
