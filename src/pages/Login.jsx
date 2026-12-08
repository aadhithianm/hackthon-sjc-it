import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authService } from '../services/authService';
import { profileService } from '../services/profileService';
import { loginSchema } from '../utils/validations';
import { ROLE_HOME } from '../utils/roleHome';
import { useLanguage } from '../context/LanguageContext';
import { AuthShell } from '../components/auth/AuthShell';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Field';
import { fieldControlClass } from '../lib/fieldStyles';

const DEMO_ACCOUNTS = [
  { roleKey: 'requester', email: 'requester@bloodbridge.in', area: 'Thillai Nagar' },
  { roleKey: 'donor', email: 'donor@bloodbridge.in', area: 'Srirangam · O+' },
  { roleKey: 'coordinator', email: 'coordinator@bloodbridge.in', area: 'MGMGH Puthur' },
];

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const watchedEmail = useWatch({ control: form.control, name: 'email' });

  const handleLogin = async (data) => {
    setLoading(true);
    setError('');
    try {
      const authResult = await authService.signIn(data);
      const profile = await profileService.getMyProfile(authResult.user.id);
      if (profile.account_status !== 'active') {
        await authService.signOut();
        setError('This account is suspended or inactive');
        return;
      }
      const fromPath = location.state?.from?.pathname;
      if (
        fromPath === '/request' &&
        (profile.role === 'requester' || profile.role === 'coordinator')
      ) {
        navigate('/request', { replace: true });
      } else {
        navigate(ROLE_HOME[profile.role] || '/requester', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (email) => {
    form.setValue('email', email, { shouldValidate: true });
    form.setValue('password', 'BloodBridge@2026', { shouldValidate: true });
  };

  return (
    <AuthShell maxWidth="max-w-md">
      <div className="border-b-2 border-[var(--rule-structural)] pb-3 mb-5">
        <h1 className="font-display font-bold text-[28px] leading-tight text-[var(--ink)]">
          {t.signIn}
        </h1>
        <p className="text-sm text-[var(--ink-2)] mt-0.5">{t.cityTag}</p>
      </div>

      {!authService.isConfigured() && (
        <div
          role="status"
          className="mb-4 p-3 border border-[var(--wait)] bg-[var(--bg)] text-xs text-[var(--ink)]"
        >
          Configure <code className="font-mono-tabular">VITE_SUPABASE_URL</code> and{' '}
          <code className="font-mono-tabular">VITE_SUPABASE_ANON_KEY</code> in{' '}
          <code className="font-mono-tabular">.env</code> to connect authentication.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 p-3 border-2 border-[var(--signal)] bg-[var(--bg)] text-sm font-medium text-[var(--signal)]"
        >
          {error}
        </div>
      )}

      <form onSubmit={form.handleSubmit(handleLogin)} className="space-y-4">
        <Field
          id="login-email"
          label={lang === 'ta' ? 'மின்னஞ்சல்' : 'Email'}
          error={form.formState.errors.email?.message}
        >
          <input
            id="login-email"
            {...form.register('email')}
            type="email"
            autoComplete="email"
            placeholder="requester@bloodbridge.in"
            className={fieldControlClass}
          />
        </Field>

        <Field
          id="login-password"
          label={lang === 'ta' ? 'கடவுச்சொல்' : 'Password'}
          error={form.formState.errors.password?.message}
        >
          <div className="relative">
            <input
              id="login-password"
              {...form.register('password')}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter password"
              className={`${fieldControlClass} pr-16`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-[var(--ink-2)] hover:text-[var(--ink)] px-1.5 py-1 cursor-pointer"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </Field>

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-semibold text-[var(--ink)] underline underline-offset-4 hover:text-[var(--signal)]"
          >
            {lang === 'ta' ? 'கடவுச்சொல் மறந்ததா' : 'Forgot password'}
          </Link>
        </div>

        <Button type="submit" variant="signal" size="lg" disabled={loading} className="w-full">
          {loading ? t.common.loading : t.signIn}
        </Button>
      </form>

      <div className="mt-6 pt-4 border-t border-[var(--rule)] space-y-2.5">
        <p className="text-xs text-[var(--ink-2)]">
          {lang === 'ta' ? 'திருச்சி மாதிரி கணக்குகள்' : 'Tiruchirappalli demo logins'} ·{' '}
          <code className="font-mono-tabular text-[var(--ink)]">BloodBridge@2026</code>
        </p>
        <div className="border border-[var(--rule)] divide-y divide-[var(--rule)]">
          {DEMO_ACCOUNTS.map((acc) => {
            const selected = watchedEmail === acc.email;
            return (
              <button
                key={acc.email}
                type="button"
                aria-pressed={selected}
                onClick={() => fillDemo(acc.email)}
                className={`w-full px-3 py-2 flex items-center justify-between text-xs text-left transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[var(--ink)] text-[var(--surface)] font-semibold'
                    : 'bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--bg)]'
                }`}
              >
                <span>{t.roles[acc.roleKey]}</span>
                <span className="font-mono-tabular opacity-80">{acc.area}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-sm text-[var(--ink-2)] mt-6">
        {lang === 'ta' ? 'புதிய பயனரா' : 'Need an account'}{' '}
        <Link
          to="/register"
          className="font-semibold text-[var(--ink)] underline underline-offset-4 hover:text-[var(--signal)]"
        >
          {t.signUp} →
        </Link>
      </p>
    </AuthShell>
  );
};

export default Login;
