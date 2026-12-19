"use client";

import React, { useEffect, useState } from "react";
import { PageTopBar } from "@/components/persistent-shell";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/primitives";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageReveal } from "@/lib/motion";
import { useToast } from "@/components/toast-provider";
import type { AdminFeatureFlag, AdminTeamMember } from "@/lib/types";

export function AdminSettingsClient({
  adminEmail,
  team,
  flags: initialFlags,
  shops,
}: {
  adminEmail: string;
  team: AdminTeamMember[];
  flags: AdminFeatureFlag[];
  shops: Array<{ id: string; name: string }>;
}) {
  const { pushToast } = useToast();
  const [flags, setFlags] = useState(initialFlags);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBizId, setDeleteBizId] = useState(shops[0]?.id ?? "");
  const [secondOwnerEmail, setSecondOwnerEmail] = useState("");
  const [health, setHealth] = useState<{
    storageMode: string;
    supabaseConfigured: boolean;
    supabaseDbConnected: boolean;
    aiConfigured: boolean;
    razorpayConfigured: boolean;
    googleBusinessApiConfigured: boolean;
  } | null>(null);

  useEffect(() => {
    void fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setHealth(d))
      .catch(() => {});
  }, []);

  const toggleFlag = async (key: string) => {
    setFlags((prev) =>
      prev.map((f) => (f.key === key ? { ...f, enabled: !f.enabled } : f))
    );
    await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_flag", flagKey: key }),
    });
    pushToast("Feature flag updated");
  };

  const handleDeleteShop = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "delete_shop",
        businessId: deleteBizId,
        secondOwnerEmail,
      }),
    });
    const data = (await res.json()) as { ok: boolean; error?: string };
    if (!data.ok) {
      pushToast(data.error ?? "Confirmation failed", "error");
      return;
    }
    setDeleteOpen(false);
    setSecondOwnerEmail("");
    pushToast("Shop marked deleted");
  };

  return (
    <>
      <PageTopBar
        kicker="Super admin"
        title="Admin settings"
        subtitle="Four people have console access. Two of them can move money."
      />
      <PageReveal>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Card className="overflow-hidden">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <h2 className="text-[16px] font-semibold">Team and roles</h2>
                <span className="text-caption text-muted">Invite only, no public sign up</span>
              </div>
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-surface-2/60">
                    <th className="px-4 py-2.5 label-caps text-muted">Person</th>
                    <th className="px-4 py-2.5 label-caps text-muted">Role</th>
                    <th className="px-4 py-2.5 label-caps text-muted">Email</th>
                    <th className="px-4 py-2.5 label-caps text-muted">Can touch</th>
                    <th className="px-4 py-2.5 label-caps text-muted text-right">2FA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-small">
                  {team.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-3 font-medium">{m.name}</td>
                      <td className="px-4 py-3 text-fg-2">{m.role}</td>
                      <td className="px-4 py-3 font-mono text-caption">{m.email}</td>
                      <td className="px-4 py-3 text-fg-2">{m.canTouch}</td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`inline-flex rounded-pill px-2.5 py-0.5 text-caption font-medium ${
                            m.twoFactorState === "2FA on"
                              ? "bg-green/15 text-green"
                              : "bg-amber/15 text-amber"
                          }`}
                        >
                          {m.twoFactorState}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            <Card className="p-6">
              <h2 className="text-[16px] font-semibold">Roles</h2>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 text-small">
                <div>
                  <p className="font-semibold">Owner</p>
                  <p className="text-fg-2">Sees and changes everything, including refunds.</p>
                </div>
                <div>
                  <p className="font-semibold">Finance</p>
                  <p className="text-fg-2">Payments, refunds, credit. No shop data.</p>
                </div>
                <div>
                  <p className="font-semibold">Support</p>
                  <p className="text-fg-2">Shops, messages, QR. Cannot refund.</p>
                </div>
                <div>
                  <p className="font-semibold">Engineer</p>
                  <p className="text-fg-2">Read only, no billing, no exports.</p>
                </div>
              </div>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <Card className="p-6 space-y-4">
              <h2 className="text-[16px] font-semibold">Feature flags</h2>
              <div className="divide-y divide-border">
                {flags.map((flag) => (
                  <div
                    key={flag.key}
                    className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                  >
                    <div>
                      <p className="text-small font-medium">{flag.label}</p>
                      <p className="text-caption text-muted">{flag.description}</p>
                    </div>
                    <Switch
                      checked={flag.enabled}
                      onCheckedChange={() => void toggleFlag(flag.key)}
                      aria-label={flag.label}
                    />
                  </div>
                ))}
              </div>
              <p className="text-caption text-muted">
                Flags apply to everyone unless a shop is named. Every change is written to the audit log with the person and the minute.
              </p>
            </Card>

            <Card className="p-6 space-y-3">
              <h2 className="text-[16px] font-semibold">Live connections</h2>
              <div className="space-y-2 text-small">
                <div className="flex items-center justify-between">
                  <span className="text-fg-2">Database (Supabase)</span>
                  <span
                    className={`rounded-pill px-2.5 py-0.5 text-caption font-medium ${
                      health?.supabaseDbConnected
                        ? "bg-green/15 text-green"
                        : "bg-amber/15 text-amber"
                    }`}
                  >
                    {health?.supabaseDbConnected
                      ? "Connected"
                      : "Local persistent mode"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-fg-2">AI draft &amp; reply model</span>
                  <span
                    className={`rounded-pill px-2.5 py-0.5 text-caption font-medium ${
                      health?.aiConfigured
                        ? "bg-green/15 text-green"
                        : "bg-surface-2 text-fg-2"
                    }`}
                  >
                    {health?.aiConfigured ? "Live API" : "Template fallback"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-fg-2">Google Business Profile API</span>
                  <span className="rounded-pill border border-border px-2.5 py-0.5 text-caption text-muted">
                    Pending Feb 2027
                  </span>
                </div>
              </div>
            </Card>

            <Card className="border-red/30 p-6 space-y-3">
              <h2 className="text-[16px] font-semibold text-red">Danger zone</h2>
              <p className="text-small text-fg-2">
                Deleting a shop removes its reviews, feedback and QR. Export first, deletion cannot be undone and needs two owners to agree.
              </p>
              <div className="flex gap-2.5 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => pushToast("Full JSON export prepared")}
                >
                  Export all data
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setDeleteOpen(true)}
                >
                  Delete a shop
                </Button>
              </div>
            </Card>
          </div>
        </div>

        <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Two-owner confirmation required</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleDeleteShop} className="space-y-4">
              <div>
                <label className="block text-small font-medium">Shop to delete</label>
                <select
                  value={deleteBizId}
                  onChange={(e) => setDeleteBizId(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-control border border-border bg-surface px-3 text-body text-fg"
                >
                  {shops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-small font-medium">
                  Second owner email (must differ from {adminEmail})
                </label>
                <Input
                  type="email"
                  required
                  value={secondOwnerEmail}
                  onChange={(e) => setSecondOwnerEmail(e.target.value)}
                  placeholder="siddharth@rize.app"
                  className="mt-1.5"
                />
              </div>
              <Button type="submit" variant="destructive" className="w-full">
                Confirm shop deletion
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </PageReveal>
    </>
  );
}
