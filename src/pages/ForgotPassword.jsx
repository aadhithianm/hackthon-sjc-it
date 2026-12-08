import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authService } from '../services/authService';
import { forgotPasswordSchema } from '../utils/validations';
import { useLanguage } from '../context/LanguageContext';
import { AuthShell } from '../components/auth/AuthShell';
import { Button } from '../components/ui/Button';
import { Mail, Loader2, CheckCircle2, ArrowRight } from 'lucide-react';

const ForgotPassword = () => {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const { lang, t } = useLanguage();

  const form = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const handleSubmit = async (data) => {
    setLoading(true);
    setError('');
    try {
      await authService.resetPassword(data.email);
      setSent(true);
    } catch (err) {
      setError(err.message || 'Could not send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell maxWidth="max-w-md">
      {sent ? (
        <div className="text-center space-y-3 py-4">
          <CheckCircle2
            className="w-10 h-10 text-[#0F766E] dark:text-[#5EEAD4] mx-auto"
            strokeWidth={1.75}
          />
          <h1 className="font-display text-xl font-semibold text-[#111827] dark:text-[#F3F4F6]">
            {lang === 'ta' ? 'மீட்டமைப்பு இணைப்பு அனுப்பப்பட்டது' : 'Reset link sent'}
          </h1>
          <p className="text-sm text-[#374151] dark:text-[#CBD5E1]">
            {lang === 'ta'
              ? 'உங்கள் மின்னஞ்சலில் உள்ள இணைப்பைத் திறக்கவும்'
              : 'Check your inbox for the password recovery link.'}
          </p>
          <Link
            to="/login"
            className="inline-block text-sm font-medium text-[#A3122D] dark:text-[#FDA4AF] hover:underline pt-2"
          >
            {t.signIn} →
          </Link>
        </div>
      ) : (
        <>
          <h1 className="font-display text-2xl font-semibold text-[#111827] dark:text-[#F3F4F6] mb-1">
            {lang === 'ta' ? 'கடவுச்சொல் மீட்டமைப்பு' : 'Reset password'}
          </h1>
          <p className="text-sm text-[#374151] dark:text-[#CBD5E1] mb-5">
            {lang === 'ta'
              ? 'உங்கள் பதிவுசெய்யப்பட்ட மின்னஞ்சலை உள்ளிடவும்'
              : 'Enter your registered email to receive a recovery link'}
          </p>

          {error && (
            <div
              role="alert"
              className="mb-4 p-3 bg-[#FDF2F4] dark:bg-[#2B121B] border border-[#F2C0CA] dark:border-[#6E1D34] rounded-[8px] text-sm text-[#860D23] dark:text-[#FDA4AF]"
            >
              {error}
            </div>
          )}

          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <div>
              <label
                htmlFor="reset-email"
                className="block text-sm font-medium text-[#111827] dark:text-[#F3F4F6] mb-1.5"
              >
                {lang === 'ta' ? 'மின்னஞ்சல்' : 'Email address'}
              </label>
              <div className="relative">
                <Mail
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4B5563] dark:text-[#94A3B8] pointer-events-none"
                  strokeWidth={1.75}
                />
                <input
                  id="reset-email"
                  {...form.register('email')}
                  type="email"
                  className="bb-input !pl-9"
                  placeholder="name@example.com"
                />
              </div>
              {form.formState.errors.email && (
                <p className="text-xs text-[#A3122D] dark:text-[#FDA4AF] mt-1">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  {lang === 'ta' ? 'இணைப்பை அனுப்பு' : 'Send reset link'}{' '}
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </>
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-[#374151] dark:text-[#CBD5E1] mt-5">
            <Link
              to="/login"
              className="text-[#A3122D] dark:text-[#FDA4AF] font-medium hover:underline"
            >
              {t.signIn}
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
};

export default ForgotPassword;
