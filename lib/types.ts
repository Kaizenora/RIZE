export type BusinessStatus = "draft" | "active" | "paused" | "expired" | "deleted";
export type ReplyState =
  | "none"
  | "suggested"
  | "edited"
  | "copied"
  | "posted"
  | "dismissed"
  | "flagged";
export type ReviewSource = "qr_flow" | "manual" | "google_api";
export type FeedbackStatus = "unseen" | "seen";
export type SubscriptionStatus =
  | "trialing"
  | "active"
  | "expiring"
  | "expired"
  | "canceled";
export type PlanInterval = "monthly" | "yearly";
export type ReferralStatus = "pending" | "converted" | "void";
export type CreditKind = "earned" | "redeemed";
export type AiKind = "review_draft" | "reply_draft";
export type ReplyTone = "friendly" | "formal" | "casual";
export type ReplyLanguage = "english" | "hindi" | "marathi" | "hinglish";
export type AutoReplyMode = "off" | "four_five" | "all";

export interface Business {
  id: string;
  slug: string;
  name: string;
  ownerName: string;
  contactEmail: string;
  contactPhone: string | null;
  city: string | null;
  address: string | null;
  category: string | null;
  yearsAtShop: number | null;
  logoUrl: string | null;
  googleMapsUrl: string | null;
  googlePlaceId: string | null;
  writeReviewUrl: string | null;
  resolvedPlace: string | null;
  replyTone: ReplyTone;
  replyLanguage: ReplyLanguage;
  aboutBusiness: string | null;
  autoReplyMode: AutoReplyMode;
  gateMode: boolean;
  status: BusinessStatus;
  referralCode: string;
  referredBy: string | null;
  qrDirectToGoogle: boolean;
  isDemo: boolean;
  monthlyAiCapInr: number;
  createdAt: string;
  updatedAt: string;
}

export interface SlugRedirect {
  oldSlug: string;
  businessId: string;
  expiresAt: string;
}

export interface UserAccount {
  id: string;
  email: string;
  passwordHash: string;
  emailVerified: boolean;
  businessId: string;
  role: "owner" | "staff";
  isSuperAdmin: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
}

export interface BusinessChip {
  id: string;
  businessId: string;
  label: string;
  sentiment: "positive" | "negative";
  position: number;
}

export interface QrScan {
  id: string;
  businessId: string;
  sessionId: string;
  scannedAt: string;
  deviceType: "mobile" | "tablet" | "desktop";
  userAgent: string | null;
  ipHash: string | null;
  isTest: boolean;
  whatHappened: string;
  resultBadge: "Posted" | "Feedback" | "Copied" | "Dropped";
}

export type DraftStatus =
  | "rated"
  | "generated"
  | "copied"
  | "opened_google"
  | "posted"
  | "feedback_sent"
  | "abandoned";

export interface ReviewDraft {
  id: string;
  businessId: string;
  scanId: string | null;
  rating: number;
  chips: string[];
  ownWords: string | null;
  language: ReplyLanguage;
  draftText: string | null;
  finalText: string | null;
  status: DraftStatus;
  generationCount: number;
  copiedAt: string | null;
  openedGoogleAt: string | null;
  markedPostedAt: string | null;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  businessId: string;
  source: ReviewSource;
  externalReviewId: string | null;
  draftId: string | null;
  reviewerName: string;
  rating: number;
  comment: string | null;
  reviewedAt: string;
  replyState: ReplyState;
  suggestedReply: string | null;
  replyText: string | null;
  replyPostedAt: string | null;
  replyPostedVia: "manual" | "api" | null;
  reportedAt: string | null;
  reportCount: number;
  createdAt: string;
}

export interface FeedbackItem {
  id: string;
  businessId: string;
  scanId: string | null;
  rating: number;
  tags: string[];
  message: string;
  customerName: string | null;
  customerPhone: string | null;
  status: FeedbackStatus;
  seenAt: string | null;
  internalNote: string | null;
  createdAt: string;
}

export interface PlanTier {
  id: string;
  code: "monthly" | "yearly" | "yearly_multi";
  name: string;
  priceInr: number;
  interval: PlanInterval;
  outletLimit: number;
  active: boolean;
  tagline: string;
  features: string[];
}

export interface Subscription {
  id: string;
  businessId: string;
  planId: string;
  status: SubscriptionStatus;
  startedAt: string;
  endsAt: string;
  amountInr: number | null;
  creditUsedInr: number;
  paymentRef: string | null;
  paymentMode: "razorpay" | "upi_manual" | "admin";
  createdBy: string | null;
  createdAt: string;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  businessId: string;
  businessName: string;
  planName: string;
  date: string;
  reference: string;
  amountInr: number;
  status: "Paid" | "Failed" | "Refunded" | "Pending";
  attemptCount?: number;
  failureReason?: string;
  refundReason?: string;
}

export interface ReferralRecord {
  id: string;
  referrerBusinessId: string;
  refereeBusinessId: string | null;
  code: string;
  status: ReferralStatus;
  creditPercent: number;
  creditAmountInr: number | null;
  convertedAt: string | null;
  createdAt: string;
}

export interface CreditLedgerEntry {
  id: string;
  businessId: string;
  kind: CreditKind;
  amountInr: number;
  referralId: string | null;
  note: string | null;
  createdAt: string;
}

export interface AiGenerationLog {
  id: string;
  businessId: string;
  kind: AiKind;
  model: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  output: string;
  flagged: boolean;
  costInr: number;
  createdAt: string;
}

export interface BusinessAccountNote {
  id: string;
  businessId: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface SupportMessage {
  id: string;
  sender: "owner" | "admin";
  senderName: string;
  body: string;
  timestampLabel: string;
  createdAt: string;
}

export interface SupportThread {
  id: string;
  businessId: string;
  businessName: string;
  ownerName: string;
  ownerEmail: string;
  city: string;
  planSummary: string;
  subject: string;
  ageLabel: string;
  unread: boolean;
  resolved: boolean;
  messages: SupportMessage[];
}

export interface AdminTeamMember {
  id: string;
  name: string;
  role: "Owner" | "Support" | "Finance" | "Engineer";
  email: string;
  canTouch: string;
  twoFactorState: "2FA on" | "2FA pending";
}

export interface AdminFeatureFlag {
  key: string;
  label: string;
  description: string;
  enabled: boolean;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  businessId: string | null;
  action: string;
  payload: Record<string, string | number | boolean | null>;
  createdAt: string;
}

export interface EmailOtpRecord {
  email: string;
  code: string;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

export interface RateLimitBucket {
  key: string;
  count: number;
  resetAt: number;
  lockedUntil: number | null;
}
