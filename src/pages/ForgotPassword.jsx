import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authService } from '../services/authService';
import { forgotPasswordSchema } from '../utils/validations';
import { useLanguage } from '../context/LanguageContext';
import { Droplets, Mail, Loader2, CheckCircle2, ArrowRight } from 'lucide-react';

const ForgotPassword = () => {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const { t } = useLanguage();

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
    <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-sm">
        <Link to="/" className="inline-flex items-center gap-2 mb-6">
          <div className="w-9 h-9 rounded-lg bg-red-700 flex items-center justify-center">
            <Droplets className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg text-stone-900">{t.brand}</span>
        </Link>

        {sent ? (
          <div className="text-center space-y-3 py-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-700 mx-auto" />
            <h1 className="text-xl font-bold text-stone-900">Reset link sent</h1>
            <p className="text-sm text-stone-600">
              Check your inbox for the Supabase password recovery link.
            </p>
            <Link to="/login" className="inline-block text-sm font-semibold text-red-700 hover:underline pt-2">
              Back to {t.signIn}
            </Link>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-stone-900 mb-1">Reset Password</h1>
            <p className="text-sm text-stone-500 mb-5">
              Enter your registered email to receive a password recovery link.
            </p>

            {error && (
              <div role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                {error}
              </div>
            )}

            <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
              <div>
                <label htmlFor="reset-email" className="block text-sm font-medium text-stone-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input
                    id="reset-email"
                    {...form.register('email')}
                    type="email"
                    className="w-full pl-9 pr-3 py-2.5 border border-stone-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-700"
                    placeholder="name@example.com"
                  />
                </div>
                {form.formState.errors.email && (
                  <p className="text-xs text-red-700 mt-1">{form.formState.errors.email.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-red-700 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 hover:bg-red-800 disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Send Reset Link <ArrowRight className="w-4 h-4" /></>}
              </button>
            </form>

            <p className="text-center text-sm text-stone-600 mt-5">
              <Link to="/login" className="text-red-700 font-semibold hover:underline">
                Back to {t.signIn}
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default ForgotPassword;
