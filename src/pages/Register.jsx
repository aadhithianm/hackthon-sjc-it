import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { authService } from '../services/authService';
import { BLOOD_GROUP_OPTIONS, registerSchema } from '../utils/validations';
import { TRICHY_LOCALITIES } from '../utils/trichyLocations';
import { useLanguage } from '../context/LanguageContext';
import { AuthShell } from '../components/auth/AuthShell';
import { Button } from '../components/ui/Button';
import { Loader2, ArrowRight, CheckCircle2, Eye, EyeOff } from 'lucide-react';

const Register = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [showPass, setShowPass] = useState(false);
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
      const locMatch =
        TRICHY_LOCALITIES.find((l) => l.name === data.locality) || TRICHY_LOCALITIES[0];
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
      <AuthShell maxWidth="max-w-md">
        <div className="py-4 text-center">
          <CheckCircle2
            className="w-10 h-10 text-[#0F766E] dark:text-[#5EEAD4] mx-auto mb-4"
            strokeWidth={1.75}
          />
          <h1 className="font-display text-xl font-semibold text-[#111827] dark:text-[#F3F4F6] mb-2">
            {lang === 'ta' ? 'கணக்கு உருவாக்கப்பட்டது' : 'Account created'}
          </h1>
          <p className="text-sm text-[#374151] dark:text-[#CBD5E1] mb-5">
            {lang === 'ta'
              ? 'உங்கள் மின்னஞ்சலை சரிபார்த்து இப்போது உள்நுழையலாம்'
              : 'Verify your email if prompted, then sign in to open your BloodBridge workspace.'}
          </p>
          <Link
            to="/login"
            className="text-sm font-medium text-[#A3122D] dark:text-[#FDA4AF] hover:underline"
          >
            {t.signIn} →
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell maxWidth="max-w-lg">
      <h1 className="font-display text-2xl font-semibold text-[#111827] dark:text-[#F3F4F6] mb-1">
        {t.signUp}
      </h1>
      <p className="text-sm text-[#374151] dark:text-[#CBD5E1] mb-5">
        {lang === 'ta'
          ? 'திருச்சிராப்பள்ளி கொடையாளர் அல்லது தேவைப்படுபவராக இணையுங்கள்'
          : 'Join as a verified donor or blood requester in Tiruchirappalli'}
      </p>

      {error && (
        <div
          role="alert"
          className="mb-4 p-3 bg-[#FDF2F4] dark:bg-[#2B121B] border border-[#F2C0CA] dark:border-[#6E1D34] rounded-[8px] text-sm text-[#860D23] dark:text-[#FDA4AF]"
        >
          {error}
        </div>
      )}

      <form onSubmit={form.handleSubmit(handleRegister)} className="space-y-4">
        <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Role">
          {['donor', 'requester'].map((role) => (
            <button
              key={role}
              type="button"
              aria-pressed={selectedRole === role}
              onClick={() => form.setValue('role', role)}
              className={`h-10 px-3 rounded-[8px] border text-sm font-medium transition-colors cursor-pointer ${
                selectedRole === role
                  ? 'border-[#A3122D] bg-[#FDF2F4] text-[#860D23] dark:border-[#FB7185] dark:bg-[#2B121B] dark:text-[#FDA4AF]'
                  : 'border-[#C2CBD9] bg-white text-[#374151] hover:bg-[#F4F6F9] dark:border-[#364459] dark:bg-[#131922] dark:text-[#CBD5E1] dark:hover:bg-[#1A222E]'
              }`}
            >
              {t.roles[role]}
            </button>
          ))}
        </div>

        <div>
          <label
            htmlFor="reg-name"
            className="block text-sm font-medium text-[#111827] dark:text-[#F3F4F6] mb-1.5"
          >
            {lang === 'ta' ? 'முழு பெயர்' : 'Full name'}
          </label>
          <input
            id="reg-name"
            {...form.register('fullName')}
            className="bb-input"
            placeholder="Karthik Subramanian"
          />
          {form.formState.errors.fullName && (
            <p className="text-xs text-[#A3122D] dark:text-[#FDA4AF] mt-1">
              {form.formState.errors.fullName.message}
            </p>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="reg-email"
              className="block text-sm font-medium text-[#111827] dark:text-[#F3F4F6] mb-1.5"
            >
              {lang === 'ta' ? 'மின்னஞ்சல்' : 'Email'}
            </label>
            <input
              id="reg-email"
              {...form.register('email')}
              type="email"
              autoComplete="email"
              className="bb-input"
              placeholder="name@example.com"
            />
            {form.formState.errors.email && (
              <p className="text-xs text-[#A3122D] dark:text-[#FDA4AF] mt-1">
                {form.formState.errors.email.message}
              </p>
            )}
          </div>
          <div>
            <label
              htmlFor="reg-phone"
              className="block text-sm font-medium text-[#111827] dark:text-[#F3F4F6] mb-1.5"
            >
              {lang === 'ta' ? '10 இலக்க கைபேசி எண்' : '10-digit phone'}
            </label>
            <input
              id="reg-phone"
              {...form.register('phone')}
              inputMode="numeric"
              className="bb-input font-mono-tabular"
              placeholder="9443101001"
            />
            {form.formState.errors.phone && (
              <p className="text-xs text-[#A3122D] dark:text-[#FDA4AF] mt-1">
                {form.formState.errors.phone.message}
              </p>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="reg-locality"
              className="block text-sm font-medium text-[#111827] dark:text-[#F3F4F6] mb-1.5"
            >
              {lang === 'ta' ? 'திருச்சி பகுதி' : 'Tiruchirappalli area'}
            </label>
            <select id="reg-locality" {...form.register('locality')} className="bb-select">
              {TRICHY_LOCALITIES.map((loc) => (
                <option key={loc.id} value={loc.name}>
                  {lang === 'ta' ? loc.nameTa : loc.name}
                </option>
              ))}
            </select>
          </div>

          {selectedRole === 'donor' && (
            <div>
              <label
                htmlFor="reg-blood"
                className="block text-sm font-medium text-[#111827] dark:text-[#F3F4F6] mb-1.5"
              >
                {lang === 'ta' ? 'இரத்த வகை' : 'Blood group'}
              </label>
              <select
                id="reg-blood"
                {...form.register('bloodGroup')}
                className="bb-select font-mono-tabular"
              >
                {BLOOD_GROUP_OPTIONS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
              {form.formState.errors.bloodGroup && (
                <p className="text-xs text-[#A3122D] dark:text-[#FDA4AF] mt-1">
                  {form.formState.errors.bloodGroup.message}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="reg-pass"
              className="block text-sm font-medium text-[#111827] dark:text-[#F3F4F6] mb-1.5"
            >
              {lang === 'ta' ? 'கடவுச்சொல்' : 'Password'}
            </label>
            <div className="relative">
              <input
                id="reg-pass"
                {...form.register('password')}
                type={showPass ? 'text' : 'password'}
                autoComplete="new-password"
                className="bb-input !pr-10"
                placeholder="Min 8 chars, Aa1"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#374151] hover:text-[#111827] dark:text-[#CBD5E1] dark:hover:text-[#F3F4F6] p-1 cursor-pointer"
              >
                {showPass ? (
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
          <div>
            <label
              htmlFor="reg-confirm"
              className="block text-sm font-medium text-[#111827] dark:text-[#F3F4F6] mb-1.5"
            >
              {lang === 'ta' ? 'கடவுச்சொல்லை உறுதிசெய்' : 'Confirm password'}
            </label>
            <input
              id="reg-confirm"
              {...form.register('confirmPassword')}
              type={showPass ? 'text' : 'password'}
              autoComplete="new-password"
              className="bb-input"
              placeholder="Repeat password"
            />
            {form.formState.errors.confirmPassword && (
              <p className="text-xs text-[#A3122D] dark:text-[#FDA4AF] mt-1">
                {form.formState.errors.confirmPassword.message}
              </p>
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

      <p className="text-center text-sm text-[#374151] dark:text-[#CBD5E1] mt-5">
        {lang === 'ta' ? 'ஏற்கனவே கணக்கு உள்ளதா' : 'Already registered'}{' '}
        <Link to="/login" className="text-[#A3122D] dark:text-[#FDA4AF] font-medium hover:underline">
          {t.signIn}
        </Link>
      </p>
    </AuthShell>
  );
};

export default Register;
