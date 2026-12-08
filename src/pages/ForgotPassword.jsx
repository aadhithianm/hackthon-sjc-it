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
      <Card className="max-w-md w-full p-6 sm:p-8 shadow-[0_12px_32px_rgba(17,24,39,0.06)]">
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
              {lang === 'ta' ? 'மீட்டமைப்பு இணைப்பு அனுப்பப்பட்டது' : 'Reset link sent'}
            </h1>
            <p className="text-sm text-[#374151]">
              {lang === 'ta'
                ? 'உங்கள் மின்னஞ்சலில் உள்ள இணைப்பைத் திறக்கவும்'
                : 'Check your inbox for the password recovery link.'}
            </p>
            <Link to="/login" className="inline-block text-sm font-medium text-[#A3122D] hover:underline pt-2">
              {t.signIn} →
            </Link>
          </div>
        ) : (
          <>
            <h1 className="font-display text-2xl font-semibold text-[#111827] mb-1">
              {lang === 'ta' ? 'கடவுச்சொல் மீட்டமைப்பு' : 'Reset password'}
            </h1>
            <p className="text-sm text-[#374151] mb-5">
              {lang === 'ta'
                ? 'உங்கள் பதிவுசெய்யப்பட்ட மின்னஞ்சலை உள்ளிடவும்'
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
                  {lang === 'ta' ? 'மின்னஞ்சல்' : 'Email address'}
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
                    {lang === 'ta' ? 'இணைப்பை அனுப்பு' : 'Send reset link'}{' '}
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
