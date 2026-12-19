"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { RizeMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/primitives";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("alex@rize.app");
  const [password, setPassword] = useState("reviewzy123");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        redirectTo?: string;
      };
      if (!data.ok) {
        setError(data.error ?? "Invalid admin credentials.");
      } else {
        router.push(data.redirectTo ?? "/admin");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-fg flex items-center justify-center p-4 md:p-8">
      <div className="grid w-full max-w-[1160px] grid-cols-1 overflow-hidden rounded-sidebar border border-border bg-surface shadow-floating lg:grid-cols-12">
        <div
          className="relative flex min-h-[340px] flex-col justify-between p-8 text-white lg:col-span-6 lg:min-h-[640px] lg:p-10"
          style={{
            background:
              "linear-gradient(160deg, rgba(142,48,80,0.92) 0%, rgba(42,20,27,0.97) 55%, #100B0D 100%)",
          }}
        >
          <div className="sidebar-grain absolute inset-0" aria-hidden="true" />
          <div className="relative z-10 flex items-center gap-1.5">
            <RizeMark inverted />
            <div>
              <p className="text-[16px] font-semibold tracking-wider">RIZE</p>
              <p className="text-[11px] text-white/70">Admin console</p>
            </div>
          </div>

          <div className="relative z-10 my-10">
            <p className="label-caps text-white/70">Internal only</p>
            <h1 className="mt-3 text-[34px] font-semibold leading-[1.12] tracking-tight sm:text-[40px]">
              Every shop, one console.
            </h1>
            <p className="mt-4 max-w-[40ch] text-body text-white/75">
              Billing, credits and AI spend for the whole base. One sign-in covers both the owner dashboard and the admin console.
            </p>
          </div>

          <div className="relative z-10 flex gap-6 text-caption text-white/60 font-mono">
            <span>Single login enabled</span>
            <span>/dashboard &amp; /admin</span>
          </div>
        </div>

        <div className="flex flex-col justify-center bg-surface p-8 lg:col-span-6 lg:p-12">
          <div className="mx-auto w-full max-w-[380px]">
            <p className="label-caps text-crimson dark:text-crimson-dark">
              Super admin
            </p>
            <h2 className="mt-1.5 text-[26px] font-semibold heading-tight">
              Sign in to the console
            </h2>
            <p className="mt-1 text-small text-fg-2">
              Use your single RIZE account credentials. Signing in unlocks both the owner app and admin console.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-control border border-red/30 bg-red/10 px-3.5 py-2.5 text-small text-red"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-small font-medium">
                  Work email
                </label>
                <Input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="admin-pw" className="block text-small font-medium">
                  Password
                </label>
                <Input
                  id="admin-pw"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5"
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Signing in…" : "Continue to console"}
              </Button>
            </form>

            <div className="mt-6 border-t border-border pt-4 text-caption text-muted space-y-1.5">
              <p className="flex items-center gap-1.5">
                <Lock className="h-3 w-3" />
                Owner portal?{" "}
                <Link href="/signin" className="text-fg hover:underline">
                  Sign in at /signin
                </Link>
              </p>
              <p>
                Single credential: <span className="font-mono">alex@rize.app</span> /{" "}
                <span className="font-mono">reviewzy123</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
