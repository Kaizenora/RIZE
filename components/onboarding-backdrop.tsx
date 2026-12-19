"use client";

import React, { useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Moon, Sun } from "lucide-react";
import { RizeMark } from "@/components/brand-mark";
import { useTheme } from "@/components/theme-provider";

gsap.registerPlugin(useGSAP);

export function OnboardingBackdrop({
  topRightAction,
  maxWidthClassName = "max-w-[960px]",
  children,
}: {
  topRightAction?: React.ReactNode;
  maxWidthClassName?: string;
  children: React.ReactNode;
}) {
  const { theme, toggleTheme } = useTheme();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          cardRef.current,
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.24,
            ease: "power3.out",
            clearProps: "transform",
          }
        );
      });
      return () => mm.revert();
    },
    { scope: rootRef }
  );

  return (
    <div
      ref={rootRef}
      className="relative min-h-screen w-full overflow-x-clip bg-[#100B0D] text-fg flex flex-col justify-between p-4 sm:p-6 md:p-8"
    >
      {/* Full-bleed uploaded backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center"
        style={{ backgroundImage: "url('/images/onboarding-bg.jpg')" }}
      />
      {/* Subtle dark vignette scrim so centered card stays calm and readable */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 85% 75% at 50% 50%, rgba(16,11,13,0.28) 0%, rgba(16,11,13,0.68) 100%)",
        }}
      />

      {/* Quiet Top Chrome */}
      <header className="relative z-10 mx-auto flex w-full max-w-[960px] items-center justify-between">
        <Link href="/" className="flex items-center gap-1.5 text-white">
          <RizeMark />
          <span className="text-[16px] font-semibold tracking-wider">RIZE</span>
        </Link>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-9 w-9 items-center justify-center rounded-pill border border-white/20 bg-black/30 text-white hover:bg-black/50"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          {topRightAction}
        </div>
      </header>

      {/* Centered Solid Surface Card */}
      <main className={`relative z-10 mx-auto my-auto w-full ${maxWidthClassName} py-6`}>
        <div
          ref={cardRef}
          className="rounded-sidebar border border-border bg-surface p-6 text-fg shadow-floating sm:p-8 md:p-10"
        >
          {children}
        </div>
      </main>

      {/* Quiet Footer Note */}
      <footer className="relative z-10 mx-auto flex w-full max-w-[960px] items-center justify-between text-caption text-white/70">
        <span>Made on the counter, not in a studio</span>
        <span>Four steps, about four minutes</span>
      </footer>
    </div>
  );
}
