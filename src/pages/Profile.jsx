import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { profileService } from '../services/profileService';
import { TRICHY_LOCALITIES, getDonationEligibility } from '../utils/trichyLocations';
import { BLOOD_GROUP_OPTIONS } from '../utils/validations';
import { formatDate } from '../utils/dateUtils';
import { Badge } from '../components/common';
import { toast } from 'sonner';
import { Loader2, Save } from 'lucide-react';

const Profile = () => {
  const { user, refreshProfile } = useAuth();
  const { lang, t } = useLanguage();
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [locality, setLocality] = useState(user?.locality || TRICHY_LOCALITIES[0].name);
  const [bloodGroup, setBloodGroup] = useState(user?.blood_group || 'O+');

  const eligibility = getDonationEligibility(user?.last_donation_date);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!user?.id) return;
    setSaving(true);
    try {
      const loc = TRICHY_LOCALITIES.find((l) => l.name === locality);
      await profileService.updateMyProfile(user.id, {
        full_name: fullName.trim(),
        phone: phone.trim(),
        locality,
        address: locality,
        lat: loc?.lat ?? user.lat,
        lng: loc?.lng ?? user.lng,
        ...(user.role === 'donor' ? { blood_group: bloodGroup } : {}),
      });
      await refreshProfile();
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">{t.nav.profile}</h1>
        <p className="text-sm text-stone-500 mt-1">{user?.email}</p>
      </div>

      <div className="bg-white rounded-xl border border-stone-200 p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-stone-900">{user?.full_name}</h2>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="default">{t.roles[user?.role] || user?.role}</Badge>
            {user?.blood_group && <Badge variant="critical">{user.blood_group}</Badge>}
          </div>
        </div>

        {user?.role === 'donor' && (
          <div className="text-sm text-right">
            <p className="font-semibold text-stone-900">{user?.total_donations || 0} donations</p>
            <p className={`text-xs ${eligibility.eligible ? 'text-emerald-700' : 'text-amber-700'}`}>
              {eligibility.eligible
                ? t.common.eligibleNow
                : `${t.common.cooldownActive} (${eligibility.daysRemaining}d left · ${formatDate(eligibility.nextEligibleDate, lang)})`}
            </p>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-xl border border-stone-200 p-6 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-stone-700 mb-1">Full Name</label>
            <input
              id="prof-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              minLength={2}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-700"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-sm font-medium text-stone-700 mb-1">Phone (10 digits)</label>
            <input
              id="prof-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              pattern="\d{10}"
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-700"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-locality" className="block text-sm font-medium text-stone-700 mb-1">Tiruchirappalli Area</label>
            <select
              id="prof-locality"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-red-700"
            >
              {TRICHY_LOCALITIES.map((loc) => (
                <option key={loc.id} value={loc.name}>
                  {lang === 'ta' ? loc.nameTa : loc.name}
                </option>
              ))}
            </select>
          </div>

          {user?.role === 'donor' && (
            <div>
              <label htmlFor="prof-blood" className="block text-sm font-medium text-stone-700 mb-1">Blood Group</label>
              <select
                id="prof-blood"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-red-700"
              >
                {BLOOD_GROUP_OPTIONS.map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-700 text-white rounded-lg text-sm font-semibold hover:bg-red-800 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {t.actions.saveChanges}
          </button>
        </div>
      </form>
    </div>
  );
};

export default Profile;
