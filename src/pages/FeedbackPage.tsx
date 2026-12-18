import React, { useEffect, useState } from 'react';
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
import { Star, AlertCircle } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { StatusText } from '../components/StatusText';
import { AuthModal } from '../components/AuthModal';
import { formatTimestamp, generateDocId } from '../lib/constants';
import type { FeedbackCategory, FeedbackRecord } from '../types';

export function FeedbackPage() {
  const { firebaseUser, profile } = useAuth();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [history, setHistory] = useState<FeedbackRecord[]>([]);
  const [category, setCategory] = useState<FeedbackCategory>('feedback');
  const [rating, setRating] = useState<number>(5);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [authOpen, setAuthOpen] = useState(false);

  const loadHistory = async () => {
    if (!firebaseUser) return;
    try {
      const snap = await getDocs(
        query(collection(db, 'feedback'), where('uid', '==', firebaseUser.uid), limit(50))
      );
      setHistory(
        snap.docs
          .map((d) => d.data() as FeedbackRecord)
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
      );
    } catch (err) {
      console.error('Error loading feedback:', err);
    }
  };

  useEffect(() => {
    void loadHistory();
  }, [firebaseUser?.uid]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!firebaseUser || !profile) {
      setAuthOpen(true);
      return;
    }
    if (subject.trim().length < 2) {
      setErrorMsg('Please enter a short subject.');
      return;
    }
    if (message.trim().length < 5) {
      setErrorMsg('Please enter at least 5 characters in your message.');
      return;
    }

    setSubmitting(true);
    const id = generateDocId('FDB');
    try {
      await setDoc(doc(db, 'feedback', id), {
        id,
        uid: firebaseUser.uid,
        userName: profile.fullName.slice(0, 100),
        category,
        rating,
        subject: subject.trim().slice(0, 120),
        message: message.trim().slice(0, 1000),
        status: 'Open',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSubject('');
      setMessage('');
      setRating(5);
      showToast('Thank you! Your feedback has been submitted.', 'success');
      await loadHistory();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `feedback/${id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          {t.feedback.title}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">{t.feedback.subtitle}</p>
      </div>

      {!firebaseUser ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm text-slate-600 mb-4">Sign in to share feedback or submit a complaint.</p>
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            {t.nav.signIn}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="feedback">General feedback</option>
                <option value="suggestion">Feature suggestion</option>
                <option value="complaint">Complaint / dispute</option>
                <option value="bug">Technical issue</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Experience rating
              </label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRating(value)}
                    className="p-1 text-amber-500 hover:scale-105 transition-transform"
                    aria-label={`Rate ${value} out of 5`}
                  >
                    <Star
                      className={`h-5 w-5 ${
                        value <= rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-xs text-slate-600 font-mono tabular-nums">
                  {rating}/5
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
              <input
                type="text"
                required
                maxLength={120}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Message</label>
              <textarea
                rows={4}
                required
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share details so the team can help you quickly."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting ? t.common.loading : t.feedback.submitBtn}
            </button>
          </form>

          <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-sm font-semibold text-slate-900">{t.feedback.historyTitle}</h2>
            </div>
            {history.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">No feedback submitted yet.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {history.map((f) => (
                  <div key={f.id} className="p-5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{f.subject}</span>
                      <StatusText status={f.status} />
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      {f.id} · {f.category} · {formatTimestamp(f.createdAt)}
                      {f.rating ? ` · ${f.rating}/5` : ''}
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{f.message}</p>
                    {f.adminReply && (
                      <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-3 text-xs text-blue-950">
                        <strong>Admin reply:</strong> {f.adminReply}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
