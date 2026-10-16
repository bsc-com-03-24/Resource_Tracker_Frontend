import { cn } from "@/lib/cn";

export interface InfoRow {
  label: string;
  value: string | number;
}

/** Label / value rows with dividers (Team Information card). */
export function InfoList({ rows, className }: { rows: InfoRow[]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-border text-xs", className)}>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between py-2.5">
          <dt className="text-ink-muted">{r.label}</dt>
          <dd className="font-medium text-ink">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}
