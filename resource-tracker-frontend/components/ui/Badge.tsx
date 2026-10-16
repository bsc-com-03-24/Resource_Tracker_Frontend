import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "neutral" | "warning" | "success" | "danger" | "muted";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-neutral-bg text-ink-muted",
  warning: "bg-warning-bg text-warning",
  success: "bg-success-bg text-success",
  danger: "bg-danger-bg text-danger",
  muted: "bg-transparent text-ink-subtle",
};

export interface BadgeProps {
  tone?: BadgeTone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Small status / priority pill (High, Medium, Pending, Approved, Rejected, Cancelled). */
export function Badge({ tone = "neutral", icon, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium",
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

/** Convenience map from request status to tone. */
export const statusTone: Record<string, BadgeTone> = {
  Pending: "warning",
  Approved: "success",
  Rejected: "danger",
  Cancelled: "muted",
};
