import {
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
  ShieldAlert,
  Ban,
} from 'lucide-react';

interface StatusTextProps {
  status: string;
  className?: string;
}

/**
 * Unboxed semantic status indicator with icon + explicit text label.
 * Avoids static pill capsules and hue-only state signaling.
 */
export function StatusText({ status, className = '' }: StatusTextProps) {
  const s = (status || '').toLowerCase();

  let color = 'text-slate-700';
  let Icon = Clock;

  if (
    s === 'verified' ||
    s === 'completed' ||
    s === 'approved' ||
    s === 'credited' ||
    s === 'resolved' ||
    s === 'accepted'
  ) {
    color = 'text-emerald-700';
    Icon = CheckCircle2;
  } else if (
    s === 'rejected' ||
    s === 'failed' ||
    s === 'cancelled' ||
    s === 'expired' ||
    s === 'verification rejected'
  ) {
    color = 'text-rose-700';
    Icon = XCircle;
  } else if (s === 'account restricted' || s === 'live transfer unavailable' || s === 'unsupported operator') {
    color = 'text-amber-700';
    Icon = Ban;
  } else if (s.includes('demo') || s.includes('simulated')) {
    color = 'text-blue-700';
    Icon = AlertCircle;
  } else if (
    s.includes('pending') ||
    s.includes('awaiting') ||
    s.includes('verification') ||
    s.includes('requested') ||
    s.includes('processing') ||
    s.includes('under review')
  ) {
    color = 'text-amber-700';
    Icon = Clock;
  } else if (s === 'not verified') {
    color = 'text-slate-600';
    Icon = ShieldAlert;
  } else if (s === 'available' || s === 'submitted' || s === 'matching' || s === 'match found' || s === 'open') {
    color = 'text-blue-700';
    Icon = Clock;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${color} ${className}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
