import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authService } from '../services/authService';
import { profileService } from '../services/profileService';
import { loginSchema } from '../utils/validations';
import { ROLE_HOME } from '../utils/roleHome';
import { useLanguage } from '../context/LanguageContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Droplets, Mail, Lock, Eye, EyeOff, ArrowRight, Loader2, Languages } from 'lucide-react';

const DEMO_ACCOUNTS = [
  { roleKey: 'requester', email: 'requester@bloodbridge.in', area: 'Thillai Nagar' },
  { roleKey: 'donor', email: 'donor@bloodbridge.in', area: 'Srirangam Â· O+' },
  { roleKey: 'coordinator', email: 'coordinator@bloodbridge.in', area: 'MGMGH Puthur' },
];

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { lang, toggleLang, t } = useLanguage();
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
    form.setValue('email', email);
    form.setValue('password', 'BloodBridge@2026');
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col justify-center p-4">
      <Card className="max-w-md w-full mx-auto p-6 sm:p-8 shadow-[0_12px_32px_rgba(24,20,18,0.06)]">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-[8px] bg-[#A3122D] flex items-center justify-center">
              <Droplets className="w-4 h-4 text-white" strokeWidth={1.75} />
            </div>
            <span className="font-display font-semibold text-lg text-[#111827]">{t.brand}</span>
          </Link>
          <button
            type="button"
            onClick={toggleLang}
            aria-label="Switch language"
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[8px] border border-[#C2CBD9] bg-white text-xs font-medium text-[#111827] hover:bg-[#EAEEF4] cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5 text-[#374151]" strokeWidth={1.75} />
            <span>{t.languageLabel}</span>
          </button>
        </div>

        <h1 className="font-display text-2xl font-semibold text-[#111827] mb-1">{t.signIn}</h1>
        <p className="text-sm text-[#374151] mb-5">{t.cityTag}</p>

        {!authService.isConfigured() && (
          <div className="mb-4 p-3 rounded-[8px] bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E]">
            Configure <code className="font-mono-tabular">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono-tabular">VITE_SUPABASE_ANON_KEY</code> in{' '}
            <code className="font-mono-tabular">.env</code> to connect authentication.
          </div>
        )}

        {error && (
          <div role="alert" className="mb-4 p-3 bg-[#FDF2F4] border border-[#F2C0CA] rounded-[8px] text-sm text-[#860D23]">
            {error}
          </div>
        )}

        <form onSubmit={form.handleSubmit(handleLogin)} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-[#111827] mb-1.5">
              {lang === 'ta' ? 'à®®à®¿à®©à¯à®©à®žà¯à®šà®²à¯' : 'Email'}
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4B5563]" strokeWidth={1.75} />
              <input
                id="login-email"
                {...form.register('email')}
                type="email"
                autoComplete="email"
                placeholder="requester@bloodbridge.in"
                className="w-full h-10 pl-9 pr-3 border border-[#C2CBD9] bg-white rounded-[8px] text-sm text-[#111827] placeholder:text-[#4B5563]"
              />
            </div>
            {form.formState.errors.email && (
              <p className="text-xs text-[#A3122D] mt-1">{form.formState.errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-[#111827] mb-1.5">
              {lang === 'ta' ? 'à®•à®Ÿà®µà¯à®šà¯à®šà¯Šà®²à¯' : 'Password'}
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4B5563]" strokeWidth={1.75} />
              <input
                id="login-password"
                {...form.register('password')}
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
                className="w-full h-10 pl-9 pr-10 border border-[#C2CBD9] bg-white rounded-[8px] text-sm text-[#111827] placeholder:text-[#4B5563]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#374151] hover:text-[#111827] p-1"
              >
                {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.75} /> : <Eye className="w-4 h-4" strokeWidth={1.75} />}
              </button>
            </div>
            {form.formState.errors.password && (
              <p className="text-xs text-[#A3122D] mt-1">{form.formState.errors.password.message}</p>
            )}
          </div>

          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-xs font-medium text-[#A3122D] hover:underline">
              {lang === 'ta' ? 'à®•à®Ÿà®µà¯à®šà¯à®šà¯Šà®²à¯ à®®à®±à®¨à¯à®¤à®¤à®¾' : 'Forgot password'}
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

        <div className="mt-6 pt-5 border-t border-[#DDE3EC]">
          <p className="text-xs font-medium text-[#374151] mb-2.5">
            {lang === 'ta' ? 'à®¤à®¿à®°à¯à®šà¯à®šà®¿ à®®à®¾à®¤à®¿à®°à®¿ à®•à®£à®•à¯à®•à¯à®•à®³à¯' : 'Tiruchirappalli demo logins'} Â·{' '}
            <code className="font-mono-tabular text-[#111827]">BloodBridge@2026</code>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemo(acc.email)}
                className="p-2.5 rounded-[8px] border border-[#DDE3EC] bg-[#F4F6F9] hover:border-[#A3122D] text-left cursor-pointer"
              >
                <span className="block text-xs font-semibold text-[#111827]">
                  {t.roles[acc.roleKey]}
                </span>
                <span className="block text-[11px] text-[#374151] truncate">{acc.area}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="text-center text-sm text-[#374151] mt-6">
          {lang === 'ta' ? 'à®ªà¯à®¤à®¿à®¯ à®ªà®¯à®©à®°à®¾' : 'Need an account'}{' '}
          <Link to="/register" className="text-[#A3122D] font-medium hover:underline">
            {t.signUp}
          </Link>
        </p>
      </Card>
    </div>
  );
};

export default Login;
