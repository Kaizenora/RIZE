import { ShopCategory } from "./tokens";

export function formatRupees(amount: number): string {
  const abs = Math.round(Math.abs(amount));
  const formatted = new Intl.NumberFormat("en-IN").format(abs);
  return amount < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export function formatIndianDate(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatFeedbackDate(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return "—";
  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).formatToParts(date);
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  return `${d}/${m}/${y}`;
}

export function formatIstDateTime(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatIstTimeOnly(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);
}

/**
 * Rule 5.4: days_left is computed, never stored.
 * ceil((ends_at - now()) / 1 day) in IST.
 */
export function computeDaysLeftIst(endsAtIso: string | null | undefined): number {
  if (!endsAtIso) return 0;
  const endsMs = new Date(endsAtIso).getTime();
  if (Number.isNaN(endsMs)) return 0;
  const diff = endsMs - Date.now();
  if (diff <= 0) return 0;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function slugifyShopName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return cleaned || "shop";
}

export function generateReferralCode(shopName: string): string {
  const base = shopName
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 5)
    .padEnd(4, "R");
  const suffix = Math.floor(10 + Math.random() * 89);
  return `${base}${suffix}`;
}

export const STAR_WORDS: Record<number, string> = {
  1: "Bad",
  2: "Fine",
  3: "Good",
  4: "Great",
  5: "Loved it",
};

export const STAR_BAND_META: Array<{
  stars: number;
  label: string;
  color: string;
  pillBgLight: string;
  pillBgDark: string;
  barColor: string;
}> = [
  {
    stars: 5,
    label: "Strong advocate energy",
    color: "#2E9E6B",
    pillBgLight: "rgba(46, 158, 107, 0.14)",
    pillBgDark: "rgba(46, 158, 107, 0.22)",
    barColor: "#2E9E6B",
  },
  {
    stars: 4,
    label: "Mostly positive momentum",
    color: "#57B482",
    pillBgLight: "rgba(87, 180, 130, 0.14)",
    pillBgDark: "rgba(87, 180, 130, 0.22)",
    barColor: "#57B482",
  },
  {
    stars: 3,
    label: "Mixed customer sentiment",
    color: "#C98A2E",
    pillBgLight: "rgba(201, 138, 46, 0.16)",
    pillBgDark: "rgba(201, 138, 46, 0.24)",
    barColor: "#C98A2E",
  },
  {
    stars: 2,
    label: "Clear friction signals",
    color: "#D97538",
    pillBgLight: "rgba(217, 117, 56, 0.16)",
    pillBgDark: "rgba(217, 117, 56, 0.24)",
    barColor: "#D97538",
  },
  {
    stars: 1,
    label: "Needs urgent attention",
    color: "#D14343",
    pillBgLight: "rgba(209, 67, 67, 0.16)",
    pillBgDark: "rgba(209, 67, 67, 0.24)",
    barColor: "#D14343",
  },
];

export const FEEDBACK_QUICK_TAGS = [
  "Slow service",
  "Rude staff",
  "Wrong item",
  "Quality issue",
  "Overpriced",
  "Waiting too long",
  "Other",
] as const;

export const CATEGORY_CHIP_DEFAULTS: Record<
  ShopCategory,
  Array<{ label: string; sentiment: "positive" | "negative" }>
> = {
  jewellery: [
    { label: "Staff helped", sentiment: "positive" },
    { label: "Gold chain", sentiment: "positive" },
    { label: "Fair making charge", sentiment: "positive" },
    { label: "Fast billing", sentiment: "positive" },
    { label: "Polite", sentiment: "positive" },
    { label: "Wedding shopping", sentiment: "positive" },
    { label: "Long wait", sentiment: "negative" },
    { label: "Limited designs", sentiment: "negative" },
  ],
  restaurant: [
    { label: "Tasty food", sentiment: "positive" },
    { label: "Quick service", sentiment: "positive" },
    { label: "Friendly staff", sentiment: "positive" },
    { label: "Clean tables", sentiment: "positive" },
    { label: "Fair prices", sentiment: "positive" },
    { label: "Family friendly", sentiment: "positive" },
    { label: "Slow order", sentiment: "negative" },
    { label: "Noisy seating", sentiment: "negative" },
  ],
  cafe: [
    { label: "Fresh coffee", sentiment: "positive" },
    { label: "Warm staff", sentiment: "positive" },
    { label: "Calm seating", sentiment: "positive" },
    { label: "Quick order", sentiment: "positive" },
    { label: "Good snacks", sentiment: "positive" },
    { label: "Clean space", sentiment: "positive" },
    { label: "Slow service", sentiment: "negative" },
    { label: "Limited seating", sentiment: "negative" },
  ],
  salon: [
    { label: "Skilled stylist", sentiment: "positive" },
    { label: "Clean tools", sentiment: "positive" },
    { label: "Polite staff", sentiment: "positive" },
    { label: "On-time slot", sentiment: "positive" },
    { label: "Fair pricing", sentiment: "positive" },
    { label: "Great finish", sentiment: "positive" },
    { label: "Waiting time", sentiment: "negative" },
    { label: "Rushed cut", sentiment: "negative" },
  ],
  clinic: [
    { label: "Doctor listened", sentiment: "positive" },
    { label: "Clear advice", sentiment: "positive" },
    { label: "Clean clinic", sentiment: "positive" },
    { label: "Helpful desk", sentiment: "positive" },
    { label: "Short wait", sentiment: "positive" },
    { label: "Gentle care", sentiment: "positive" },
    { label: "Long wait", sentiment: "negative" },
    { label: "Billing delay", sentiment: "negative" },
  ],
  gym: [
    { label: "Clean floor", sentiment: "positive" },
    { label: "Helpful trainer", sentiment: "positive" },
    { label: "Good machines", sentiment: "positive" },
    { label: "Calm crowd", sentiment: "positive" },
    { label: "Fair fee", sentiment: "positive" },
    { label: "Good ventilation", sentiment: "positive" },
    { label: "Crowded peak", sentiment: "negative" },
    { label: "Machine repair", sentiment: "negative" },
  ],
  electronics: [
    { label: "Genuine products", sentiment: "positive" },
    { label: "Clear demo", sentiment: "positive" },
    { label: "Fair price", sentiment: "positive" },
    { label: "Quick billing", sentiment: "positive" },
    { label: "Helpful staff", sentiment: "positive" },
    { label: "Warranty help", sentiment: "positive" },
    { label: "Stock missing", sentiment: "negative" },
    { label: "Slow counter", sentiment: "negative" },
  ],
  clothing: [
    { label: "Good fabric", sentiment: "positive" },
    { label: "Patient staff", sentiment: "positive" },
    { label: "Fresh collection", sentiment: "positive" },
    { label: "Easy exchange", sentiment: "positive" },
    { label: "Clean trial room", sentiment: "positive" },
    { label: "Fair pricing", sentiment: "positive" },
    { label: "Size missing", sentiment: "negative" },
    { label: "Billing queue", sentiment: "negative" },
  ],
  grocery: [
    { label: "Fresh stock", sentiment: "positive" },
    { label: "Clean aisles", sentiment: "positive" },
    { label: "Fast billing", sentiment: "positive" },
    { label: "Fair rates", sentiment: "positive" },
    { label: "Helpful staff", sentiment: "positive" },
    { label: "Everything in stock", sentiment: "positive" },
    { label: "Long queue", sentiment: "negative" },
    { label: "Item missing", sentiment: "negative" },
  ],
  bakery: [
    { label: "Freshly baked", sentiment: "positive" },
    { label: "Not too sweet", sentiment: "positive" },
    { label: "Clean counter", sentiment: "positive" },
    { label: "Quick packing", sentiment: "positive" },
    { label: "Polite staff", sentiment: "positive" },
    { label: "Great taste", sentiment: "positive" },
    { label: "Sold out early", sentiment: "negative" },
    { label: "Slow packing", sentiment: "negative" },
  ],
  hotel: [
    { label: "Clean rooms", sentiment: "positive" },
    { label: "Smooth check-in", sentiment: "positive" },
    { label: "Polite desk", sentiment: "positive" },
    { label: "Quiet stay", sentiment: "positive" },
    { label: "Good breakfast", sentiment: "positive" },
    { label: "Central location", sentiment: "positive" },
    { label: "Slow room service", sentiment: "negative" },
    { label: "Parking tight", sentiment: "negative" },
  ],
  spa: [
    { label: "Calm rooms", sentiment: "positive" },
    { label: "Skilled therapist", sentiment: "positive" },
    { label: "Clean linens", sentiment: "positive" },
    { label: "On-time session", sentiment: "positive" },
    { label: "Polite staff", sentiment: "positive" },
    { label: "Relaxing vibe", sentiment: "positive" },
    { label: "Wait at reception", sentiment: "negative" },
    { label: "Temperature issue", sentiment: "negative" },
  ],
  auto: [
    { label: "Honest estimate", sentiment: "positive" },
    { label: "On-time delivery", sentiment: "positive" },
    { label: "Problem fixed", sentiment: "positive" },
    { label: "Clear billing", sentiment: "positive" },
    { label: "Polite advisor", sentiment: "positive" },
    { label: "Clean handover", sentiment: "positive" },
    { label: "Delay in delivery", sentiment: "negative" },
    { label: "Part wait", sentiment: "negative" },
  ],
  other: [
    { label: "Helpful staff", sentiment: "positive" },
    { label: "Clean counter", sentiment: "positive" },
    { label: "Quick service", sentiment: "positive" },
    { label: "Fair pricing", sentiment: "positive" },
    { label: "Polite team", sentiment: "positive" },
    { label: "Smooth billing", sentiment: "positive" },
    { label: "Waiting time", sentiment: "negative" },
    { label: "Stock missing", sentiment: "negative" },
  ],
};

export function getChipsForCategory(category: string | null | undefined) {
  const key = (category?.toLowerCase() ?? "other") as ShopCategory;
  return CATEGORY_CHIP_DEFAULTS[key] ?? CATEGORY_CHIP_DEFAULTS.other;
}
