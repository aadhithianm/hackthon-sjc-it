import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authService } from '../services/authService';
import { BLOOD_GROUP_OPTIONS, registerSchema } from '../utils/validations';
import { TRICHY_LOCALITIES } from '../utils/trichyLocations';
import { useLanguage } from '../context/LanguageContext';
import { AuthShell } from '../components/auth/AuthShell';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Field';
import { fieldControlClass } from '../lib/fieldStyles';

const Register = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const form = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: 'donor',
      locality: TRICHY_LOCALITIES[0].name,
      bloodGroup: 'O+',
    },
  });

  const selectedRole = useWatch({ control: form.control, name: 'role' });

  const handleRegister = async (data) => {
    setLoading(true);
    setError('');
    try {
      const locMatch =
        TRICHY_LOCALITIES.find((l) => l.name === data.locality) || TRICHY_LOCALITIES[0];
      await authService.signUp({
        email: data.email,
        password: data.password,
        fullName: data.fullName,
        phone: data.phone,
        role: data.role,
        bloodGroup: data.role === 'donor' ? data.bloodGroup : undefined,
        locality: data.locality,
        lat: locMatch.lat,
        lng: locMatch.lng,
        preferredLanguage: lang,
      });
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AuthShell maxWidth="max-w-md">
        <div className="space-y-3 py-2">
          <p className="font-mono-tabular text-xs font-semibold text-[var(--ok)]">OK</p>
          <h1 className="font-display font-bold text-2xl text-[var(--ink)]">
            {lang === 'ta' ? 'கணக்கு உருவாக்கப்பட்டது' : 'Account created'}
          </h1>
          <p className="text-sm text-[var(--ink-2)]">
            {lang === 'ta'
              ? 'உங்கள் மின்னஞ்சலை சரிபார்த்து இப்போது உள்நுழையலாம்.'
              : 'Verify your email if prompted, then sign in to open your BloodBridge board.'}
          </p>
          <Link
            to="/login"
            className="inline-block text-sm font-semibold text-[var(--ink)] underline underline-offset-4 hover:text-[var(--signal)] pt-2"
          >
            {t.signIn} →
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell maxWidth="max-w-lg">
      <div className="border-b-2 border-[var(--rule-structural)] pb-3 mb-5">
        <h1 className="font-display font-bold text-[28px] leading-tight text-[var(--ink)]">
          {t.signUp}
        </h1>
        <p className="text-sm text-[var(--ink-2)] mt-0.5">
          {lang === 'ta'
            ? 'திருச்சிராப்பள்ளி கொடையாளர் அல்லது தேவைப்படுபவராக இணையுங்கள்.'
            : 'Register as a Tiruchirappalli donor or blood requester.'}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 p-3 border-2 border-[var(--signal)] bg-[var(--bg)] text-sm font-medium text-[var(--signal)]"
        >
          {error}
        </div>
      )}

      <form onSubmit={form.handleSubmit(handleRegister)} className="space-y-4">
        <div
          className="grid grid-cols-2 border border-[var(--ink)] divide-x divide-[var(--ink)]"
          role="radiogroup"
          aria-label="Role"
        >
          {['donor', 'requester'].map((role) => (
            <button
              key={role}
              type="button"
              aria-pressed={selectedRole === role}
              onClick={() => form.setValue('role', role)}
              className={`h-10 text-sm font-semibold transition-colors cursor-pointer ${
                selectedRole === role
                  ? 'bg-[var(--ink)] text-[var(--surface)]'
                  : 'bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--bg)]'
              }`}
            >
              {t.roles[role]}
            </button>
          ))}
        </div>

        <Field
          id="reg-name"
          label={lang === 'ta' ? 'முழு பெயர்' : 'Full name'}
          error={form.formState.errors.fullName?.message}
        >
          <input
            id="reg-name"
            {...form.register('fullName')}
            className={fieldControlClass}
            placeholder="Karthik Subramanian"
          />
        </Field>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field
            id="reg-email"
            label={lang === 'ta' ? 'மின்னஞ்சல்' : 'Email'}
            error={form.formState.errors.email?.message}
          >
            <input
              id="reg-email"
              {...form.register('email')}
              type="email"
              autoComplete="email"
              className={fieldControlClass}
              placeholder="name@example.com"
            />
          </Field>

          <Field
            id="reg-phone"
            label={lang === 'ta' ? '10 இலக்க கைபேசி எண்' : '10-digit phone'}
            error={form.formState.errors.phone?.message}
          >
            <input
              id="reg-phone"
              {...form.register('phone')}
              inputMode="numeric"
              className={`${fieldControlClass} font-mono-tabular`}
              placeholder="9443101001"
            />
          </Field>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <Field id="reg-locality" label={lang === 'ta' ? 'திருச்சி பகுதி' : 'Tiruchirappalli area'}>
            <select id="reg-locality" {...form.register('locality')} className={fieldControlClass}>
              {TRICHY_LOCALITIES.map((loc) => (
                <option key={loc.id} value={loc.name}>
                  {lang === 'ta' ? loc.nameTa : loc.name}
                </option>
              ))}
            </select>
          </Field>

          {selectedRole === 'donor' && (
            <Field
              id="reg-blood"
              label={lang === 'ta' ? 'இரத்த வகை' : 'Blood group'}
              error={form.formState.errors.bloodGroup?.message}
            >
              <select
                id="reg-blood"
                {...form.register('bloodGroup')}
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

        <div className="grid sm:grid-cols-2 gap-4">
          <Field
            id="reg-pass"
            label={lang === 'ta' ? 'கடவுச்சொல்' : 'Password'}
            error={form.formState.errors.password?.message}
          >
            <div className="relative">
              <input
                id="reg-pass"
                {...form.register('password')}
                type={showPass ? 'text' : 'password'}
                autoComplete="new-password"
                className={`${fieldControlClass} pr-16`}
                placeholder="Min 8 chars, Aa1"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--ink-2)] hover:text-[var(--ink)] px-1.5 py-1 cursor-pointer"
              >
                {showPass ? 'Hide' : 'Show'}
              </button>
            </div>
          </Field>

          <Field
            id="reg-confirm"
            label={lang === 'ta' ? 'கடவுச்சொல்லை உறுதிசெய்' : 'Confirm password'}
            error={form.formState.errors.confirmPassword?.message}
          >
            <input
              id="reg-confirm"
              {...form.register('confirmPassword')}
              type={showPass ? 'text' : 'password'}
              autoComplete="new-password"
              className={fieldControlClass}
              placeholder="Repeat password"
            />
          </Field>
        </div>

        <Button type="submit" variant="signal" size="lg" disabled={loading} className="w-full">
          {loading ? t.common.loading : t.signUp}
        </Button>
      </form>

      <p className="text-sm text-[var(--ink-2)] mt-5">
        {lang === 'ta' ? 'ஏற்கனவே கணக்கு உள்ளதா' : 'Already registered'}{' '}
        <Link
          to="/login"
          className="font-semibold text-[var(--ink)] underline underline-offset-4 hover:text-[var(--signal)]"
        >
          {t.signIn} →
        </Link>
      </p>
    </AuthShell>
  );
};

export default Register;
