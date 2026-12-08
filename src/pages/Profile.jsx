import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { profileService } from '../services/profileService';
import { COOLDOWN_DAYS, TRICHY_LOCALITIES, getDonationEligibility } from '../utils/trichyLocations';
import { BLOOD_GROUP_OPTIONS, profileUpdateSchema } from '../utils/validations';
import { ROLE_HOME } from '../utils/roleHome';
import { formatDate } from '../utils/dateUtils';
import { Badge, Card } from '../components/common';
import { Button } from '../components/ui/Button';
import { toast } from 'sonner';
import { Loader2, Save, ArrowRight, Sun, Moon, Monitor, Languages } from 'lucide-react';

const Profile = () => {
  const { user, refreshProfile } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [locality, setLocality] = useState(user?.locality || TRICHY_LOCALITIES[0].name);
  const [bloodGroup, setBloodGroup] = useState(user?.blood_group || 'O+');

  const eligibility = getDonationEligibility(user?.last_donation_date);
  const daysCompleted = eligibility.eligible
    ? COOLDOWN_DAYS
    : Math.max(0, COOLDOWN_DAYS - eligibility.daysRemaining);
  const progressPct = Math.round((daysCompleted / COOLDOWN_DAYS) * 100);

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
        <h1 className="font-display text-2xl font-semibold text-[#111827] dark:text-[#F3F4F6]">
          {t.nav.profile}
        </h1>
        <p className="text-sm text-[#374151] dark:text-[#CBD5E1] mt-1">{user?.email}</p>
      </div>

      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-medium text-[#111827] dark:text-[#F3F4F6]">
              {user?.full_name}
            </h2>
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
              <p className="font-medium text-[#111827] dark:text-[#F3F4F6] tabular-nums">
                {user?.total_donations || 0} {t.common.donationsCount}
              </p>
              <p
                className={`text-xs mt-0.5 ${
                  eligibility.eligible
                    ? 'text-[#0F766E] dark:text-[#5EEAD4]'
                    : 'text-[#92400E] dark:text-[#FCD34D]'
                }`}
              >
                {eligibility.eligible
                  ? t.common.eligibleNow
                  : `${t.common.cooldownActive} (${eligibility.daysRemaining}d · ${formatDate(eligibility.nextEligibleDate, lang)})`}
              </p>
            </div>
          )}
        </div>

        {user?.role === 'donor' && (
          <div className="pt-2 border-t border-[#DDE3EC] dark:border-[#252F3F] space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#4B5563] dark:text-[#94A3B8] font-mono-tabular">
              <span>{t.common.recoveryStatus}</span>
              <span>
                {daysCompleted}/{COOLDOWN_DAYS}d
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#EAEEF4] dark:bg-[#1A222E] overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${
                  eligibility.eligible
                    ? 'bg-[#0F766E] dark:bg-[#14B8A6]'
                    : 'bg-[#D97706] dark:bg-[#F59E0B]'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}
      </Card>

      <Card className="p-5 sm:p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prof-name"
                className="block text-sm font-medium text-[#111827] dark:text-[#F3F4F6] mb-1.5"
              >
                {lang === 'ta' ? 'முழு பெயர்' : 'Full name'}
              </label>
              <input
                id="prof-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                minLength={2}
                className="bb-input"
              />
            </div>
            <div>
              <label
                htmlFor="prof-phone"
                className="block text-sm font-medium text-[#111827] dark:text-[#F3F4F6] mb-1.5"
              >
                {lang === 'ta' ? 'தொலைபேசி (10 இலக்கம்)' : 'Phone (10 digits)'}
              </label>
              <input
                id="prof-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                inputMode="numeric"
                pattern="\d{10}"
                className="bb-input font-mono-tabular"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="prof-locality"
                className="block text-sm font-medium text-[#111827] dark:text-[#F3F4F6] mb-1.5"
              >
                {lang === 'ta' ? 'திருச்சி பகுதி' : 'Tiruchirappalli area'}
              </label>
              <select
                id="prof-locality"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="bb-select"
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
                <label
                  htmlFor="prof-blood"
                  className="block text-sm font-medium text-[#111827] dark:text-[#F3F4F6] mb-1.5"
                >
                  {lang === 'ta' ? 'இரத்த வகை' : 'Blood group'}
                </label>
                <select
                  id="prof-blood"
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  className="bb-select font-mono-tabular"
                >
                  {BLOOD_GROUP_OPTIONS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <Button type="submit" disabled={saving} className="w-full sm:w-auto">
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" strokeWidth={1.75} />
              )}
              {t.actions.saveChanges}
            </Button>
            <Link
              className="w-full sm:w-auto"
              to={
                user?.role === 'donor'
                  ? '/donor/requests'
                  : user?.role === 'requester'
                    ? '/requester/create'
                    : ROLE_HOME[user?.role] || '/'
              }
            >
              <Button variant="outline" size="sm" className="w-full sm:w-auto">
                {user?.role === 'donor'
                  ? t.nav.requests
                  : user?.role === 'requester'
                    ? t.nav.createRequest
                    : t.nav.coordinator}{' '}
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </Button>
            </Link>
          </div>
        </form>
      </Card>

      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6]">
              {t.theme.label}
            </h2>
            <p className="text-xs text-[#4B5563] dark:text-[#94A3B8]">
              {lang === 'ta' ? 'பகல் அல்லது இரவு தோற்றம்' : 'Choose light, dark, or device default'}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label={t.theme.label}>
            {[
              { id: 'light', icon: Sun, label: t.theme.light },
              { id: 'dark', icon: Moon, label: t.theme.dark },
              { id: 'system', icon: Monitor, label: t.theme.system },
            ].map((opt) => {
              const Icon = opt.icon;
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(opt.id)}
                  className={`inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-[8px] border text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-[#A3122D] bg-[#FDF2F4] text-[#860D23] dark:border-[#FB7185] dark:bg-[#2B121B] dark:text-[#FDA4AF]'
                      : 'border-[#C2CBD9] bg-white text-[#374151] hover:bg-[#EAEEF4] dark:border-[#364459] dark:bg-[#131922] dark:text-[#CBD5E1] dark:hover:bg-[#1A222E]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-[#DDE3EC] dark:border-[#252F3F] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-[#374151] dark:text-[#CBD5E1]">
            <Languages className="w-4 h-4 text-[#4B5563] dark:text-[#94A3B8]" strokeWidth={1.75} />
            <span>{lang === 'ta' ? 'மொழி' : 'Display language'}</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {[
              { code: 'en', label: 'English' },
              { code: 'ta', label: 'தமிழ்' },
            ].map((l) => (
              <button
                key={l.code}
                type="button"
                aria-pressed={lang === l.code}
                onClick={() => setLang(l.code)}
                className={`h-9 px-3 rounded-[8px] border text-xs font-medium transition-colors cursor-pointer ${
                  lang === l.code
                    ? 'border-[#A3122D] bg-[#FDF2F4] text-[#860D23] dark:border-[#FB7185] dark:bg-[#2B121B] dark:text-[#FDA4AF]'
                    : 'border-[#C2CBD9] bg-white text-[#374151] hover:bg-[#EAEEF4] dark:border-[#364459] dark:bg-[#131922] dark:text-[#CBD5E1] dark:hover:bg-[#1A222E]'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Profile;
