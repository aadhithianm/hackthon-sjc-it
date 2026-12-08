import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { requestService } from '../../services/requestService';
import { profileService } from '../../services/profileService';
import { donationService } from '../../services/donationService';
import { getDonationEligibility } from '../../utils/trichyLocations';
import { formatDate } from '../../utils/dateUtils';
import { StatsCard, Badge, SkeletonCard, EmptyState } from '../../components/common';
import { toast } from 'sonner';
import { Droplets, Heart, ShieldCheck, ToggleLeft, ToggleRight, MapPin, ArrowRight } from 'lucide-react';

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
    if (!user?.id) return;
    setToggling(true);
    try {
      const updated = await profileService.toggleAvailability(user.id, user.is_available);
      updateUser({ is_available: updated.is_available });
      toast.success(updated.is_available ? 'Marked available' : 'Marked unavailable');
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
          <h1 className="text-2xl font-bold text-stone-900">
            {user?.full_name} · <span className="text-red-700">{user?.blood_group}</span>
          </h1>
          <p className="text-sm text-stone-500 mt-0.5">{user?.locality}</p>
        </div>

        <button
          type="button"
          onClick={handleToggle}
          disabled={toggling}
          className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-lg border text-sm font-semibold ${
            user?.is_available
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-white border-stone-300 text-stone-700'
          }`}
        >
          {user?.is_available ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
          <span>{user?.is_available ? 'Available to Donate' : 'Unavailable'}</span>
        </button>
      </div>

      <div
        className={`p-4 rounded-xl border text-sm ${
          eligibility.eligible
            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
            : 'bg-amber-50 border-amber-200 text-amber-900'
        }`}
      >
        <p className="font-semibold">
          {eligibility.eligible ? t.common.eligibleNow : t.common.cooldownActive}
        </p>
        <p className="text-xs mt-0.5">
          {eligibility.eligible
            ? 'You satisfy the 90-day recovery gap and can accept compatible requests.'
            : `${eligibility.daysRemaining} day(s) remaining — eligible again on ${formatDate(eligibility.nextEligibleDate, lang)}.`}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard icon={Heart} label="Completed Donations" value={user?.total_donations || 0} />
        <StatsCard icon={Droplets} label="Matching Requests" value={feed.length} />
        <StatsCard
          icon={ShieldCheck}
          label="Recovery Status"
          value={eligibility.eligible ? 'Ready' : `${eligibility.daysRemaining}d`}
        />
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-stone-900">{t.nav.requests}</h2>
          <Link to="/donor/requests" className="inline-flex items-center gap-1 text-sm font-semibold text-red-700 hover:underline">
            Open full feed <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {feed.length === 0 ? (
          <EmptyState
            icon={Droplets}
            title="No compatible open requests right now"
            description="When a nearby Tiruchirappalli hospital or requester needs your blood type, it appears here."
          />
        ) : (
          <div className="space-y-3">
            {feed.slice(0, 4).map((req) => (
              <div key={req.id} className="bg-white rounded-xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center font-bold text-red-800">
                    {req.blood_group}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-stone-900">
                        {req.hospital_name || req.locality}
                      </span>
                      <Badge variant={req.urgency}>{t.urgency[req.urgency]}</Badge>
                      <Badge variant={req.status}>{t.status[req.status]}</Badge>
                    </div>
                    <p className="text-xs text-stone-500 mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      {req.locality} · {req.distance_km} km · {req.units_needed} unit(s)
                    </p>
                  </div>
                </div>
                <Link
                  to="/donor/requests"
                  className="px-4 py-2 bg-red-700 text-white rounded-lg text-xs font-semibold hover:bg-red-800"
                >
                  {req.is_assigned_to_me ? 'Manage Match' : t.actions.iCanDonate}
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {history.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-stone-900">Donation History</h2>
          <div className="bg-white rounded-xl border border-stone-200 divide-y divide-stone-100">
            {history.map((d) => (
              <div key={d.id} className="p-4 flex items-center justify-between text-sm">
                <div>
                  <span className="font-bold text-red-700 mr-2">{d.blood_group}</span>
                  <span className="text-stone-600">{formatDate(d.created_at, lang)}</span>
                </div>
                <Badge variant={d.status === 'completed' ? 'fulfilled' : 'matched'}>{d.status}</Badge>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default DonorDashboard;
