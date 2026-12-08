import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authService } from '../services/authService';
import { BLOOD_GROUP_OPTIONS, registerSchema } from '../utils/validations';
import { TRICHY_LOCALITIES } from '../utils/trichyLocations';
import { useLanguage } from '../context/LanguageContext';
import { Droplets, Loader2, ArrowRight, CheckCircle2 } from 'lucide-react';

const Register = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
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
      const locMatch = TRICHY_LOCALITIES.find((l) => l.name === data.locality) || TRICHY_LOCALITIES[0];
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
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-stone-200 p-8 text-center">
          <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-stone-900 mb-2">Account Created</h1>
          <p className="text-sm text-stone-600 mb-4">
            Check your email if confirmation is enabled, or sign in now to access BloodBridge.
          </p>
          <Link to="/login" className="text-sm font-semibold text-red-700 hover:underline">
            Go to {t.signIn} →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col justify-center p-4">
      <div className="max-w-lg w-full mx-auto bg-white rounded-2xl border border-stone-200 p-6 sm:p-8 shadow-sm">
        <Link to="/" className="inline-flex items-center gap-2 mb-6">
          <div className="w-9 h-9 rounded-lg bg-red-700 flex items-center justify-center">
            <Droplets className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg text-stone-900">{t.brand}</span>
        </Link>

        <h1 className="text-2xl font-bold text-stone-900 mb-1">{t.signUp}</h1>
        <p className="text-sm text-stone-500 mb-5">
          Register as a blood donor or requester in Tiruchirappalli.
        </p>

        {error && (
          <div role="alert" className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={form.handleSubmit(handleRegister)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            {['donor', 'requester'].map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => form.setValue('role', role)}
                className={`py-2.5 px-3 rounded-lg border text-sm font-semibold capitalize ${
                  selectedRole === role
                    ? 'border-red-700 bg-red-50 text-red-800'
                    : 'border-stone-300 text-stone-700 hover:bg-stone-50'
                }`}
              >
                {t.roles[role]}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="reg-name" className="block text-sm font-medium text-stone-700 mb-1">Full Name</label>
            <input
              id="reg-name"
              {...form.register('fullName')}
              className="w-full px-3 py-2.5 border border-stone-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-700"
              placeholder="Karthik Subramanian"
            />
            {form.formState.errors.fullName && (
              <p className="text-xs text-red-700 mt-1">{form.formState.errors.fullName.message}</p>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-stone-700 mb-1">Email</label>
              <input
                id="reg-email"
                {...form.register('email')}
                type="email"
                className="w-full px-3 py-2.5 border border-stone-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-700"
                placeholder="name@example.com"
              />
              {form.formState.errors.email && (
                <p className="text-xs text-red-700 mt-1">{form.formState.errors.email.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="reg-phone" className="block text-sm font-medium text-stone-700 mb-1">10-Digit Phone</label>
              <input
                id="reg-phone"
                {...form.register('phone')}
                className="w-full px-3 py-2.5 border border-stone-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-700"
                placeholder="9443101001"
              />
              {form.formState.errors.phone && (
                <p className="text-xs text-red-700 mt-1">{form.formState.errors.phone.message}</p>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-locality" className="block text-sm font-medium text-stone-700 mb-1">Tiruchirappalli Area</label>
              <select
                id="reg-locality"
                {...form.register('locality')}
                className="w-full px-3 py-2.5 border border-stone-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-red-700"
              >
                {TRICHY_LOCALITIES.map((loc) => (
                  <option key={loc.id} value={loc.name}>
                    {lang === 'ta' ? loc.nameTa : loc.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedRole === 'donor' && (
              <div>
                <label htmlFor="reg-blood" className="block text-sm font-medium text-stone-700 mb-1">Blood Group</label>
                <select
                  id="reg-blood"
                  {...form.register('bloodGroup')}
                  className="w-full px-3 py-2.5 border border-stone-300 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-red-700"
                >
                  {BLOOD_GROUP_OPTIONS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
                {form.formState.errors.bloodGroup && (
                  <p className="text-xs text-red-700 mt-1">{form.formState.errors.bloodGroup.message}</p>
                )}
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-pass" className="block text-sm font-medium text-stone-700 mb-1">Password</label>
              <input
                id="reg-pass"
                {...form.register('password')}
                type="password"
                className="w-full px-3 py-2.5 border border-stone-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-700"
                placeholder="Min 8 chars, Aa1"
              />
              {form.formState.errors.password && (
                <p className="text-xs text-red-700 mt-1">{form.formState.errors.password.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="reg-confirm" className="block text-sm font-medium text-stone-700 mb-1">Confirm Password</label>
              <input
                id="reg-confirm"
                {...form.register('confirmPassword')}
                type="password"
                className="w-full px-3 py-2.5 border border-stone-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-700"
                placeholder="Repeat password"
              />
              {form.formState.errors.confirmPassword && (
                <p className="text-xs text-red-700 mt-1">{form.formState.errors.confirmPassword.message}</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-red-700 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 hover:bg-red-800 disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>{t.signUp} <ArrowRight className="w-4 h-4" /></>}
          </button>
        </form>

        <p className="text-center text-sm text-stone-600 mt-5">
          Already have an account?{' '}
          <Link to="/login" className="text-red-700 font-semibold hover:underline">{t.signIn}</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
