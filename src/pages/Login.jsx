import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authService } from '../services/authService';
import { profileService } from '../services/profileService';
import { loginSchema } from '../utils/validations';
import { ROLE_HOME } from '../utils/roleHome';
import { useLanguage } from '../context/LanguageContext';
import { Droplets, Mail, Lock, Eye, EyeOff, ArrowRight, Loader2, Languages } from 'lucide-react';

const DEMO_ACCOUNTS = [
  { label: 'Requester', email: 'requester@bloodbridge.in', note: 'Thillai Nagar' },
  { label: 'Donor (O+)', email: 'donor@bloodbridge.in', note: 'Srirangam' },
  { label: 'Coordinator', email: 'coordinator@bloodbridge.in', note: 'MGMGH Puthur' },
];

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { toggleLang, t } = useLanguage();
  const navigate = useNavigate();

  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const handleLogin = async (data) => {
    setLoading(true);
    setError('');
    try {
      const authResult = await authService.signIn(data);
      const profile = await profileService.getMyProfile(authResult.user.id);
      if (profile.account_status !== 'active') {
        await authService.signOut();
        setError('This account is suspended or inactive.');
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
    form.setValue('email', email);
    form.setValue('password', 'BloodBridge@2026');
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col justify-center p-4">
      <div className="max-w-md w-full mx-auto bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-red-700 flex items-center justify-center">
              <Droplets className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-lg text-stone-900">{t.brand}</span>
          </Link>
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold text-stone-700"
          >
            <Languages className="w-3.5 h-3.5" />
            {t.languageLabel}
          </button>
        </div>

        <h1 className="text-2xl font-bold text-stone-900 mb-1">{t.signIn}</h1>
        <p className="text-sm text-stone-500 mb-5">{t.cityTag}</p>

        {!authService.isConfigured() && (
          <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-300 text-xs text-amber-900">
            Configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in <code>.env</code> to enable authentication.
          </div>
        )}

        {error && (
          <div role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={form.handleSubmit(handleLogin)} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-stone-700 mb-1">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input
                id="login-email"
                {...form.register('email')}
                type="email"
                autoComplete="email"
                placeholder="requester@bloodbridge.in"
                className="w-full pl-9 pr-3 py-2.5 border border-stone-300 rounded-lg text-sm focus:ring-2 focus:ring-red-700 focus:border-red-700 outline-none"
              />
            </div>
            {form.formState.errors.email && (
              <p className="text-xs text-red-700 mt-1">{form.formState.errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-stone-700 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input
                id="login-password"
                {...form.register('password')}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full pl-9 pr-10 py-2.5 border border-stone-300 rounded-lg text-sm focus:ring-2 focus:ring-red-700 focus:border-red-700 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-700"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {form.formState.errors.password && (
              <p className="text-xs text-red-700 mt-1">{form.formState.errors.password.message}</p>
            )}
          </div>

          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-xs font-medium text-red-700 hover:underline">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-red-700 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 hover:bg-red-800 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>{t.signIn} <ArrowRight className="w-4 h-4" /></>}
          </button>
        </form>

        {/* Tiruchirappalli Demo Logins */}
        <div className="mt-6 pt-5 border-t border-stone-200">
          <p className="text-xs font-semibold text-stone-600 mb-2">
            Demo Accounts (Tiruchirappalli · Password: <code>BloodBridge@2026</code>)
          </p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemo(acc.email)}
                className="p-2 rounded-lg border border-stone-200 bg-stone-50 hover:border-red-300 text-left"
              >
                <span className="block text-xs font-semibold text-stone-900">{acc.label}</span>
                <span className="block text-[11px] text-stone-500 truncate">{acc.note}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="text-center text-sm text-stone-600 mt-6">
          New to BloodBridge?{' '}
          <Link to="/register" className="text-red-700 font-semibold hover:underline">
            {t.signUp}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
