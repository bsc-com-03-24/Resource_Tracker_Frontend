"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Avatar } from "./Avatar";
import { cn } from "@/lib/cn";

export interface SidebarItem {
  label: string;
  href: string;
  icon?: ReactNode;
  /** Shows the terracotta count bubble (Notifications). */
  badge?: number;
}

export interface SidebarProps {
  brand: string;
  brandIcon?: ReactNode;
  user?: { name: string; role: string };
  items: SidebarItem[];
  footerItem?: { label: string; icon?: ReactNode; onClick: () => void };
  className?: string;
}

/** Dark-green navigation rail with user card, active-item highlight and logout. */
export function Sidebar({ brand, brandIcon, user, items, footerItem, className }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "flex w-full shrink-0 flex-col gap-3 bg-forest-950 p-3 text-white md:h-screen md:w-[220px]",
        className,
      )}
    >
      <div className="flex items-center gap-2 px-2 py-2 text-sm font-semibold">
        {brandIcon}
        {brand}
      </div>

      {user && (
        <div className="flex items-center gap-2 rounded-control bg-forest-800 p-2.5">
          <Avatar name={user.name} tone="terracotta" />
          <div className="leading-tight">
            <p className="text-xs font-semibold">{user.name}</p>
            <p className="text-[10px] text-white/60">{user.role}</p>
          </div>
        </div>
      )}

      <nav className="flex flex-row flex-wrap gap-1 md:flex-1 md:flex-col">
        {items.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-control px-3 py-2 text-xs font-medium transition-colors",
                active
                  ? "bg-surface text-forest-950"
                  : "text-white/90 hover:bg-forest-800",
              )}
            >
              {item.icon}
              <span className="flex-1">{item.label}</span>
              {!!item.badge && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta-500 px-1 text-[9px] font-bold text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {footerItem && (
        <button
          type="button"
          onClick={footerItem.onClick}
          className="flex items-center gap-2.5 rounded-control px-3 py-2 text-xs font-medium text-white/90 hover:bg-forest-800"
        >
          {footerItem.icon}
          {footerItem.label}
        </button>
      )}
    </aside>
  );
}
