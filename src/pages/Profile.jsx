import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { profileService } from '../services/profileService';
import { TRICHY_LOCALITIES, getDonationEligibility } from '../utils/trichyLocations';
import { BLOOD_GROUP_OPTIONS, profileUpdateSchema } from '../utils/validations';
import { ROLE_HOME } from '../utils/roleHome';
import { formatDate } from '../utils/dateUtils';
import { Badge, Card } from '../components/common';
import { Button } from '../components/ui/Button';
import { toast } from 'sonner';
import { Loader2, Save, ArrowRight } from 'lucide-react';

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

    const parsed = profileUpdateSchema.safeParse({
      fullName,
      phone,
      locality,
      bloodGroup: user.role === 'donor' ? bloodGroup : undefined,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message || 'Check your profile inputs');
      return;
    }

    setSaving(true);
    try {
      const loc = TRICHY_LOCALITIES.find((l) => l.name === parsed.data.locality);
      await profileService.updateMyProfile(user.id, {
        full_name: parsed.data.fullName,
        phone: parsed.data.phone,
        locality: parsed.data.locality,
        address: parsed.data.locality,
        lat: loc?.lat ?? user.lat,
        lng: loc?.lng ?? user.lng,
        ...(user.role === 'donor' ? { blood_group: parsed.data.bloodGroup } : {}),
      });
      await refreshProfile();
      toast.success(lang === 'ta' ? 'சுயவிவரம் புதுப்பிக்கப்பட்டது' : 'Profile updated');
    } catch (err) {
      toast.error(err.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#111827]">{t.nav.profile}</h1>
        <p className="text-sm text-[#374151] mt-1">{user?.email}</p>
      </div>

      <Card className="p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-medium text-[#111827]">{user?.full_name}</h2>
          <div className="flex items-center gap-2 mt-1.5">
            <Badge variant="default">{t.roles[user?.role] || user?.role}</Badge>
            {user?.blood_group && (
              <Badge variant="critical" className="font-mono-tabular">
                {user.blood_group}
              </Badge>
            )}
          </div>
        </div>

        {user?.role === 'donor' && (
          <div className="text-sm sm:text-right">
            <p className="font-medium text-[#111827] tabular-nums">
              {user?.total_donations || 0} {t.common.donationsCount}
            </p>
            <p className={`text-xs mt-0.5 ${eligibility.eligible ? 'text-[#0F766E]' : 'text-[#92400E]'}`}>
              {eligibility.eligible
                ? t.common.eligibleNow
                : `${t.common.cooldownActive} (${eligibility.daysRemaining}d · ${formatDate(eligibility.nextEligibleDate, lang)})`}
            </p>
          </div>
        )}
      </Card>

      <Card className="p-5 sm:p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-sm font-medium text-[#111827] mb-1.5">
                {lang === 'ta' ? 'முழு பெயர்' : 'Full name'}
              </label>
              <input
                id="prof-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                minLength={2}
                className="w-full h-10 px-3 border border-[#C2CBD9] bg-white rounded-[8px] text-sm text-[#111827]"
              />
            </div>
            <div>
              <label htmlFor="prof-phone" className="block text-sm font-medium text-[#111827] mb-1.5">
                {lang === 'ta' ? 'தொலைபேசி (10 இலக்கம்)' : 'Phone (10 digits)'}
              </label>
              <input
                id="prof-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                pattern="\d{10}"
                className="w-full h-10 px-3 border border-[#C2CBD9] bg-white rounded-[8px] text-sm font-mono-tabular text-[#111827]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-locality" className="block text-sm font-medium text-[#111827] mb-1.5">
                {lang === 'ta' ? 'திருச்சி பகுதி' : 'Tiruchirappalli area'}
              </label>
              <select
                id="prof-locality"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="w-full h-10 px-3 border border-[#C2CBD9] bg-white rounded-[8px] text-sm text-[#111827]"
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
                <label htmlFor="prof-blood" className="block text-sm font-medium text-[#111827] mb-1.5">
                  {lang === 'ta' ? 'இரத்த வகை' : 'Blood group'}
                </label>
                <select
                  id="prof-blood"
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="w-full h-10 px-3 border border-[#C2CBD9] bg-white rounded-[8px] text-sm font-mono-tabular text-[#111827]"
                >
                  {BLOOD_GROUP_OPTIONS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" strokeWidth={1.75} />}
              {t.actions.saveChanges}
            </Button>
            <Link
              to={
                user?.role === 'donor'
                  ? '/donor/requests'
                  : user?.role === 'requester'
                    ? '/requester/create'
                    : (ROLE_HOME[user?.role] || '/')
              }
            >
              <Button variant="outline" size="sm">
                {user?.role === 'donor' ? t.nav.requests : user?.role === 'requester' ? t.nav.createRequest : t.nav.coordinator}{' '}
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </Button>
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default Profile;
