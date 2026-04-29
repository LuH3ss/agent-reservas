import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "default" | "outline" | "destructive" | "secondary";
type ButtonSize = "default" | "sm";

const variantStyles: Record<ButtonVariant, string> = {
  default:
    "border border-cyan-400/40 bg-cyan-950/45 text-cyan-100 hover:bg-cyan-900/60",
  outline: "border border-white/20 bg-transparent text-zinc-100 hover:bg-white/5",
  destructive:
    "border border-rose-500/40 bg-rose-950/40 text-rose-100 hover:bg-rose-900/60",
  secondary:
    "border border-violet-400/35 bg-violet-950/30 text-violet-100 hover:bg-violet-900/45",
};

const sizeStyles: Record<ButtonSize, string> = {
  default: "h-10 px-4 py-2 text-sm",
  sm: "h-8 rounded-lg px-3 text-xs",
};

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-xl font-medium transition disabled:pointer-events-none disabled:opacity-50",
        variantStyles[variant],
        sizeStyles[size],
        className,
      )}
      {...props}
    />
  );
}
