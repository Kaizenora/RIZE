"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Download, Plus, Search } from "lucide-react";
import { PageTopBar } from "@/components/persistent-shell";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/primitives";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageReveal } from "@/lib/motion";
import { formatIndianDate, formatRupees } from "@/lib/format";
import { useToast } from "@/components/toast-provider";
import type { Business } from "@/lib/types";

interface BusinessRow {
  business: Business;
  planLabel: string;
  daysLeft: number;
  scans: number;
  ratings: number;
  unseen: number;
  paid: number;
}

export function BusinessesClient({
  rows: initialRows,
}: {
  adminEmail?: string;
  rows: BusinessRow[];
}) {
  const { pushToast } = useToast();
  const [rows] = useState(initialRows);
  const [query, setQuery] = useState("");
  const [planFilter, setPlanFilter] = useState<string>("All");
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newOwner, setNewOwner] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newCity, setNewCity] = useState("Pune");
  const [creating, setCreating] = useState(false);

  const counts = useMemo(
    () => ({
      All: rows.length,
      Yearly: rows.filter((r) => r.planLabel === "Yearly").length,
      Monthly: rows.filter((r) => r.planLabel === "Monthly").length,
      Trial: rows.filter((r) => r.planLabel === "Trial").length,
      Expired: rows.filter((r) => r.planLabel === "Expired").length,
    }),
    [rows]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (planFilter !== "All" && r.planLabel !== planFilter) return false;
      if (!q) return true;
      return (
        r.business.name.toLowerCase().includes(q) ||
        r.business.ownerName.toLowerCase().includes(q) ||
        (r.business.city ?? "").toLowerCase().includes(q)
      );
    });
  }, [rows, query, planFilter]);

  const handleAddBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/admin/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_business",
          name: newName,
          ownerName: newOwner,
          email: newEmail,
          city: newCity,
        }),
      });
      if (res.ok) {
        pushToast("Business created");
        setAddOpen(false);
        window.location.reload();
      }
    } finally {
      setCreating(false);
    }
  };

  const planPillClass = (p: string) => {
    if (p === "Yearly") return "bg-green/15 text-green";
    if (p === "Monthly") return "bg-amber/15 text-amber";
    if (p === "Trial") return "bg-surface-2 text-fg-2";
    return "bg-crimson/12 text-crimson dark:text-crimson-dark";
  };

  return (
    <>
      <PageTopBar
        kicker="Super admin"
        title="Businesses"
        subtitle={`${rows.length} shops on the platform (${counts.Yearly + counts.Monthly} paying, ${counts.Trial} on trial).`}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => pushToast("CSV exported")}
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Add business
            </Button>
          </>
        }
      />
      <PageReveal>
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search shop, owner or city…"
                className="h-9 pl-9"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(["All", "Yearly", "Monthly", "Trial", "Expired"] as const).map(
                (key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPlanFilter(key)}
                    className={`rounded-pill border px-3 py-1 text-caption font-medium transition-colors duration-150 ${
                      planFilter === key
                        ? "border-transparent bg-crimson text-white dark:bg-crimson-dark"
                        : "border-border bg-surface-2 text-fg-2 hover:text-fg"
                    }`}
                  >
                    {key} {counts[key]}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-surface-2/60">
                  <th className="px-4 py-2.5 label-caps text-muted">Shop</th>
                  <th className="px-4 py-2.5 label-caps text-muted">Owner</th>
                  <th className="px-4 py-2.5 label-caps text-muted">City</th>
                  <th className="px-4 py-2.5 label-caps text-muted">Plan</th>
                  <th className="px-4 py-2.5 label-caps text-muted text-right">Days</th>
                  <th className="px-4 py-2.5 label-caps text-muted text-right">Scans</th>
                  <th className="px-4 py-2.5 label-caps text-muted text-right">Ratings</th>
                  <th className="px-4 py-2.5 label-caps text-muted text-right">Unseen</th>
                  <th className="px-4 py-2.5 label-caps text-muted text-right">Paid</th>
                  <th className="px-4 py-2.5 label-caps text-muted text-right">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((row) => (
                  <tr key={row.business.id} className="hover:bg-surface-2/50">
                    <td className="px-4 py-3 text-small font-semibold">
                      <Link
                        href={`/admin/businesses/${row.business.id}`}
                        className="hover:text-crimson dark:hover:text-crimson-dark"
                      >
                        {row.business.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-small text-fg-2">
                      {row.business.ownerName}
                    </td>
                    <td className="px-4 py-3 text-small text-fg-2">
                      {row.business.city ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-pill px-2.5 py-0.5 text-caption font-medium ${planPillClass(
                          row.planLabel
                        )}`}
                      >
                        {row.planLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-small tabular-nums">
                      {row.daysLeft}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-small tabular-nums">
                      {row.scans}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-small tabular-nums">
                      {row.ratings}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-small font-semibold tabular-nums text-crimson dark:text-crimson-dark">
                      {row.unseen}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-small tabular-nums">
                      {row.paid > 0 ? formatRupees(row.paid) : "—"}
                    </td>
                    <td className="px-4 py-3 text-right text-caption text-muted whitespace-nowrap">
                      {formatIndianDate(row.business.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add business</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddBusiness} className="space-y-4">
              <div>
                <label className="block text-small font-medium">Shop name</label>
                <Input
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Deccan Book House"
                  className="mt-1.5"
                />
              </div>
              <div>
                <label className="block text-small font-medium">Owner name</label>
                <Input
                  required
                  value={newOwner}
                  onChange={(e) => setNewOwner(e.target.value)}
                  placeholder="Asha Patwardhan"
                  className="mt-1.5"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-small font-medium">Email</label>
                  <Input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="asha@deccanbooks.in"
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <label className="block text-small font-medium">City</label>
                  <Input
                    required
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={creating}>
                {creating ? "Creating…" : "Create shop"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </PageReveal>
    </>
  );
}
