import fs from "fs";
import path from "path";
import crypto from "crypto";
import { hashPassword } from "./auth";
import { computeDaysLeftIst, getChipsForCategory, slugifyShopName, generateReferralCode } from "./format";
import type {
  AdminFeatureFlag,
  AdminTeamMember,
  AiGenerationLog,
  AuditLogEntry,
  Business,
  BusinessAccountNote,
  BusinessChip,
  CreditLedgerEntry,
  EmailOtpRecord,
  FeedbackItem,
  InvoiceRecord,
  PlanTier,
  QrScan,
  RateLimitBucket,
  ReferralRecord,
  ReviewDraft,
  ReviewItem,
  SlugRedirect,
  Subscription,
  SupportThread,
  UserAccount,
} from "./types";

export interface StoreState {
  businesses: Business[];
  slugRedirects: SlugRedirect[];
  users: UserAccount[];
  chips: BusinessChip[];
  qrScans: QrScan[];
  reviewDrafts: ReviewDraft[];
  reviews: ReviewItem[];
  feedback: FeedbackItem[];
  plans: PlanTier[];
  subscriptions: Subscription[];
  invoices: InvoiceRecord[];
  referrals: ReferralRecord[];
  creditLedger: CreditLedgerEntry[];
  aiGenerations: AiGenerationLog[];
  accountNotes: BusinessAccountNote[];
  supportThreads: SupportThread[];
  adminTeam: AdminTeamMember[];
  featureFlags: AdminFeatureFlag[];
  auditLogs: AuditLogEntry[];
  emailOtps: EmailOtpRecord[];
  rateLimits: RateLimitBucket[];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "reviewzy-v3-store.json");

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 3600_000).toISOString();
}

function daysFromNowIso(days: number): string {
  return new Date(Date.now() + days * 86400_000).toISOString();
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 86400_000).toISOString();
}

function buildSeedState(): StoreState {
  const defaultPasswordHash = hashPassword("reviewzy123");
  const adminPasswordHash = hashPassword("admin1234");

  const businesses: Business[] = [
    {
      id: "biz_chandukaka",
      slug: "demo-counter",
      name: "Counter Showroom",
      ownerName: "Alex",
      contactEmail: "alex@rize.app",
      contactPhone: "+91 98220 41763",
      city: "Pune",
      address: "1542, Laxmi Road, Shagun Chowk, Pune 411002",
      category: "jewellery",
      yearsAtShop: 42,
      logoUrl: null,
      googleMapsUrl: "https://maps.app.goo.gl/counter-showroom",
      googlePlaceId: "ChIJN1t_tDeuEmsRUsoyG83frY4",
      writeReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4",
      resolvedPlace: "Counter Showroom",
      replyTone: "friendly",
      replyLanguage: "english",
      aboutBusiness:
        "Family showroom on Laxmi Road since 1978. Hallmarked jewellery, transparent billing, exchange within 15 days with the bill.",
      autoReplyMode: "off",
      gateMode: true,
      status: "active",
      referralCode: "ALEX24",
      referredBy: null,
      qrDirectToGoogle: false,
      isDemo: false,
      monthlyAiCapInr: 250,
      createdAt: daysAgoIso(68),
      updatedAt: hoursAgoIso(2),
    },
    {
      id: "biz_nakoda",
      slug: "nakoda-sweets",
      name: "Nakoda Sweets",
      ownerName: "Ramesh Nakoda",
      contactEmail: "ramesh@nakodasweets.in",
      contactPhone: "+91 98231 55201",
      city: "Ahilyanagar",
      address: "MG Road, Near Market Yard, Ahilyanagar 414001",
      category: "bakery",
      yearsAtShop: 19,
      logoUrl: null,
      googleMapsUrl: "https://maps.app.goo.gl/nakoda-sweets",
      googlePlaceId: "ChIJNakodaSweets01",
      writeReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJNakodaSweets01",
      resolvedPlace: "Nakoda Sweets",
      replyTone: "friendly",
      replyLanguage: "english",
      aboutBusiness: "Fresh mithai, farsan and dry fruit boxes made daily in pure ghee.",
      autoReplyMode: "off",
      gateMode: true,
      status: "active",
      referralCode: "NAKODA24",
      referredBy: "biz_chandukaka",
      qrDirectToGoogle: false,
      isDemo: false,
      monthlyAiCapInr: 300,
      createdAt: daysAgoIso(36),
      updatedAt: hoursAgoIso(5),
    },
    {
      id: "biz_shivaji",
      slug: "shivaji-optics",
      name: "Shivaji Optics",
      ownerName: "Amit Shah",
      contactEmail: "amit@shivajioptics.in",
      contactPhone: "+91 97650 88412",
      city: "Pune",
      address: "FC Road, Shivajinagar, Pune 411004",
      category: "other",
      yearsAtShop: 15,
      logoUrl: null,
      googleMapsUrl: "https://maps.app.goo.gl/shivaji-optics",
      googlePlaceId: "ChIJShivajiOptics02",
      writeReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJShivajiOptics02",
      resolvedPlace: "Shivaji Optics",
      replyTone: "formal",
      replyLanguage: "english",
      aboutBusiness: "Precision eye testing and prescription eyewear on Fergusson College Road.",
      autoReplyMode: "off",
      gateMode: true,
      status: "active",
      referralCode: "AMIT58",
      referredBy: null,
      qrDirectToGoogle: false,
      isDemo: false,
      monthlyAiCapInr: 250,
      createdAt: daysAgoIso(55),
      updatedAt: hoursAgoIso(12),
    },
    {
      id: "biz_glow",
      slug: "glow-studio",
      name: "Glow Studio",
      ownerName: "Sana Shaikh",
      contactEmail: "sana@glowstudio.in",
      contactPhone: "+91 98901 33410",
      city: "Nashik",
      address: "College Road, Nashik 422005",
      category: "salon",
      yearsAtShop: 6,
      logoUrl: null,
      googleMapsUrl: "https://maps.app.goo.gl/glow-studio",
      googlePlaceId: "ChIJGlowStudio03",
      writeReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJGlowStudio03",
      resolvedPlace: "Glow Studio",
      replyTone: "casual",
      replyLanguage: "english",
      aboutBusiness: "Hair, skin and bridal studio on College Road, Nashik.",
      autoReplyMode: "off",
      gateMode: true,
      status: "active",
      referralCode: "SANA12",
      referredBy: null,
      qrDirectToGoogle: false,
      isDemo: false,
      monthlyAiCapInr: 150,
      createdAt: daysAgoIso(10),
      updatedAt: daysAgoIso(1),
    },
    {
      id: "biz_maruti",
      slug: "maruti-auto-care",
      name: "Maruti Auto Care",
      ownerName: "Prakash More",
      contactEmail: "prakash@marutiautocare.in",
      contactPhone: "+91 94220 77812",
      city: "Solapur",
      address: "Hotgi Road, Solapur 413003",
      category: "auto",
      yearsAtShop: 11,
      logoUrl: null,
      googleMapsUrl: "https://maps.app.goo.gl/maruti-auto",
      googlePlaceId: "ChIJMarutiAuto04",
      writeReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJMarutiAuto04",
      resolvedPlace: "Maruti Auto Care",
      replyTone: "friendly",
      replyLanguage: "hinglish",
      aboutBusiness: "Multi-brand car service, AC work and wheel alignment.",
      autoReplyMode: "off",
      gateMode: true,
      status: "expired",
      referralCode: "MARUTI99",
      referredBy: null,
      qrDirectToGoogle: false,
      isDemo: false,
      monthlyAiCapInr: 250,
      createdAt: daysAgoIso(85),
      updatedAt: daysAgoIso(3),
    },
    {
      id: "biz_samarth",
      slug: "samarth-dairy",
      name: "Samarth Dairy",
      ownerName: "Nilesh Jadhav",
      contactEmail: "nilesh@samarthdairy.in",
      contactPhone: "+91 99210 61209",
      city: "Pune",
      address: "Kothrud Stand, Pune 411038",
      category: "grocery",
      yearsAtShop: 9,
      logoUrl: null,
      googleMapsUrl: "https://maps.app.goo.gl/samarth-dairy",
      googlePlaceId: "ChIJSamarthDairy05",
      writeReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJSamarthDairy05",
      resolvedPlace: "Samarth Dairy",
      replyTone: "friendly",
      replyLanguage: "marathi",
      aboutBusiness: "Fresh A2 milk, paneer, curd and lassi daily from 6 am.",
      autoReplyMode: "off",
      gateMode: true,
      status: "active",
      referralCode: "NILESH9",
      referredBy: "biz_kirti",
      qrDirectToGoogle: false,
      isDemo: false,
      monthlyAiCapInr: 150,
      createdAt: daysAgoIso(11),
      updatedAt: daysAgoIso(1),
    },
    {
      id: "biz_kirti",
      slug: "kirti-textiles",
      name: "Kirti Textiles",
      ownerName: "Meera Kulkarni",
      contactEmail: "meera@kirtitextiles.in",
      contactPhone: "+91 98225 14099",
      city: "Ichalkaranji",
      address: "Station Road, Ichalkaranji 416115",
      category: "clothing",
      yearsAtShop: 28,
      logoUrl: null,
      googleMapsUrl: "https://maps.app.goo.gl/kirti-textiles",
      googlePlaceId: "ChIJKirtiTextiles06",
      writeReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJKirtiTextiles06",
      resolvedPlace: "Kirti Textiles",
      replyTone: "formal",
      replyLanguage: "english",
      aboutBusiness: "Handloom cotton, silk sarees and shirting fabrics.",
      autoReplyMode: "off",
      gateMode: true,
      status: "active",
      referralCode: "MEERA7",
      referredBy: null,
      qrDirectToGoogle: false,
      isDemo: false,
      monthlyAiCapInr: 250,
      createdAt: daysAgoIso(22),
      updatedAt: daysAgoIso(2),
    },
    {
      id: "biz_anand",
      slug: "anand-cycle-mart",
      name: "Anand Cycle Mart",
      ownerName: "Sagar Pawar",
      contactEmail: "sagar@anandcycles.in",
      contactPhone: "+91 98600 90123",
      city: "Satara",
      address: "Powai Naka, Satara 415001",
      category: "other",
      yearsAtShop: 31,
      logoUrl: null,
      googleMapsUrl: "https://maps.app.goo.gl/anand-cycles",
      googlePlaceId: "ChIJAnandCycle07",
      writeReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJAnandCycle07",
      resolvedPlace: "Anand Cycle Mart",
      replyTone: "friendly",
      replyLanguage: "english",
      aboutBusiness: "Bicycles, kids cycles and genuine spare parts with service bay.",
      autoReplyMode: "off",
      gateMode: true,
      status: "active",
      referralCode: "SAGAR3",
      referredBy: "biz_chandukaka",
      qrDirectToGoogle: false,
      isDemo: false,
      monthlyAiCapInr: 250,
      createdAt: daysAgoIso(74),
      updatedAt: daysAgoIso(1),
    },
    {
      id: "biz_demo",
      slug: "demo-jewellers",
      name: "Pune Demo Counter",
      ownerName: "Siddharth Gadhave",
      contactEmail: "demo@rize.app",
      contactPhone: "+91 98000 00000",
      city: "Pune",
      address: "JM Road, Pune 411004",
      category: "jewellery",
      yearsAtShop: 10,
      logoUrl: null,
      googleMapsUrl: "https://maps.app.goo.gl/demo",
      googlePlaceId: "ChIJDemoPlace00",
      writeReviewUrl: "https://search.google.com/local/writereview?placeid=ChIJDemoPlace00",
      resolvedPlace: "Pune Demo Counter",
      replyTone: "friendly",
      replyLanguage: "english",
      aboutBusiness: "Demo shop for live walk-throughs. Excluded from admin counts.",
      autoReplyMode: "off",
      gateMode: true,
      status: "active",
      referralCode: "DEMO01",
      referredBy: null,
      qrDirectToGoogle: false,
      isDemo: true,
      monthlyAiCapInr: 250,
      createdAt: daysAgoIso(90),
      updatedAt: daysAgoIso(1),
    },
  ];

  const users: UserAccount[] = [
    {
      id: "usr_kiran",
      email: "alex@rize.app",
      passwordHash: defaultPasswordHash,
      emailVerified: true,
      businessId: "biz_chandukaka",
      role: "owner",
      isSuperAdmin: true,
      twoFactorEnabled: true,
      createdAt: daysAgoIso(68),
    },
    {
      id: "usr_ops",
      email: "ops@rize.app",
      passwordHash: adminPasswordHash,
      emailVerified: true,
      businessId: "biz_chandukaka",
      role: "owner",
      isSuperAdmin: true,
      twoFactorEnabled: true,
      createdAt: daysAgoIso(120),
    },
  ];

  const chips: BusinessChip[] = [];
  for (const biz of businesses) {
    const defaults = getChipsForCategory(biz.category);
    defaults.forEach((c, idx) => {
      chips.push({
        id: `chip_${biz.id}_${idx + 1}`,
        businessId: biz.id,
        label: c.label,
        sentiment: c.sentiment,
        position: idx,
      });
    });
  }

  const plans: PlanTier[] = [
    {
      id: "plan_monthly",
      code: "monthly",
      name: "Monthly",
      priceInr: 300,
      interval: "monthly",
      outletLimit: 1,
      active: true,
      tagline: "Cancel whenever. Good for trying the counter for a month.",
      features: ["1 shop", "Unlimited QR scans", "AI drafts and replies"],
    },
    {
      id: "plan_yearly",
      code: "yearly",
      name: "Yearly",
      priceInr: 3000,
      interval: "yearly",
      outletLimit: 1,
      active: true,
      tagline: "Two months free. Most shops pick this after the trial.",
      features: ["1 shop", "Unlimited QR scans", "AI drafts and replies", "Print card set"],
    },
    {
      id: "plan_yearly_multi",
      code: "yearly_multi",
      name: "Multi-outlet",
      priceInr: 200,
      interval: "monthly",
      outletLimit: 3,
      active: true,
      tagline: "For 3 or more outlets, billed together on one invoice.",
      features: ["3 shops or more", "Shared reply tone", "One invoice", "Priority support"],
    },
  ];

  const subscriptions: Subscription[] = [
    {
      id: "sub_chandukaka",
      businessId: "biz_chandukaka",
      planId: "plan_yearly",
      status: "active",
      startedAt: daysAgoIso(7),
      endsAt: daysFromNowIso(358),
      amountInr: 3000,
      creditUsedInr: 720,
      paymentRef: "UPI ref 4471902",
      paymentMode: "upi_manual",
      createdBy: "usr_kiran",
      createdAt: daysAgoIso(7),
    },
    {
      id: "sub_nakoda",
      businessId: "biz_nakoda",
      planId: "plan_monthly",
      status: "active",
      startedAt: daysAgoIso(18),
      endsAt: daysFromNowIso(12),
      amountInr: 300,
      creditUsedInr: 0,
      paymentRef: "UPI ref 8812031",
      paymentMode: "upi_manual",
      createdBy: null,
      createdAt: daysAgoIso(18),
    },
    {
      id: "sub_shivaji",
      businessId: "biz_shivaji",
      planId: "plan_yearly",
      status: "active",
      startedAt: daysAgoIso(64),
      endsAt: daysFromNowIso(301),
      amountInr: 3000,
      creditUsedInr: 0,
      paymentRef: "RZP_99123",
      paymentMode: "razorpay",
      createdBy: null,
      createdAt: daysAgoIso(64),
    },
    {
      id: "sub_glow",
      businessId: "biz_glow",
      planId: "plan_monthly",
      status: "trialing",
      startedAt: daysAgoIso(10),
      endsAt: daysFromNowIso(4),
      amountInr: 0,
      creditUsedInr: 0,
      paymentRef: null,
      paymentMode: "admin",
      createdBy: null,
      createdAt: daysAgoIso(10),
    },
    {
      id: "sub_maruti",
      businessId: "biz_maruti",
      planId: "plan_monthly",
      status: "expired",
      startedAt: daysAgoIso(38),
      endsAt: daysAgoIso(8),
      amountInr: 300,
      creditUsedInr: 0,
      paymentRef: "RZP_11022",
      paymentMode: "razorpay",
      createdBy: null,
      createdAt: daysAgoIso(38),
    },
    {
      id: "sub_samarth",
      businessId: "biz_samarth",
      planId: "plan_monthly",
      status: "trialing",
      startedAt: daysAgoIso(3),
      endsAt: daysFromNowIso(11),
      amountInr: 0,
      creditUsedInr: 0,
      paymentRef: null,
      paymentMode: "admin",
      createdBy: null,
      createdAt: daysAgoIso(3),
    },
    {
      id: "sub_kirti",
      businessId: "biz_kirti",
      planId: "plan_monthly",
      status: "active",
      startedAt: daysAgoIso(22),
      endsAt: daysFromNowIso(8),
      amountInr: 300,
      creditUsedInr: 0,
      paymentRef: "UPI ref 112093",
      paymentMode: "upi_manual",
      createdBy: null,
      createdAt: daysAgoIso(22),
    },
    {
      id: "sub_anand",
      businessId: "biz_anand",
      planId: "plan_yearly",
      status: "active",
      startedAt: daysAgoIso(9),
      endsAt: daysFromNowIso(356),
      amountInr: 3000,
      creditUsedInr: 0,
      paymentRef: "UPI ref 661092",
      paymentMode: "upi_manual",
      createdBy: null,
      createdAt: daysAgoIso(9),
    },
  ];

  // 36 non-test scans for Chandukaka Jewels (6 today, 36 this month)
  const recentChandukakaScans: QrScan[] = [
    {
      id: "scan_ck_1",
      businessId: "biz_chandukaka",
      sessionId: "sess_ck_01",
      scannedAt: hoursAgoIso(0.5),
      deviceType: "mobile",
      userAgent: "Android · Chrome",
      ipHash: "hash_01",
      isTest: false,
      whatHappened: "Rated 5, copied and opened Google",
      resultBadge: "Posted",
    },
    {
      id: "scan_ck_2",
      businessId: "biz_chandukaka",
      sessionId: "sess_ck_02",
      scannedAt: hoursAgoIso(1.1),
      deviceType: "mobile",
      userAgent: "iPhone · Safari",
      ipHash: "hash_02",
      isTest: false,
      whatHappened: "Rated 2, sent a private message",
      resultBadge: "Feedback",
    },
    {
      id: "scan_ck_3",
      businessId: "biz_chandukaka",
      sessionId: "sess_ck_03",
      scannedAt: hoursAgoIso(1.6),
      deviceType: "mobile",
      userAgent: "Android · Chrome",
      ipHash: "hash_03",
      isTest: false,
      whatHappened: "Rated 5, draft copied",
      resultBadge: "Copied",
    },
    {
      id: "scan_ck_4",
      businessId: "biz_chandukaka",
      sessionId: "sess_ck_04",
      scannedAt: hoursAgoIso(2.2),
      deviceType: "mobile",
      userAgent: "Android · Chrome",
      ipHash: "hash_04",
      isTest: false,
      whatHappened: "Rated 4, wrote a review",
      resultBadge: "Posted",
    },
    {
      id: "scan_ck_5",
      businessId: "biz_chandukaka",
      sessionId: "sess_ck_05",
      scannedAt: hoursAgoIso(3.1),
      deviceType: "mobile",
      userAgent: "iPhone · Safari",
      ipHash: "hash_05",
      isTest: false,
      whatHappened: "Opened, left at the star screen",
      resultBadge: "Dropped",
    },
  ];

  const extraScans: QrScan[] = Array.from({ length: 31 }, (_, i) => ({
    id: `scan_ck_extra_${i + 6}`,
    businessId: "biz_chandukaka",
    sessionId: `sess_ck_extra_${i + 6}`,
    scannedAt: i === 0 ? hoursAgoIso(4) : daysAgoIso(1 + (i % 24)),
    deviceType: "mobile",
    userAgent: i % 2 === 0 ? "Android · Chrome" : "iPhone · Safari",
    ipHash: `hash_ex_${i}`,
    isTest: false,
    whatHappened: i % 5 === 0 ? "Rated 4, draft copied" : "Rated 5, copied and opened Google",
    resultBadge: i % 5 === 0 ? "Copied" : "Posted",
  }));

  // 36 review_drafts signals matching donut & ranked bars: 5★=19, 4★=10, 3★=3, 2★=2, 1★=2
  const ratingPool = [
    ...Array(19).fill(5),
    ...Array(10).fill(4),
    ...Array(3).fill(3),
    ...Array(2).fill(2),
    ...Array(2).fill(1),
  ] as number[];

  const reviewDrafts: ReviewDraft[] = ratingPool.map((rating, idx) => ({
    id: `draft_ck_${idx + 1}`,
    businessId: "biz_chandukaka",
    scanId: idx < 5 ? recentChandukakaScans[idx].id : `scan_ck_extra_${idx + 1}`,
    rating,
    chips: rating >= 4 ? ["Staff helped", "Gold chain"] : ["Slow service"],
    ownWords: null,
    language: "english",
    draftText: rating >= 4 ? "Good experience at Counter Showroom." : null,
    finalText: rating >= 4 ? "Good experience at Counter Showroom." : null,
    status: rating >= 4 ? "posted" : "feedback_sent",
    generationCount: rating >= 4 ? 1 : 0,
    copiedAt: rating >= 4 ? daysAgoIso(idx % 20) : null,
    openedGoogleAt: rating >= 4 ? daysAgoIso(idx % 20) : null,
    markedPostedAt: rating >= 4 ? daysAgoIso(idx % 20) : null,
    createdAt: daysAgoIso(idx % 25),
  }));

  const reviews: ReviewItem[] = [
    {
      id: "rev_priya",
      businessId: "biz_chandukaka",
      source: "qr_flow",
      externalReviewId: null,
      draftId: "draft_ck_1",
      reviewerName: "Priya Deshmukh",
      rating: 5,
      comment:
        "Bought a gold chain for my daughter's wedding. Staff showed many designs without rushing and explained the making charges clearly. Very happy with the finish.",
      reviewedAt: hoursAgoIso(1),
      replyState: "suggested",
      suggestedReply:
        "Thank you so much, Priya! Congratulations on the wedding — we are glad the team could take their time with you. Bring the chain in for a free polish anytime.",
      replyText: null,
      replyPostedAt: null,
      replyPostedVia: null,
      reportedAt: null,
      reportCount: 0,
      createdAt: hoursAgoIso(1),
    },
    {
      id: "rev_sameer",
      businessId: "biz_chandukaka",
      source: "qr_flow",
      externalReviewId: null,
      draftId: "draft_ck_2",
      reviewerName: "Sameer Kulkarni",
      rating: 4,
      comment:
        "Beautiful collection and the staff knows their work. Only issue is parking on Laxmi Road, took me 15 minutes to find a spot.",
      reviewedAt: daysAgoIso(1),
      replyState: "none",
      suggestedReply:
        "Thanks for the kind words, Sameer. Parking on Laxmi Road is tough on weekends — we now have two slots behind the shop for customers, just ask at the counter.",
      replyText: null,
      replyPostedAt: null,
      replyPostedVia: null,
      reportedAt: null,
      reportCount: 0,
      createdAt: daysAgoIso(1),
    },
    {
      id: "rev_rohit",
      businessId: "biz_chandukaka",
      source: "qr_flow",
      externalReviewId: null,
      draftId: "draft_ck_3",
      reviewerName: "Rohit Jadhav",
      rating: 5,
      comment:
        "Clean showroom, transparent 916 hallmark check and quick billing. Been coming here with my parents for ten years.",
      reviewedAt: daysAgoIso(2),
      replyState: "posted",
      suggestedReply:
        "Thank you, Rohit. Families like yours coming back over the years means everything to our team on Laxmi Road.",
      replyText:
        "Thank you, Rohit. Families like yours coming back over the years means everything to our team on Laxmi Road.",
      replyPostedAt: daysAgoIso(1),
      replyPostedVia: "manual",
      reportedAt: null,
      reportCount: 0,
      createdAt: daysAgoIso(2),
    },
    {
      id: "rev_anita",
      businessId: "biz_chandukaka",
      source: "manual",
      externalReviewId: null,
      draftId: null,
      reviewerName: "Anita Gokhale",
      rating: 5,
      comment:
        "Picked up temple earrings for Gudi Padwa. Very patient staff and zero pushiness.",
      reviewedAt: daysAgoIso(4),
      replyState: "posted",
      suggestedReply:
        "Thank you, Anita! Wishing you a wonderful festive season and glad you liked the temple collection.",
      replyText:
        "Thank you, Anita! Wishing you a wonderful festive season and glad you liked the temple collection.",
      replyPostedAt: daysAgoIso(3),
      replyPostedVia: "manual",
      reportedAt: null,
      reportCount: 0,
      createdAt: daysAgoIso(4),
    },
    {
      id: "rev_vikram",
      businessId: "biz_chandukaka",
      source: "qr_flow",
      externalReviewId: null,
      draftId: "draft_ck_4",
      reviewerName: "Vikram Shinde",
      rating: 5,
      comment:
        "Exchanged old gold without any fuss. Rate calculation was shown on screen step by step.",
      reviewedAt: daysAgoIso(6),
      replyState: "posted",
      suggestedReply:
        "Thank you, Vikram. Clear billing and honest weight checks are how we like to work every day.",
      replyText:
        "Thank you, Vikram. Clear billing and honest weight checks are how we like to work every day.",
      replyPostedAt: daysAgoIso(5),
      replyPostedVia: "manual",
      reportedAt: null,
      reportCount: 0,
      createdAt: daysAgoIso(6),
    },
    {
      id: "rev_snehal",
      businessId: "biz_chandukaka",
      source: "qr_flow",
      externalReviewId: null,
      draftId: "draft_ck_5",
      reviewerName: "Snehal Joshi",
      rating: 4,
      comment: null,
      reviewedAt: daysAgoIso(8),
      replyState: "edited",
      suggestedReply:
        "Thank you, Snehal, for rating your visit. We appreciate your support at our Laxmi Road showroom.",
      replyText:
        "Thank you, Snehal, for the 4-star rating. Always glad to see you at our Laxmi Road shop.",
      replyPostedAt: null,
      replyPostedVia: null,
      reportedAt: null,
      reportCount: 0,
      createdAt: daysAgoIso(8),
    },
    {
      id: "rev_manish",
      businessId: "biz_chandukaka",
      source: "manual",
      externalReviewId: null,
      draftId: null,
      reviewerName: "Manish Patwardhan",
      rating: 5,
      comment: "Bought a silver puja thali set. Nicely gift packed and ready in ten minutes.",
      reviewedAt: daysAgoIso(11),
      replyState: "dismissed",
      suggestedReply:
        "Thank you, Manish. Glad the packing and thali set were ready quickly for you.",
      replyText: null,
      replyPostedAt: null,
      replyPostedVia: null,
      reportedAt: null,
      reportCount: 0,
      createdAt: daysAgoIso(11),
    },
  ];

  // Additional posted reviews to bring count to 15 total reviews for Chandukaka Jewels
  const extraNames = [
    "Kavita Bhosale",
    "Rajesh Kale",
    "Pallavi Apte",
    "Suresh Tambe",
    "Neha Chitale",
    "Amol Phadke",
    "Deepa Ranade",
    "Prasad Oak",
  ];
  extraNames.forEach((name, i) => {
    reviews.push({
      id: `rev_extra_${i + 1}`,
      businessId: "biz_chandukaka",
      source: i % 2 === 0 ? "qr_flow" : "manual",
      externalReviewId: null,
      draftId: null,
      reviewerName: name,
      rating: i % 3 === 0 ? 4 : 5,
      comment:
        i % 2 === 0
          ? "Polite staff and neat designs. Clear making charges and smooth billing."
          : "Good variety of daily-wear gold bangles and helpful counter staff.",
      reviewedAt: daysAgoIso(13 + i * 2),
      replyState: "posted",
      suggestedReply: `Thank you, ${name.split(" ")[0]}, for taking a moment to share your visit.`,
      replyText: `Thank you, ${name.split(" ")[0]}, for taking a moment to share your visit.`,
      replyPostedAt: daysAgoIso(12 + i * 2),
      replyPostedVia: "manual",
      reportedAt: null,
      reportCount: 0,
      createdAt: daysAgoIso(13 + i * 2),
    });
  });

  const feedback: FeedbackItem[] = [
    {
      id: "fb_1",
      businessId: "biz_chandukaka",
      scanId: "scan_ck_2",
      rating: 1,
      tags: ["Quality issue", "Wrong item"],
      message:
        "Ordered a silver payal on Saturday and the clasp broke the same evening. Nobody picked up the shop number when I called twice.",
      customerName: null,
      customerPhone: "+91 98220 41763",
      status: "unseen",
      seenAt: null,
      internalNote:
        "Called back, she is coming on Tuesday with the bill. Keep a replacement clasp ready.",
      createdAt: hoursAgoIso(3),
    },
    {
      id: "fb_2",
      businessId: "biz_chandukaka",
      scanId: null,
      rating: 2,
      tags: ["Wrong item", "Quality issue"],
      message:
        "The design I saw on WhatsApp was not available in the store even though I asked before visiting. Waited twenty minutes for staff to check.",
      customerName: "Meera S.",
      customerPhone: "+91 98221 77412",
      status: "unseen",
      seenAt: null,
      internalNote: null,
      createdAt: daysAgoIso(1),
    },
    {
      id: "fb_3",
      businessId: "biz_chandukaka",
      scanId: null,
      rating: 3,
      tags: ["Waiting too long", "Slow service"],
      message:
        "Good collection, but the billing took almost 35 minutes because only one counter was open on Saturday evening.",
      customerName: "Nitin Patil",
      customerPhone: null,
      status: "unseen",
      seenAt: null,
      internalNote: null,
      createdAt: daysAgoIso(2),
    },
    {
      id: "fb_4",
      businessId: "biz_chandukaka",
      scanId: null,
      rating: 2,
      tags: ["Overpriced"],
      message:
        "Making charges were higher than what was quoted on the phone last week.",
      customerName: null,
      customerPhone: "+91 97640 22310",
      status: "seen",
      seenAt: daysAgoIso(2),
      internalNote: "Explained 916 antique vs plain rate card difference.",
      createdAt: daysAgoIso(3),
    },
    {
      id: "fb_5",
      businessId: "biz_chandukaka",
      scanId: null,
      rating: 3,
      tags: ["Slow service"],
      message:
        "Loved the mangalsutra range. Staff could explain the hallmarking and exchange policy better before billing.",
      customerName: "Sneha R.",
      customerPhone: null,
      status: "seen",
      seenAt: daysAgoIso(3),
      internalNote: null,
      createdAt: daysAgoIso(4),
    },
    {
      id: "fb_6",
      businessId: "biz_chandukaka",
      scanId: null,
      rating: 2,
      tags: ["Waiting too long"],
      message:
        "Counter was crowded and seating was full near the bridal section.",
      customerName: "Harish Kulkarni",
      customerPhone: null,
      status: "seen",
      seenAt: daysAgoIso(6),
      internalNote: "Added two chairs on weekend.",
      createdAt: daysAgoIso(7),
    },
    {
      id: "fb_7",
      businessId: "biz_chandukaka",
      scanId: null,
      rating: 1,
      tags: ["Rude staff"],
      message:
        "Staff near the silver counter seemed rushed and did not show lighter weights.",
      customerName: null,
      customerPhone: "+91 98501 11420",
      status: "seen",
      seenAt: daysAgoIso(9),
      internalNote: "Spoke with silver desk lead.",
      createdAt: daysAgoIso(10),
    },
  ];

  const invoices: InvoiceRecord[] = [
    {
      id: "inv_1",
      invoiceNumber: "INV-0488",
      businessId: "biz_chandukaka",
      businessName: "Counter Showroom",
      planName: "Yearly",
      date: "6 Dec 2026",
      reference: "UPI-4471902",
      amountInr: 3000,
      status: "Paid",
    },
    {
      id: "inv_2",
      invoiceNumber: "INV-0487",
      businessId: "biz_kirti",
      businessName: "Kirti Textiles",
      planName: "Monthly",
      date: "12 Dec 2026",
      reference: "UPI-112093",
      amountInr: 300,
      status: "Paid",
    },
    {
      id: "inv_3",
      invoiceNumber: "INV-0486",
      businessId: "biz_nakoda",
      businessName: "Nakoda Sweets",
      planName: "Monthly",
      date: "9 Dec 2026",
      reference: "RZP-772104",
      amountInr: 300,
      status: "Failed",
      attemptCount: 2,
      failureReason: "card declined, OK till today",
    },
    {
      id: "inv_4",
      invoiceNumber: "INV-0485",
      businessId: "biz_anand",
      businessName: "Anand Cycle Mart",
      planName: "Yearly",
      date: "9 Dec 2026",
      reference: "UPI-661092",
      amountInr: 3000,
      status: "Paid",
    },
    {
      id: "inv_5",
      invoiceNumber: "INV-0484",
      businessId: "biz_shivaji",
      businessName: "Shivaji Optics",
      planName: "Monthly",
      date: "6 Dec 2026",
      reference: "RZP-99123",
      amountInr: 300,
      status: "Paid",
    },
    {
      id: "inv_6",
      invoiceNumber: "INV-0483",
      businessId: "biz_maruti",
      businessName: "Maruti Auto Care",
      planName: "Monthly",
      date: "4 Dec 2026",
      reference: "RZP-11022",
      amountInr: 300,
      status: "Failed",
      attemptCount: 4,
      failureReason: "plan already expired",
    },
    {
      id: "inv_7",
      invoiceNumber: "INV-0482",
      businessId: "biz_glow",
      businessName: "Glow Studio",
      planName: "Trial",
      date: "2 Dec 2026",
      reference: "No card",
      amountInr: 0,
      status: "Pending",
    },
    {
      id: "inv_8",
      invoiceNumber: "INV-0481",
      businessId: "biz_chandukaka",
      businessName: "Counter Showroom",
      planName: "Extra outlet",
      date: "30 Nov 2026",
      reference: "UPI-2218844",
      amountInr: 200,
      status: "Refunded",
      refundReason: "Extra outlet, Nov",
    },
  ];

  const referrals: ReferralRecord[] = [
    {
      id: "ref_1",
      referrerBusinessId: "biz_chandukaka",
      refereeBusinessId: "biz_nakoda",
      code: "ALEX24",
      status: "converted",
      creditPercent: 24,
      creditAmountInr: 720,
      convertedAt: daysAgoIso(35),
      createdAt: daysAgoIso(39),
    },
    {
      id: "ref_2",
      referrerBusinessId: "biz_shivaji",
      refereeBusinessId: "biz_glow",
      code: "AMIT58",
      status: "pending",
      creditPercent: 24,
      creditAmountInr: 720,
      convertedAt: null,
      createdAt: daysAgoIso(4),
    },
    {
      id: "ref_3",
      referrerBusinessId: "biz_glow",
      refereeBusinessId: "biz_maruti",
      code: "SANA12",
      status: "converted",
      creditPercent: 24,
      creditAmountInr: 720,
      convertedAt: daysAgoIso(85),
      createdAt: daysAgoIso(90),
    },
    {
      id: "ref_4",
      referrerBusinessId: "biz_kirti",
      refereeBusinessId: "biz_samarth",
      code: "MEERA7",
      status: "converted",
      creditPercent: 24,
      creditAmountInr: 720,
      convertedAt: daysAgoIso(21),
      createdAt: daysAgoIso(24),
    },
    {
      id: "ref_5",
      referrerBusinessId: "biz_samarth",
      refereeBusinessId: "biz_anand",
      code: "NILESH9",
      status: "void",
      creditPercent: 24,
      creditAmountInr: 720,
      convertedAt: null,
      createdAt: daysAgoIso(160),
    },
    {
      id: "ref_6",
      referrerBusinessId: "biz_chandukaka",
      refereeBusinessId: "biz_anand",
      code: "ALEX24",
      status: "converted",
      creditPercent: 24,
      creditAmountInr: 720,
      convertedAt: daysAgoIso(11),
      createdAt: daysAgoIso(15),
    },
  ];

  const creditLedger: CreditLedgerEntry[] = [
    {
      id: "cred_1",
      businessId: "biz_chandukaka",
      kind: "earned",
      amountInr: 720,
      referralId: "ref_1",
      note: "Referral converted: Nakoda Sweets",
      createdAt: daysAgoIso(35),
    },
    {
      id: "cred_2",
      businessId: "biz_chandukaka",
      kind: "earned",
      amountInr: 720,
      referralId: "ref_6",
      note: "Referral converted: Anand Cycle Mart",
      createdAt: daysAgoIso(11),
    },
    {
      id: "cred_3",
      businessId: "biz_chandukaka",
      kind: "redeemed",
      amountInr: 720,
      referralId: "ref_1",
      note: "Applied on Yearly renewal CR-8821",
      createdAt: daysAgoIso(7),
    },
  ];

  const aiGenerations: AiGenerationLog[] = [
    {
      id: "ai_1",
      businessId: "biz_chandukaka",
      kind: "review_draft",
      model: "gemini-2.5-flash",
      inputTokens: 165,
      outputTokens: 64,
      latencyMs: 1400,
      output: "Bought a gold chain for my daughter's wedding...",
      flagged: false,
      costInr: 0.4,
      createdAt: hoursAgoIso(1),
    },
    {
      id: "ai_2",
      businessId: "biz_nakoda",
      kind: "review_draft",
      model: "gemini-2.5-flash",
      inputTokens: 150,
      outputTokens: 58,
      latencyMs: 1900,
      output: "Fresh kaju katli and quick counter billing...",
      flagged: true,
      costInr: 0.16,
      createdAt: hoursAgoIso(4),
    },
    {
      id: "ai_3",
      businessId: "biz_shivaji",
      kind: "reply_draft",
      model: "gemini-2.5-flash",
      inputTokens: 180,
      outputTokens: 52,
      latencyMs: 1300,
      output: "Thank you for trusting Shivaji Optics...",
      flagged: false,
      costInr: 0.15,
      createdAt: daysAgoIso(1),
    },
    {
      id: "ai_4",
      businessId: "biz_maruti",
      kind: "reply_draft",
      model: "gemini-2.5-flash",
      inputTokens: 190,
      outputTokens: 62,
      latencyMs: 2200,
      output: "Thank you for visiting Maruti Auto Care...",
      flagged: true,
      costInr: 0.17,
      createdAt: daysAgoIso(2),
    },
  ];

  const accountNotes: BusinessAccountNote[] = [
    {
      id: "note_1",
      businessId: "biz_chandukaka",
      author: "Alex",
      text: "Called about the print card, sending a new A6 pack",
      createdAt: daysAgoIso(1),
    },
    {
      id: "note_2",
      businessId: "biz_chandukaka",
      author: "Rhea",
      text: "Asked for a second outlet at Camp, quote sent",
      createdAt: daysAgoIso(15),
    },
    {
      id: "note_3",
      businessId: "biz_chandukaka",
      author: "system",
      text: "Referral credit applied on renewal",
      createdAt: daysAgoIso(25),
    },
    {
      id: "note_4",
      businessId: "biz_chandukaka",
      author: "system",
      text: "Plan switched Monthly to Yearly",
      createdAt: daysAgoIso(68),
    },
  ];

  const supportThreads: SupportThread[] = [
    {
      id: "sup_1",
      businessId: "biz_shivaji",
      businessName: "Shivaji Optics",
      ownerName: "Amit Shah",
      ownerEmail: "amit@shivajioptics.in",
      city: "Pune",
      planSummary: "Yearly, 301 days left",
      subject: "print card arrived damaged",
      ageLabel: "2h",
      unread: true,
      resolved: false,
      messages: [
        {
          id: "sm_1",
          sender: "owner",
          senderName: "Amit Shah",
          body: "The A6 card came bent at the corner. The code still scans but it looks bad on the counter. Can you send a new pack?",
          timestampLabel: "Amit Shah · 2 hours ago",
          createdAt: hoursAgoIso(2),
        },
        {
          id: "sm_2",
          sender: "admin",
          senderName: "You",
          body: "That batch was packed too tight. New A6 pack and a standee going out today, no charge.",
          timestampLabel: "You · 1 hour ago",
          createdAt: hoursAgoIso(1),
        },
        {
          id: "sm_3",
          sender: "owner",
          senderName: "Amit Shah",
          body: "Thank you. One more thing, the standee print looks better in the darker shade you showed earlier.",
          timestampLabel: "Amit Shah · 40 minutes ago",
          createdAt: hoursAgoIso(0.7),
        },
      ],
    },
    {
      id: "sup_2",
      businessId: "biz_nakoda",
      businessName: "Nakoda Sweets",
      ownerName: "Ramesh Nakoda",
      ownerEmail: "ramesh@nakodasweets.in",
      city: "Ahilyanagar",
      planSummary: "Monthly, 12 days left",
      subject: "Renewal failed again",
      ageLabel: "5h",
      unread: true,
      resolved: false,
      messages: [
        {
          id: "sm_4",
          sender: "owner",
          senderName: "Ramesh Nakoda",
          body: "Card is fine, bank says you tried at 4 in the morning. Please try after 10.",
          timestampLabel: "Ramesh Nakoda · 5 hours ago",
          createdAt: hoursAgoIso(5),
        },
      ],
    },
    {
      id: "sup_3",
      businessId: "biz_glow",
      businessName: "Glow Studio",
      ownerName: "Sana Shaikh",
      ownerEmail: "sana@glowstudio.in",
      city: "Nashik",
      planSummary: "Trial, 4 days left",
      subject: "Do I lose the reviews if I stop",
      ageLabel: "1d",
      unread: true,
      resolved: false,
      messages: [
        {
          id: "sm_5",
          sender: "owner",
          senderName: "Sana Shaikh",
          body: "Trial ends this week. If I do not pay, do the 12 ratings I collected disappear?",
          timestampLabel: "Sana Shaikh · 1 day ago",
          createdAt: daysAgoIso(1),
        },
      ],
    },
    {
      id: "sup_4",
      businessId: "biz_maruti",
      businessName: "Maruti Auto Care",
      ownerName: "Prakash More",
      ownerEmail: "prakash@marutiautocare.in",
      city: "Solapur",
      planSummary: "Expired, 8 days ago",
      subject: "Cannot log in",
      ageLabel: "2d",
      unread: true,
      resolved: false,
      messages: [
        {
          id: "sm_6",
          sender: "owner",
          senderName: "Prakash More",
          body: "Password reset mail is not arriving. Checked spam also.",
          timestampLabel: "Prakash More · 2 days ago",
          createdAt: daysAgoIso(2),
        },
      ],
    },
    {
      id: "sup_5",
      businessId: "biz_chandukaka",
      businessName: "Counter Showroom",
      ownerName: "Alex",
      ownerEmail: "alex@rize.app",
      city: "Pune",
      planSummary: "Yearly, 358 days left",
      subject: "Second outlet at Camp",
      ageLabel: "3d",
      unread: false,
      resolved: false,
      messages: [
        {
          id: "sm_7",
          sender: "owner",
          senderName: "Alex",
          body: "Want the same setup for the Camp shop, separate QR, same login if possible.",
          timestampLabel: "Alex · 3 days ago",
          createdAt: daysAgoIso(3),
        },
      ],
    },
  ];

  const adminTeam: AdminTeamMember[] = [
    {
      id: "tm_1",
      name: "Siddharth Gadhave",
      role: "Owner",
      email: "siddharth@rize.app",
      canTouch: "All access",
      twoFactorState: "2FA on",
    },
    {
      id: "tm_2",
      name: "Alex",
      role: "Support",
      email: "alex@rize.app",
      canTouch: "Businesses, support",
      twoFactorState: "2FA on",
    },
    {
      id: "tm_3",
      name: "Rhea Kulkarni",
      role: "Finance",
      email: "finance@rize.app",
      canTouch: "Payments, refunds",
      twoFactorState: "2FA pending",
    },
    {
      id: "tm_4",
      name: "Dev account",
      role: "Engineer",
      email: "dev@rize.app",
      canTouch: "Read only, no billing",
      twoFactorState: "2FA on",
    },
  ];

  const featureFlags: AdminFeatureFlag[] = [
    {
      key: "auto_reply_drafts",
      label: "Auto-reply drafts",
      description: "On for every paid shop",
      enabled: true,
    },
    {
      key: "referral_programme",
      label: "Referral programme",
      description: "24% of first payment",
      enabled: true,
    },
    {
      key: "trial_extensions",
      label: "Trial extensions",
      description: "Two per shop, then refuse",
      enabled: true,
    },
    {
      key: "ai_flag_check",
      label: "AI flag check",
      description: "Strict, blocks the draft",
      enabled: true,
    },
    {
      key: "public_status_page",
      label: "Public status page",
      description: "Off, we announce by mail",
      enabled: false,
    },
  ];

  return {
    businesses,
    slugRedirects: [
      {
        oldSlug: "chandukaka-jewels",
        businessId: "biz_chandukaka",
        expiresAt: daysAgoIso(-3650),
      },
    ],
    users,
    chips,
    qrScans: [...recentChandukakaScans, ...extraScans],
    reviewDrafts,
    reviews,
    feedback,
    plans,
    subscriptions,
    invoices,
    referrals,
    creditLedger,
    aiGenerations,
    accountNotes,
    supportThreads,
    adminTeam,
    featureFlags,
    auditLogs: [],
    emailOtps: [],
    rateLimits: [],
  };
}

let cachedStore: StoreState | null = null;

export function readStore(): StoreState {
  if (cachedStore) return cachedStore;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf8");
      cachedStore = JSON.parse(raw) as StoreState;
      return cachedStore;
    }
  } catch {
    // fall through to seed
  }
  const seeded = buildSeedState();
  writeStore(seeded);
  return seeded;
}

export function writeStore(next: StoreState): void {
  cachedStore = next;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(next, null, 2), "utf8");
  } catch {
    // ignore read-only fs errors in serverless preview
  }
}

export function updateStore<T>(mutator: (store: StoreState) => T): T {
  const store = readStore();
  const result = mutator(store);
  writeStore(store);
  return result;
}

export function getBusinessBySlugOrRedirect(slug: string): {
  business: Business | null;
  redirectToSlug: string | null;
} {
  const store = readStore();
  const direct = store.businesses.find(
    (b) => b.slug === slug && b.status !== "deleted"
  );
  if (direct) return { business: direct, redirectToSlug: null };

  const redirect = store.slugRedirects.find(
    (r) => r.oldSlug === slug && new Date(r.expiresAt).getTime() > Date.now()
  );
  if (redirect) {
    const target = store.businesses.find(
      (b) => b.id === redirect.businessId && b.status !== "deleted"
    );
    if (target) return { business: target, redirectToSlug: target.slug };
  }
  return { business: null, redirectToSlug: null };
}

export function getLatestSubscription(
  store: StoreState,
  businessId: string
): { subscription: Subscription | null; plan: PlanTier | null; daysLeft: number } {
  const subs = store.subscriptions
    .filter((s) => s.businessId === businessId)
    .sort((a, b) => new Date(b.endsAt).getTime() - new Date(a.endsAt).getTime());
  const sub = subs[0] ?? null;
  const plan = sub ? store.plans.find((p) => p.id === sub.planId) ?? null : null;
  const daysLeft = sub ? computeDaysLeftIst(sub.endsAt) : 0;
  return { subscription: sub, plan, daysLeft };
}

export function getCreditBalance(
  store: StoreState,
  businessId: string
): { available: number; earned: number; redeemed: number } {
  const entries = store.creditLedger.filter((c) => c.businessId === businessId);
  const earned = entries
    .filter((e) => e.kind === "earned")
    .reduce((acc, e) => acc + e.amountInr, 0);
  const redeemed = entries
    .filter((e) => e.kind === "redeemed")
    .reduce((acc, e) => acc + e.amountInr, 0);
  return {
    available: Math.max(0, earned - redeemed),
    earned,
    redeemed,
  };
}

export function generateUniqueSlug(store: StoreState, shopName: string): string {
  const base = slugifyShopName(shopName);
  let candidate = base;
  let counter = 2;
  while (store.businesses.some((b) => b.slug === candidate)) {
    candidate = `${base.slice(0, 36)}-${counter}`;
    counter += 1;
  }
  return candidate;
}

export function generateUniqueReferralCode(
  store: StoreState,
  shopName: string
): string {
  let code = generateReferralCode(shopName);
  while (store.businesses.some((b) => b.referralCode === code)) {
    code = generateReferralCode(shopName + Math.floor(Math.random() * 99));
  }
  return code;
}

export function createAuditLog(
  store: StoreState,
  actorId: string,
  businessId: string | null,
  action: string,
  payload: Record<string, string | number | boolean | null>
): void {
  store.auditLogs.unshift({
    id: `aud_${crypto.randomUUID()}`,
    actorId,
    businessId,
    action,
    payload,
    createdAt: new Date().toISOString(),
  });
  if (store.auditLogs.length > 500) {
    store.auditLogs.length = 500;
  }
}

export function getOwnerOverviewData(businessId: string) {
  const store = readStore();
  const business = store.businesses.find((b) => b.id === businessId) ?? store.businesses[0];
  const { subscription, plan, daysLeft } = getLatestSubscription(store, business.id);
  const credits = getCreditBalance(store, business.id);

  const reviews = store.reviews.filter((r) => r.businessId === business.id);
  const nonTestScans = store.qrScans.filter(
    (s) => s.businessId === business.id && !s.isTest
  );
  const feedbackList = store.feedback.filter((f) => f.businessId === business.id);
  const unseenFeedbackCount = feedbackList.filter((f) => f.status === "unseen").length;
  const drafts = store.reviewDrafts.filter((d) => d.businessId === business.id);

  const countsByStar: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const d of drafts) {
    countsByStar[d.rating] = (countsByStar[d.rating] ?? 0) + 1;
  }
  const totalSignals = drafts.length;

  return {
    business,
    subscription,
    plan,
    daysLeft,
    credits,
    kpis: {
      googleReviews: reviews.length,
      qrScans: nonTestScans.length,
      negativeSaved: feedbackList.length,
      daysLeft,
    },
    unseenFeedbackCount,
    starMix: {
      totalSignals,
      countsByStar,
    },
    setupChecklist: {
      printedQr: nonTestScans.length > 0,
      scannedOnce: store.qrScans.some((s) => s.businessId === business.id && s.isTest),
      oneCustomer: reviews.some((r) => r.source === "qr_flow"),
    },
  };
}
