import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { readStore } from "@/lib/store";
import { PersistentShell } from "@/components/persistent-shell";

export const dynamic = "force-dynamic";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = getAdminSession();
  if (!admin) redirect("/admin/login");

  const store = readStore();
  const unreadSupportCount = store.supportThreads.filter((t) => t.unread).length;

  return (
    <PersistentShell
      meta={{
        mode: "admin",
        shopName: "Platform Console",
        ownerName: "Siddharth Gadhave",
        ownerEmail: admin.email,
        logoUrl: null,
        slug: "chandukaka-jewels",
        unseenCount: 0,
        needReplyCount: 0,
        unreadSupportCount,
        oldestFeedbackLabel: "",
        planLabel: "Super admin",
        daysLeft: 365,
        canAccessAdmin: true,
      }}
    >
      {children}
    </PersistentShell>
  );
}
