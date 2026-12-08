import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authService } from '../services/authService';
import { profileService } from '../services/profileService';
import { loginSchema } from '../utils/validations';
import { ROLE_HOME } from '../utils/roleHome';
import { useLanguage } from '../context/LanguageContext';
import { AuthShell } from '../components/auth/AuthShell';
import { Button } from '../components/ui/Button';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';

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
      navigate(ROLE_HOME[profile.role] || '/requester');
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
      <h1 className="font-display text-2xl font-semibold text-[#111827] dark:text-[#F3F4F6] mb-1">
        {t.signIn}
      </h1>
      <p className="text-sm text-[#374151] dark:text-[#CBD5E1] mb-5">{t.cityTag}</p>

      {!authService.isConfigured() && (
        <div className="mb-4 p-3 rounded-[8px] bg-[#FFFBEB] dark:bg-[#291F0C] border border-[#FDE68A] dark:border-[#78350F] text-xs text-[#92400E] dark:text-[#FDE68A]">
          Configure <code className="font-mono-tabular">VITE_SUPABASE_URL</code> and{' '}
          <code className="font-mono-tabular">VITE_SUPABASE_ANON_KEY</code> in{' '}
          <code className="font-mono-tabular">.env</code> to connect authentication.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 p-3 bg-[#FDF2F4] dark:bg-[#2B121B] border border-[#F2C0CA] dark:border-[#6E1D34] rounded-[8px] text-sm text-[#860D23] dark:text-[#FDA4AF]"
        >
          {error}
        </div>
      )}

      <form onSubmit={form.handleSubmit(handleLogin)} className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block text-sm font-medium text-[#111827] dark:text-[#F3F4F6] mb-1.5"
          >
            {lang === 'ta' ? 'மின்னஞ்சல்' : 'Email'}
          </label>
          <div className="relative">
            <Mail
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4B5563] dark:text-[#94A3B8] pointer-events-none"
              strokeWidth={1.75}
            />
            <input
              id="login-email"
              {...form.register('email')}
              type="email"
              autoComplete="email"
              placeholder="requester@bloodbridge.in"
              className="bb-input !pl-9"
            />
          </div>
          {form.formState.errors.email && (
            <p className="text-xs text-[#A3122D] dark:text-[#FDA4AF] mt-1">
              {form.formState.errors.email.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-sm font-medium text-[#111827] dark:text-[#F3F4F6] mb-1.5"
          >
            {lang === 'ta' ? 'கடவுச்சொல்' : 'Password'}
          </label>
          <div className="relative">
            <Lock
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4B5563] dark:text-[#94A3B8] pointer-events-none"
              strokeWidth={1.75}
            />
            <input
              id="login-password"
              {...form.register('password')}
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              className="bb-input !pl-9 !pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#374151] hover:text-[#111827] dark:text-[#CBD5E1] dark:hover:text-[#F3F4F6] p-1 cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <Eye className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>
          </div>
          {form.formState.errors.password && (
            <p className="text-xs text-[#A3122D] dark:text-[#FDA4AF] mt-1">
              {form.formState.errors.password.message}
            </p>
          )}
        </div>

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-medium text-[#A3122D] dark:text-[#FDA4AF] hover:underline"
          >
            {lang === 'ta' ? 'கடவுச்சொல் மறந்ததா' : 'Forgot password'}
          </Link>
        </div>

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              {t.signIn} <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </>
          )}
        </Button>
      </form>

      <div className="mt-6 pt-5 border-t border-[#DDE3EC] dark:border-[#252F3F]">
        <p className="text-xs font-medium text-[#374151] dark:text-[#CBD5E1] mb-2.5">
          {lang === 'ta' ? 'திருச்சி மாதிரி கணக்குகள்' : 'Tiruchirappalli demo logins'} ·{' '}
          <code className="font-mono-tabular text-[#111827] dark:text-[#F3F4F6]">
            BloodBridge@2026
          </code>
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((acc) => {
            const selected = watchedEmail === acc.email;
            return (
              <button
                key={acc.email}
                type="button"
                aria-pressed={selected}
                onClick={() => fillDemo(acc.email)}
                className={`p-2.5 rounded-[8px] border text-left transition-colors cursor-pointer ${
                  selected
                    ? 'border-[#A3122D] bg-[#FDF2F4] dark:border-[#FB7185] dark:bg-[#2B121B]'
                    : 'border-[#DDE3EC] bg-[#F4F6F9] hover:border-[#A3122D] dark:border-[#252F3F] dark:bg-[#1A222E] dark:hover:border-[#FB7185]'
                }`}
              >
                <span className="block text-xs font-semibold text-[#111827] dark:text-[#F3F4F6]">
                  {t.roles[acc.roleKey]}
                </span>
                <span className="block text-[11px] text-[#374151] dark:text-[#CBD5E1] truncate">
                  {acc.area}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-center text-sm text-[#374151] dark:text-[#CBD5E1] mt-6">
        {lang === 'ta' ? 'புதிய பயனரா' : 'Need an account'}{' '}
        <Link to="/register" className="text-[#A3122D] dark:text-[#FDA4AF] font-medium hover:underline">
          {t.signUp}
        </Link>
      </p>
    </AuthShell>
  );
};

export default Login;
