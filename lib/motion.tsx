"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export const RZ_EASE_OUT = "power3.out";
export const RZ_EASE_IN_OUT = "power2.inOut";

/**
 * Counts a KPI number up over 320ms once on mount.
 * Under prefers-reduced-motion: reduce, shows the final value immediately.
 */
export function CountUpNumber({
  value,
  prefix = "",
  suffix = "",
  className = "",
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const animatedOnceRef = useRef(false);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    const format = (n: number) =>
      `${prefix}${new Intl.NumberFormat("en-IN").format(Math.round(n))}${suffix}`;

    if (animatedOnceRef.current) {
      el.textContent = format(value);
      return;
    }

    const mm = gsap.matchMedia();
    mm.add(
      {
        reduce: "(prefers-reduced-motion: reduce)",
        animate: "(prefers-reduced-motion: no-preference)",
      },
      (ctx) => {
        if (ctx.conditions?.reduce || value === 0) {
          el.textContent = format(value);
          animatedOnceRef.current = true;
          return;
        }
        const counter = { val: 0 };
        gsap.to(counter, {
          val: value,
          duration: 0.32,
          ease: RZ_EASE_OUT,
          onUpdate: () => {
            el.textContent = format(counter.val);
          },
          onComplete: () => {
            el.textContent = format(value);
            animatedOnceRef.current = true;
          },
        });
      }
    );

    return () => mm.revert();
  }, [value, prefix, suffix]);

  return (
    <span ref={spanRef} className={`tabular-nums ${className}`}>
      {prefix}
      {new Intl.NumberFormat("en-IN").format(value)}
      {suffix}
    </span>
  );
}

/**
 * Page entry wrapper: opacity + 8px translate over 180ms ease-out.
 * No transform under prefers-reduced-motion.
 */
export function PageReveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ref.current,
          { opacity: 0, y: 8 },
          { opacity: 1, y: 0, duration: 0.18, ease: RZ_EASE_OUT, clearProps: "transform" }
        );
      });
      return () => mm.revert();
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
