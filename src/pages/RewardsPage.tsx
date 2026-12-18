import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { AlertCircle, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { StatusText } from '../components/StatusText';
import { AuthModal } from '../components/AuthModal';
import { VerificationNotice } from '../components/VerificationNotice';
import {
  REWARD_REFERENCE_TABLE,
  calculateRewardPoints,
  formatTimestamp,
  generateDocId,
} from '../lib/constants';
import { createNotification } from '../lib/notifications';
import type { PointTransactionRecord, RechargeRequestRecord } from '../types';

export function RewardsPage() {
  const { firebaseUser, profile, wallet, operatorPlans, appConfig, isVerified } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [pointTx, setPointTx] = useState<PointTransactionRecord[]>([]);
  const [recharges, setRecharges] = useState<RechargeRequestRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [authOpen, setAuthOpen] = useState(false);

  const loadRewardsData = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [ptSnap, rrSnap] = await Promise.all([
        getDocs(
          query(
            collection(db, 'pointTransactions'),
            where('uid', '==', firebaseUser.uid),
            limit(50)
          )
        ),
        getDocs(
          query(
            collection(db, 'rechargeRequests'),
            where('uid', '==', firebaseUser.uid),
            limit(50)
          )
        ),
      ]);
      setPointTx(
        ptSnap.docs
          .map((d) => d.data() as PointTransactionRecord)
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
      );
      setRecharges(
        rrSnap.docs
          .map((d) => d.data() as RechargeRequestRecord)
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
      );
    } catch (err) {
      console.error('Error loading rewards:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRewardsData();
  }, [firebaseUser?.uid]);

  const userPlans = useMemo(() => {
    const active = operatorPlans.filter((p) => p.active);
    const exact = active.filter(
      (p) => p.operatorName.toLowerCase() === (profile?.operator || 'jio').toLowerCase()
    );
    return exact.length > 0 ? exact : active;
  }, [operatorPlans, profile?.operator]);

  const selectedPlan = useMemo(
    () => userPlans.find((p) => p.id === selectedPlanId) || userPlans[0] || null,
    [userPlans, selectedPlanId]
  );

  const balance = wallet?.balancePoints ?? 0;

  const handleConfirmRedemption = async () => {
    setErrorMsg('');
    if (!firebaseUser || !profile || !selectedPlan) return;

    if (!isVerified) {
      setErrorMsg('Your account must be Verified before redeeming points.');
      setConfirmOpen(false);
      return;
    }
    if (!profile.mobileNumber || profile.mobileNumber.length < 10) {
      setErrorMsg('Please add your 10-digit registered mobile number in Profile first.');
      setConfirmOpen(false);
      return;
    }
    if (balance < selectedPlan.pointsRequired) {
      setErrorMsg(
        `Insufficient balance. This option requires ${selectedPlan.pointsRequired} points (current balance: ${balance}).`
      );
      setConfirmOpen(false);
      return;
    }

    setSubmitting(true);
    const rrId = generateDocId('RCH');
    try {
      await setDoc(doc(db, 'rechargeRequests', rrId), {
        id: rrId,
        uid: firebaseUser.uid,
        userName: profile.fullName.slice(0, 100),
        mobileNumber: profile.mobileNumber,
        operator: profile.operator,
        planId: selectedPlan.id,
        planName: selectedPlan.name.slice(0, 120),
        pointsRequired: selectedPlan.pointsRequired,
        status: 'Requested',
        adminNote: 'Pending approval and authorized recharge provider confirmation.',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await createNotification({
        uid: firebaseUser.uid,
        title: 'Recharge Redemption Requested',
        body: `Request ${rrId} (${selectedPlan.pointsRequired} pts) submitted for your registered SIM. Pending admin approval.`,
        type: 'redemption',
        referenceId: rrId,
      });

      setConfirmOpen(false);
      showToast(`Recharge request ${rrId} submitted (pending approval).`, 'success');
      await loadRewardsData();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `rechargeRequests/${rrId}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          {t.rewards.title}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">{t.rewards.subtitle}</p>
      </div>

      {!firebaseUser ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="text-lg font-semibold text-slate-900">Sign in to track your reward points</h2>
          <p className="mt-2 text-sm text-slate-600">
            Points are credited only after verified data transfers and can be redeemed for personal SIM recharge requests starting at {appConfig.minRedemptionPoints} points.
          </p>
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="mt-5 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800"
          >
            {t.nav.signIn}
          </button>
        </div>
      ) : (
        <>
          <VerificationNotice />

          {/* Wallet KPI summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 rounded-xl border border-slate-200 bg-white px-6 py-5">
            <div>
              <div className="text-xs text-slate-500">{t.rewards.balance}</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-700">
                {balance} pts
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{t.rewards.totalEarned}</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {wallet?.totalEarnedPoints ?? 0} pts
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{t.rewards.totalRedeemed}</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-blue-800">
                {wallet?.totalRedeemedPoints ?? 0} pts
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{t.rewards.pending}</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-amber-700">
                {wallet?.pendingPoints ?? 0} pts
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Redemption Form */}
            <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{t.rewards.redemptionTitle}</h2>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {t.rewards.redemptionSubtitle}
                </p>
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-950">
                <Info className="h-4 w-4 shrink-0 text-blue-700 mt-0.5" />
                <span>
                  {appConfig.conversionNote ||
                    'Recharge redemption runs as a pending approval workflow until an authorized recharge provider is confirmed.'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-slate-500">Registered SIM</div>
                  <div className="mt-1 font-mono font-medium text-slate-900">
                    {profile?.mobileNumber ? `+91 ${profile.mobileNumber}` : 'Not added'}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="text-slate-500">Operator</div>
                  <div className="mt-1 font-medium text-slate-900">{profile?.operator || '—'}</div>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-slate-700">
                  Select redemption tier ({profile?.operator})
                </label>
                {userPlans.map((plan) => (
                  <label
                    key={plan.id}
                    className={`flex items-start justify-between gap-3 rounded-lg border p-3.5 cursor-pointer transition-colors ${
                      selectedPlan?.id === plan.id
                        ? 'border-emerald-700 bg-emerald-50/50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="recharge-plan"
                        checked={selectedPlan?.id === plan.id}
                        onChange={() => setSelectedPlanId(plan.id)}
                        className="mt-0.5 text-emerald-700"
                      />
                      <div>
                        <div className="text-sm font-medium text-slate-900">{plan.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{plan.description}</div>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold text-emerald-700 whitespace-nowrap tabular-nums">
                      {plan.pointsRequired} pts
                    </span>
                  </label>
                ))}
              </div>

              {errorMsg && (
                <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="button"
                disabled={!isVerified || !selectedPlan || balance < (selectedPlan?.pointsRequired ?? 500)}
                onClick={() => {
                  setErrorMsg('');
                  setConfirmOpen(true);
                }}
                className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 transition-colors disabled:opacity-50"
              >
                {t.rewards.submitRedemption}
                {selectedPlan ? ` (${selectedPlan.pointsRequired} pts)` : ''}
              </button>

              <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                Points cannot be transferred to other users. Failed recharges are refunded via audit-logged ledger entries.
              </p>
            </div>

            {/* Reward Reference Table */}
            <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">{t.rewards.formulaTitle}</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {appConfig.pointsPerGb} reward points per verified 1 GB transferred (fractional points stored accurately)
                </p>
              </div>
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <tr>
                    <th className="py-2.5 px-5 text-left font-medium">Verified data transferred</th>
                    <th className="py-2.5 px-5 text-right font-medium">Reward points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {REWARD_REFERENCE_TABLE.map((row) => (
                    <tr key={row.label}>
                      <td className="py-2.5 px-5 font-medium text-slate-800">{row.label}</td>
                      <td className="py-2.5 px-5 text-right font-mono tabular-nums text-emerald-700 font-medium">
                        {calculateRewardPoints(row.mb, appConfig.pointsPerGb)} pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Ledgers */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">{t.rewards.pointHistory}</h2>
              </div>
              {loading ? (
                <div className="p-6 text-sm text-slate-500">{t.common.loading}</div>
              ) : pointTx.length === 0 ? (
                <div className="p-6 text-sm text-slate-500">
                  No point entries yet. Points appear here after verified transfers.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pointTx.map((pt) => (
                    <div key={pt.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-xs font-medium text-slate-900">{pt.description}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                          {pt.referenceId} · {formatTimestamp(pt.createdAt)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`font-mono text-xs font-semibold tabular-nums ${
                            pt.type === 'redeem' ? 'text-rose-700' : 'text-emerald-700'
                          }`}
                        >
                          {pt.type === 'redeem' ? '-' : '+'}
                          {pt.points} pts
                        </div>
                        <div className="mt-0.5"><StatusText status={pt.status} /></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">{t.rewards.redemptionHistory}</h2>
              </div>
              {loading ? (
                <div className="p-6 text-sm text-slate-500">{t.common.loading}</div>
              ) : recharges.length === 0 ? (
                <div className="p-6 text-sm text-slate-500">
                  No recharge redemption requests submitted yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recharges.map((rr) => (
                    <div key={rr.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-xs font-medium text-slate-900">{rr.planName}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                          {rr.id} · {rr.operator} · {formatTimestamp(rr.createdAt)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {rr.pointsRequired} pts
                        </div>
                        <div className="mt-0.5"><StatusText status={rr.status} /></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {/* Confirmation dialog */}
      {confirmOpen && selectedPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg space-y-4">
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
              <h2 className="text-lg font-semibold text-slate-900">Confirm Recharge Request</h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              This request will be recorded as <strong>Requested</strong> pending administrator review and authorized recharge provider confirmation. No recharge is claimed as completed until confirmed.
            </p>
            <dl className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1.5">
              <div className="flex justify-between">
                <dt className="text-slate-500">Registered mobile</dt>
                <dd className="font-mono font-medium text-slate-900">+91 {profile?.mobileNumber}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Operator</dt>
                <dd className="font-medium text-slate-900">{profile?.operator}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Plan tier</dt>
                <dd className="font-medium text-slate-900 text-right">{selectedPlan.name}</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5">
                <dt className="text-slate-600 font-medium">Points required</dt>
                <dd className="font-mono font-semibold text-emerald-700">{selectedPlan.pointsRequired} pts</dd>
              </div>
            </dl>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirmRedemption()}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {submitting ? t.common.loading : 'Confirm Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
