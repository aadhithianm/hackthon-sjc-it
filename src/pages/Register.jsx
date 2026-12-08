import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authService } from '../services/authService';
import { BLOOD_GROUP_OPTIONS, registerSchema } from '../utils/validations';
import { TRICHY_LOCALITIES } from '../utils/trichyLocations';
import { useLanguage } from '../context/LanguageContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Droplets, Loader2, ArrowRight, CheckCircle2, Languages } from 'lucide-react';

const Register = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const { lang, toggleLang, t } = useLanguage();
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
      <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center">
          <CheckCircle2 className="w-10 h-10 text-[#0F766E] mx-auto mb-4" strokeWidth={1.75} />
          <h1 className="font-display text-xl font-semibold text-[#111827] mb-2">
            {lang === 'ta' ? 'à®•à®£à®•à¯à®•à¯ à®‰à®°à¯à®µà®¾à®•à¯à®•à®ªà¯à®ªà®Ÿà¯à®Ÿà®¤à¯' : 'Account created'}
          </h1>
          <p className="text-sm text-[#374151] mb-5">
            {lang === 'ta'
              ? 'à®‰à®™à¯à®•à®³à¯ à®®à®¿à®©à¯à®©à®žà¯à®šà®²à¯ˆ à®šà®°à®¿à®ªà®¾à®°à¯à®¤à¯à®¤à¯ à®‡à®ªà¯à®ªà¯‹à®¤à¯ à®‰à®³à¯à®¨à¯à®´à¯ˆà®¯à®²à®¾à®®à¯'
              : 'Verify your email if prompted, then sign in to open your BloodBridge workspace.'}
          </p>
          <Link to="/login" className="text-sm font-medium text-[#A3122D] hover:underline">
            {t.signIn} â†’
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col justify-center p-4">
      <Card className="max-w-lg w-full mx-auto p-6 sm:p-8 shadow-[0_12px_32px_rgba(24,20,18,0.06)]">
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

        <h1 className="font-display text-2xl font-semibold text-[#111827] mb-1">{t.signUp}</h1>
        <p className="text-sm text-[#374151] mb-5">
          {lang === 'ta'
            ? 'à®¤à®¿à®°à¯à®šà¯à®šà®¿à®°à®¾à®ªà¯à®ªà®³à¯à®³à®¿ à®•à¯Šà®Ÿà¯ˆà®¯à®¾à®³à®°à¯ à®…à®²à¯à®²à®¤à¯ à®¤à¯‡à®µà¯ˆà®ªà¯à®ªà®Ÿà¯à®ªà®µà®°à®¾à®• à®‡à®£à¯ˆà®¯à¯à®™à¯à®•à®³à¯'
            : 'Join as a verified donor or blood requester in Tiruchirappalli'}
        </p>

        {error && (
          <div role="alert" className="mb-4 p-3 bg-[#FDF2F4] border border-[#F2C0CA] rounded-[8px] text-sm text-[#860D23]">
            {error}
          </div>
        )}

        <form onSubmit={form.handleSubmit(handleRegister)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Role">
            {['donor', 'requester'].map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => form.setValue('role', role)}
                className={`h-10 px-3 rounded-[8px] border text-sm font-medium cursor-pointer ${
                  selectedRole === role
                    ? 'border-[#A3122D] bg-[#FDF2F4] text-[#860D23]'
                    : 'border-[#C2CBD9] bg-white text-[#374151] hover:bg-[#F4F6F9]'
                }`}
              >
                {t.roles[role]}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="reg-name" className="block text-sm font-medium text-[#111827] mb-1.5">
              {lang === 'ta' ? 'à®®à¯à®´à¯ à®ªà¯†à®¯à®°à¯' : 'Full name'}
            </label>
            <input
              id="reg-name"
              {...form.register('fullName')}
              className="w-full h-10 px-3 border border-[#C2CBD9] bg-white rounded-[8px] text-sm text-[#111827]"
              placeholder="Karthik Subramanian"
            />
            {form.formState.errors.fullName && (
              <p className="text-xs text-[#A3122D] mt-1">{form.formState.errors.fullName.message}</p>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-[#111827] mb-1.5">
                {lang === 'ta' ? 'à®®à®¿à®©à¯à®©à®žà¯à®šà®²à¯' : 'Email'}
              </label>
              <input
                id="reg-email"
                {...form.register('email')}
                type="email"
                className="w-full h-10 px-3 border border-[#C2CBD9] bg-white rounded-[8px] text-sm text-[#111827]"
                placeholder="name@example.com"
              />
              {form.formState.errors.email && (
                <p className="text-xs text-[#A3122D] mt-1">{form.formState.errors.email.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="reg-phone" className="block text-sm font-medium text-[#111827] mb-1.5">
                {lang === 'ta' ? '10 à®‡à®²à®•à¯à®• à®•à¯ˆà®ªà¯‡à®šà®¿ à®Žà®£à¯' : '10-digit phone'}
              </label>
              <input
                id="reg-phone"
                {...form.register('phone')}
                className="w-full h-10 px-3 border border-[#C2CBD9] bg-white rounded-[8px] text-sm font-mono-tabular text-[#111827]"
                placeholder="9443101001"
              />
              {form.formState.errors.phone && (
                <p className="text-xs text-[#A3122D] mt-1">{form.formState.errors.phone.message}</p>
              )}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-locality" className="block text-sm font-medium text-[#111827] mb-1.5">
                {lang === 'ta' ? 'à®¤à®¿à®°à¯à®šà¯à®šà®¿ à®ªà®•à¯à®¤à®¿' : 'Tiruchirappalli area'}
              </label>
              <select
                id="reg-locality"
                {...form.register('locality')}
                className="w-full h-10 px-3 border border-[#C2CBD9] bg-white rounded-[8px] text-sm text-[#111827]"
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
                <label htmlFor="reg-blood" className="block text-sm font-medium text-[#111827] mb-1.5">
                  {lang === 'ta' ? 'à®‡à®°à®¤à¯à®¤ à®µà®•à¯ˆ' : 'Blood group'}
                </label>
                <select
                  id="reg-blood"
                  {...form.register('bloodGroup')}
                  className="w-full h-10 px-3 border border-[#C2CBD9] bg-white rounded-[8px] text-sm font-mono-tabular text-[#111827]"
                >
                  {BLOOD_GROUP_OPTIONS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
                {form.formState.errors.bloodGroup && (
                  <p className="text-xs text-[#A3122D] mt-1">{form.formState.errors.bloodGroup.message}</p>
                )}
              </div>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-pass" className="block text-sm font-medium text-[#111827] mb-1.5">
                {lang === 'ta' ? 'à®•à®Ÿà®µà¯à®šà¯à®šà¯Šà®²à¯' : 'Password'}
              </label>
              <input
                id="reg-pass"
                {...form.register('password')}
                type="password"
                className="w-full h-10 px-3 border border-[#C2CBD9] bg-white rounded-[8px] text-sm text-[#111827]"
                placeholder="Min 8 chars, Aa1"
              />
              {form.formState.errors.password && (
                <p className="text-xs text-[#A3122D] mt-1">{form.formState.errors.password.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="reg-confirm" className="block text-sm font-medium text-[#111827] mb-1.5">
                {lang === 'ta' ? 'à®•à®Ÿà®µà¯à®šà¯à®šà¯Šà®²à¯à®²à¯ˆ à®‰à®±à¯à®¤à®¿à®šà¯†à®¯à¯' : 'Confirm password'}
              </label>
              <input
                id="reg-confirm"
                {...form.register('confirmPassword')}
                type="password"
                className="w-full h-10 px-3 border border-[#C2CBD9] bg-white rounded-[8px] text-sm text-[#111827]"
                placeholder="Repeat password"
              />
              {form.formState.errors.confirmPassword && (
                <p className="text-xs text-[#A3122D] mt-1">{form.formState.errors.confirmPassword.message}</p>
              )}
            </div>
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                {t.signUp} <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
              </>
            )}
          </Button>
        </form>

        <p className="text-center text-sm text-[#374151] mt-5">
          {lang === 'ta' ? 'à®à®±à¯à®•à®©à®µà¯‡ à®•à®£à®•à¯à®•à¯ à®‰à®³à¯à®³à®¤à®¾' : 'Already registered'}{' '}
          <Link to="/login" className="text-[#A3122D] font-medium hover:underline">{t.signIn}</Link>
        </p>
      </Card>
    </div>
  );
};

export default Register;
