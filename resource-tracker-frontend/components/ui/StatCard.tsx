import type { ReactNode } from "react";
import { Card } from "./Card";
import { cn } from "@/lib/cn";

export interface StatCardProps {
  label: string;
  value: number | string;
  icon?: ReactNode;
  className?: string;
}

/** "Total Requests / Pending / Approved / Rejected" tile. */
export function StatCard({ label, value, icon, className }: StatCardProps) {
  return (
    <Card className={cn("flex min-h-20 items-center justify-between gap-3 p-4", className)}>
      <div className="flex min-w-0 items-center gap-3">
        {icon && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-page text-forest-900">
            {icon}
          </span>
        )}
        <span className="text-xs font-medium text-ink-muted">{label}</span>
      </div>
      <span className="text-2xl font-bold leading-none text-ink">{value}</span>
    </Card>
  );
}
