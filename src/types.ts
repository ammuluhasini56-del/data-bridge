import { Timestamp } from 'firebase/firestore';

export type LanguageCode = 'en' | 'te' | 'hi';

export type OperatorName = 'Jio' | 'Airtel' | 'Vi' | 'BSNL' | 'Other';

export type PlanType = 'prepaid' | 'postpaid';

export type AccountMode = 'donor' | 'seeker' | 'both';

export type VerificationStatus =
  | 'Not Verified'
  | 'Verification Pending'
  | 'Verified'
  | 'Verification Rejected'
  | 'Account Restricted';

export type DonationStatus =
  | 'Available'
  | 'Matching'
  | 'Matched'
  | 'Accepted'
  | 'Awaiting Transfer'
  | 'Transfer Verification'
  | 'Completed'
  | 'Cancelled'
  | 'Failed'
  | 'Expired';

export type RequestStatus =
  | 'Submitted'
  | 'Matching'
  | 'Match Found'
  | 'Awaiting Donor Acceptance'
  | 'Accepted'
  | 'Awaiting Transfer'
  | 'Transfer Verification'
  | 'Completed'
  | 'Rejected'
  | 'Cancelled'
  | 'Expired'
  | 'Failed';

export type RequestUrgency = 'standard' | 'soon' | 'urgent' | 'emergency';

export type MatchConsent = 'pending' | 'accepted' | 'rejected';

export type MatchStatus =
  | 'Proposed'
  | 'Awaiting Both Consents'
  | 'Approved'
  | 'Transfer Pending'
  | 'Completed'
  | 'Rejected'
  | 'Cancelled'
  | 'Operator Unavailable';

export type TransactionStatus =
  | 'Awaiting Transfer'
  | 'Transfer Verification'
  | 'Completed'
  | 'Failed'
  | 'Cancelled'
  | 'Simulated (Demo Only)';

export type RechargeStatus =
  | 'Requested'
  | 'Pending Approval'
  | 'Processing'
  | 'Completed'
  | 'Rejected'
  | 'Failed'
  | 'Refunded';

export type FeedbackCategory = 'feedback' | 'complaint' | 'suggestion' | 'bug';

export type FeedbackStatus = 'Open' | 'Under Review' | 'Resolved' | 'Closed';

export interface NotificationPrefs {
  matches: boolean;
  transfers: boolean;
  rewards: boolean;
  redemptions: boolean;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  mobileNumber?: string;
  state?: string;
  district?: string;
  cityOrVillage?: string;
  language: LanguageCode;
  operator: OperatorName;
  accountMode: AccountMode;
  verificationStatus: VerificationStatus;
  mobileVerified?: boolean;
  emailVerified?: boolean;
  photoURL?: string;
  notificationPrefs?: NotificationPrefs;
  privacyShowLocation?: boolean;
  adminNote?: string;
  totalDataDonatedMb?: number;
  totalDataReceivedMb?: number;
  successfulTransactions?: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface DonationRecord {
  id: string;
  donorId: string;
  donorName: string;
  state: string;
  district: string;
  cityOrVillage?: string;
  operator: OperatorName;
  planType: PlanType;
  amountMb: number;
  eligibleLimitMb: number;
  validity?: string;
  availability?: string;
  message?: string;
  consentAccepted: boolean;
  isDemo: boolean;
  status: DonationStatus;
  matchedRequestId?: string;
  matchedSeekerId?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface DataRequestRecord {
  id: string;
  seekerId: string;
  seekerName: string;
  state: string;
  district: string;
  cityOrVillage?: string;
  operator: OperatorName;
  amountMb: number;
  purpose: string;
  description: string;
  urgency: RequestUrgency;
  requiredDate?: string;
  consentAccepted: boolean;
  isDemo: boolean;
  status: RequestStatus;
  matchedDonationId?: string;
  matchedDonorId?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface MatchRecord {
  id: string;
  donationId: string;
  requestId: string;
  donorId: string;
  seekerId: string;
  donorName?: string;
  seekerName?: string;
  operator: OperatorName;
  amountMb: number;
  score: number;
  reasons?: string[];
  donorConsent: MatchConsent;
  seekerConsent: MatchConsent;
  operatorSupported: boolean;
  isDemo: boolean;
  status: MatchStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface AuditEntry {
  status: string;
  note: string;
  at: string;
}

export interface TransactionRecord {
  id: string;
  matchId: string;
  donationId?: string;
  requestId?: string;
  donorId: string;
  seekerId: string;
  donorName?: string;
  seekerName?: string;
  operator: OperatorName;
  amountMb: number;
  rewardPoints: number;
  status: TransactionStatus;
  isDemo: boolean;
  transferMethod?: string;
  verificationNote?: string;
  auditTrail?: AuditEntry[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface WalletRecord {
  uid: string;
  balancePoints: number;
  totalEarnedPoints: number;
  totalRedeemedPoints: number;
  pendingPoints: number;
  updatedAt: Timestamp;
}

export interface PointTransactionRecord {
  id: string;
  uid: string;
  type: 'earn' | 'redeem' | 'refund' | 'adjustment';
  points: number;
  referenceId: string;
  description: string;
  status: 'credited' | 'deducted' | 'refunded' | 'pending';
  createdAt: Timestamp;
}

export interface RechargeRequestRecord {
  id: string;
  uid: string;
  userName?: string;
  mobileNumber: string;
  operator: OperatorName;
  planId?: string;
  planName: string;
  pointsRequired: number;
  status: RechargeStatus;
  adminNote?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface NotificationRecord {
  id: string;
  uid: string;
  title: string;
  body: string;
  type: string;
  referenceId?: string;
  read: boolean;
  createdAt: Timestamp;
}

export interface OperatorDoc {
  id: string;
  name: string;
  liveTransferSupported: boolean;
  supportedPlanTypes?: string[];
  maxTransferMb?: number;
  transferMethodNote?: string;
  supportLabel: string;
  updatedAt?: Timestamp;
}

export interface OperatorPlanDoc {
  id: string;
  operatorId: string;
  operatorName: string;
  name: string;
  description?: string;
  pointsRequired: number;
  active: boolean;
  updatedAt?: Timestamp;
}

export interface AppConfigDoc {
  pointsPerGb: number;
  minRedemptionPoints: number;
  higherRedemptionPoints: number;
  conversionNote?: string;
  updatedAt?: Timestamp;
}

export interface FeedbackRecord {
  id: string;
  uid: string;
  userName: string;
  category: FeedbackCategory;
  rating?: number;
  subject: string;
  message: string;
  status: FeedbackStatus;
  adminReply?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface AdminLogRecord {
  id: string;
  adminId: string;
  adminEmail: string;
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
  createdAt: Timestamp;
}
