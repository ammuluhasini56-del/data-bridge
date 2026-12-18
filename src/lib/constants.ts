import type { AppConfigDoc, OperatorDoc, OperatorName, OperatorPlanDoc } from '../types';

export const ADMIN_EMAIL = 'ammuluhasini56@gmail.com';

export const OPERATORS: OperatorName[] = ['Jio', 'Airtel', 'Vi', 'BSNL', 'Other'];

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export const DATA_PRESETS_MB = [
  { label: '100 MB', mb: 100 },
  { label: '250 MB', mb: 250 },
  { label: '500 MB', mb: 500 },
  { label: '1 GB', mb: 1024 },
  { label: '2 GB', mb: 2048 },
];

export const REWARD_REFERENCE_TABLE = [
  { label: '100 MB', mb: 100 },
  { label: '250 MB', mb: 250 },
  { label: '500 MB', mb: 500 },
  { label: '1 GB', mb: 1024 },
  { label: '2 GB', mb: 2048 },
  { label: '5 GB', mb: 5120 },
  { label: '10 GB', mb: 10240 },
];

export const REQUEST_PURPOSES = [
  'Online education',
  'Online classes',
  'Assignments and examinations',
  'Job applications',
  'Online interviews',
  'Skill development',
  'Communication',
  'Agricultural information',
  'Healthcare information',
  'Emergency internet requirement',
  'Other',
];

export const DEFAULT_APP_CONFIG: AppConfigDoc = {
  pointsPerGb: 10,
  minRedemptionPoints: 500,
  higherRedemptionPoints: 1000,
  conversionNote:
    'Points-to-recharge conversion is configurable by administrators once an authorized telecom recharge provider agreement is active. No fixed monetary value is assigned.',
};

export const DEFAULT_OPERATORS: OperatorDoc[] = [
  {
    id: 'jio',
    name: 'Jio',
    liveTransferSupported: false,
    supportedPlanTypes: ['postpaid', 'prepaid'],
    maxTransferMb: 0,
    supportLabel: 'Live Transfer Unavailable',
    transferMethodNote:
      'Reliance Jio does not expose a public, authorized API for peer-to-peer data transfers between unrelated customers. Demo simulation is available for testing only.',
  },
  {
    id: 'airtel',
    name: 'Airtel',
    liveTransferSupported: false,
    supportedPlanTypes: ['postpaid', 'prepaid'],
    maxTransferMb: 0,
    supportLabel: 'Live Transfer Unavailable',
    transferMethodNote:
      'Bharti Airtel does not provide an authorized third-party API for unrelated customer data sharing. Family-plan restrictions are never bypassed.',
  },
  {
    id: 'vi',
    name: 'Vi',
    liveTransferSupported: false,
    supportedPlanTypes: ['postpaid', 'prepaid'],
    maxTransferMb: 0,
    supportLabel: 'Live Transfer Unavailable',
    transferMethodNote:
      'Vodafone Idea (Vi) live peer data transfer integration is pending an official authorized partner API.',
  },
  {
    id: 'bsnl',
    name: 'BSNL',
    liveTransferSupported: false,
    supportedPlanTypes: ['prepaid', 'postpaid'],
    maxTransferMb: 0,
    supportLabel: 'Live Transfer Unavailable',
    transferMethodNote:
      'BSNL does not currently publish an open authorized API for cross-customer mobile data transfers.',
  },
  {
    id: 'other',
    name: 'Other',
    liveTransferSupported: false,
    supportedPlanTypes: ['prepaid', 'postpaid'],
    maxTransferMb: 0,
    supportLabel: 'Unsupported Operator',
    transferMethodNote:
      'Transfer capability must be verified and enabled by an administrator before live transfers can proceed.',
  },
];

export const DEFAULT_OPERATOR_PLANS: OperatorPlanDoc[] = [
  {
    id: 'jio-500',
    operatorId: 'jio',
    operatorName: 'Jio',
    name: 'Jio Data & Recharge Request (Standard Tier)',
    description: 'Submitted as a pending request to your verified Jio number once live recharge partner is active.',
    pointsRequired: 500,
    active: true,
  },
  {
    id: 'jio-1000',
    operatorId: 'jio',
    operatorName: 'Jio',
    name: 'Jio Extended Recharge Request (High Tier)',
    description: 'Higher-tier recharge request fulfilled after authorized provider confirmation.',
    pointsRequired: 1000,
    active: true,
  },
  {
    id: 'airtel-500',
    operatorId: 'airtel',
    operatorName: 'Airtel',
    name: 'Airtel Recharge Request (Standard Tier)',
    description: 'Pending approval workflow for your verified Airtel SIM.',
    pointsRequired: 500,
    active: true,
  },
  {
    id: 'airtel-1000',
    operatorId: 'airtel',
    operatorName: 'Airtel',
    name: 'Airtel Extended Recharge Request (High Tier)',
    description: 'Higher-tier recharge request for verified Airtel subscribers.',
    pointsRequired: 1000,
    active: true,
  },
  {
    id: 'vi-500',
    operatorId: 'vi',
    operatorName: 'Vi',
    name: 'Vi Recharge Request (Standard Tier)',
    description: 'Pending approval workflow for your verified Vi mobile number.',
    pointsRequired: 500,
    active: true,
  },
  {
    id: 'vi-1000',
    operatorId: 'vi',
    operatorName: 'Vi',
    name: 'Vi Extended Recharge Request (High Tier)',
    description: 'Higher-tier recharge request for verified Vi subscribers.',
    pointsRequired: 1000,
    active: true,
  },
  {
    id: 'bsnl-500',
    operatorId: 'bsnl',
    operatorName: 'BSNL',
    name: 'BSNL Recharge Request (Standard Tier)',
    description: 'Pending approval workflow for your verified BSNL SIM.',
    pointsRequired: 500,
    active: true,
  },
  {
    id: 'bsnl-1000',
    operatorId: 'bsnl',
    operatorName: 'BSNL',
    name: 'BSNL Extended Recharge Request (High Tier)',
    description: 'Higher-tier recharge request for verified BSNL subscribers.',
    pointsRequired: 1000,
    active: true,
  },
];

/**
 * Exact, non-inflated fractional reward calculation.
 * Base rule: 10 points per 1,024 MB (or exact 100 MB = 1 pt, 250 MB = 2.5 pts, 500 MB = 5 pts, 1 GB = 10 pts).
 * We treat preset 1000 MB steps or 1024 MB cleanly: exact MB / 100 * (pointsPerGb / 10)
 * when matching standard decimal packs (100/250/500), and 1024 -> 10 pts, 2048 -> 20 pts, 5120 -> 50 pts.
 */
export function calculateRewardPoints(amountMb: number, pointsPerGb = 10): number {
  if (!Number.isFinite(amountMb) || amountMb <= 0) return 0;
  // Standard binary GB multiples map cleanly to exact whole multiples
  if (amountMb % 1024 === 0) {
    return Number(((amountMb / 1024) * pointsPerGb).toFixed(2));
  }
  // Sub-GB decimal packs (100 MB = 1 pt, 250 MB = 2.5 pts, 500 MB = 5 pts)
  const raw = (amountMb / 1000) * pointsPerGb;
  // Truncate to 2 decimals without rounding up
  return Math.floor(raw * 100) / 100;
}

export function formatDataAmount(mb: number): string {
  if (!Number.isFinite(mb) || mb <= 0) return '0 MB';
  if (mb >= 1024 && mb % 1024 === 0) {
    return `${mb / 1024} GB`;
  }
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(2).replace(/\.?0+$/, '')} GB`;
  }
  return `${Math.round(mb)} MB`;
}

export function maskDisplayName(name: string): string {
  const parts = (name || 'User').trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  const time = Date.now().toString(36).toUpperCase().slice(-5);
  return `${prefix}-${time}-${rand}`;
}

export function formatTimestamp(ts?: { toDate?: () => Date } | string | null): string {
  if (!ts) return '—';
  const date = typeof ts === 'string' ? new Date(ts) : ts.toDate ? ts.toDate() : null;
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function sanitizeIdInput(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128);
}
