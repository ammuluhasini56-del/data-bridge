import { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Bell, Check, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, isOfflineError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { AuthModal } from '../components/AuthModal';
import { formatTimestamp } from '../lib/constants';
import type { NotificationRecord } from '../types';

export function NotificationsPage() {
  const { firebaseUser, authReady } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const uid = firebaseUser?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    setLoading(true);
    const q = query(
      collection(db, 'notifications'),
      where('uid', '==', uid),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as NotificationRecord)
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setItems(list);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        if (isOfflineError(error)) {
          console.warn('Notifications page waiting for Firestore connection.');
          return;
        }
        handleFirestoreError(error, OperationType.LIST, 'notifications');
      }
    );
    return unsub;
  }, [authReady, uid]);

  const markRead = async (item: NotificationRecord) => {
    try {
      await updateDoc(doc(db, 'notifications', item.id), { read: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${item.id}`);
    }
  };

  const markAllRead = async () => {
    const unread = items.filter((i) => !i.read);
    try {
      await Promise.all(
        unread.map((i) => updateDoc(doc(db, 'notifications', i.id), { read: true }))
      );
      showToast('All notifications marked as read.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'notifications');
    }
  };

  const remove = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'notifications', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `notifications/${id}`);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {t.nav.notifications}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Match proposals, consent updates, verification changes, and reward notifications.
          </p>
        </div>
        {items.some((i) => !i.read) && (
          <button
            type="button"
            onClick={() => void markAllRead()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Check className="h-3.5 w-3.5" />
            Mark all read
          </button>
        )}
      </div>

      {!firebaseUser ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            {t.nav.signIn}
          </button>
        </div>
      ) : loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
          {t.common.loading}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center space-y-2">
          <Bell className="h-6 w-6 text-slate-300 mx-auto" />
          <p className="text-sm text-slate-600">You have no notifications right now.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
          {items.map((n) => (
            <div
              key={n.id}
              className={`p-5 flex items-start justify-between gap-4 transition-colors ${
                n.read ? 'bg-white' : 'bg-blue-50/40'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">{n.title}</span>
                  {!n.read && (
                    <span className="text-[11px] font-medium text-blue-700">· New</span>
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{n.body}</p>
                <div className="text-[11px] text-slate-400 font-mono">
                  {n.type} · {formatTimestamp(n.createdAt)}
                  {n.referenceId ? ` · ${n.referenceId}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!n.read && (
                  <button
                    type="button"
                    onClick={() => void markRead(n)}
                    className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void remove(n.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-700"
                  aria-label="Delete notification"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
