"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { OnboardingBackdrop } from "@/components/onboarding-backdrop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/primitives";

gsap.registerPlugin(useGSAP);

function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const refCode = searchParams.get("ref") ?? "";

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const stepBodyRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".signup-stagger",
          { opacity: 0, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.2,
            stagger: 0.04,
            ease: "power3.out",
            clearProps: "transform",
          }
        );
      });
      return () => mm.revert();
    },
    { scope: stepBodyRef }
  );

  const strength = useMemo(() => {
    if (!password) return { label: "Enter at least 8 characters", score: 0 };
    let score = 1;
    if (password.length >= 8) score += 1;
    if (/\d/.test(password) && /[a-zA-Z]/.test(password)) score += 1;
    if (password.length >= 12) score += 1;
    const labels = [
      "Too short",
      "Weak — use 8+ characters",
      "Good — add a number",
      "Strong enough",
      "Strong",
    ];
    return { label: labels[score], score };
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          mobile,
          email,
          password,
          referralCode: refCode,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        redirectTo?: string;
      };
      if (!data.ok) {
        setError(data.error ?? "Could not create account.");
      } else {
        router.push(data.redirectTo ?? "/onboarding");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <OnboardingBackdrop
      topRightAction={
        <Link
          href="/signin"
          className="inline-flex h-9 items-center rounded-pill border border-white/25 bg-black/35 px-4 text-small font-medium text-white hover:bg-black/55"
        >
          Sign in
        </Link>
      }
    >
      {/* Top 4-Step Progress Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-4 text-small">
          <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
            <span className="flex h-5 w-5 items-center justify-center rounded-pill bg-crimson text-[11px] font-semibold text-white">
              1
            </span>
            Account
          </span>
          <span className="text-muted">2 Business</span>
          <span className="text-muted">3 Google link</span>
          <span className="text-muted">4 QR code</span>
        </div>
        <span className="font-mono text-caption text-muted">Step 1 of 4</span>
      </div>

      <div ref={stepBodyRef} className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="space-y-4 lg:col-span-7">
          <div className="signup-stagger">
            <h1 className="text-[24px] font-semibold heading-tight">
              Who is going to run this shop?
            </h1>
            <p className="mt-1 text-small text-fg-2">
              One account for the shop. Staff can be added later from Settings, each with their own login.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-control border border-red/30 bg-red/10 px-3.5 py-2.5 text-small text-red"
            >
              {error}
            </div>
          )}

          <div className="signup-stagger grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="owner-name" className="block text-small font-medium">
                Your name
              </label>
              <Input
                id="owner-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex"
                className="mt-1.5"
              />
            </div>
            <div>
              <label htmlFor="owner-mobile" className="block text-small font-medium">
                Mobile
              </label>
              <Input
                id="owner-mobile"
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+91 98220 41763"
                className="mt-1.5"
              />
            </div>
          </div>

          <div className="signup-stagger">
            <label htmlFor="work-email" className="block text-small font-medium">
              Work email
            </label>
            <Input
              id="work-email"
              type="email"
              required
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@rize.app"
              className="mt-1.5"
            />
          </div>

          <div className="signup-stagger">
            <label htmlFor="signup-password" className="block text-small font-medium">
              Password
            </label>
            <Input
              id="signup-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="mt-1.5"
            />
            <div className="mt-2 flex items-center gap-2">
              <div className="grid flex-1 grid-cols-4 gap-1">
                {[1, 2, 3, 4].map((step) => (
                  <span
                    key={step}
                    className={`h-1.5 rounded-pill ${
                      strength.score >= step
                        ? strength.score >= 3
                          ? "bg-green"
                          : "bg-amber"
                        : "bg-surface-2"
                    }`}
                  />
                ))}
              </div>
              <span className="text-caption text-muted">{strength.label}</span>
            </div>
          </div>

          <div className="signup-stagger flex flex-wrap items-center gap-3 pt-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Creating account…" : "Create account"}
            </Button>
            <span className="text-caption text-muted">No card, 14 days free</span>
          </div>

          <p className="signup-stagger text-caption text-muted">
            By continuing you agree to the terms and the privacy note. We never post anything on your behalf.
          </p>
        </form>

        {/* Right Steps Timing Card */}
        <div className="signup-stagger lg:col-span-5">
          <div className="rounded-card border border-border bg-surface-2 p-5">
            <p className="label-caps text-muted">Four steps, about four minutes</p>
            <div className="mt-4 space-y-4">
              {[
                { n: "01", title: "Account", desc: "Name, email, password. Nothing else.", time: "40 sec", active: true },
                { n: "02", title: "Business", desc: "Shop name, what you sell, where you are.", time: "2 min", active: false },
                { n: "03", title: "Google link", desc: "Paste the Google Maps link once.", time: "1 min", active: false },
                { n: "04", title: "QR code", desc: "Print the standee or download PNG.", time: "20 sec", active: false },
              ].map((item) => (
                <div key={item.n} className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`font-mono text-caption ${
                        item.active
                          ? "font-semibold text-crimson dark:text-crimson-dark"
                          : "text-muted"
                      }`}
                    >
                      {item.n}
                    </span>
                    <div>
                      <p className="text-small font-semibold">{item.title}</p>
                      <p className="text-caption text-fg-2">{item.desc}</p>
                    </div>
                  </div>
                  <span className="font-mono text-caption text-muted tabular-nums">
                    {item.time}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </OnboardingBackdrop>
  );
}

export default function SignupPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-[#100B0D]" />}>
      <SignupContent />
    </React.Suspense>
  );
}
