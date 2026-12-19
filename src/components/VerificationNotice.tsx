import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowRight, Clock, Ban } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export function VerificationNotice() {
  const { profile } = useAuth();
  const { t } = useLanguage();

  if (!profile || profile.verificationStatus === 'Verified') return null;

  const isRestricted = profile.verificationStatus === 'Account Restricted';
  const isPending = profile.verificationStatus === 'Verification Pending';

  if (isRestricted) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Ban className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-rose-950">Account Restricted</h3>
            <p className="mt-1 text-xs text-rose-900/90 leading-relaxed max-w-2xl">
              Your account has been restricted by an administrator due to a policy violation or misuse report. You cannot donate, request, match, or redeem points while restricted.
              {profile.adminNote ? ` Reason: ${profile.adminNote}` : ''}
            </p>
          </div>
        </div>
        <Link
          to="/feedback"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-800 px-4 py-2 text-xs font-medium text-white hover:bg-rose-900 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Contact Support</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        {isPending ? (
          <Clock className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
        ) : (
          <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
        )}
        <div>
          <h3 className="text-sm font-semibold text-amber-950">
            {isPending ? t.verification.pendingTitle : t.verification.requiredTitle}
          </h3>
          <p className="mt-1 text-xs text-amber-900/90 leading-relaxed max-w-2xl">
            {isPending ? t.verification.pendingBody : t.verification.requiredBody}
          </p>
        </div>
      </div>
      <Link
        to="/profile"
        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-900 px-4 py-2 text-xs font-medium text-white hover:bg-amber-950 transition-colors whitespace-nowrap shrink-0"
      >
        <span>{t.verification.goToProfile}</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
