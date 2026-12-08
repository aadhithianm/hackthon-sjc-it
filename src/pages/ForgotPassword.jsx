import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authService } from '../services/authService';
import { forgotPasswordSchema } from '../utils/validations';
import { useLanguage } from '../context/LanguageContext';
import { AuthShell } from '../components/auth/AuthShell';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Field';
import { fieldControlClass } from '../lib/fieldStyles';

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
        <div className="space-y-3 py-2">
          <p className="font-mono-tabular text-xs font-semibold text-[var(--ok)]">SENT</p>
          <h1 className="font-display font-bold text-2xl text-[var(--ink)]">
            {lang === 'ta' ? 'மீட்டமைப்பு இணைப்பு அனுப்பப்பட்டது' : 'Reset link sent'}
          </h1>
          <p className="text-sm text-[var(--ink-2)]">
            {lang === 'ta'
              ? 'உங்கள் மின்னஞ்சலில் உள்ள இணைப்பைத் திறக்கவும்.'
              : 'Check your inbox for the password recovery link.'}
          </p>
          <Link
            to="/login"
            className="inline-block text-sm font-semibold text-[var(--ink)] underline underline-offset-4 hover:text-[var(--signal)] pt-2"
          >
            {t.signIn} →
          </Link>
        </div>
      ) : (
        <>
          <div className="border-b-2 border-[var(--rule-structural)] pb-3 mb-5">
            <h1 className="font-display font-bold text-[28px] leading-tight text-[var(--ink)]">
              {lang === 'ta' ? 'கடவுச்சொல் மீட்டமைப்பு' : 'Reset password'}
            </h1>
            <p className="text-sm text-[var(--ink-2)] mt-0.5">
              {lang === 'ta'
                ? 'உங்கள் பதிவுசெய்யப்பட்ட மின்னஞ்சலை உள்ளிடவும்.'
                : 'Enter your registered email to receive a recovery link.'}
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

          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <Field
              id="reset-email"
              label={lang === 'ta' ? 'மின்னஞ்சல்' : 'Email address'}
              error={form.formState.errors.email?.message}
            >
              <input
                id="reset-email"
                {...form.register('email')}
                type="email"
                className={fieldControlClass}
                placeholder="name@example.com"
              />
            </Field>

            <Button type="submit" variant="primary" size="lg" disabled={loading} className="w-full">
              {loading
                ? t.common.loading
                : lang === 'ta'
                  ? 'இணைப்பை அனுப்பு'
                  : 'Send reset link'}
            </Button>
          </form>

          <p className="text-sm text-[var(--ink-2)] mt-5">
            <Link
              to="/login"
              className="font-semibold text-[var(--ink)] underline underline-offset-4 hover:text-[var(--signal)]"
            >
              ← {t.signIn}
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
};

export default ForgotPassword;
