import type { ReactNode } from "react";

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-teal-950 sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-stone-600">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string | number;
  detail?: string;
}) {
  return (
    <article className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm shadow-stone-900/[0.02]">
      <p className="text-sm text-stone-600">{label}</p>
      <p className="mt-2 text-2xl font-bold tracking-tight text-teal-950">{value}</p>
      {detail ? <p className="mt-1 text-xs text-stone-500">{detail}</p> : null}
    </article>
  );
}

export function Panel({
  title,
  action,
  children,
  className = "",
  id,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={`min-w-0 rounded-xl border border-stone-200 bg-white p-4 shadow-sm shadow-stone-900/[0.02] sm:p-5 ${className}`}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-teal-950">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Pending: "bg-amber-50 text-amber-800 ring-amber-200",
    Approved: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    Rejected: "bg-rose-50 text-rose-800 ring-rose-200",
    Fulfilled: "bg-teal-50 text-teal-800 ring-teal-200",
    Cancelled: "bg-stone-100 text-stone-600 ring-stone-200",
    High: "bg-orange-50 text-orange-800 ring-orange-200",
    Urgent: "bg-rose-50 text-rose-800 ring-rose-200",
    Medium: "bg-amber-50 text-amber-800 ring-amber-200",
    Low: "bg-stone-100 text-stone-600 ring-stone-200",
  };

  return (
    <span className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${styles[status] ?? styles.Cancelled}`}>
      {status}
    </span>
  );
}

export function ProgressBar({
  segments,
}: {
  segments: { label: string; value: number; color: string }[];
}) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  return (
    <div>
      <div
        className="flex h-3 overflow-hidden rounded-full bg-stone-100"
        role="img"
        aria-label={segments.map((segment) => `${segment.label}: ${segment.value}`).join(", ")}
      >
        {segments.map((segment) => (
          <span
            key={segment.label}
            className={segment.color}
            style={{ width: `${total ? (segment.value / total) * 100 : 0}%` }}
          />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
        {segments.map((segment) => (
          <span key={segment.label} className="inline-flex items-center gap-2 text-xs text-stone-600">
            <span className={`h-2.5 w-2.5 rounded-sm ${segment.color}`} />
            {segment.label} <strong className="font-semibold text-stone-800">{segment.value}</strong>
          </span>
        ))}
      </div>
    </div>
  );
}

export function EmptyMessage({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-stone-500">{children}</p>;
}
