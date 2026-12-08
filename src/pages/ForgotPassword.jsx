import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authService } from '../services/authService';
import { forgotPasswordSchema } from '../utils/validations';
import { useLanguage } from '../context/LanguageContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Droplets, Mail, Loader2, CheckCircle2, ArrowRight, Languages } from 'lucide-react';

const ForgotPassword = () => {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const { lang, toggleLang, t } = useLanguage();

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
    <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-4">
      <Card className="max-w-md w-full p-6 sm:p-8 shadow-[0_12px_32px_rgba(24,20,18,0.06)]">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="inline-flex items-center gap-2">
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

        {sent ? (
          <div className="text-center space-y-3 py-4">
            <CheckCircle2 className="w-10 h-10 text-[#0F766E] mx-auto" strokeWidth={1.75} />
            <h1 className="font-display text-xl font-semibold text-[#111827]">
              {lang === 'ta' ? 'à®®à¯€à®Ÿà¯à®Ÿà®®à¯ˆà®ªà¯à®ªà¯ à®‡à®£à¯ˆà®ªà¯à®ªà¯ à®…à®©à¯à®ªà¯à®ªà®ªà¯à®ªà®Ÿà¯à®Ÿà®¤à¯' : 'Reset link sent'}
            </h1>
            <p className="text-sm text-[#374151]">
              {lang === 'ta'
                ? 'à®‰à®™à¯à®•à®³à¯ à®®à®¿à®©à¯à®©à®žà¯à®šà®²à®¿à®²à¯ à®‰à®³à¯à®³ à®‡à®£à¯ˆà®ªà¯à®ªà¯ˆà®¤à¯ à®¤à®¿à®±à®•à¯à®•à®µà¯à®®à¯'
                : 'Check your inbox for the password recovery link.'}
            </p>
            <Link to="/login" className="inline-block text-sm font-medium text-[#A3122D] hover:underline pt-2">
              {t.signIn} â†’
            </Link>
          </div>
        ) : (
          <>
            <h1 className="font-display text-2xl font-semibold text-[#111827] mb-1">
              {lang === 'ta' ? 'à®•à®Ÿà®µà¯à®šà¯à®šà¯Šà®²à¯ à®®à¯€à®Ÿà¯à®Ÿà®®à¯ˆà®ªà¯à®ªà¯' : 'Reset password'}
            </h1>
            <p className="text-sm text-[#374151] mb-5">
              {lang === 'ta'
                ? 'à®‰à®™à¯à®•à®³à¯ à®ªà®¤à®¿à®µà¯à®šà¯†à®¯à¯à®¯à®ªà¯à®ªà®Ÿà¯à®Ÿ à®®à®¿à®©à¯à®©à®žà¯à®šà®²à¯ˆ à®‰à®³à¯à®³à®¿à®Ÿà®µà¯à®®à¯'
                : 'Enter your registered email to receive a recovery link'}
            </p>

            {error && (
              <div role="alert" className="mb-4 p-3 bg-[#FDF2F4] border border-[#F2C0CA] rounded-[8px] text-sm text-[#860D23]">
                {error}
              </div>
            )}

            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <div>
                <label htmlFor="reset-email" className="block text-sm font-medium text-[#111827] mb-1.5">
                  {lang === 'ta' ? 'à®®à®¿à®©à¯à®©à®žà¯à®šà®²à¯' : 'Email address'}
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4B5563]" strokeWidth={1.75} />
                  <input
                    id="reset-email"
                    {...form.register('email')}
                    type="email"
                    className="w-full h-10 pl-9 pr-3 border border-[#C2CBD9] bg-white rounded-[8px] text-sm text-[#111827]"
                    placeholder="name@example.com"
                  />
                </div>
                {form.formState.errors.email && (
                  <p className="text-xs text-[#A3122D] mt-1">{form.formState.errors.email.message}</p>
                )}
              </div>

              <Button type="submit" disabled={loading} className="w-full">
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    {lang === 'ta' ? 'à®‡à®£à¯ˆà®ªà¯à®ªà¯ˆ à®…à®©à¯à®ªà¯à®ªà¯' : 'Send reset link'}{' '}
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </>
                )}
              </Button>
            </form>

            <p className="text-center text-sm text-[#374151] mt-5">
              <Link to="/login" className="text-[#A3122D] font-medium hover:underline">
                {t.signIn}
              </Link>
            </p>
          </>
        )}
      </Card>
    </div>
  );
};

export default ForgotPassword;
