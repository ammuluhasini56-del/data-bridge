import { useEffect, useMemo, useState } from 'react';
import { collection, doc, getDocs, limit, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { Search, Eye, X, Flag } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { StatusText } from '../components/StatusText';
import { AuthModal } from '../components/AuthModal';
import { formatDataAmount, formatTimestamp, generateDocId } from '../lib/constants';
import type { TransactionRecord } from '../types';

const MISUSE_REASONS = [
  'Unwanted or prohibited activity',
  'Fake or misleading request',
  'Harassment or spam',
  'Suspicious account / fraud',
  'Other policy violation',
] as const;

export function TransactionsPage() {
  const { firebaseUser, profile } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'donated' | 'received'>('donated');
  const [donated, setDonated] = useState<TransactionRecord[]>([]);
  const [received, setReceived] = useState<TransactionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchId, setSearchId] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedTx, setSelectedTx] = useState<TransactionRecord | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<string>(MISUSE_REASONS[0]);
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);

  const handleSubmitMisuseReport = async (tx: TransactionRecord) => {
    if (!firebaseUser || !profile) return;
    const isDonor = tx.donorId === firebaseUser.uid;
    const reportedUid = isDonor ? tx.seekerId : tx.donorId;
    const reportedName = isDonor ? tx.seekerName || 'Seeker' : tx.donorName || 'Donor';
    if (reportDetails.trim().length < 5) {
      showToast('Please provide at least a short explanation of the issue.', 'error');
      return;
    }

    setReporting(true);
    const id = generateDocId('FDB');
    try {
      await setDoc(doc(db, 'feedback', id), {
        id,
        uid: firebaseUser.uid,
        userName: profile.fullName.slice(0, 100),
        category: 'complaint',
        subject: `Misuse Report: ${tx.id} · ${reportReason}`.slice(0, 120),
        message: `[REPORTED_UID:${reportedUid}] [TX:${tx.id}] [USER:${reportedName}] Reason: ${reportReason}. Details: ${reportDetails.trim()}`.slice(0, 1000),
        status: 'Open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setReportOpen(false);
      setReportDetails('');
      setReportReason(MISUSE_REASONS[0]);
      showToast('Misuse report submitted to DataBridge administrators for review.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `feedback/${id}`);
    } finally {
      setReporting(false);
    }
  };

  useEffect(() => {
    if (!firebaseUser) return;
    const load = async () => {
      setLoading(true);
      try {
        const [donSnap, recSnap] = await Promise.all([
          getDocs(
            query(
              collection(db, 'transactions'),
              where('donorId', '==', firebaseUser.uid),
              limit(100)
            )
          ),
          getDocs(
            query(
              collection(db, 'transactions'),
              where('seekerId', '==', firebaseUser.uid),
              limit(100)
            )
          ),
        ]);
        setDonated(
          donSnap.docs
            .map((d) => d.data() as TransactionRecord)
            .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
        );
        setReceived(
          recSnap.docs
            .map((d) => d.data() as TransactionRecord)
            .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
        );
      } catch (err) {
        console.error('Error loading transactions:', err);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [firebaseUser?.uid]);

  const activeList = useMemo(() => {
    const source = tab === 'donated' ? donated : received;
    return source.filter((tx) => {
      if (searchId.trim() && !tx.id.toLowerCase().includes(searchId.trim().toLowerCase())) {
        return false;
      }
      if (statusFilter !== 'all' && tx.status !== statusFilter) {
        return false;
      }
      if (dateFilter) {
        const txDate = tx.createdAt?.toDate?.();
        if (!txDate) return false;
        const iso = txDate.toISOString().slice(0, 10);
        if (iso !== dateFilter) return false;
      }
      return true;
    });
  }, [tab, donated, received, searchId, statusFilter, dateFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          {t.history.title}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">{t.history.subtitle}</p>
      </div>

      {!firebaseUser ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <h2 className="text-lg font-semibold text-slate-900">Sign in to view your transaction history</h2>
          <p className="mt-2 text-sm text-slate-600">
            Track verified data transfers, pending requests, demo simulations, and audit logs.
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
              <button
                type="button"
                onClick={() => setTab('donated')}
                className={`rounded-md px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === 'donated'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.history.tabDonated} ({donated.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('received')}
                className={`rounded-md px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === 'received'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.history.tabReceived} ({received.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchId}
                  onChange={(e) => setSearchId(e.target.value)}
                  placeholder={t.history.searchPlaceholder}
                  className="rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-2 text-xs w-48 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
              >
                <option value="all">All statuses</option>
                <option value="Awaiting Transfer">Awaiting Transfer</option>
                <option value="Transfer Verification">Transfer Verification</option>
                <option value="Completed">Completed</option>
                <option value="Failed">Failed</option>
                <option value="Cancelled">Cancelled</option>
                <option value="Simulated (Demo Only)">Simulated (Demo Only)</option>
              </select>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-600 focus:outline-none"
              />
              {(searchId || statusFilter !== 'all' || dateFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchId('');
                    setStatusFilter('all');
                    setDateFilter('');
                  }}
                  className="text-xs font-medium text-blue-700 hover:underline px-2"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            {loading ? (
              <div className="p-8 text-sm text-slate-500">{t.common.loading}</div>
            ) : activeList.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">{t.history.noRecords}</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[720px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                    <tr>
                      <th className="py-3 px-4 text-left font-medium">Transaction ID</th>
                      <th className="py-3 px-4 text-left font-medium">
                        {tab === 'donated' ? 'Seeker' : 'Donor'}
                      </th>
                      <th className="py-3 px-4 text-right font-medium">{t.common.amount}</th>
                      <th className="py-3 px-4 text-left font-medium">{t.common.operator}</th>
                      <th className="py-3 px-4 text-left font-medium">{t.common.date}</th>
                      <th className="py-3 px-4 text-left font-medium">{t.common.status}</th>
                      {tab === 'donated' && (
                        <th className="py-3 px-4 text-right font-medium">Points</th>
                      )}
                      <th className="py-3 px-4 text-right font-medium">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeList.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-mono text-xs text-slate-900 whitespace-nowrap">
                          {tx.id}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700">
                          {tab === 'donated' ? tx.seekerName || 'Verified Seeker' : tx.donorName || 'Verified Donor'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums font-medium text-slate-900">
                          {formatDataAmount(tx.amountMb)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-700">{tx.operator}</td>
                        <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                          {formatTimestamp(tx.createdAt)}
                        </td>
                        <td className="py-3 px-4">
                          <StatusText status={tx.status} />
                        </td>
                        {tab === 'donated' && (
                          <td className="py-3 px-4 text-right font-mono text-xs tabular-nums font-medium text-emerald-700">
                            {tx.status === 'Completed' ? `${tx.rewardPoints} pts` : '0 pts'}
                          </td>
                        )}
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedTx(tx)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {selectedTx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
            <button
              type="button"
              onClick={() => {
                setSelectedTx(null);
                setReportOpen(false);
                setReportDetails('');
              }}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <h2 className="text-lg font-semibold text-slate-900">Transaction Details</h2>
            <p className="mt-0.5 font-mono text-xs text-slate-500">{selectedTx.id}</p>

            <dl className="mt-5 grid grid-cols-2 gap-4 text-xs border-y border-slate-100 py-4">
              <div>
                <dt className="text-slate-500">Status</dt>
                <dd className="mt-1"><StatusText status={selectedTx.status} /></dd>
              </div>
              <div>
                <dt className="text-slate-500">Data amount</dt>
                <dd className="mt-1 font-mono font-medium text-slate-900">{formatDataAmount(selectedTx.amountMb)}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Operator</dt>
                <dd className="mt-1 font-medium text-slate-900">{selectedTx.operator}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Reward points</dt>
                <dd className="mt-1 font-mono font-medium text-emerald-700">
                  {selectedTx.status === 'Completed' ? `${selectedTx.rewardPoints} pts` : '0 pts'}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-slate-500">Transfer method</dt>
                <dd className="mt-1 text-slate-800">{selectedTx.transferMethod || '—'}</dd>
              </div>
              {selectedTx.verificationNote && (
                <div className="col-span-2">
                  <dt className="text-slate-500">Verification note</dt>
                  <dd className="mt-1 text-slate-800">{selectedTx.verificationNote}</dd>
                </div>
              )}
            </dl>

            <div className="mt-4">
              <h3 className="text-xs font-semibold text-slate-900 mb-2">Audit trail</h3>
              {(selectedTx.auditTrail || []).length === 0 ? (
                <p className="text-xs text-slate-500">No status changes logged yet.</p>
              ) : (
                <ul className="space-y-2 max-h-40 overflow-y-auto">
                  {selectedTx.auditTrail?.map((entry, idx) => (
                    <li key={`${entry.at}-${idx}`} className="text-xs border-b border-slate-100 pb-2">
                      <div className="font-medium text-slate-800">{entry.status}</div>
                      <div className="text-slate-600">{entry.note}</div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                        {formatTimestamp(entry.at)}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              {!reportOpen ? (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[11px] text-slate-500">
                    Suspect unwanted or prohibited activity? Flag this user for admin review.
                  </p>
                  <button
                    type="button"
                    onClick={() => setReportOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100 shrink-0"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    Report Misuse
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 rounded-lg border border-rose-200 bg-rose-50/70 p-3.5">
                  <div className="text-xs font-semibold text-rose-950">
                    Report {selectedTx.donorId === firebaseUser?.uid ? selectedTx.seekerName || 'Seeker' : selectedTx.donorName || 'Donor'}
                  </div>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  >
                    {MISUSE_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    maxLength={600}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Briefly describe the unwanted activity or policy violation..."
                    className="w-full rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setReportOpen(false);
                        setReportDetails('');
                      }}
                      className="rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={reporting}
                      onClick={() => void handleSubmitMisuseReport(selectedTx)}
                      className="rounded-md bg-rose-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-800 disabled:opacity-60"
                    >
                      {reporting ? 'Submitting...' : 'Submit Report'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
