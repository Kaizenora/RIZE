"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ArrowRight, Eye, EyeOff, Mail } from "lucide-react";
import { OnboardingBackdrop } from "@/components/onboarding-backdrop";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/primitives";

gsap.registerPlugin(useGSAP);

export default function SignInPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"password" | "code">("password");
  const [email, setEmail] = useState("alex@rize.app");
  const [password, setPassword] = useState("reviewzy123");
  const [showPassword, setShowPassword] = useState(false);
  const [codeDigits, setCodeDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [codeSent, setCodeSent] = useState(false);
  const [devHintCode, setDevHintCode] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const formScopeRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".signin-stagger",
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
    { scope: formScopeRef }
  );

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "password", email, password }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        redirectTo?: string;
      };
      if (!data.ok) {
        setError(data.error ?? "That did not match. Try again.");
      } else {
        router.push(data.redirectTo ?? "/dashboard");
      }
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendCode = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        devPreviewCode?: string;
      };
      if (!data.ok) {
        setError(data.error ?? "Could not send code.");
      } else {
        setCodeSent(true);
        if (data.devPreviewCode) setDevHintCode(data.devPreviewCode);
        setResendCooldown(60);
        const timer = window.setInterval(() => {
          setResendCooldown((prev) => {
            if (prev <= 1) {
              window.clearInterval(timer);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "code",
          email,
          code: codeDigits.join(""),
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        redirectTo?: string;
      };
      if (!data.ok) {
        setError(data.error ?? "That did not match. Try again.");
      } else {
        router.push(data.redirectTo ?? "/dashboard");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <OnboardingBackdrop
      maxWidthClassName="max-w-[480px]"
      topRightAction={
        <Link
          href="/signup"
          className="rounded-pill border border-white/25 bg-black/30 px-4 py-1.5 text-small font-medium text-white hover:bg-black/50"
        >
          Create account
        </Link>
      }
    >
      <div ref={formScopeRef}>
        <div className="signin-stagger">
          <p className="label-caps text-muted">Shop &amp; admin desk</p>
          <h1 className="mt-1.5 text-[26px] font-semibold heading-tight text-fg">
            Sign in to RIZE
          </h1>
          <p className="mt-1.5 text-small text-fg-2">
            Use your RIZE credentials. You can sign in with a password or an email code.
          </p>
        </div>

        {/* Two Tabs: Password | Email code */}
        <div
          role="tablist"
          aria-label="Sign in method"
          className="signin-stagger mt-6 grid grid-cols-2 rounded-control border border-border bg-surface-2 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "password"}
            onClick={() => {
              setTab("password");
              setError(null);
            }}
            className={`rounded-[9px] py-2 text-small font-medium transition-colors duration-150 ${
              tab === "password"
                ? "bg-surface text-fg shadow-sm"
                : "text-muted hover:text-fg"
            }`}
          >
            Password
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "code"}
            onClick={() => {
              setTab("code");
              setError(null);
            }}
            className={`rounded-[9px] py-2 text-small font-medium transition-colors duration-150 ${
              tab === "code"
                ? "bg-surface text-fg shadow-sm"
                : "text-muted hover:text-fg"
            }`}
          >
            Email code
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-control border border-red/30 bg-red/10 px-3.5 py-2.5 text-small text-red"
          >
            {error}
          </div>
        )}

        {tab === "password" ? (
          <form onSubmit={handlePasswordSubmit} className="signin-stagger mt-5 space-y-4">
            <div>
              <label htmlFor="signin-email" className="block text-small font-medium text-fg">
                Email
              </label>
              <Input
                id="signin-email"
                name="email"
                type="email"
                autoComplete="email"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@rize.app"
                className="mt-1.5"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="signin-password"
                  className="block text-small font-medium text-fg"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setTab("code")}
                  className="text-caption font-medium text-crimson hover:underline dark:text-crimson-dark"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative mt-1.5">
                <Input
                  id="signin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-pill p-1 text-muted hover:text-fg"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in…" : "Sign in"}
            </Button>

            <div className="relative flex items-center py-2">
              <div className="flex-grow border-t border-border" />
              <span className="mx-3 text-caption text-muted">or</span>
              <div className="flex-grow border-t border-border" />
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => {
                setTab("code");
                void handleSendCode();
              }}
            >
              <Mail className="h-4 w-4 text-crimson dark:text-crimson-dark" />
              Email me a six digit code
            </Button>
          </form>
        ) : (
          <form onSubmit={handleCodeSubmit} className="signin-stagger mt-5 space-y-4">
            <div>
              <label htmlFor="otp-email" className="block text-small font-medium text-fg">
                Email
              </label>
              <div className="mt-1.5 flex gap-2">
                <Input
                  id="otp-email"
                  type="email"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={loading || resendCooldown > 0}
                  onClick={handleSendCode}
                >
                  {resendCooldown > 0
                    ? `${resendCooldown}s`
                    : codeSent
                    ? "Resend"
                    : "Send code"}
                </Button>
              </div>
            </div>

            {codeSent && (
              <>
                <div>
                  <span className="block text-small font-medium text-fg">
                    Six digit code
                  </span>
                  <div className="mt-2 grid grid-cols-6 gap-2">
                    {codeDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        aria-label={`Code digit ${idx + 1}`}
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "").slice(-1);
                          const next = [...codeDigits];
                          next[idx] = val;
                          setCodeDigits(next);
                          if (val && idx < 5) {
                            const nextEl = document.getElementById(
                              `otp-box-${idx + 1}`
                            );
                            nextEl?.focus();
                          }
                        }}
                        id={`otp-box-${idx}`}
                        className="h-11 rounded-control border border-border bg-surface-2 text-center font-mono text-[18px] font-semibold text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      />
                    ))}
                  </div>
                  <p className="mt-2 text-caption text-muted">
                    Expires in 10 minutes, five tries.
                    {devHintCode && (
                      <span className="ml-2 font-mono text-crimson dark:text-crimson-dark">
                        Dev code: {devHintCode}
                      </span>
                    )}
                  </p>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Verifying…" : "Verify and sign in"}
                </Button>
              </>
            )}
          </form>
        )}

        <div className="signin-stagger mt-7 border-t border-border pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-small font-semibold text-fg">New here?</p>
              <p className="text-caption text-fg-2">Set up your shop in four steps.</p>
            </div>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1 text-small font-medium text-crimson hover:underline dark:text-crimson-dark"
            >
              Start 14-day trial
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <p className="mt-4 text-center text-caption text-muted">
            Single login works for both Owner &amp; Admin:{" "}
            <Link href="/admin" className="font-mono text-fg hover:underline">
              /admin
            </Link>
          </p>
        </div>
      </div>
    </OnboardingBackdrop>
  );
}
