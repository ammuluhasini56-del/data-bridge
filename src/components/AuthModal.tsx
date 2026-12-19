import React, { useEffect, useState } from 'react';
import { X, ShieldCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { INDIAN_STATES, OPERATORS } from '../lib/constants';
import type { LanguageCode, OperatorName } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'login' | 'register';
}

export function AuthModal({ isOpen, onClose, initialTab = 'login' }: AuthModalProps) {
  const { firebaseUser, signInWithGoogle, signInWithEmail, registerWithEmail, resetPassword } = useAuth();
  const { t, language } = useLanguage();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [emailDisabledError, setEmailDisabledError] = useState(false);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState(false);
  const [popupIssue, setPopupIssue] = useState(false);

  const currentHostname = typeof window !== 'undefined' ? window.location.hostname : '';
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const isEmbedded = typeof window !== 'undefined' && window.self !== window.top;

  useEffect(() => {
    if (isOpen && firebaseUser) {
      onClose();
    }
  }, [isOpen, firebaseUser, onClose]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [stateName, setStateName] = useState('Telangana');
  const [district, setDistrict] = useState('');
  const [cityOrVillage, setCityOrVillage] = useState('');
  const [prefLang, setPrefLang] = useState<LanguageCode>(language);
  const [operator, setOperator] = useState<OperatorName>('Jio');

  if (!isOpen) return null;

  const formatAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    setEmailDisabledError(false);
    setUnauthorizedDomain(false);
    setPopupIssue(false);

    if (code === 'auth/unauthorized-domain') {
      setUnauthorizedDomain(true);
      return `This domain (${currentHostname}) is not authorized in Firebase Authentication for project "algebraic-rain-r3x0l". (${code})`;
    }
    if (code === 'auth/operation-not-allowed') {
      setEmailDisabledError(true);
      return `This sign-in provider is not yet enabled in Firebase Console for project "algebraic-rain-r3x0l". (${code})`;
    }
    if (code === 'auth/popup-blocked') {
      setPopupIssue(true);
      return `Your browser blocked the Google sign-in popup window. Allow popups for this site or open DataBridge in a new tab. (${code})`;
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      setPopupIssue(true);
      return `The Google sign-in popup was closed or blocked before completing. Open DataBridge in a new tab below to sign in smoothly. (${code})`;
    }
    if (code === 'auth/network-request-failed') {
      return `Network request failed while contacting Google/Firebase Auth. Check your connection and try again. (${code})`;
    }
    if (code === 'auth/internal-error') {
      setPopupIssue(true);
      return `Firebase Auth returned an internal error. Try refreshing or opening the app in a new browser tab. (${code})`;
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Invalid email or password. Please check your credentials and try again.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists. Please sign in instead.';
    }
    if (code === 'auth/weak-password') {
      return 'Password must be at least 6 characters long.';
    }
    const baseMsg = err instanceof Error ? err.message : 'Authentication failed. Please try again.';
    return code && !baseMsg.includes(code) ? `${baseMsg} (${code})` : baseMsg;
  };

  const handleGoogle = async () => {
    setError('');
    setEmailDisabledError(false);
    setUnauthorizedDomain(false);
    setPopupIssue(false);
    setBusy(true);
    try {
      await signInWithGoogle();
      showToast('Signed in successfully with Google.', 'success');
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setEmailDisabledError(false);
    setUnauthorizedDomain(false);
    setPopupIssue(false);
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setBusy(true);
    try {
      await signInWithEmail(email, password);
      showToast('Welcome back to DataBridge.', 'success');
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setEmailDisabledError(false);
    setUnauthorizedDomain(false);
    setPopupIssue(false);
    const digits = mobileNumber.replace(/\D/g, '');
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (digits.length !== 10) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (district.trim().length < 2) {
      setError('Please enter your district.');
      return;
    }

    setBusy(true);
    try {
      await registerWithEmail({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        mobileNumber: digits,
        state: stateName,
        district: district.trim(),
        cityOrVillage: cityOrVillage.trim(),
        language: prefLang,
        operator,
      });
      showToast('Account created. Check your email to verify your address.', 'success');
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setError('');
    setEmailDisabledError(false);
    setUnauthorizedDomain(false);
    setPopupIssue(false);
    if (!email.includes('@')) {
      setError('Enter your email address above first to receive a password reset link.');
      return;
    }
    setBusy(true);
    try {
      await resetPassword(email);
      showToast('Password reset email sent.', 'success');
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-lg">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          aria-label={t.common.close}
        >
          <X className="h-5 w-5" />
        </button>

        <h2 id="auth-modal-title" className="text-2xl font-semibold text-slate-900">
          {t.auth.welcome}
        </h2>
        <p className="mt-1 text-sm text-slate-600">{t.auth.subtitle}</p>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={busy}
          className="mt-5 flex w-full items-center justify-center gap-3 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors disabled:opacity-60"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white">
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
          </span>
          <span>{busy ? t.common.loading : t.auth.googleButton}</span>
        </button>

        {isEmbedded && currentUrl && (
          <p className="mt-2.5 text-center text-[11px] text-slate-500">
            Popup blocked in preview?{' '}
            <a
              href={currentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-blue-700 underline underline-offset-2 hover:text-blue-900"
            >
              Open DataBridge in a new tab
            </a>
          </p>
        )}

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          <span>or</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError('');
              setEmailDisabledError(false);
              setUnauthorizedDomain(false);
              setPopupIssue(false);
            }}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
              tab === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.auth.loginTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError('');
              setEmailDisabledError(false);
              setUnauthorizedDomain(false);
              setPopupIssue(false);
            }}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
              tab === 'register' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.auth.registerTab}
          </button>
        </div>

        {error && (
          <div className="mt-4 space-y-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-900">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
              <span className="leading-relaxed">{error}</span>
            </div>
            {popupIssue && currentUrl && (
              <div className="border-t border-rose-200 pt-2 pl-6 flex flex-wrap items-center gap-2">
                <a
                  href={currentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                >
                  Open App in New Tab
                </a>
                <button
                  type="button"
                  onClick={() => void handleGoogle()}
                  disabled={busy}
                  className="rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100"
                >
                  Retry Google Sign-In
                </button>
              </div>
            )}
            {unauthorizedDomain && (
              <div className="border-t border-rose-200 pt-2 pl-6 space-y-1.5 text-rose-800">
                <p className="font-medium">To authorize this domain:</p>
                <ol className="list-decimal list-inside space-y-0.5">
                  <li>Open Firebase Console → project <code className="font-mono font-semibold">algebraic-rain-r3x0l</code></li>
                  <li>Go to Build → Authentication → Settings → Authorized domains</li>
                  <li>Click Add domain, paste <code className="font-mono font-semibold break-all">{currentHostname}</code>, and Save</li>
                </ol>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href="https://console.firebase.google.com/project/algebraic-rain-r3x0l/authentication/settings"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                  >
                    Open Firebase Console
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(currentHostname).then(
                        () => showToast('Domain copied to clipboard.', 'success'),
                        () => showToast(currentHostname, 'info')
                      );
                    }}
                    className="rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100"
                  >
                    Copy Domain
                  </button>
                </div>
              </div>
            )}
            {emailDisabledError && (
              <div className="border-t border-rose-200 pt-2 pl-6 space-y-1.5 text-rose-800">
                <p className="font-medium">To enable Email/Password:</p>
                <ol className="list-decimal list-inside space-y-0.5">
                  <li>Open Firebase Console and select project <code className="font-mono font-semibold">algebraic-rain-r3x0l</code></li>
                  <li>Go to Build → Authentication → Sign-in method</li>
                  <li>Select Email/Password, toggle Enable, and click Save</li>
                </ol>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleGoogle()}
                    disabled={busy}
                    className="rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                  >
                    {t.auth.googleButton}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText('algebraic-rain-r3x0l').then(
                        () => showToast('Project ID copied.', 'success'),
                        () => showToast('Project ID: algebraic-rain-r3x0l', 'info')
                      );
                    }}
                    className="rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100"
                  >
                    Copy Project ID
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'login' ? (
          <form onSubmit={handleLogin} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.email}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                placeholder="you@example.com"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-700">{t.auth.password}</label>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  {t.auth.resetPassword}
                </button>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors disabled:opacity-60"
            >
              {busy ? t.common.loading : t.auth.submitLogin}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="mt-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.fullName}</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.mobileNumber}</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ''))}
                  placeholder="9876543210"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.email}</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.password}</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.state}</label>
                <select
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.district}</label>
                <input
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.cityOrVillage}</label>
                <input
                  type="text"
                  value={cityOrVillage}
                  onChange={(e) => setCityOrVillage(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.operator}</label>
                <select
                  value={operator}
                  onChange={(e) => setOperator(e.target.value as OperatorName)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {OPERATORS.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.language}</label>
                <select
                  value={prefLang}
                  onChange={(e) => setPrefLang(e.target.value as LanguageCode)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  <option value="en">English</option>
                  <option value="te">తెలుగు</option>
                  <option value="hi">हिन्दी</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 transition-colors disabled:opacity-60"
            >
              {busy ? t.common.loading : t.auth.submitRegister}
            </button>
          </form>
        )}

        <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-500 leading-relaxed">
          <p>{t.auth.providerNote}</p>
          <p className="flex items-start gap-1.5 text-slate-600">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
            <span>{t.auth.securityNote}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
