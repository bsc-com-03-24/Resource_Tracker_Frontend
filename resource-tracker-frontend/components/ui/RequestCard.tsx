import type { ReactNode } from "react";
import { Card } from "./Card";
import { Badge, statusTone } from "./Badge";
import { cn } from "@/lib/cn";

export interface RequestCardProps {
  id: string;
  title: string;
  status: "Pending" | "Approved" | "Rejected" | "Cancelled";
  priority?: "High" | "Medium" | "Low";
  quantity: number | string;
  date: string;
  team: string;
  /** Buttons rendered below the details (View Details, Edit, Cancel…). */
  actions?: ReactNode;
  className?: string;
}

const priorityTone = { High: "warning", Medium: "neutral", Low: "neutral" } as const;

function Meta({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[9px] uppercase tracking-wide text-ink-muted">{label}</span>
      <span className="text-xs text-ink">{value}</span>
    </div>
  );
}

/** Compact request summary used in "Recent Requests". */
export function RequestCard({
  id, title, status, priority, quantity, date, team, actions, className,
}: RequestCardProps) {
  return (
    <Card className={cn("flex flex-col gap-3 p-4", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-terracotta-600">{id}</span>
        <div className="flex items-center gap-1.5">
          {priority ? (
            <Badge tone={priorityTone[priority]}>{priority}</Badge>
          ) : (
            <Badge tone="muted">Priority not set</Badge>
          )}
          <Badge tone={statusTone[status]}>{status}</Badge>
        </div>
      </div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <div className="grid grid-cols-3 gap-3">
        <Meta label="Quantity" value={quantity} />
        <Meta label="Date" value={date} />
        <Meta label="Team" value={team} />
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </Card>
  );
}
