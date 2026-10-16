import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface CtaBannerProps {
  title: string;
  description?: string;
  /** Usually a <Button variant="accent" fullWidth /> */
  action: ReactNode;
  className?: string;
}

/** Dark-green "Need a resource?" call-to-action panel. */
export function CtaBanner({ title, description, action, className }: CtaBannerProps) {
  return (
    <section
      className={cn(
        "flex flex-col gap-4 rounded-card bg-forest-950 p-5 text-white sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && <p className="mt-1 text-xs text-white/85">{description}</p>}
      </div>
      <div className="shrink-0">{action}</div>
    </section>
  );
}
