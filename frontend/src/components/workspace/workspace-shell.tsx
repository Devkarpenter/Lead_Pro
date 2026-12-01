"use client";

import {
  Activity,
  BarChart3,
  Bell,
  BriefcaseBusiness,
  CalendarClock,
  ChevronDown,
  Headphones,
  LayoutDashboard,
  Menu,
  Plus,
  Search,
  Settings,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import { OrganizationSwitcher, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { useSelector } from "react-redux";

import { cn } from "../../lib/utils";
import type { RootState } from "../../store";

const primaryNavigation = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Leads", href: "/leads", icon: UsersRound },
];

const upcomingNavigation = [
  { label: "Employees", icon: Users },
  { label: "Campaigns", icon: BriefcaseBusiness },
  { label: "Activities", icon: Activity },
  { label: "Calls", icon: Headphones },
  { label: "Follow-ups", icon: CalendarClock },
  { label: "Reports", icon: BarChart3 },
];

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const leadCount = useSelector((state: RootState) => state.leads.length);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = searchValue.trim();
    router.push(query ? `/leads?q=${encodeURIComponent(query)}` : "/leads");
    setSidebarOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#f7f8fb]">
      {sidebarOpen ? (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          type="button"
        />
      ) : null}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-[76px] items-center justify-between border-b border-slate-100 px-6">
          <Link className="flex items-center gap-3" href="/dashboard">
            <span className="flex size-9 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white shadow-sm shadow-indigo-200">
              L
            </span>
            <span className="text-[17px] font-bold tracking-tight text-slate-900">
              LeadSphere
            </span>
          </Link>
          <button
            aria-label="Close navigation"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            onClick={() => setSidebarOpen(false)}
            type="button"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="border-b border-slate-100 p-4">
          <OrganizationSwitcher
            appearance={{
              elements: {
                rootBox: "w-full",
                organizationSwitcherTrigger:
                  "w-full justify-between rounded-xl border border-slate-200 px-3 py-2.5 shadow-none hover:bg-slate-50",
              },
            }}
            hidePersonal
          />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Workspace
          </p>
          <div className="space-y-1">
            {primaryNavigation.map(({ label, href, icon: Icon }) => {
              const active =
                pathname === href || (href === "/leads" && pathname.startsWith("/leads"));
              return (
                <Link
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                    active
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                  )}
                  href={href}
                  key={href}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon className={cn("size-[18px]", active ? "text-indigo-600" : "text-slate-400")} />
                  {label}
                  {label === "Leads" ? (
                    <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-500 shadow-sm">
                      {leadCount}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>

          <p className="px-3 pb-2 pt-8 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Manage
          </p>
          <div className="space-y-1">
            {upcomingNavigation.map(({ label, icon: Icon }) => (
              <span
                aria-disabled="true"
                className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400"
                key={label}
                title={`${label} module is not available yet`}
              >
                <Icon className="size-[18px]" />
                {label}
                <span className="ml-auto text-[10px] font-medium text-slate-300">
                  Soon
                </span>
              </span>
            ))}
          </div>

          <p className="px-3 pb-2 pt-8 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Preferences
          </p>
          <span
            aria-disabled="true"
            className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400"
          >
            <Settings className="size-[18px]" />
            Settings
            <span className="ml-auto text-[10px] font-medium text-slate-300">
              Soon
            </span>
          </span>
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="rounded-xl bg-slate-50 p-3.5">
            <p className="text-xs font-semibold text-slate-800">Need a hand?</p>
            <p className="mt-1 text-[11px] leading-5 text-slate-500">
              Your sales workspace, all in one place.
            </p>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600">
              Help center coming soon <ChevronDown className="size-3 -rotate-90" />
            </span>
          </div>
          <div className="mt-4 flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <UserButton
                appearance={{
                  elements: {
                    avatarBox: "size-9",
                  },
                }}
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-800">
                  Account
                </p>
                <p className="text-[11px] text-slate-500">Manage profile</p>
              </div>
            </div>
            <ChevronDown className="size-4 text-slate-400" />
          </div>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[260px]">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-7 lg:px-9">
          <div className="flex min-w-0 items-center gap-3">
            <button
              aria-label="Open navigation"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              onClick={() => setSidebarOpen(true)}
              type="button"
            >
              <Menu className="size-5" />
            </button>
            <p className="hidden text-sm font-medium text-slate-500 sm:block">
              Workspace <span className="px-1.5 text-slate-300">/</span>
              <span className="text-slate-900">
                {pathname.startsWith("/leads") ? "Leads" : "Overview"}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2.5 sm:gap-4">
            <form
              className="hidden w-[260px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 sm:flex"
              onSubmit={submitSearch}
              role="search"
            >
              <Search className="size-4 shrink-0 text-slate-400" />
              <input
                aria-label="Search leads"
                className="h-10 min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-slate-400"
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder="Search leads..."
                value={searchValue}
              />
              <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-400">
                Enter
              </kbd>
            </form>
            <button
              aria-label="Notifications"
              className="relative rounded-xl p-2.5 text-slate-400"
              disabled
              title="Notifications are coming soon"
              type="button"
            >
              <Bell className="size-[18px]" />
            </button>
            <Link
              className="hidden h-10 items-center gap-2 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700 sm:inline-flex"
              href="/leads/new"
            >
              <Plus className="size-4" />
              Add lead
            </Link>
            <div className="sm:hidden">
              <UserButton />
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9">
          {children}
          <footer className="mt-12 flex flex-col gap-1 border-t border-slate-200/80 py-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} LeadSphere</span>
            <span>Customer relationships, made clearer.</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
