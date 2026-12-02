import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  KeyRound,
  Laptop,
  Loader2,
  Mail,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OFFICIAL_NEET_SYLLABUS } from '../data/neetSyllabus';
import { isValidEmail, validateSignInInput, validateSignUpInput } from '../utils/validation';

type AuthScreenMode = 'welcome' | 'signup' | 'signin' | 'forgot';

export function WelcomeScreen() {
  const {
    signUpWithEmail,
    signInWithEmail,
    sendPasswordReset,
    signInWithGoogle,
    enterLocalWorkspace,
    enterDemoWorkspace,
    syncError,
    clearSyncError,
  } = useApp();

  const [screen, setScreen] = useState<AuthScreenMode>('welcome');

  // Sign Up state
  const [fullName, setFullName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignUpPwd, setShowSignUpPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);

  // Sign In state
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [showSignInPwd, setShowSignInPwd] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);

  // Forgot Password state
  const [resetEmail, setResetEmail] = useState('');

  // Feedback / loading state
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const switchScreen = (next: AuthScreenMode) => {
    setScreen(next);
    setFormError(null);
    setSuccessMsg(null);
    clearSyncError();
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateSignUpInput({
      fullName,
      email: signUpEmail,
      password: signUpPassword,
      confirmPassword,
    });
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      await signUpWithEmail({
        fullName,
        email: signUpEmail,
        password: signUpPassword,
      });
      setSuccessMsg('Account created! Setting up your student profile...');
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Unable to create account.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateSignInInput({ email: signInEmail, password: signInPassword });
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      await signInWithEmail({
        email: signInEmail,
        password: signInPassword,
        remember: rememberSession,
      });
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(resetEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    setFormError(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      await sendPasswordReset(resetEmail);
      setSuccessMsg(
        `Password reset link sent to ${resetEmail.trim()}. Check your inbox (and spam folder) to set a new password.`
      );
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Could not send reset email.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleAuth = async () => {
    setFormError(null);
    setSuccessMsg(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  const activeError = formError || syncError;

  return (
    <div className="min-h-screen bg-[#F6F8FB] dark:bg-[#0B1526] flex flex-col justify-center px-4 py-8 sm:px-6">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch">
        {/* Left: Academic Identity & Overview */}
        <div className="lg:col-span-6 bg-gradient-to-br from-[#23395B] via-[#23395B] to-[#345482] text-white rounded-2xl p-7 sm:p-9 flex flex-col justify-between shadow-sm">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#548B70]/25 border border-[#8FC7AB]/40 flex items-center justify-center shrink-0">
                <Compass className="w-6 h-6 text-[#A8DEC2]" />
              </div>
              <div>
                <span className="font-display text-xl font-bold tracking-tight block">
                  NEET Compass
                </span>
                <span className="text-xs text-[#C6D6EC]">Academic Preparation Workspace</span>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight text-balance">
                Structured NEET-UG preparation from first chapter to final revision.
              </h1>
              <p className="text-[#D4E0F0] text-sm sm:text-base leading-relaxed">
                Organize Class 11 & 12 Physics, Chemistry, Botany, and Zoology around the official NEET-UG syllabus, log focused study sessions, automate spaced revisions, and turn test mistakes into score gains.
              </p>
            </div>
          </div>

          <div className="pt-8 mt-8 border-t border-white/15 grid grid-cols-3 gap-4 text-xs">
            <div className="p-3 rounded-xl bg-white/8">
              <p className="font-mono text-lg font-semibold tabular-nums text-[#A8DEC2]">
                {OFFICIAL_NEET_SYLLABUS.length}
              </p>
              <p className="text-[#D4E0F0] mt-0.5">NEET Chapters</p>
            </div>
            <div className="p-3 rounded-xl bg-white/8">
              <p className="font-mono text-lg font-semibold tabular-nums text-[#A8DEC2]">4-Stage</p>
              <p className="text-[#D4E0F0] mt-0.5">Theory to Mock</p>
            </div>
            <div className="p-3 rounded-xl bg-white/8">
              <p className="font-mono text-lg font-semibold tabular-nums text-[#A8DEC2]">Cloud</p>
              <p className="text-[#D4E0F0] mt-0.5">Private Sync</p>
            </div>
          </div>
        </div>

        {/* Right: Welcome / Sign Up / Sign In / Forgot Password */}
        <div className="lg:col-span-6 bg-white dark:bg-[#132033] border border-[#DCE5F0] dark:border-[#243752] rounded-2xl p-6 sm:p-8 flex flex-col justify-center shadow-sm">
          {screen === 'welcome' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#23395B] dark:text-white">
                  Welcome to NEET Compass
                </h2>
                <p className="text-sm text-[#788397] dark:text-[#93A4BC] mt-1">
                  Create a private student account or sign in to sync your study goals, syllabus progress, and profile across devices.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => switchScreen('signup')}
                  className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#23395B] hover:bg-[#1C2F4C] dark:bg-[#548B70] dark:hover:bg-[#46775F] text-white font-semibold text-sm transition-colors min-h-[44px]"
                >
                  <UserPlus className="w-4 h-4" />
                  Sign Up
                </button>
                <button
                  type="button"
                  onClick={() => switchScreen('signin')}
                  className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#EEF4FA] hover:bg-[#E1ECF7] dark:bg-[#1C2D47] dark:hover:bg-[#23395B] text-[#23395B] dark:text-white border border-[#CFE0F2] dark:border-[#2E466B] font-semibold text-sm transition-colors min-h-[44px]"
                >
                  <KeyRound className="w-4 h-4" />
                  Sign In
                </button>
              </div>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[#E4ECF4] dark:border-[#243752]" />
                <span className="shrink mx-3 text-xs text-[#788397] dark:text-[#93A4BC]">
                  or continue without account
                </span>
                <div className="flex-grow border-t border-[#E4ECF4] dark:border-[#243752]" />
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={enterLocalWorkspace}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#FAF7F0] dark:bg-[#17253B] hover:bg-[#F3EEE2] dark:hover:bg-[#1E2F4A] border border-[#EAE2D0] dark:border-[#293E5C] text-[#253247] dark:text-[#EBF1F8] text-sm transition-colors"
                >
                  <span className="flex items-center gap-3 text-left">
                    <Laptop className="w-4 h-4 text-[#5276A7] dark:text-[#8FB3DF] shrink-0" />
                    <span>
                      <span className="block font-semibold">Start Clean Local Workspace</span>
                      <span className="block text-xs text-[#788397] dark:text-[#93A4BC]">
                        Offline syllabus saved on this device
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0 text-[#788397]" />
                </button>

                <button
                  type="button"
                  onClick={enterDemoWorkspace}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#E7F3EC]/70 dark:bg-[#152B22] hover:bg-[#DAF0E3] dark:hover:bg-[#1B372B] border border-[#CBE5D6] dark:border-[#274F3D] text-[#253247] dark:text-[#EBF1F8] text-sm transition-colors"
                >
                  <span className="flex items-center gap-3 text-left">
                    <Sparkles className="w-4 h-4 text-[#548B70] dark:text-[#7CC09D] shrink-0" />
                    <span>
                      <span className="block font-semibold">Explore Demo Account</span>
                      <span className="block text-xs text-[#548B70] dark:text-[#8FC7AB]">
                        Preview sample 45-day NEET progress
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0 text-[#548B70]" />
                </button>
              </div>

              <div className="pt-2 flex items-center gap-2 text-xs text-[#788397] dark:text-[#93A4BC]">
                <ShieldCheck className="w-4 h-4 text-[#548B70] shrink-0" />
                <span>Private per-student storage. Your data is isolated from every other student.</span>
              </div>
            </div>
          )}

          {screen === 'signup' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => switchScreen('welcome')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5276A7] dark:text-[#8FB3DF] hover:underline"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => switchScreen('signin')}
                  className="text-xs font-medium text-[#5276A7] dark:text-[#8FB3DF] hover:underline"
                >
                  Already have an account? Sign In
                </button>
              </div>

              <div>
                <h2 className="font-display text-xl font-bold text-[#23395B] dark:text-white">
                  Create Student Account
                </h2>
                <p className="text-xs text-[#788397] dark:text-[#93A4BC] mt-0.5">
                  Register to save your NEET syllabus and set up your student profile
                </p>
              </div>

              {activeError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300"
                >
                  {activeError}
                </div>
              )}

              {successMsg && (
                <div
                  role="status"
                  className="p-3 rounded-xl bg-[#E7F3EC] dark:bg-[#152B22] border border-[#C6E2D2] dark:border-[#274F3D] text-xs text-[#2E5C47] dark:text-[#9ED6B8] flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <form onSubmit={handleSignUpSubmit} noValidate className="space-y-3">
                <div>
                  <label htmlFor="signup-fullname" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                    Full Name
                  </label>
                  <input
                    id="signup-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ananya Verma"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm text-[#253247] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5276A7]"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="signup-email" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                    Email Address
                  </label>
                  <input
                    id="signup-email"
                    type="email"
                    value={signUpEmail}
                    onChange={(e) => setSignUpEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm text-[#253247] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5276A7]"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="signup-password" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="signup-password"
                      type={showSignUpPwd ? 'text' : 'password'}
                      value={signUpPassword}
                      onChange={(e) => setSignUpPassword(e.target.value)}
                      placeholder="Min 6 chars with letters & numbers"
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm text-[#253247] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5276A7]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignUpPwd((v) => !v)}
                      aria-label={showSignUpPwd ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#788397] hover:text-[#23395B] dark:hover:text-white"
                    >
                      {showSignUpPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="signup-confirm" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="signup-confirm"
                      type={showConfirmPwd ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm text-[#253247] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5276A7]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPwd((v) => !v)}
                      aria-label={showConfirmPwd ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#788397] hover:text-[#23395B] dark:hover:text-white"
                    >
                      {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#23395B] hover:bg-[#1C2F4C] dark:bg-[#548B70] dark:hover:bg-[#46775F] disabled:opacity-60 text-white text-sm font-semibold transition-colors min-h-[44px]"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                  {busy ? 'Creating Account...' : 'Create Account'}
                </button>
              </form>

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-[#E4ECF4] dark:border-[#243752]" />
                <span className="shrink mx-3 text-xs text-[#788397]">or</span>
                <div className="flex-grow border-t border-[#E4ECF4] dark:border-[#243752]" />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleAuth}
                className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] hover:bg-[#EEF4FA] dark:hover:bg-[#1C2D47] text-sm font-medium text-[#253247] dark:text-white transition-colors min-h-[44px]"
              >
                <span className="w-4 h-4 rounded-full bg-[#23395B] dark:bg-[#8FB3DF] text-white dark:text-[#0B1526] text-[10px] font-bold flex items-center justify-center">
                  G
                </span>
                Continue with Google
              </button>
            </div>
          )}

          {screen === 'signin' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => switchScreen('welcome')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5276A7] dark:text-[#8FB3DF] hover:underline"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => switchScreen('signup')}
                  className="text-xs font-medium text-[#5276A7] dark:text-[#8FB3DF] hover:underline"
                >
                  New student? Sign Up
                </button>
              </div>

              <div>
                <h2 className="font-display text-xl font-bold text-[#23395B] dark:text-white">
                  Sign In to NEET Compass
                </h2>
                <p className="text-xs text-[#788397] dark:text-[#93A4BC] mt-0.5">
                  Access your cloud-synced study dashboard and revision schedule
                </p>
              </div>

              {activeError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300"
                >
                  {activeError}
                </div>
              )}

              <form onSubmit={handleSignInSubmit} noValidate className="space-y-3">
                <div>
                  <label htmlFor="signin-email" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                    Email Address
                  </label>
                  <input
                    id="signin-email"
                    type="email"
                    value={signInEmail}
                    onChange={(e) => setSignInEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm text-[#253247] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5276A7]"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="signin-password" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="signin-password"
                      type={showSignInPwd ? 'text' : 'password'}
                      value={signInPassword}
                      onChange={(e) => setSignInPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm text-[#253247] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5276A7]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignInPwd((v) => !v)}
                      aria-label={showSignInPwd ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#788397] hover:text-[#23395B] dark:hover:text-white"
                    >
                      {showSignInPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-0.5">
                  <label className="inline-flex items-center gap-2 text-[#253247] dark:text-[#C8D4E6] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberSession}
                      onChange={(e) => setRememberSession(e.target.checked)}
                      className="w-4 h-4 rounded text-[#548B70]"
                    />
                    Remember session
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(signInEmail);
                      switchScreen('forgot');
                    }}
                    className="font-medium text-[#5276A7] dark:text-[#8FB3DF] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#23395B] hover:bg-[#1C2F4C] dark:bg-[#548B70] dark:hover:bg-[#46775F] disabled:opacity-60 text-white text-sm font-semibold transition-colors min-h-[44px]"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                  {busy ? 'Signing In...' : 'Sign In'}
                </button>
              </form>

              <div className="relative flex items-center py-0.5">
                <div className="flex-grow border-t border-[#E4ECF4] dark:border-[#243752]" />
                <span className="shrink mx-3 text-xs text-[#788397]">or</span>
                <div className="flex-grow border-t border-[#E4ECF4] dark:border-[#243752]" />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleAuth}
                className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] hover:bg-[#EEF4FA] dark:hover:bg-[#1C2D47] text-sm font-medium text-[#253247] dark:text-white transition-colors min-h-[44px]"
              >
                <span className="w-4 h-4 rounded-full bg-[#23395B] dark:bg-[#8FB3DF] text-white dark:text-[#0B1526] text-[10px] font-bold flex items-center justify-center">
                  G
                </span>
                Sign in with Google
              </button>
            </div>
          )}

          {screen === 'forgot' && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => switchScreen('signin')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5276A7] dark:text-[#8FB3DF] hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Sign In
              </button>

              <div>
                <h2 className="font-display text-xl font-bold text-[#23395B] dark:text-white">
                  Reset Your Password
                </h2>
                <p className="text-xs text-[#788397] dark:text-[#93A4BC] mt-0.5">
                  Enter the email address linked to your NEET Compass account and we&apos;ll send a password reset link.
                </p>
              </div>

              {activeError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300"
                >
                  {activeError}
                </div>
              )}

              {successMsg && (
                <div
                  role="status"
                  className="p-3 rounded-xl bg-[#E7F3EC] dark:bg-[#152B22] border border-[#C6E2D2] dark:border-[#274F3D] text-xs text-[#2E5C47] dark:text-[#9ED6B8] flex items-start gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </div>
              )}

              <form onSubmit={handleForgotSubmit} noValidate className="space-y-3">
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                    Email Address
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="student@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm text-[#253247] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5276A7]"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#23395B] hover:bg-[#1C2F4C] dark:bg-[#548B70] dark:hover:bg-[#46775F] disabled:opacity-60 text-white text-sm font-semibold transition-colors min-h-[44px]"
                >
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                  {busy ? 'Sending Link...' : 'Send Reset Link'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
