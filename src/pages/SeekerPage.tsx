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
  REQUEST_PURPOSES,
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
  RequestUrgency,
} from '../types';

export function SeekerPage() {
  const { firebaseUser, profile, operators, isVerified } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [authOpen, setAuthOpen] = useState(false);
  const [requests, setRequests] = useState<DataRequestRecord[]>([]);
  const [availableDonations, setAvailableDonations] = useState<DonationRecord[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Seeker form state
  const [stateName, setStateName] = useState(profile?.state || 'Telangana');
  const [district, setDistrict] = useState(profile?.district || '');
  const [cityOrVillage, setCityOrVillage] = useState(profile?.cityOrVillage || '');
  const [operator, setOperator] = useState<OperatorName>(profile?.operator || 'Jio');
  const [selectedPresetMb, setSelectedPresetMb] = useState<number>(500);
  const [customMb, setCustomMb] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [purpose, setPurpose] = useState(REQUEST_PURPOSES[0]);
  const [description, setDescription] = useState('');
  const [urgency, setUrgency] = useState<RequestUrgency>('standard');
  const [requiredDate, setRequiredDate] = useState('');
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
      const [reqSnap, donSnap, matchSnap] = await Promise.all([
        getDocs(query(collection(db, 'requests'), where('seekerId', '==', firebaseUser.uid), limit(50))),
        getDocs(query(collection(db, 'donations'), where('status', '==', 'Available'), limit(50))),
        getDocs(query(collection(db, 'matches'), where('seekerId', '==', firebaseUser.uid), limit(50))),
      ]);
      setRequests(
        reqSnap.docs
          .map((d) => d.data() as DataRequestRecord)
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
      );
      setAvailableDonations(donSnap.docs.map((d) => d.data() as DonationRecord));
      setMatches(
        matchSnap.docs
          .map((d) => d.data() as MatchRecord)
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
      );
    } catch (err) {
      console.error('Error loading seeker workspace:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [firebaseUser?.uid]);

  const opCap = useMemo(() => getOperatorCapability(operator, operators), [operator, operators]);

  const compatibleMatches = useMemo(() => {
    const openReqs = requests.filter((r) => ['Submitted', 'Matching', 'Match Found'].includes(r.status));
    const list: {
      request: DataRequestRecord;
      donation: DonationRecord;
      score: number;
      reasons: string[];
      operatorSupported: boolean;
      matchedAmountMb: number;
    }[] = [];

    for (const req of openReqs) {
      for (const don of availableDonations) {
        const res = evaluateMatch(don, req, operators);
        if (res.compatible) {
          list.push({
            request: req,
            donation: don,
            score: res.score,
            reasons: res.reasons,
            operatorSupported: res.operatorSupported,
            matchedAmountMb: res.matchedAmountMb,
          });
        }
      }
    }
    return list.sort((a, b) => b.score - a.score).slice(0, 12);
  }, [requests, availableDonations, operators]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!firebaseUser || !profile) {
      setAuthOpen(true);
      return;
    }
    if (!isVerified) {
      setFormError('Your account must be Verified before submitting a data request.');
      return;
    }

    const amountMb = useCustom ? Math.round(Number(customMb)) : selectedPresetMb;
    if (!Number.isFinite(amountMb) || amountMb <= 0 || amountMb > 20480) {
      setFormError('Please enter a valid data amount between 1 MB and 20 GB.');
      return;
    }
    if (district.trim().length < 2) {
      setFormError('Please enter your district.');
      return;
    }
    if (description.trim().length < 5) {
      setFormError('Please briefly explain why you need mobile data.');
      return;
    }
    if (!consent) {
      setFormError('Please confirm your consent before submitting.');
      return;
    }

    setSubmitting(true);
    const id = generateDocId('REQ');
    try {
      await setDoc(doc(db, 'requests', id), {
        id,
        seekerId: firebaseUser.uid,
        seekerName: profile.fullName.slice(0, 100),
        state: stateName,
        district: district.trim(),
        cityOrVillage: cityOrVillage.trim(),
        operator,
        amountMb,
        purpose,
        description: description.trim().slice(0, 600),
        urgency,
        requiredDate,
        consentAccepted: true,
        isDemo: !opCap.liveTransferSupported,
        status: 'Submitted',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await createNotification({
        uid: firebaseUser.uid,
        title: 'Data Request Submitted',
        body: `Your request ${id} for ${formatDataAmount(amountMb)} (${operator}) has been submitted.`,
        type: 'request',
        referenceId: id,
      });

      showToast(`Request ${id} submitted successfully.`, 'success');
      setDescription('');
      setConsent(false);
      await loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `requests/${id}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestMatch = async (
    req: DataRequestRecord,
    don: DonationRecord,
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
        donorConsent: 'pending',
        seekerConsent: 'accepted',
        operatorSupported,
        isDemo: !operatorSupported,
        status: operatorSupported ? 'Awaiting Both Consents' : 'Operator Unavailable',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await createNotification({
        uid: don.donorId,
        title: 'Seeker Requested Your Match',
        body: `A verified seeker requested ${formatDataAmount(matchedAmountMb)} (${don.operator}) for ${req.purpose}.`,
        type: 'match',
        referenceId: matchId,
      });

      showToast('Match requested! Waiting for donor acceptance.', 'success');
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
            : match.donorConsent === 'accepted'
              ? 'Approved'
              : 'Awaiting Both Consents';

      await updateDoc(doc(db, 'matches', match.id), {
        seekerConsent: action,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });

      await createNotification({
        uid: match.donorId,
        title: action === 'accepted' ? 'Seeker Accepted Match' : 'Seeker Declined Match',
        body: `Match ${match.id} (${formatDataAmount(match.amountMb)}) was ${action} by the seeker.`,
        type: 'match',
        referenceId: match.id,
      });

      showToast(`Match ${action}.`, 'success');
      await loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `matches/${match.id}`);
    }
  };

  const handleCancelRequest = async (req: DataRequestRecord) => {
    try {
      await updateDoc(doc(db, 'requests', req.id), {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
      showToast(`Request ${req.id} cancelled.`, 'success');
      await loadData();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `requests/${req.id}`);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          {t.seeker.title}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">{t.seeker.subtitle}</p>
      </div>

      {!firebaseUser ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="text-lg font-semibold text-slate-900">Sign in to request mobile data</h2>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            Personal mobile numbers and exact addresses are kept strictly private and never shown to other users.
          </p>
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="mt-5 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 transition-colors"
          >
            {t.nav.signIn}
          </button>
        </div>
      ) : (
        <>
          <VerificationNotice />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Seeker Form */}
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <h2 className="text-base font-semibold text-slate-900">Submit a Request</h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Seeker full name</label>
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{t.auth.cityOrVillage}</label>
                  <input
                    type="text"
                    value={cityOrVillage}
                    onChange={(e) => setCityOrVillage(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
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
              </div>

              {!opCap.liveTransferSupported && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <Info className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                  <span>
                    <strong>{operator}: {opCap.supportLabel}.</strong> Matching works in demo mode until an authorized transfer API is enabled.
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Required data amount</label>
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
                          ? 'border-emerald-700 bg-emerald-700 text-white'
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
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Other
                  </button>
                </div>
                {useCustom && (
                  <input
                    type="number"
                    min={1}
                    max={20480}
                    value={customMb}
                    onChange={(e) => setCustomMb(e.target.value)}
                    placeholder="Enter MB"
                    className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Purpose</label>
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {REQUEST_PURPOSES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description explaining why data is needed
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={600}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="For example: attending an online campus interview or downloading exam assignments."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Urgency</label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value as RequestUrgency)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="standard">Standard</option>
                    <option value="soon">Soon (24–48 hrs)</option>
                    <option value="urgent">Urgent (Today)</option>
                    <option value="emergency">Emergency</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Required date</label>
                  <input
                    type="date"
                    value={requiredDate}
                    onChange={(e) => setRequiredDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/80 p-3">
                <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700"
                  />
                  <span>
                    I confirm this request is genuine, agree to use any received data only for legitimate purposes (education, work, healthcare, or essential communication), and understand that misuse or false requests can result in my account being restricted.
                  </span>
                </label>
                <p className="pl-6 text-[11px] text-slate-500 leading-relaxed">
                  Note: DataBridge cannot monitor or block specific websites or apps on a mobile carrier network after a transfer. Misuse is enforced through verification, community reports, and administrator account restrictions.
                </p>
              </div>

              {formError && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !isVerified}
                className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 transition-colors disabled:opacity-50"
              >
                {submitting ? t.common.loading : t.seeker.submitBtn}
              </button>
            </form>

            {/* Right Column: Matches, Compatible Donors, My Requests */}
            <div className="lg:col-span-7 space-y-6">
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
                            Donor: {m.donorName || 'Verified Donor'}
                          </div>
                          <div className="text-xs text-slate-600">
                            Donor consent: {m.donorConsent} · Your consent: {m.seekerConsent} · Match score: {m.score}/100
                          </div>
                        </div>
                        {m.seekerConsent === 'pending' && m.status !== 'Cancelled' && m.status !== 'Rejected' && (
                          <div className="flex items-center gap-2 shrink-0">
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
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">{t.seeker.compatibleDonations}</h2>
                  <span className="text-xs text-slate-500 tabular-nums">{compatibleMatches.length} found</span>
                </div>
                {compatibleMatches.length === 0 ? (
                  <div className="p-6 text-sm text-slate-500">
                    No compatible donor offers match your open requests yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {compatibleMatches.map((item) => (
                      <div key={`${item.request.id}-${item.donation.id}`} className="p-5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-sm font-semibold text-slate-900">
                            {maskDisplayName(item.donation.donorName)} · {formatDataAmount(item.donation.amountMb)} ({item.donation.operator})
                          </div>
                          <span className="text-xs font-mono font-medium text-blue-800 tabular-nums">
                            Score: {item.score}/100
                          </span>
                        </div>
                        <div className="text-xs text-slate-600">
                          {item.donation.district}, {item.donation.state} · {item.donation.planType}
                          {item.donation.message ? ` · "${item.donation.message}"` : ''}
                        </div>
                        <ul className="text-xs text-slate-500 space-y-0.5 list-disc list-inside">
                          {item.reasons.map((r) => (
                            <li key={r}>{r}</li>
                          ))}
                        </ul>
                        <button
                          type="button"
                          onClick={() =>
                            void handleRequestMatch(
                              item.request,
                              item.donation,
                              item.score,
                              item.reasons,
                              item.operatorSupported,
                              item.matchedAmountMb
                            )
                          }
                          className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
                        >
                          Request Match ({formatDataAmount(item.matchedAmountMb)})
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="border-b border-slate-200 px-5 py-4">
                  <h2 className="text-sm font-semibold text-slate-900">{t.seeker.myRequests}</h2>
                </div>
                {loading ? (
                  <div className="p-6 text-sm text-slate-500">{t.common.loading}</div>
                ) : requests.length === 0 ? (
                  <div className="p-6 text-sm text-slate-500">{t.seeker.noRequests}</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm min-w-[560px]">
                      <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                        <tr>
                          <th className="py-2.5 px-4 text-left font-medium">ID</th>
                          <th className="py-2.5 px-4 text-left font-medium">Purpose</th>
                          <th className="py-2.5 px-4 text-right font-medium">{t.common.amount}</th>
                          <th className="py-2.5 px-4 text-left font-medium">{t.common.status}</th>
                          <th className="py-2.5 px-4 text-left font-medium">{t.common.date}</th>
                          <th className="py-2.5 px-4 text-right font-medium">{t.common.actions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {requests.map((r) => (
                          <tr key={r.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-4 font-mono text-xs text-slate-800 whitespace-nowrap">
                              {r.id}
                              {r.isDemo && <span className="ml-1.5 text-[10px] text-blue-700">· Demo</span>}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-700">{r.purpose}</td>
                            <td className="py-3 px-4 text-right font-mono text-xs tabular-nums font-medium text-slate-900">
                              {formatDataAmount(r.amountMb)}
                            </td>
                            <td className="py-3 px-4">
                              <StatusText status={r.status} />
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                              {formatTimestamp(r.createdAt)}
                            </td>
                            <td className="py-3 px-4 text-right">
                              {['Submitted', 'Matching', 'Match Found'].includes(r.status) && (
                                <button
                                  type="button"
                                  onClick={() => void handleCancelRequest(r)}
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
