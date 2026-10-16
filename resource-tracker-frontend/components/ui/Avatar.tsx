import { cn } from "@/lib/cn";

export interface AvatarProps {
  name: string;
  size?: "sm" | "md";
  tone?: "terracotta" | "light";
  className?: string;
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

export function Avatar({ name, size = "md", tone = "light", className }: AvatarProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        size === "sm" ? "h-5 w-5 text-[8px]" : "h-8 w-8 text-xs",
        tone === "terracotta" ? "bg-terracotta-500 text-white" : "bg-neutral-bg text-forest-900",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

/** Pill with avatar + name (team members list). */
export function MemberChip({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-neutral-bg px-3 py-1.5 text-xs text-ink">
      <Avatar name={name} size="sm" />
      {name}
    </span>
  );
}
