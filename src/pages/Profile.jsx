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
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Field';
import { Segmented } from '../components/ui/Segmented';
import { fieldControlClass } from '../lib/fieldStyles';
import { toast } from 'sonner';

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
    <div className="max-w-3xl space-y-6">
      <div className="border-b-2 border-[var(--rule-structural)] pb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-[28px] sm:text-[36px] leading-tight text-[var(--ink)]">
            {t.nav.profile}
          </h1>
          <p className="text-sm font-mono-tabular text-[var(--ink-2)] mt-1">{user?.email}</p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="default">{t.roles[user?.role] || user?.role}</Badge>
          {user?.blood_group && <Badge variant="critical">{user.blood_group}</Badge>}
        </div>
      </div>

      {user?.role === 'donor' && (
        <div className="border border-[var(--rule)] bg-[var(--surface)] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-[var(--ink)]">
              {eligibility.eligible
                ? t.common.eligibleNow
                : `${t.common.cooldownActive} · ${eligibility.daysRemaining}d (${formatDate(eligibility.nextEligibleDate, lang)})`}
            </span>
            <span className="font-mono-tabular text-xs text-[var(--ink-2)]">
              {user?.total_donations || 0} {t.common.donationsCount} · {daysCompleted}/{COOLDOWN_DAYS}d
            </span>
          </div>
          <div className="h-1.5 bg-[var(--rule)] overflow-hidden">
            <div
              className={`h-full ${eligibility.eligible ? 'bg-[var(--ok)]' : 'bg-[var(--wait)]'}`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="bg-[var(--surface)] border border-[var(--rule)] p-5 sm:p-6 space-y-4"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="prof-name" label={lang === 'ta' ? 'முழு பெயர்' : 'Full name'}>
            <input
              id="prof-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              minLength={2}
              className={fieldControlClass}
            />
          </Field>

          <Field id="prof-phone" label={lang === 'ta' ? 'தொலைபேசி (10 இலக்கம்)' : 'Phone (10 digits)'}>
            <input
              id="prof-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              inputMode="numeric"
              pattern="\d{10}"
              className={`${fieldControlClass} font-mono-tabular`}
            />
          </Field>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="prof-locality" label={lang === 'ta' ? 'திருச்சி பகுதி' : 'Tiruchirappalli area'}>
            <select
              id="prof-locality"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              className={fieldControlClass}
            >
              {TRICHY_LOCALITIES.map((loc) => (
                <option key={loc.id} value={loc.name}>
                  {lang === 'ta' ? loc.nameTa : loc.name}
                </option>
              ))}
            </select>
          </Field>

          {user?.role === 'donor' && (
            <Field id="prof-blood" label={lang === 'ta' ? 'இரத்த வகை' : 'Blood group'}>
              <select
                id="prof-blood"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className={`${fieldControlClass} font-mono-tabular`}
              >
                {BLOOD_GROUP_OPTIONS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>

        <div className="pt-3 border-t border-[var(--rule)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? t.common.loading : t.actions.saveChanges}
          </Button>
          <Link
            to={
              user?.role === 'donor'
                ? '/donor/requests'
                : user?.role === 'requester'
                  ? '/request'
                  : ROLE_HOME[user?.role] || '/'
            }
            className="text-sm font-semibold text-[var(--ink)] underline underline-offset-4 hover:text-[var(--signal)]"
          >
            {user?.role === 'donor'
              ? t.nav.requests
              : user?.role === 'requester'
                ? t.nav.createRequest
                : t.nav.coordinator}{' '}
            →
          </Link>
        </div>
      </form>

      <div className="bg-[var(--surface)] border border-[var(--rule)] divide-y divide-[var(--rule)]">
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--ink)]">{t.theme.label}</h2>
            <p className="text-xs text-[var(--ink-3)]">
              {lang === 'ta' ? 'பகல் அல்லது இரவு தோற்றம்' : 'Choose light, dark, or device default'}
            </p>
          </div>
          <Segmented
            ariaLabel={t.theme.label}
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'light', label: t.theme.light },
              { value: 'dark', label: t.theme.dark },
              { value: 'system', label: t.theme.system },
            ]}
          />
        </div>

        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-sm font-semibold text-[var(--ink)]">
            {lang === 'ta' ? 'மொழி' : 'Display language'}
          </span>
          <Segmented
            ariaLabel="Display language"
            value={lang}
            onChange={setLang}
            options={[
              { value: 'en', label: 'English' },
              { value: 'ta', label: 'தமிழ்' },
            ]}
          />
        </div>
      </div>
    </div>
  );
};

export default Profile;
