import React, { useId } from "react";
import { cn } from "@/lib/utils";

export const RIZE_LOGO_PATHS = {
  // Outer flame (left tongue + main peak + inner-right tongue) sweeping around bottom arc into bar 4
  flameAndArc: `M 49 4
    C 47 16, 37 26, 33 38
    C 30 33, 29 29, 29 25
    C 17 40, 12 58, 18 74
    C 25 90, 42 97, 60 95
    C 75 93, 86 84, 89 72
    L 89 47
    L 78 47
    L 78 74
    C 73 84, 61 88, 49 87
    C 35 85, 28 74, 29 61
    C 30 49, 41 42, 54 35
    C 63 29, 66 21, 63 14
    C 60 19, 56 23, 52 24
    C 56 16, 54 9, 49 4 Z`,
  bar1: "M 35 78 L 35 71 L 45 71 L 45 86 Z",
  bar2: "M 49 88 L 49 63 L 59 63 L 59 88 Z",
  bar3: "M 63 86 L 63 54 L 74 54 L 74 81 Z",
  arrow: `M 34 67
    C 50 59, 65 49, 78 34
    L 72 28
    L 90 25
    L 87 43
    L 81 37
    C 68 53, 52 63, 34 67 Z`,
};

export function RizeMark({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const gradId = `rize-grad-${uid}`;

  return (
    <span
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center bg-transparent",
        className
      )}
      aria-hidden="true"
    >
      <svg viewBox="12 2 80 95" className="h-full w-full" fill="none">
        <defs>
          {inverted ? (
            <linearGradient
              id={gradId}
              gradientUnits="userSpaceOnUse"
              x1="16"
              y1="94"
              x2="88"
              y2="6"
            >
              <stop offset="0%" stopColor="#FFE0E8" />
              <stop offset="52%" stopColor="#FFF6DF" />
              <stop offset="100%" stopColor="#FFC95C" />
            </linearGradient>
          ) : (
            <linearGradient
              id={gradId}
              gradientUnits="userSpaceOnUse"
              x1="16"
              y1="94"
              x2="88"
              y2="6"
            >
              <stop offset="0%" stopColor="#9E1B3E" />
              <stop offset="46%" stopColor="#DC325B" />
              <stop offset="78%" stopColor="#F2893B" />
              <stop offset="100%" stopColor="#DDA84E" />
            </linearGradient>
          )}
        </defs>

        <g fill={`url(#${gradId})`}>
          <path d={RIZE_LOGO_PATHS.flameAndArc} />
          <path d={RIZE_LOGO_PATHS.bar1} />
          <path d={RIZE_LOGO_PATHS.bar2} />
          <path d={RIZE_LOGO_PATHS.bar3} />
          <path d={RIZE_LOGO_PATHS.arrow} />
        </g>
      </svg>
    </span>
  );
}

export const ReviewzyMark = RizeMark;

export function ShopAvatar({
  name,
  logoUrl,
  size = "md",
}: {
  name: string;
  logoUrl?: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  const dims =
    size === "lg"
      ? "h-12 w-12 text-body"
      : size === "sm"
      ? "h-7 w-7 text-[11px]"
      : "h-9 w-9 text-small";

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={name}
        width={size === "lg" ? 48 : size === "sm" ? 28 : 36}
        height={size === "lg" ? 48 : size === "sm" ? 28 : 36}
        className={cn("shrink-0 rounded-pill object-cover border border-border", dims)}
      />
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-pill bg-gold/25 font-semibold text-ink dark:bg-gold/25 dark:text-gold",
        dims
      )}
      aria-hidden="true"
    >
      {initials || "S"}
    </span>
  );
}
