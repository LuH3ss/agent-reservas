import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "warning" | "success" | "destructive";

const variantStyles: Record<BadgeVariant, string> = {
  default: "border-cyan-400/35 bg-cyan-950/35 text-cyan-100",
  warning: "border-amber-400/35 bg-amber-950/35 text-amber-100",
  success: "border-emerald-400/35 bg-emerald-950/35 text-emerald-100",
  destructive: "border-rose-500/35 bg-rose-950/35 text-rose-100",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wider",
        variantStyles[variant],
        className,
      )}
      {...props}
    />
  );
}
