import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Shield, Database, CheckCircle2, XCircle, RefreshCw, Ban, Flag, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { StatusText } from '../components/StatusText';
import {
  DEFAULT_APP_CONFIG,
  DEFAULT_OPERATOR_PLANS,
  DEFAULT_OPERATORS,
  calculateRewardPoints,
  formatDataAmount,
  formatTimestamp,
  generateDocId,
} from '../lib/constants';
import { createNotification } from '../lib/notifications';
import type {
  AdminLogRecord,
  DataRequestRecord,
  DonationRecord,
  FeedbackRecord,
  OperatorDoc,
  RechargeRequestRecord,
  TransactionRecord,
  UserProfile,
  VerificationStatus,
} from '../types';

type AdminTab = 'users' | 'transfers' | 'recharges' | 'operators' | 'feedback' | 'logs';

export function AdminPage() {
  const { firebaseUser, isAdmin, appConfig, refreshConfig } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>('users');
  const [loading, setLoading] = useState(false);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [requests, setRequests] = useState<DataRequestRecord[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [recharges, setRecharges] = useState<RechargeRequestRecord[]>([]);
  const [operators, setOperators] = useState<OperatorDoc[]>([]);
  const [feedbacks, setFeedbacks] = useState<FeedbackRecord[]>([]);
  const [logs, setLogs] = useState<AdminLogRecord[]>([]);

  const [pointsPerGb, setPointsPerGb] = useState(String(appConfig.pointsPerGb));
  const [minRedeem, setMinRedeem] = useState(String(appConfig.minRedemptionPoints));
  const [highRedeem, setHighRedeem] = useState(String(appConfig.higherRedemptionPoints));
  const [conversionNote, setConversionNote] = useState(appConfig.conversionNote || '');
  const [userFilter, setUserFilter] = useState<'all' | 'restricted'>('all');
  const [restrictTarget, setRestrictTarget] = useState<{ uid: string; label: string; email?: string } | null>(null);
  const [restrictReason, setRestrictReason] = useState('Reported misuse of donated data / policy violation');
  const [restricting, setRestricting] = useState(false);

  const extractReportedUid = (message: string): string | null => {
    const match = message.match(/\[REPORTED_UID:([a-zA-Z0-9_-]+)\]/);
    return match ? match[1] : null;
  };

  const writeLog = async (action: string, targetCollection: string, targetId: string, summary: string) => {
    if (!firebaseUser) return;
    const id = generateDocId('LOG');
    try {
      await setDoc(doc(db, 'adminLogs', id), {
        id,
        adminId: firebaseUser.uid,
        adminEmail: firebaseUser.email || 'admin',
        action: action.slice(0, 80),
        targetCollection: targetCollection.slice(0, 80),
        targetId: targetId.slice(0, 128),
        summary: summary.slice(0, 400),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Could not write audit log:', err);
    }
  };

  const loadAll = async () => {
    if (!firebaseUser || !isAdmin) return;
    setLoading(true);
    try {
      const [uSnap, dSnap, rSnap, txSnap, rrSnap, opSnap, fbSnap, logSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'donations'), limit(100))),
        getDocs(query(collection(db, 'requests'), limit(100))),
        getDocs(query(collection(db, 'transactions'), limit(100))),
        getDocs(query(collection(db, 'rechargeRequests'), limit(100))),
        getDocs(query(collection(db, 'operators'), limit(20))),
        getDocs(query(collection(db, 'feedback'), limit(100))),
        getDocs(query(collection(db, 'adminLogs'), limit(100))),
      ]);
      setUsers(uSnap.docs.map((d) => d.data() as UserProfile));
      setDonations(dSnap.docs.map((d) => d.data() as DonationRecord));
      setRequests(rSnap.docs.map((d) => d.data() as DataRequestRecord));
      setTransactions(txSnap.docs.map((d) => d.data() as TransactionRecord));
      setRecharges(rrSnap.docs.map((d) => d.data() as RechargeRequestRecord));
      setOperators(opSnap.docs.map((d) => d.data() as OperatorDoc));
      setFeedbacks(fbSnap.docs.map((d) => d.data() as FeedbackRecord));
      setLogs(
        logSnap.docs
          .map((d) => d.data() as AdminLogRecord)
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
      );
    } catch (err) {
      console.error('Admin load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [firebaseUser?.uid, isAdmin]);

  if (!firebaseUser || !isAdmin) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="rounded-xl border border-slate-200 bg-white p-10 space-y-3">
          <Shield className="h-8 w-8 text-slate-400 mx-auto" />
          <h1 className="text-xl font-semibold text-slate-900">Administrator access required</h1>
          <p className="text-sm text-slate-600">
            This console is restricted exclusively to verified DataBridge administrator accounts.
          </p>
        </div>
      </div>
    );
  }

  const handleSeedCatalog = async () => {
    try {
      await Promise.all([
        ...DEFAULT_OPERATORS.map((op) =>
          setDoc(doc(db, 'operators', op.id), { ...op, updatedAt: serverTimestamp() })
        ),
        ...DEFAULT_OPERATOR_PLANS.map((plan) =>
          setDoc(doc(db, 'operatorPlans', plan.id), { ...plan, updatedAt: serverTimestamp() })
        ),
        setDoc(doc(db, 'appConfig', 'main'), {
          ...DEFAULT_APP_CONFIG,
          updatedAt: serverTimestamp(),
        }),
      ]);
      await writeLog('seed_catalog', 'operators', 'all', 'Initialized default Indian operators, plans, and reward config.');
      await refreshConfig();
      await loadAll();
      showToast('Operator catalog and reward configuration saved to Firestore.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'operators');
    }
  };

  const handleSetUserVerification = async (u: UserProfile, status: VerificationStatus, adminNote?: string) => {
    try {
      const noteValue = adminNote !== undefined ? adminNote.trim().slice(0, 400) : status === 'Verified' ? '' : (u.adminNote || '');
      await updateDoc(doc(db, 'users', u.uid), {
        verificationStatus: status,
        mobileVerified: status === 'Verified',
        adminNote: noteValue,
        updatedAt: serverTimestamp(),
      });
      await createNotification({
        uid: u.uid,
        title: status === 'Account Restricted' ? 'Account Restricted' : `Verification Status: ${status}`,
        body:
          status === 'Account Restricted'
            ? `Your DataBridge account has been restricted.${noteValue ? ` Reason: ${noteValue}` : ''} Contact support if you believe this is an error.`
            : `Your DataBridge account verification status was updated to ${status}.`,
        type: 'verification',
        referenceId: u.uid,
      });
      await writeLog(
        status === 'Account Restricted' ? 'restrict_user' : 'update_verification',
        'users',
        u.uid,
        `Set ${u.email} to ${status}.${noteValue ? ` Reason: ${noteValue}` : ''}`
      );
      showToast(`Updated ${u.fullName} to ${status}.`, 'success');
      await loadAll();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${u.uid}`);
    }
  };

  const handleConfirmRestrict = async () => {
    if (!restrictTarget) return;
    const targetUser = users.find((u) => u.uid === restrictTarget.uid);
    if (!targetUser) {
      showToast('Could not locate that user record. Try refreshing.', 'error');
      setRestrictTarget(null);
      return;
    }
    setRestricting(true);
    try {
      await handleSetUserVerification(
        targetUser,
        'Account Restricted',
        restrictReason.trim() || 'Blocked due to unwanted activity or policy violation.'
      );
      setRestrictTarget(null);
      setRestrictReason('Reported misuse of donated data / policy violation');
    } finally {
      setRestricting(false);
    }
  };

  const handleVerifyCompleteTransaction = async (tx: TransactionRecord) => {
    if (tx.isDemo) {
      showToast('Demo simulations cannot be completed or award reward points.', 'error');
      return;
    }
    const pts = calculateRewardPoints(tx.amountMb, appConfig.pointsPerGb);
    const pointTxId = `earn_${tx.id}`;

    try {
      await runTransaction(db, async (trx) => {
        const ptRef = doc(db, 'pointTransactions', pointTxId);
        const existingPt = await trx.get(ptRef);
        if (existingPt.exists()) {
          throw new Error('Points have already been awarded for this transaction.');
        }

        const walletRef = doc(db, 'wallets', tx.donorId);
        const walletSnap = await trx.get(walletRef);
        const current = walletSnap.exists()
          ? (walletSnap.data() as {
              balancePoints: number;
              totalEarnedPoints: number;
              totalRedeemedPoints: number;
              pendingPoints: number;
            })
          : { balancePoints: 0, totalEarnedPoints: 0, totalRedeemedPoints: 0, pendingPoints: 0 };

        trx.set(walletRef, {
          uid: tx.donorId,
          balancePoints: Number((current.balancePoints + pts).toFixed(2)),
          totalEarnedPoints: Number((current.totalEarnedPoints + pts).toFixed(2)),
          totalRedeemedPoints: current.totalRedeemedPoints,
          pendingPoints: current.pendingPoints,
          updatedAt: serverTimestamp(),
        });

        trx.set(ptRef, {
          id: pointTxId,
          uid: tx.donorId,
          type: 'earn',
          points: pts,
          referenceId: tx.id,
          description: `Verified transfer of ${formatDataAmount(tx.amountMb)} (${tx.operator})`,
          status: 'credited',
          createdAt: serverTimestamp(),
        });

        trx.update(doc(db, 'transactions', tx.id), {
          status: 'Completed',
          rewardPoints: pts,
          verificationNote: 'Independently verified by administrator.',
          updatedAt: serverTimestamp(),
        });
      });

      await createNotification({
        uid: tx.donorId,
        title: 'Reward Points Credited',
        body: `Transaction ${tx.id} verified! ${pts} reward points added to your balance.`,
        type: 'reward',
        referenceId: tx.id,
      });
      await writeLog('verify_transfer', 'transactions', tx.id, `Completed real transfer & credited ${pts} pts to ${tx.donorId}.`);
      showToast(`Transaction verified and ${pts} pts credited.`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Verification failed.', 'error');
    }
  };

  const handleRechargeStatus = async (rr: RechargeRequestRecord, status: 'Processing' | 'Completed' | 'Rejected' | 'Refunded') => {
    try {
      if (status === 'Refunded' || status === 'Rejected') {
        const refundId = `refund_${rr.id}`;
        const existingRefund = await getDoc(doc(db, 'pointTransactions', refundId));
        if (!existingRefund.exists() && (rr.status === 'Processing' || rr.status === 'Completed')) {
          await runTransaction(db, async (trx) => {
            const wRef = doc(db, 'wallets', rr.uid);
            const wSnap = await trx.get(wRef);
            if (wSnap.exists()) {
              const cur = wSnap.data();
              trx.update(wRef, {
                balancePoints: Number((cur.balancePoints + rr.pointsRequired).toFixed(2)),
                totalRedeemedPoints: Math.max(0, Number((cur.totalRedeemedPoints - rr.pointsRequired).toFixed(2))),
                updatedAt: serverTimestamp(),
              });
              trx.set(doc(db, 'pointTransactions', refundId), {
                id: refundId,
                uid: rr.uid,
                type: 'refund',
                points: rr.pointsRequired,
                referenceId: rr.id,
                description: `Refund for recharge request ${rr.id}`,
                status: 'refunded',
                createdAt: serverTimestamp(),
              });
            }
            trx.update(doc(db, 'rechargeRequests', rr.id), {
              status: 'Refunded',
              adminNote: 'Points restored via recorded refund transaction.',
              updatedAt: serverTimestamp(),
            });
          });
        } else {
          await updateDoc(doc(db, 'rechargeRequests', rr.id), {
            status,
            updatedAt: serverTimestamp(),
          });
        }
      } else if (status === 'Processing' && rr.status === 'Requested') {
        await runTransaction(db, async (trx) => {
          const wRef = doc(db, 'wallets', rr.uid);
          const wSnap = await trx.get(wRef);
          if (!wSnap.exists() || wSnap.data().balancePoints < rr.pointsRequired) {
            throw new Error('User wallet has insufficient points.');
          }
          const cur = wSnap.data();
          trx.update(wRef, {
            balancePoints: Number((cur.balancePoints - rr.pointsRequired).toFixed(2)),
            totalRedeemedPoints: Number((cur.totalRedeemedPoints + rr.pointsRequired).toFixed(2)),
            updatedAt: serverTimestamp(),
          });
          trx.set(doc(db, 'pointTransactions', `redeem_${rr.id}`), {
            id: `redeem_${rr.id}`,
            uid: rr.uid,
            type: 'redeem',
            points: rr.pointsRequired,
            referenceId: rr.id,
            description: `Recharge request ${rr.planName}`,
            status: 'deducted',
            createdAt: serverTimestamp(),
          });
          trx.update(doc(db, 'rechargeRequests', rr.id), {
            status: 'Processing',
            updatedAt: serverTimestamp(),
          });
        });
      } else {
        await updateDoc(doc(db, 'rechargeRequests', rr.id), {
          status,
          updatedAt: serverTimestamp(),
        });
      }

      await writeLog('recharge_status', 'rechargeRequests', rr.id, `Updated recharge ${rr.id} to ${status}.`);
      showToast(`Recharge ${rr.id} marked ${status}.`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update recharge.', 'error');
    }
  };

  const handleToggleOperatorLive = async (op: OperatorDoc) => {
    try {
      await updateDoc(doc(db, 'operators', op.id), {
        liveTransferSupported: !op.liveTransferSupported,
        supportLabel: !op.liveTransferSupported ? 'Authorized Integration Active' : 'Live Transfer Unavailable',
        updatedAt: serverTimestamp(),
      });
      await writeLog('toggle_operator', 'operators', op.id, `Set ${op.name} liveTransferSupported=${!op.liveTransferSupported}`);
      await refreshConfig();
      await loadAll();
      showToast(`${op.name} capability updated.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `operators/${op.id}`);
    }
  };

  const handleSaveConfig = async () => {
    try {
      await setDoc(doc(db, 'appConfig', 'main'), {
        pointsPerGb: Number(pointsPerGb) || 10,
        minRedemptionPoints: Number(minRedeem) || 500,
        higherRedemptionPoints: Number(highRedeem) || 1000,
        conversionNote: conversionNote.slice(0, 400),
        updatedAt: serverTimestamp(),
      });
      await writeLog('update_config', 'appConfig', 'main', `Updated reward config: ${pointsPerGb} pts/GB`);
      await refreshConfig();
      showToast('Reward configuration updated.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'appConfig/main');
    }
  };

  const handleResolveFeedback = async (fb: FeedbackRecord, reply: string) => {
    try {
      await updateDoc(doc(db, 'feedback', fb.id), {
        status: 'Resolved',
        adminReply: reply.slice(0, 600),
        updatedAt: serverTimestamp(),
      });
      await writeLog('resolve_feedback', 'feedback', fb.id, `Resolved feedback ${fb.id}.`);
      showToast('Feedback marked resolved.', 'success');
      await loadAll();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `feedback/${fb.id}`);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Admin Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage verification reviews, transfer audits, recharge requests, operator capabilities, and logs.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleSeedCatalog()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
          >
            <Database className="h-3.5 w-3.5" />
            Initialize Operator Catalog
          </button>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Overview KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 rounded-xl border border-slate-200 bg-white px-6 py-4">
        <div>
          <div className="text-xs text-slate-500">Registered users</div>
          <div className="font-mono text-xl font-semibold tabular-nums text-slate-900">{users.length}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Donations</div>
          <div className="font-mono text-xl font-semibold tabular-nums text-blue-800">{donations.length}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Requests</div>
          <div className="font-mono text-xl font-semibold tabular-nums text-emerald-700">{requests.length}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Recharge queue</div>
          <div className="font-mono text-xl font-semibold tabular-nums text-amber-700">{recharges.length}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Feedback / complaints</div>
          <div className="font-mono text-xl font-semibold tabular-nums text-slate-900">{feedbacks.length}</div>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        {(
          [
            ['users', 'Users & Verification'],
            ['transfers', 'Transfers'],
            ['recharges', 'Recharges'],
            ['operators', 'Operators & Rules'],
            ['feedback', 'Feedback & Reports'],
            ['logs', 'Audit Logs'],
          ] as [AdminTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              tab === id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        {tab === 'users' && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3">
              <div className="inline-flex items-center gap-1 rounded-lg bg-slate-200/70 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setUserFilter('all')}
                  className={`rounded-md px-3 py-1 font-medium transition-colors ${
                    userFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  All Users ({users.length})
                </button>
                <button
                  type="button"
                  onClick={() => setUserFilter('restricted')}
                  className={`rounded-md px-3 py-1 font-medium transition-colors ${
                    userFilter === 'restricted' ? 'bg-white text-rose-800 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Blocked / Restricted ({users.filter((u) => u.verificationStatus === 'Account Restricted').length})
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                Blocked users cannot donate, request, match, redeem points, or edit their profile.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[760px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <tr>
                    <th className="py-3 px-4 text-left font-medium">User</th>
                    <th className="py-3 px-4 text-left font-medium">Mobile / Operator</th>
                    <th className="py-3 px-4 text-left font-medium">Location</th>
                    <th className="py-3 px-4 text-left font-medium">Status</th>
                    <th className="py-3 px-4 text-right font-medium">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users
                    .filter((u) => (userFilter === 'restricted' ? u.verificationStatus === 'Account Restricted' : true))
                    .map((u) => (
                      <tr key={u.uid} className={u.verificationStatus === 'Account Restricted' ? 'bg-rose-50/40' : ''}>
                        <td className="py-3 px-4">
                          <div className="text-xs font-semibold text-slate-900">{u.fullName}</div>
                          <div className="text-[11px] text-slate-500">{u.email}</div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700 font-mono">
                          {u.mobileNumber || '—'} · {u.operator}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {[u.district, u.state].filter(Boolean).join(', ') || '—'}
                        </td>
                        <td className="py-3 px-4">
                          <StatusText status={u.verificationStatus} />
                          {u.adminNote && (
                            <div className="mt-0.5 text-[11px] text-rose-800 max-w-[200px] truncate" title={u.adminNote}>
                              {u.adminNote}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          {u.verificationStatus === 'Account Restricted' ? (
                            <button
                              type="button"
                              onClick={() => void handleSetUserVerification(u, 'Verified', '')}
                              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Unblock & Verify
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleSetUserVerification(u, 'Verified', '')}
                                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleSetUserVerification(u, 'Verification Rejected')}
                                className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:underline"
                              >
                                <XCircle className="h-3.5 w-3.5" /> Reject
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRestrictReason('Reported misuse of donated data / policy violation');
                                  setRestrictTarget({ uid: u.uid, label: u.fullName, email: u.email });
                                }}
                                className="inline-flex items-center gap-1 text-xs font-medium text-amber-900 hover:underline"
                              >
                                <Ban className="h-3.5 w-3.5" /> Block
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  {userFilter === 'restricted' &&
                    users.filter((u) => u.verificationStatus === 'Account Restricted').length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-xs text-slate-500">
                          No users are currently blocked or restricted.
                        </td>
                      </tr>
                    )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'transfers' && (
          <div className="overflow-x-auto">
            {transactions.length === 0 ? (
              <div className="p-8 text-sm text-slate-500">No transfer records yet.</div>
            ) : (
              <table className="w-full text-sm min-w-[700px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <tr>
                    <th className="py-3 px-4 text-left font-medium">ID</th>
                    <th className="py-3 px-4 text-left font-medium">Operator / Data</th>
                    <th className="py-3 px-4 text-left font-medium">Mode</th>
                    <th className="py-3 px-4 text-left font-medium">Status</th>
                    <th className="py-3 px-4 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-3 px-4 font-mono text-xs">{tx.id}</td>
                      <td className="py-3 px-4 text-xs">
                        {tx.operator} · {formatDataAmount(tx.amountMb)}
                      </td>
                      <td className="py-3 px-4 text-xs">{tx.isDemo ? 'Demo Only' : 'Live'}</td>
                      <td className="py-3 px-4"><StatusText status={tx.status} /></td>
                      <td className="py-3 px-4 text-right">
                        {!tx.isDemo && tx.status !== 'Completed' && (
                          <button
                            type="button"
                            onClick={() => void handleVerifyCompleteTransaction(tx)}
                            className="text-xs font-medium text-emerald-700 hover:underline"
                          >
                            Verify & Credit Points
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === 'recharges' && (
          <div className="overflow-x-auto">
            {recharges.length === 0 ? (
              <div className="p-8 text-sm text-slate-500">No recharge redemption requests yet.</div>
            ) : (
              <table className="w-full text-sm min-w-[700px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                  <tr>
                    <th className="py-3 px-4 text-left font-medium">Request ID</th>
                    <th className="py-3 px-4 text-left font-medium">User / Mobile</th>
                    <th className="py-3 px-4 text-right font-medium">Points</th>
                    <th className="py-3 px-4 text-left font-medium">Status</th>
                    <th className="py-3 px-4 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recharges.map((rr) => (
                    <tr key={rr.id}>
                      <td className="py-3 px-4 font-mono text-xs">{rr.id}</td>
                      <td className="py-3 px-4 text-xs">
                        {rr.userName} · <span className="font-mono">{rr.mobileNumber}</span> ({rr.operator})
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs">{rr.pointsRequired} pts</td>
                      <td className="py-3 px-4"><StatusText status={rr.status} /></td>
                      <td className="py-3 px-4 text-right space-x-2">
                        {rr.status === 'Requested' && (
                          <button
                            type="button"
                            onClick={() => void handleRechargeStatus(rr, 'Processing')}
                            className="text-xs font-medium text-blue-700 hover:underline"
                          >
                            Deduct & Process
                          </button>
                        )}
                        {rr.status === 'Processing' && (
                          <button
                            type="button"
                            onClick={() => void handleRechargeStatus(rr, 'Completed')}
                            className="text-xs font-medium text-emerald-700 hover:underline"
                          >
                            Mark Completed
                          </button>
                        )}
                        {['Requested', 'Processing'].includes(rr.status) && (
                          <button
                            type="button"
                            onClick={() => void handleRechargeStatus(rr, 'Refunded')}
                            className="text-xs font-medium text-rose-700 hover:underline"
                          >
                            Reject / Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {tab === 'operators' && (
          <div className="p-6 space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-slate-100 pb-6">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Points per 1 GB</label>
                <input
                  type="number"
                  value={pointsPerGb}
                  onChange={(e) => setPointsPerGb(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Min redemption (pts)</label>
                <input
                  type="number"
                  value={minRedeem}
                  onChange={(e) => setMinRedeem(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Higher tier (pts)</label>
                <input
                  type="number"
                  value={highRedeem}
                  onChange={(e) => setHighRedeem(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">Conversion policy note</label>
                <input
                  type="text"
                  value={conversionNote}
                  onChange={(e) => setConversionNote(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => void handleSaveConfig()}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800"
                >
                  Save Reward Rules
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {(operators.length > 0 ? operators : DEFAULT_OPERATORS).map((op) => (
                <div key={op.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{op.name}</div>
                    <div className="text-xs text-slate-500">{op.transferMethodNote}</div>
                  </div>
                  {operators.length > 0 && (
                    <button
                      type="button"
                      onClick={() => void handleToggleOperatorLive(op)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
                    >
                      {op.liveTransferSupported ? 'Disable Live' : 'Enable Live'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'feedback' && (
          <div className="divide-y divide-slate-100">
            {feedbacks.length === 0 ? (
              <div className="p-8 text-sm text-slate-500">No user feedback or misuse reports yet.</div>
            ) : (
              feedbacks.map((fb) => {
                const isMisuseReport = fb.category === 'complaint' || fb.subject.startsWith('Misuse Report:');
                const reportedUid = extractReportedUid(fb.message);
                const reportedUser = reportedUid ? users.find((u) => u.uid === reportedUid) : undefined;
                return (
                  <div
                    key={fb.id}
                    className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isMisuseReport ? 'bg-rose-50/40' : ''
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
                        {isMisuseReport && <Flag className="h-3.5 w-3.5 text-rose-700 shrink-0" />}
                        <span>{fb.subject}</span>
                        <span className="text-xs font-normal text-slate-500">
                          · {fb.userName} ({fb.category})
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{fb.message}</p>
                      <div className="flex flex-wrap items-center gap-3 pt-0.5">
                        <StatusText status={fb.status} />
                        {reportedUser && (
                          <span className="text-[11px] text-slate-600">
                            Reported user: <strong>{reportedUser.fullName}</strong> ({reportedUser.verificationStatus})
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {reportedUid && reportedUser && reportedUser.verificationStatus !== 'Account Restricted' && (
                        <button
                          type="button"
                          onClick={() => {
                            setRestrictReason(fb.subject.slice(0, 200));
                            setRestrictTarget({
                              uid: reportedUser.uid,
                              label: reportedUser.fullName,
                              email: reportedUser.email,
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-800"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          Block User
                        </button>
                      )}
                      {fb.status !== 'Resolved' && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleResolveFeedback(
                              fb,
                              'Thank you for reporting this. Our team has reviewed the account and taken appropriate action.'
                            )
                          }
                          className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-800"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'logs' && (
          <div className="divide-y divide-slate-100">
            {logs.length === 0 ? (
              <div className="p-8 text-sm text-slate-500">No admin actions recorded yet.</div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="px-5 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-medium text-slate-900">{log.action}</span>
                    <span className="text-slate-600"> — {log.summary}</span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-400">
                    {log.adminEmail} · {formatTimestamp(log.createdAt)}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Block / Restrict User Modal */}
      {restrictTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg space-y-4">
            <button
              type="button"
              onClick={() => setRestrictTarget(null)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-start gap-2.5">
              <Ban className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-base font-semibold text-slate-900">Block / Restrict User</h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {restrictTarget.label}
                  {restrictTarget.email ? ` (${restrictTarget.email})` : ''}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Blocking sets this account to <strong>Account Restricted</strong>. They will immediately lose the ability to donate, request, match, redeem points, or edit their profile until an administrator unblocks them.
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reason for restriction</label>
              <textarea
                rows={3}
                maxLength={400}
                value={restrictReason}
                onChange={(e) => setRestrictReason(e.target.value)}
                placeholder="e.g., Reported misuse of donated data, fake request details, or spam."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setRestrictTarget(null)}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={restricting}
                onClick={() => void handleConfirmRestrict()}
                className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-medium text-white hover:bg-rose-800 disabled:opacity-60"
              >
                {restricting ? 'Blocking...' : 'Confirm Block'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
