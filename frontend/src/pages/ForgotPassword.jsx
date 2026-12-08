import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, AnimatePresence } from 'framer-motion';
import { authService } from '../services/apiServices';
import { forgotPasswordSchema, resetPasswordSchema } from '../utils/validations';
import {
  Droplets, Mail, Lock, Eye, EyeOff, ArrowRight, ArrowLeft,
  Loader2, ShieldCheck, KeyRound, CheckCircle, AlertCircle, RefreshCw,
} from 'lucide-react';

const RESEND_COOLDOWN = 60; // seconds

const ForgotPassword = () => {
  // Step 1 = Enter email, Step 2 = OTP + new password, Step 3 = Success
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const navigate = useNavigate();

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  // ── Step 1 form: email
  const emailForm = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  // ── Step 2 form: otp + newPassword + confirmPassword
  const resetForm = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { otp: '', newPassword: '', confirmPassword: '' },
  });

  // Password strength indicator
  const watchedPassword = resetForm.watch('newPassword', '');
  const strengthChecks = [
    { label: 'At least 8 characters', test: watchedPassword.length >= 8 },
    { label: 'Uppercase letter (A-Z)', test: /[A-Z]/.test(watchedPassword) },
    { label: 'Lowercase letter (a-z)', test: /[a-z]/.test(watchedPassword) },
    { label: 'Number (0-9)', test: /[0-9]/.test(watchedPassword) },
  ];
  const passedChecks = strengthChecks.filter((c) => c.test).length;
  const strengthPercent = (passedChecks / strengthChecks.length) * 100;
  const strengthColor =
    strengthPercent <= 25
      ? 'bg-red-500'
      : strengthPercent <= 50
      ? 'bg-orange-500'
      : strengthPercent <= 75
      ? 'bg-amber-500'
      : 'bg-emerald-500';
  const strengthLabel =
    strengthPercent <= 25
      ? 'Weak'
      : strengthPercent <= 50
      ? 'Fair'
      : strengthPercent <= 75
      ? 'Good'
      : 'Strong';

  // OTP individual inputs
  const otpRefs = useRef([]);
  const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);

  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return; // digits only
    const copy = [...otpValues];
    copy[index] = value.slice(-1);
    setOtpValues(copy);
    resetForm.setValue('otp', copy.join(''), { shouldValidate: true });

    // Auto-focus next
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const digits = pasted.split('');
    const copy = [...otpValues];
    digits.forEach((d, i) => { copy[i] = d; });
    setOtpValues(copy);
    resetForm.setValue('otp', copy.join(''), { shouldValidate: true });
    // Focus last filled or 6th
    const focusIdx = Math.min(digits.length, 5);
    otpRefs.current[focusIdx]?.focus();
  };

  // ── Step 1 handler: Send OTP
  const handleSendOTP = async (data) => {
    setLoading(true);
    setError('');
    try {
      await authService.forgotPassword({ email: data.email });
      setEmail(data.email);
      setStep(2);
      setResendCooldown(RESEND_COOLDOWN);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP. Please check your email.');
    } finally {
      setLoading(false);
    }
  };

  // ── Resend OTP
  const handleResendOTP = async () => {
    if (resendCooldown > 0) return;
    setLoading(true);
    setError('');
    try {
      await authService.forgotPassword({ email });
      setResendCooldown(RESEND_COOLDOWN);
      setOtpValues(['', '', '', '', '', '']);
      resetForm.setValue('otp', '');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend OTP');
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2 handler: Verify OTP + Reset Password
  const handleResetPassword = async (data) => {
    setLoading(true);
    setError('');
    try {
      await authService.resetPassword({
        email,
        otp: data.otp,
        newPassword: data.newPassword,
      });
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.message || 'Reset failed. Please check your OTP and try again.');
    } finally {
      setLoading(false);
    }
  };

  // Masked email for display
  const maskedEmail = email
    ? email.replace(/(.{2})(.*)(@.*)/, (_, a, b, c) => a + '*'.repeat(Math.min(b.length, 6)) + c)
    : '';

  // ── Step progress indicator
  const steps = [
    { num: 1, label: 'Email' },
    { num: 2, label: 'Verify & Reset' },
    { num: 3, label: 'Done' },
  ];

  return (
    <div className="min-h-screen flex">
      {/* Left panel — branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-red-600 via-rose-600 to-red-800 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-64 h-64 bg-white rounded-full" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-white rounded-full" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-white rounded-full" />
        </div>
        <div className="relative flex flex-col items-center justify-center w-full px-12">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="w-20 h-20 rounded-3xl bg-white/20 backdrop-blur flex items-center justify-center mb-8"
          >
            <KeyRound className="w-12 h-12 text-white" />
          </motion.div>
          <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-4xl font-bold text-white mb-4 text-center"
          >
            Reset Your Password
          </motion.h1>
          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-lg text-red-100 text-center max-w-md"
          >
            Don't worry! It happens to everyone. We'll send you a secure OTP to reset your password.
          </motion.p>

          {/* Step indicator on left panel */}
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-12 flex items-center gap-3"
          >
            {steps.map((s, i) => (
              <div key={s.num} className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
                  step >= s.num
                    ? 'bg-white text-red-600'
                    : 'bg-white/20 text-white/60'
                }`}>
                  {step > s.num ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    s.num
                  )}
                </div>
                {i < steps.length - 1 && (
                  <div className={`w-12 h-0.5 transition-all duration-500 ${step > s.num ? 'bg-white' : 'bg-white/20'}`} />
                )}
              </div>
            ))}
          </motion.div>
        </div>
      </div>

      {/* Right panel — forms */}
      <div className="flex-1 flex items-center justify-center p-6 bg-white dark:bg-slate-950">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-gradient-primary flex items-center justify-center">
              <Droplets className="w-7 h-7 text-white" />
            </div>
            <span className="text-2xl font-bold text-slate-900 dark:text-white">BloodLink</span>
          </div>

          {/* Mobile step progress */}
          <div className="lg:hidden flex items-center justify-center gap-2 mb-8">
            {steps.map((s, i) => (
              <div key={s.num} className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                  step >= s.num
                    ? 'bg-red-500 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                }`}>
                  {step > s.num ? <CheckCircle className="w-4 h-4" /> : s.num}
                </div>
                <span className={`text-xs font-medium ${step >= s.num ? 'text-red-600' : 'text-slate-400'}`}>{s.label}</span>
                {i < steps.length - 1 && (
                  <div className={`w-6 h-0.5 ${step > s.num ? 'bg-red-500' : 'bg-slate-200 dark:bg-slate-700'}`} />
                )}
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {/* ══════════════════════ STEP 1: Enter Email ══════════════════════ */}
            {step === 1 && (
              <motion.div
                key="step-email"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.3 }}
              >
                <div className="mb-8">
                  <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                    Forgot Password?
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400">
                    Enter the email address associated with your account and we'll send you an OTP to reset your password.
                  </p>
                </div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-4 p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-600 dark:text-red-400 flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </motion.div>
                )}

                <form onSubmit={emailForm.handleSubmit(handleSendOTP)} className="space-y-5">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input
                        {...emailForm.register('email')}
                        type="email"
                        placeholder="your.email@example.com"
                        autoFocus
                        className={`w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-900 border rounded-xl text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all ${
                          emailForm.formState.errors.email
                            ? 'border-red-300 dark:border-red-700'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      />
                    </div>
                    {emailForm.formState.errors.email && (
                      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> {emailForm.formState.errors.email.message}
                      </motion.p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 bg-gradient-primary text-white rounded-xl font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    {loading ? (
                      <><Loader2 className="w-5 h-5 animate-spin" /> Sending OTP...</>
                    ) : (
                      <>Send OTP <ArrowRight className="w-4 h-4" /></>
                    )}
                  </button>
                </form>

                <p className="text-center text-sm text-slate-500 mt-6">
                  Remember your password?{' '}
                  <Link to="/login" className="text-red-600 font-medium hover:text-red-700 transition-colors">
                    Sign In
                  </Link>
                </p>
              </motion.div>
            )}

            {/* ══════════════════════ STEP 2: OTP + New Password ══════════════════════ */}
            {step === 2 && (
              <motion.div
                key="step-reset"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <div className="mb-6">
                  <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                    Verify & Reset
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400">
                    We sent a 6-digit OTP to{' '}
                    <span className="font-medium text-slate-700 dark:text-slate-300">{maskedEmail}</span>
                  </p>
                </div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-4 p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-600 dark:text-red-400 flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </motion.div>
                )}

                <form onSubmit={resetForm.handleSubmit(handleResetPassword)} className="space-y-5">
                  {/* OTP Input — 6 individual boxes */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Verification Code
                    </label>
                    <div className="flex gap-2.5 justify-center">
                      {otpValues.map((val, i) => (
                        <input
                          key={i}
                          ref={(el) => (otpRefs.current[i] = el)}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={val}
                          onChange={(e) => handleOtpChange(i, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(i, e)}
                          onPaste={i === 0 ? handleOtpPaste : undefined}
                          autoFocus={i === 0}
                          className={`w-12 h-14 text-center text-xl font-bold rounded-xl border-2 bg-slate-50 dark:bg-slate-900 outline-none transition-all ${
                            val
                              ? 'border-red-500 text-red-600 dark:text-red-400'
                              : 'border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white'
                          } focus:border-red-500 focus:ring-2 focus:ring-red-500/20`}
                        />
                      ))}
                    </div>
                    {resetForm.formState.errors.otp && (
                      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-red-500 mt-2 text-center flex items-center justify-center gap-1">
                        <AlertCircle className="w-3 h-3" /> {resetForm.formState.errors.otp.message}
                      </motion.p>
                    )}

                    {/* Resend */}
                    <div className="text-center mt-3">
                      {resendCooldown > 0 ? (
                        <p className="text-xs text-slate-400">
                          Resend OTP in <span className="font-semibold text-red-500">{resendCooldown}s</span>
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={handleResendOTP}
                          disabled={loading}
                          className="text-xs text-red-600 font-medium hover:text-red-700 inline-flex items-center gap-1 transition-colors"
                        >
                          <RefreshCw className="w-3 h-3" /> Resend OTP
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                    <span className="text-xs text-slate-400 font-medium">NEW PASSWORD</span>
                    <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
                  </div>

                  {/* New Password */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      New Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input
                        {...resetForm.register('newPassword')}
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Create a strong password"
                        className={`w-full pl-11 pr-12 py-3.5 bg-slate-50 dark:bg-slate-900 border rounded-xl text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all ${
                          resetForm.formState.errors.newPassword
                            ? 'border-red-300 dark:border-red-700'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>

                    {/* Strength indicator */}
                    {watchedPassword && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mr-3">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${strengthPercent}%` }}
                              className={`h-full rounded-full transition-colors ${strengthColor}`}
                            />
                          </div>
                          <span className={`text-xs font-semibold ${
                            strengthPercent <= 50 ? 'text-red-500' : strengthPercent <= 75 ? 'text-amber-500' : 'text-emerald-500'
                          }`}>{strengthLabel}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {strengthChecks.map((check, i) => (
                            <div key={i} className="flex items-center gap-1.5">
                              {check.test ? (
                                <CheckCircle className="w-3 h-3 text-emerald-500" />
                              ) : (
                                <div className="w-3 h-3 rounded-full border border-slate-300 dark:border-slate-600" />
                              )}
                              <span className={`text-xs ${check.test ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                                {check.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <ShieldCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <input
                        {...resetForm.register('confirmPassword')}
                        type={showConfirm ? 'text' : 'password'}
                        placeholder="Re-enter your new password"
                        className={`w-full pl-11 pr-12 py-3.5 bg-slate-50 dark:bg-slate-900 border rounded-xl text-sm focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none transition-all ${
                          resetForm.formState.errors.confirmPassword
                            ? 'border-red-300 dark:border-red-700'
                            : 'border-slate-200 dark:border-slate-800'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm(!showConfirm)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {resetForm.formState.errors.confirmPassword && (
                      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> {resetForm.formState.errors.confirmPassword.message}
                      </motion.p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 bg-gradient-primary text-white rounded-xl font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    {loading ? (
                      <><Loader2 className="w-5 h-5 animate-spin" /> Resetting...</>
                    ) : (
                      <>Reset Password <ArrowRight className="w-4 h-4" /></>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => { setStep(1); setError(''); setOtpValues(['', '', '', '', '', '']); resetForm.reset(); }}
                    className="w-full py-3 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 flex items-center justify-center gap-1 transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back to email
                  </button>
                </form>
              </motion.div>
            )}

            {/* ══════════════════════ STEP 3: Success ══════════════════════ */}
            {step === 3 && (
              <motion.div
                key="step-success"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
                className="text-center"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 200, delay: 0.2 }}
                  className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center mx-auto mb-6"
                >
                  <CheckCircle className="w-10 h-10 text-emerald-500" />
                </motion.div>

                <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-3">
                  Password Reset!
                </h2>
                <p className="text-slate-500 dark:text-slate-400 mb-8 max-w-sm mx-auto">
                  Your password has been successfully reset. You can now sign in with your new password.
                </p>

                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-8 py-3.5 bg-gradient-primary text-white rounded-xl font-semibold hover:opacity-90 transition-opacity"
                >
                  Sign In Now <ArrowRight className="w-4 h-4" />
                </Link>

                <p className="text-xs text-slate-400 mt-6">
                  You will be redirected after{' '}
                  <CountdownRedirect navigate={navigate} />
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

// Auto-redirect countdown component
const CountdownRedirect = ({ navigate }) => {
  const [seconds, setSeconds] = useState(10);

  useEffect(() => {
    if (seconds <= 0) {
      navigate('/login');
      return;
    }
    const t = setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => clearTimeout(t);
  }, [seconds, navigate]);

  return <span className="font-semibold text-red-500">{seconds}s</span>;
};

export default ForgotPassword;
