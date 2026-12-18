import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AlertCircle, Check, X, Ban, Info } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { VerificationNotice } from '../components/VerificationNotice';
import { StatusText } from '../components/StatusText';
import { AuthModal } from '../components/AuthModal';
import {
  DATA_PRESETS_MB,
  INDIAN_STATES,
  OPERATORS,
  formatDataAmount,
  formatTimestamp,
  generateDocId,
  maskDisplayName,
} from '../lib/constants';
import { evaluateMatch, getOperatorCapability } from '../lib/matching';
import { createNotification } from '../lib/notifications';
import type {
  DataRequestRecord,
  DonationRecord,
  MatchRecord,
  OperatorName,
  PlanType,
} from '../types';

export function DonorPage() {
  const { firebaseUser, profile, wallet, operators, isVerified } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [authOpen, setAuthOpen] = useState(false);
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [openRequests, setOpenRequests] = useState<DataRequestRecord[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Donor form state
  const [stateName, setStateName] = useState(profile?.state || 'Telangana');
  const [district, setDistrict] = useState(profile?.district || '');
  const [cityOrVillage, setCityOrVillage] = useState(profile?.cityOrVillage || '');
  const [operator, setOperator] = useState<OperatorName>(profile?.operator || 'Jio');
  const [planType, setPlanType] = useState<PlanType>('prepaid');
  const [selectedPresetMb, setSelectedPresetMb] = useState<number>(500);
  const [customMb, setCustomMb] = useState<string>('');
  const [useCustom, setUseCustom] = useState(false);
  const [eligibleLimitMb, setEligibleLimitMb] = useState<string>('1024');
  const [validity, setValidity] = useState('Today / Current billing cycle');
  const [availability, setAvailability] = useState('Available within 24 hours');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (profile) {
      if (profile.state) setStateName(profile.state);
      if (profile.district) setDistrict(profile.district);
      if (profile.cityOrVillage) setCityOrVillage(profile.cityOrVillage);
      if (profile.operator) setOperator(profile.operator);
    }
  }, [profile]);

  const loadData = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [donSnap, reqSnap, matchSnap] = await Promise.all([
        getDocs(query(collection(db, 'donations'), where('donorId', '==', firebaseUser.uid), limit(50))),
        getDocs(query(collection(db, 'requests'), where('status', 'in', ['Submitted', 'Matching']), limit(50))),
        getDocs(query(collection(db, 'matches'), where('donorId', '==', firebaseUser.uid), limit(50))),
      ]);
      setDonations(
        donSnap.docs
          .map((d) => d.data() as DonationRecord)
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
      );
      setOpenRequests(reqSnap.docs.map((d) => d.data() as DataRequestRecord));
      setMatches(
        matchSnap.docs
          .map((d) => d.data() as MatchRecord)
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
      );
    } catch (err) {
      console.error('Error loading donor workspace:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [firebaseUser?.uid]);

  const opCap = useMemo(() => getOperatorCapability(operator, operators), [operator, operators]);

  const stats = useMemo(() => {
    const offeredMb = donations.reduce((sum, d) => sum + (d.status !== 'Cancelled' ? d.amountMb : 0), 0);
    const verifiedMb = donations.reduce((sum, d) => sum + (d.status === 'Completed' ? d.amountMb : 0), 0);
    const successful = donations.filter((d) => d.status === 'Completed').length;
    const pending = donations.filter((d) =>
      ['Available', 'Matching', 'Matched', 'Accepted', 'Awaiting Transfer', 'Transfer Verification'].includes(d.status)
    ).length;
    return {
      offeredMb,
      verifiedMb,
      successful,
      pending,
      points: wallet?.totalEarnedPoints ?? 0,
    };
  }, [donations, wallet]);

  const compatibleMatches = useMemo(() => {
    const activeDonations = donations.filter((d) => d.status === 'Available');
    const results: {
      donation: DonationRecord;
      request: DataRequestRecord;
      score: number;
      reasons: string[];
      operatorSupported: boolean;
      matchedAmountMb: number;
    }[] = [];

    for (const don of activeDonations) {
      for (const req of openRequests) {
        const evalRes = evaluateMatch(don, req, operators);
        if (evalRes.compatible) {
          results.push({
            donation: don,
            request: req,
            score: evalRes.score,
            reasons: evalRes.reasons,
            operatorSupported: evalRes.operatorSupported,
            matchedAmountMb: evalRes.matchedAmountMb,
          });
        }
      }
    }
    return results.sort((a, b) => b.score - a.score).slice(0, 12);
  }, [donations, openRequests, operators]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!firebaseUser || !profile) {
      setAuthOpen(true);
      return;
    }
    if (!isVerified) {
      setFormError('Your account must be Verified before publishing an active donation offer.');
      return;
    }

    const amountMb = useCustom ? Math.round(Number(customMb)) : selectedPresetMb;
    const eligibleMb = Math.round(Number(eligibleLimitMb));

    if (!Number.isFinite(amountMb) || amountMb <= 0 || amountMb > 51200) {
      setFormError('Please enter a valid transferable data amount between 1 MB and 50 GB.');
      return;
    }
    if (!Number.isFinite(eligibleMb) || eligibleMb <= 0) {
      setFormError('Please enter your declared eligible transferable limit in MB.');
      return;
    }
    if (amountMb > eligibleMb) {
      setFormError('You cannot offer more data than your declared eligible transferable amount.');
      return;
    }
    if (district.trim().length < 2) {
      setFormError('Please enter your district.');
      return;
    }
    if (!consent) {
      setFormError('Please confirm that you understand the transfer conditions.');
      return;
    }

    setSubmitting(true);
    const id = generateDocId('DON');
    try {
      await setDoc(doc(db, 'donations', id), {
        id,
        donorId: firebaseUser.uid,
        donorName: profile.fullName.slice(0, 100),
        state: stateName,
        district: district.trim(),
        cityOrVillage: cityOrVillage.trim(),
        operator,
        planType,
        amountMb,
        eligibleLimitMb: eligibleMb,
        validity: validity.trim(),
        availability: availability.trim(),
        message: message.trim().slice(0, 400),
        consentAccepted: true,
        isDemo: !opCap.liveTransferSupported,
        status: 'Available',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await createNotification({
        uid: firebaseUser.uid,
        title: 'Donation Offer Published',
        body: `Your ${formatDataAmount(amountMb)} (${operator}) offer (${id}) is now available for matching.`,
        type: 'donation',
        referenceId: id,
      });

      showToast(`Donation ${id} saved successfully.`, 'success');
      setMessage('');
      setConsent(false);
      await loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `donations/${id}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleProposeMatch = async (
    don: DonationRecord,
    req: DataRequestRecord,
    score: number,
    reasons: string[],
    operatorSupported: boolean,
    matchedAmountMb: number
  ) => {
    if (!firebaseUser || !isVerified) return;
    const matchId = generateDocId('MTC');
    try {
      await setDoc(doc(db, 'matches', matchId), {
        id: matchId,
        donationId: don.id,
        requestId: req.id,
        donorId: don.donorId,
        seekerId: req.seekerId,
        donorName: maskDisplayName(don.donorName),
        seekerName: maskDisplayName(req.seekerName),
        operator: don.operator,
        amountMb: matchedAmountMb,
        score,
        reasons: reasons.slice(0, 8),
        donorConsent: 'accepted',
        seekerConsent: 'pending',
        operatorSupported,
        isDemo: !operatorSupported,
        status: operatorSupported ? 'Awaiting Both Consents' : 'Operator Unavailable',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await createNotification({
        uid: req.seekerId,
        title: 'Compatible Donor Match Found',
        body: `A verified donor offered ${formatDataAmount(matchedAmountMb)} (${don.operator}) for your request ${req.id}. Review and give consent.`,
        type: 'match',
        referenceId: matchId,
      });

      showToast('Match proposed! Waiting for seeker consent.', 'success');
      await loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `matches/${matchId}`);
    }
  };

  const handleMatchConsent = async (match: MatchRecord, action: 'accepted' | 'rejected') => {
    try {
      const nextStatus =
        action === 'rejected'
          ? 'Rejected'
          : !match.operatorSupported
            ? 'Operator Unavailable'
            : match.seekerConsent === 'accepted'
              ? 'Approved'
              : 'Awaiting Both Consents';

      await updateDoc(doc(db, 'matches', match.id), {
        donorConsent: action,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });

      await createNotification({
        uid: match.seekerId,
        title: action === 'accepted' ? 'Donor Approved Match' : 'Donor Declined Match',
        body: `Match ${match.id} (${formatDataAmount(match.amountMb)}) was ${action} by the donor.`,
        type: 'match',
        referenceId: match.id,
      });

      showToast(`Match ${action}.`, 'success');
      await loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `matches/${match.id}`);
    }
  };

  const handleCreateDemoSimulation = async (match: MatchRecord) => {
    if (!firebaseUser) return;
    const txId = generateDocId('SIM');
    try {
      await setDoc(doc(db, 'transactions', txId), {
        id: txId,
        matchId: match.id,
        donationId: match.donationId,
        requestId: match.requestId,
        donorId: match.donorId,
        seekerId: match.seekerId,
        donorName: match.donorName || 'Donor',
        seekerName: match.seekerName || 'Seeker',
        operator: match.operator,
        amountMb: match.amountMb,
        rewardPoints: 0,
        status: 'Simulated (Demo Only)',
        isDemo: true,
        transferMethod: 'Demo simulation (no live operator transfer)',
        verificationNote: 'Simulated flow only. No real data transferred and zero reward points awarded.',
        auditTrail: [
          {
            status: 'Simulated (Demo Only)',
            note: 'Created in demo mode because operator live transfer API is unavailable.',
            at: new Date().toISOString(),
          },
        ],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      showToast(`Demo simulation ${txId} logged (0 points awarded).`, 'info');
      await loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `transactions/${txId}`);
    }
  };

  const handleCancelDonation = async (don: DonationRecord) => {
    try {
      await updateDoc(doc(db, 'donations', don.id), {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
      showToast(`Donation ${don.id} cancelled.`, 'success');
      await loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `donations/${don.id}`);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          {t.donor.title}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">{t.donor.subtitle}</p>
      </div>

      {!firebaseUser ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="text-lg font-semibold text-slate-900">Sign in to donate eligible data</h2>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            Create an account and verify your profile to publish donation offers and earn 10 reward points per verified GB transferred.
          </p>
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="mt-5 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors"
          >
            {t.nav.signIn}
          </button>
        </div>
      ) : (
        <>
          <VerificationNotice />

          {/* Donor dashboard summary */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 border-y border-slate-200 bg-white rounded-xl border px-6 py-5">
            <div>
              <div className="text-xs text-slate-500">{t.donor.statsOffered}</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                {formatDataAmount(stats.offeredMb)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{t.donor.statsDonated}</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-emerald-700">
                {formatDataAmount(stats.verifiedMb)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{t.donor.statsSuccessful}</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                {stats.successful}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{t.donor.statsPending}</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-blue-700">
                {stats.pending}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{t.donor.statsPoints}</div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-emerald-700">
                {stats.points}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Donation Form */}
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <h2 className="text-base font-semibold text-slate-900">Create a Donation Offer</h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Donor full name</label>
                <input
                  type="text"
                  readOnly
                  value={profile?.fullName || ''}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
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
                  <label className="block text-xs font-medium text-slate-700 mb-1">Plan type</label>
                  <select
                    value={planType}
                    onChange={(e) => setPlanType(e.target.value as PlanType)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="prepaid">Prepaid</option>
                    <option value="postpaid">Postpaid</option>
                  </select>
                </div>
              </div>

              {!opCap.liveTransferSupported && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <Info className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                  <span>
                    <strong>{operator}: {opCap.supportLabel}.</strong> {opCap.methodNote}
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Available transferable data amount
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DATA_PRESETS_MB.map((p) => (
                    <button
                      key={p.mb}
                      type="button"
                      onClick={() => {
                        setUseCustom(false);
                        setSelectedPresetMb(p.mb);
                      }}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        !useCustom && selectedPresetMb === p.mb
                          ? 'border-blue-700 bg-blue-700 text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setUseCustom(true)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      useCustom
                        ? 'border-blue-700 bg-blue-700 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Other (MB)
                  </button>
                </div>
                {useCustom && (
                  <input
                    type="number"
                    min={1}
                    max={51200}
                    value={customMb}
                    onChange={(e) => setCustomMb(e.target.value)}
                    placeholder="Enter MB (e.g. 750)"
                    className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Declared eligible transferable limit (MB)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={51200}
                  value={eligibleLimitMb}
                  onChange={(e) => setEligibleLimitMb(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Donations cannot exceed this eligible limit.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Data validity</label>
                  <input
                    type="text"
                    value={validity}
                    onChange={(e) => setValidity(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Availability</label>
                  <input
                    type="text"
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Optional message to seeker
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Happy to help with online classes or job applications."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                <span>
                  I confirm this data amount is eligible to share voluntarily and understand that rewards are awarded only after verified operator-supported transfers.
                </span>
              </label>

              {formError && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !isVerified}
                className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 transition-colors disabled:opacity-50"
              >
                {submitting ? t.common.loading : t.donor.submitBtn}
              </button>
            </form>

            {/* Right column: Compatible Requests + Active Matches + My Donations */}
            <div className="lg:col-span-7 space-y-6">
              {/* Proposed & Active Matches */}
              {matches.length > 0 && (
                <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="border-b border-slate-200 px-5 py-4">
                    <h2 className="text-sm font-semibold text-slate-900">Your Matches</h2>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {matches.map((m) => (
                      <div key={m.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-medium text-slate-800">{m.id}</span>
                            <span>·</span>
                            <span>{m.operator}</span>
                            <span>·</span>
                            <span className="font-mono tabular-nums">{formatDataAmount(m.amountMb)}</span>
                            <span>·</span>
                            <StatusText status={m.status} />
                          </div>
                          <div className="text-sm font-medium text-slate-900">
                            Seeker: {m.seekerName || 'Verified Member'}
                          </div>
                          <div className="text-xs text-slate-600">
                            Your consent: {m.donorConsent} · Seeker consent: {m.seekerConsent} · Match score: {m.score}/100
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {m.donorConsent === 'pending' && m.status !== 'Cancelled' && m.status !== 'Rejected' && (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleMatchConsent(m, 'accepted')}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
                              >
                                <Check className="h-3.5 w-3.5" />
                                {t.common.accept}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleMatchConsent(m, 'rejected')}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                              >
                                <X className="h-3.5 w-3.5" />
                                {t.common.reject}
                              </button>
                            </>
                          )}
                          {!m.operatorSupported && m.donorConsent === 'accepted' && (
                            <button
                              type="button"
                              onClick={() => void handleCreateDemoSimulation(m)}
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-100"
                            >
                              Run Demo Simulation (0 pts)
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Compatible Seeker Requests */}
              <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">{t.donor.compatibleRequests}</h2>
                  <span className="text-xs text-slate-500 tabular-nums">{compatibleMatches.length} found</span>
                </div>
                {compatibleMatches.length === 0 ? (
                  <div className="p-6 text-sm text-slate-500">
                    No compatible seeker requests match your available donations right now.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {compatibleMatches.map((item) => (
                      <div key={`${item.donation.id}-${item.request.id}`} className="p-5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-sm font-semibold text-slate-900">
                            {maskDisplayName(item.request.seekerName)} · {item.request.purpose}
                          </div>
                          <div className="text-xs font-mono font-medium text-blue-800 tabular-nums">
                            Score: {item.score}/100
                          </div>
                        </div>
                        <div className="text-xs text-slate-600">
                          {item.request.operator} · {formatDataAmount(item.request.amountMb)} requested · {item.request.district}, {item.request.state} · Urgency: {item.request.urgency}
                        </div>
                        <ul className="text-xs text-slate-500 space-y-0.5 list-disc list-inside">
                          {item.reasons.map((r) => (
                            <li key={r}>{r}</li>
                          ))}
                        </ul>
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              void handleProposeMatch(
                                item.donation,
                                item.request,
                                item.score,
                                item.reasons,
                                item.operatorSupported,
                                item.matchedAmountMb
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                          >
                            Propose Match ({formatDataAmount(item.matchedAmountMb)})
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Donor's Offers Table */}
              <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="border-b border-slate-200 px-5 py-4">
                  <h2 className="text-sm font-semibold text-slate-900">{t.donor.myDonations}</h2>
                </div>
                {loading ? (
                  <div className="p-6 text-sm text-slate-500">{t.common.loading}</div>
                ) : donations.length === 0 ? (
                  <div className="p-6 text-sm text-slate-500">{t.donor.noDonations}</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm min-w-[560px]">
                      <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                        <tr>
                          <th className="py-2.5 px-4 text-left font-medium">ID</th>
                          <th className="py-2.5 px-4 text-left font-medium">{t.common.operator}</th>
                          <th className="py-2.5 px-4 text-right font-medium">{t.common.amount}</th>
                          <th className="py-2.5 px-4 text-left font-medium">{t.common.status}</th>
                          <th className="py-2.5 px-4 text-left font-medium">{t.common.date}</th>
                          <th className="py-2.5 px-4 text-right font-medium">{t.common.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {donations.map((d) => (
                          <tr key={d.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-mono text-xs text-slate-800 whitespace-nowrap">
                              {d.id}
                              {d.isDemo && <span className="ml-1.5 text-[10px] text-blue-700">· Demo</span>}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-700">{d.operator} ({d.planType})</td>
                            <td className="py-3 px-4 text-right font-mono text-xs tabular-nums font-medium text-slate-900">
                              {formatDataAmount(d.amountMb)}
                            </td>
                            <td className="py-3 px-4">
                              <StatusText status={d.status} />
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                              {formatTimestamp(d.createdAt)}
                            </td>
                            <td className="py-3 px-4 text-right">
                              {['Available', 'Matching', 'Matched'].includes(d.status) && (
                                <button
                                  type="button"
                                  onClick={() => void handleCancelDonation(d)}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:underline"
                                >
                                  <Ban className="h-3 w-3" />
                                  {t.common.cancel}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          </div>
        </>
      )}

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
