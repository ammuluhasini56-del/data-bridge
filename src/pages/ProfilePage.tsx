import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { ShieldCheck, MailCheck, LogOut, AlertCircle } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { StatusText } from '../components/StatusText';
import { AuthModal } from '../components/AuthModal';
import {
  INDIAN_STATES,
  OPERATORS,
  formatDataAmount,
  formatTimestamp,
} from '../lib/constants';
import type { AccountMode, LanguageCode, OperatorName } from '../types';

export function ProfilePage() {
  const {
    firebaseUser,
    profile,
    wallet,
    isAdmin,
    resendVerificationEmail,
    signOut,
    refreshProfile,
  } = useAuth();
  const { t, setLanguage } = useLanguage();
  const { showToast } = useToast();

  const [authOpen, setAuthOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [requestingVerify, setRequestingVerify] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [stateName, setStateName] = useState('Telangana');
  const [district, setDistrict] = useState('');
  const [cityOrVillage, setCityOrVillage] = useState('');
  const [prefLang, setPrefLang] = useState<LanguageCode>('en');
  const [operator, setOperator] = useState<OperatorName>('Jio');
  const [accountMode, setAccountMode] = useState<AccountMode>('both');
  const [privacyShowLocation, setPrivacyShowLocation] = useState(true);
  const [notifMatches, setNotifMatches] = useState(true);
  const [notifTransfers, setNotifTransfers] = useState(true);
  const [notifRewards, setNotifRewards] = useState(true);
  const [notifRedemptions, setNotifRedemptions] = useState(true);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.fullName || '');
    setMobileNumber(profile.mobileNumber || '');
    setStateName(profile.state || 'Telangana');
    setDistrict(profile.district || '');
    setCityOrVillage(profile.cityOrVillage || '');
    setPrefLang(profile.language || 'en');
    setOperator(profile.operator || 'Jio');
    setAccountMode(profile.accountMode || 'both');
    setPrivacyShowLocation(profile.privacyShowLocation ?? true);
    setNotifMatches(profile.notificationPrefs?.matches ?? true);
    setNotifTransfers(profile.notificationPrefs?.transfers ?? true);
    setNotifRewards(profile.notificationPrefs?.rewards ?? true);
    setNotifRedemptions(profile.notificationPrefs?.redemptions ?? true);
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setErrorMsg('');

    const digits = mobileNumber.replace(/\D/g, '');
    if (fullName.trim().length < 2) {
      setErrorMsg('Full name must be at least 2 characters.');
      return;
    }
    if (digits && digits.length !== 10) {
      setErrorMsg('Mobile number must be exactly 10 digits.');
      return;
    }

    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        fullName: fullName.trim().slice(0, 100),
        mobileNumber: digits,
        state: stateName,
        district: district.trim().slice(0, 80),
        cityOrVillage: cityOrVillage.trim().slice(0, 100),
        language: prefLang,
        operator,
        accountMode,
        privacyShowLocation,
        notificationPrefs: {
          matches: notifMatches,
          transfers: notifTransfers,
          rewards: notifRewards,
          redemptions: notifRedemptions,
        },
        updatedAt: serverTimestamp(),
      });
      setLanguage(prefLang);
      await refreshProfile();
      showToast('Profile saved successfully.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    } finally {
      setSaving(false);
    }
  };

  const handleRequestVerification = async () => {
    if (!firebaseUser) return;
    setErrorMsg('');
    const digits = mobileNumber.replace(/\D/g, '');
    if (digits.length !== 10) {
      setErrorMsg('Please enter your 10-digit Indian mobile number before requesting verification.');
      return;
    }
    if (district.trim().length < 2) {
      setErrorMsg('Please enter your district before requesting verification.');
      return;
    }

    setRequestingVerify(true);
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        fullName: fullName.trim().slice(0, 100),
        mobileNumber: digits,
        state: stateName,
        district: district.trim().slice(0, 80),
        cityOrVillage: cityOrVillage.trim().slice(0, 100),
        language: prefLang,
        operator,
        accountMode,
        verificationStatus: 'Verification Pending',
        updatedAt: serverTimestamp(),
      });
      await refreshProfile();
      showToast('Verification request submitted for admin review.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    } finally {
      setRequestingVerify(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {t.profile.title}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">{t.profile.subtitle}</p>
        </div>
        {firebaseUser && (
          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            {t.nav.signOut}
          </button>
        )}
      </div>

      {!firebaseUser ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="text-lg font-semibold text-slate-900">Sign in to manage your profile</h2>
          <p className="mt-2 text-sm text-slate-600">
            One account supports both Donor and Seeker roles with privacy-protected verification.
          </p>
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="mt-5 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            {t.nav.signIn}
          </button>
        </div>
      ) : (
        <>
          {/* Activity Summary */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-5 rounded-xl border border-slate-200 bg-white px-6 py-5">
            <div>
              <div className="text-xs text-slate-500">Data donated</div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-blue-800">
                {formatDataAmount(profile?.totalDataDonatedMb || 0)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Data received</div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-700">
                {formatDataAmount(profile?.totalDataReceivedMb || 0)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Successful</div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900">
                {profile?.successfulTransactions || 0}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Current points</div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-emerald-700">
                {wallet?.balancePoints ?? 0}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Total earned</div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900">
                {wallet?.totalEarnedPoints ?? 0}
              </div>
            </div>
          </div>

          {/* Account verification card */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="font-medium text-slate-900">{t.profile.verificationStatus}:</span>
                <StatusText status={profile?.verificationStatus || 'Not Verified'} />
                {isAdmin && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <ShieldCheck className="h-3.5 w-3.5" /> Administrator
                    </span>
                  </>
                )}
              </div>
              <div className="text-xs text-slate-600 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <MailCheck className="h-3.5 w-3.5 text-emerald-700" />
                  Email: {firebaseUser.emailVerified ? 'Verified' : 'Unverified'} ({firebaseUser.email})
                </span>
                <span>·</span>
                <span>Member since: {formatTimestamp(profile?.createdAt)}</span>
              </div>
              {profile?.adminNote && (
                <p className="text-xs text-amber-800 pt-1">Note: {profile.adminNote}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!firebaseUser.emailVerified && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await resendVerificationEmail();
                      showToast('Verification email sent.', 'success');
                    } catch {
                      showToast('Could not send verification email right now.', 'error');
                    }
                  }}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Resend Email Verification
                </button>
              )}
              {(profile?.verificationStatus === 'Not Verified' ||
                profile?.verificationStatus === 'Verification Rejected') && (
                <button
                  type="button"
                  disabled={requestingVerify}
                  onClick={() => void handleRequestVerification()}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {requestingVerify ? t.common.loading : t.profile.submitVerification}
                </button>
              )}
            </div>
          </div>

          {/* Profile Form */}
          <form
            onSubmit={handleSave}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-6"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">
                {t.profile.accountMode}
              </label>
              <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                {(['donor', 'seeker', 'both'] as AccountMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setAccountMode(mode)}
                    className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      accountMode === mode
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {mode === 'donor'
                      ? t.profile.donorMode
                      : mode === 'seeker'
                        ? t.profile.seekerMode
                        : t.profile.bothMode}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.fullName}</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.mobileNumber}</label>
                <input
                  type="tel"
                  maxLength={10}
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ''))}
                  placeholder="9876543210"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.state}</label>
                <select
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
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
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.cityOrVillage}</label>
                <input
                  type="text"
                  value={cityOrVillage}
                  onChange={(e) => setCityOrVillage(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.operator}</label>
                  <select
                    value={operator}
                    onChange={(e) => setOperator(e.target.value as OperatorName)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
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
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="en">English</option>
                    <option value="te">తెలుగు</option>
                    <option value="hi">हिन्दी</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-900">Notification preferences</h3>
                {[
                  { label: 'Match alerts', checked: notifMatches, set: setNotifMatches },
                  { label: 'Transfer updates', checked: notifTransfers, set: setNotifTransfers },
                  { label: 'Reward credits', checked: notifRewards, set: setNotifRewards },
                  { label: 'Recharge redemptions', checked: notifRedemptions, set: setNotifRedemptions },
                ].map((item) => (
                  <label key={item.label} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => item.set(e.target.checked)}
                      className="rounded border-slate-300 text-blue-700"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-900">Privacy & security</h3>
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={privacyShowLocation}
                    onChange={(e) => setPrivacyShowLocation(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-blue-700"
                  />
                  <span>Allow state and district matching (your mobile number, email, and street address are never shared).</span>
                </label>
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              {profile?.verificationStatus === 'Account Restricted' ? (
                <p className="text-xs text-rose-800">
                  Profile editing is disabled while your account is restricted. Contact support via Feedback to appeal.
                </p>
              ) : (
                <span />
              )}
              <button
                type="submit"
                disabled={saving || profile?.verificationStatus === 'Account Restricted'}
                className="rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors disabled:opacity-60"
              >
                {saving ? t.common.loading : t.profile.saveBtn}
              </button>
            </div>
          </form>
        </>
      )}

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
