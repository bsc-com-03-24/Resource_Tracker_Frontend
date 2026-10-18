"use client";

import Link from "next/link";
import { type ReactNode } from "react";
import { usePathname } from "next/navigation";

type Role = "team_lead" | "line_manager" | "department_manager" | "managing_director";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: "home" | "requests" | "history" | "resources" | "activity" | "team" | "settings" | "profile";
  badge?: number;
}

interface DashboardShellProps {
  role: Role;
  userName: string;
  context: string;
  navigation: DashboardNavItem[];
  children: ReactNode;
}

const roleNames: Record<Role, string> = {
  team_lead: "Team Lead",
  line_manager: "Line Manager",
  department_manager: "Department Manager",
  managing_director: "Managing Director",
};

const iconPaths: Record<DashboardNavItem["icon"], ReactNode> = {
  home: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  requests: (
    <>
      <path d="M8 3h8l4 4v14H4V3z" />
      <path d="M8 11h8M8 15h8M16 3v5h5" />
    </>
  ),
  history: (
    <>
      <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" />
      <path d="M3 3v5h5M12 7v5l3 2" />
    </>
  ),
  resources: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
    </>
  ),
  activity: (
    <>
      <path d="M3 12h4l3-8 4 16 3-8h4" />
    </>
  ),
  team: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v1" />
    </>
  ),
  profile: (
  <>
    <circle cx="12" cy="8" r="4" />
    <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
  </>
),

settings: (
  <>
    <circle cx="12" cy="12" r="3" />
    <path d="m19.4 15 .1.1 1.4 1.1-1.5 2.6-1.7-.7a7.8 7.8 0 0 1-1.7 1L15.7 21h-3.1l-.3-1.9a7.8 7.8 0 0 1-1.7-1l-1.7.7-1.5-2.6 1.5-1.1a7.8 7.8 0 0 1 0-2l-1.5-1.2 1.5-2.6 1.7.7a7.8 7.8 0 0 1 1.7-1L12.6 7h3.1l.3 2a7.8 7.8 0 0 1 1.7 1l1.7-.7 1.5 2.6-1.5 1.2a7.8 7.8 0 0 1 0 1.9Z" />
  </>
),
};

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function DashboardShell({
  role,
  userName,
  context,
  navigation,
  children,
}: DashboardShellProps) {
const pathname = usePathname();

  return (
    <div className="flex min-h-screen flex-col bg-page text-ink md:flex-row">
      <aside className="flex w-full shrink-0 flex-col bg-teal-950 px-3 py-4 text-white md:sticky md:top-0 md:h-screen md:w-64">
        <Link
          href="#overview"
          className="mb-5 flex items-center gap-2 px-2 py-1 text-base font-bold tracking-tight"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-teal-100">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              {iconPaths.resources}
            </svg>
          </span>
          Resource Tracker
        </Link>

        <div className="mb-5 flex items-center gap-3 rounded-xl bg-white/10 p-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-700 text-sm font-semibold">
            {initials(userName)}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{userName}</span>
            <span className="block text-xs text-teal-100/75">{roleNames[role]}</span>
          </span>
        </div>

          
<nav
  aria-label="Dashboard navigation"
  className="flex flex-wrap gap-1 md:flex-1 md:flex-col"
>
  {navigation.map((item) => {
    const isOverview = item.href === "#overview";
    const active = isOverview
      ? pathname === `/dashboard/${role.replace("_", "-")}`
      : pathname === item.href ||
        pathname.startsWith(`${item.href}/`);

    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
          active
            ? "bg-teal-50 text-teal-950"
            : "text-white/85 hover:bg-white/10 hover:text-white"
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-4 w-4 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {iconPaths[item.icon]}
        </svg>

        <span>{item.label}</span>

        {item.badge ? (
          <span className="ml-auto rounded-full bg-teal-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
            {item.badge}
          </span>
        ) : null}
      </Link>
    );
  })}
</nav>

        <Link
          href="/login"
          className="mt-3 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/85 hover:bg-white/10 hover:text-white"
        >
          <span aria-hidden="true">↪</span>
          Log out
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 items-center justify-between gap-4 border-b border-stone-200 bg-white px-4 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-medium text-stone-500">{context}</p>
            <p className="text-sm font-semibold text-stone-800">{roleNames[role]} dashboard</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="relative flex h-9 w-9 items-center justify-center rounded-full text-stone-600" aria-label="Notifications">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
              </svg>
              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-teal-700 ring-2 ring-white" />
            </span>
            <span className="hidden text-sm text-stone-600 sm:block">{userName}</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-100 text-xs font-semibold text-teal-900">
              {initials(userName)}
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1500px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
