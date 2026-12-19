import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, getOwnerSession } from "@/lib/auth";
import { readStore } from "@/lib/store";

export async function GET(req: NextRequest) {
  const session = getOwnerSession() ?? getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, results: [] }, { status: 401 });
  }

  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase();
  const mode = req.nextUrl.searchParams.get("mode") ?? "owner";
  const store = readStore();

  const results: Array<{
    id: string;
    kind: "page" | "review" | "feedback" | "business";
    title: string;
    subtitle: string;
    href: string;
  }> = [];

  const pages =
    mode === "admin"
      ? [
          { id: "p_a_over", title: "Admin Overview", subtitle: "/admin", href: "/admin" },
          { id: "p_a_biz", title: "Businesses", subtitle: "/admin/businesses", href: "/admin/businesses" },
          { id: "p_a_plans", title: "Plans and pricing", subtitle: "/admin/plans", href: "/admin/plans" },
          { id: "p_a_pay", title: "Payments", subtitle: "/admin/payments", href: "/admin/payments" },
          { id: "p_a_cred", title: "Referral credits", subtitle: "/admin/credits", href: "/admin/credits" },
          { id: "p_a_sup", title: "Support", subtitle: "/admin/support", href: "/admin/support" },
          { id: "p_a_ai", title: "AI usage and cost", subtitle: "/admin/ai", href: "/admin/ai" },
          { id: "p_a_set", title: "Admin settings", subtitle: "/admin/settings", href: "/admin/settings" },
        ]
      : [
          { id: "p_over", title: "Overview", subtitle: "/dashboard", href: "/dashboard" },
          { id: "p_rev", title: "Reviews", subtitle: "/dashboard/reviews", href: "/dashboard/reviews" },
          { id: "p_fb", title: "Feedback", subtitle: "/dashboard/feedback", href: "/dashboard/feedback" },
          { id: "p_qr", title: "QR code", subtitle: "/dashboard/qr", href: "/dashboard/qr" },
          { id: "p_set", title: "Settings", subtitle: "/dashboard/settings", href: "/dashboard/settings" },
          { id: "p_plan", title: "Plan and billing", subtitle: "/dashboard/plan", href: "/dashboard/plan" },
        ];

  for (const p of pages) {
    if (!q || p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)) {
      results.push({ ...p, kind: "page" });
    }
  }

  if (q.length >= 2) {
    // Search reviews on this business (or all businesses in admin)
    const reviews = store.reviews.filter((r) =>
      mode === "admin" ? true : r.businessId === session.businessId
    );
    for (const r of reviews) {
      if (
        r.reviewerName.toLowerCase().includes(q) ||
        (r.comment ?? "").toLowerCase().includes(q)
      ) {
        results.push({
          id: `rev_${r.id}`,
          kind: "review",
          title: `${r.reviewerName} · ${r.rating}★`,
          subtitle: r.comment ? r.comment.slice(0, 70) : "No written review",
          href: "/dashboard/reviews",
        });
        if (results.length >= 16) break;
      }
    }

    // Search feedback
    const feedbacks = store.feedback.filter((f) =>
      mode === "admin" ? true : f.businessId === session.businessId
    );
    for (const f of feedbacks) {
      if (
        f.message.toLowerCase().includes(q) ||
        (f.customerName ?? "").toLowerCase().includes(q) ||
        f.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        results.push({
          id: `fb_${f.id}`,
          kind: "feedback",
          title: `${f.customerName || "Anonymous"} · ${f.rating}★ (${f.status})`,
          subtitle: f.message.slice(0, 70),
          href: "/dashboard/feedback",
        });
        if (results.length >= 20) break;
      }
    }

    // Search businesses (admin)
    if (mode === "admin") {
      for (const b of store.businesses.filter((x) => !x.isDemo && x.status !== "deleted")) {
        if (
          b.name.toLowerCase().includes(q) ||
          b.ownerName.toLowerCase().includes(q) ||
          (b.city ?? "").toLowerCase().includes(q)
        ) {
          results.push({
            id: `biz_${b.id}`,
            kind: "business",
            title: b.name,
            subtitle: `${b.ownerName} · ${b.city ?? ""}`,
            href: `/admin/businesses/${b.id}`,
          });
        }
      }
    }
  }

  return NextResponse.json({ ok: true, results: results.slice(0, 14) });
}
