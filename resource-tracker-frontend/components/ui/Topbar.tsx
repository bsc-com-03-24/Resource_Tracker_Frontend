import type { ReactNode } from "react";
import { Avatar } from "./Avatar";
import { cn } from "@/lib/cn";

export interface TopbarProps {
  breadcrumb?: string;
  user: { name: string };
  notificationCount?: number;
  notificationIcon?: ReactNode;
  className?: string;
}

/** White header bar with breadcrumb, notification bell and user chip. */
export function Topbar({ breadcrumb, user, notificationCount, notificationIcon, className }: TopbarProps) {
  return (
    <header
      className={cn(
        "flex h-[50px] items-center justify-between border-b border-border bg-surface px-4",
        className,
      )}
    >
      <span className="text-[11px] text-ink-muted">{breadcrumb}</span>
      <div className="flex items-center gap-4">
        <span className="relative text-ink-muted">
          {notificationIcon}
          {!!notificationCount && (
            <span className="absolute -right-1.5 -top-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-terracotta-500 text-[8px] font-bold text-white">
              {notificationCount}
            </span>
          )}
        </span>
        <span className="flex items-center gap-2 text-xs text-ink-muted">
          <Avatar name={user.name} />
          {user.name}
        </span>
      </div>
    </header>
  );
}
