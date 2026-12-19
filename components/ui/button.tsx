import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-pill text-small font-medium transition-[background-color,border-color,color,filter,box-shadow,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "border border-[var(--btn-wine-border)] [background:var(--btn-wine-bg)] [box-shadow:var(--btn-wine-shadow)] text-[#FFFDFC] hover:brightness-110 active:translate-y-[0.5px] active:brightness-95",
        secondary:
          "bg-ink text-[#FFFDFC] hover:bg-ink/90 dark:bg-[#F5ECEF] dark:text-[#1E1216] dark:hover:bg-[#FFFDFC]",
        outline:
          "border border-border bg-surface text-fg hover:bg-surface-2",
        ghost: "bg-transparent text-fg-2 hover:bg-surface-2 hover:text-fg",
        destructive:
          "bg-red text-[#FFFDFC] hover:brightness-110",
      },
      size: {
        sm: "h-8 px-3.5 text-caption",
        md: "h-10 px-5 text-small",
        lg: "h-12 px-6 text-body",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";
