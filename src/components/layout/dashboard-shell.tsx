"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Archive,
  ChevronRight,
  Database,
  FileText,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { Role } from "@/generated/prisma/enums";
import { createClient } from "@/lib/supabase/client";
import type { UserRecord } from "@/types/frontend";
import { InstitutionalSeal } from "@/components/shared/institutional-seal";
import { RoleBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { AuthProvider } from "./auth-context";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  roles?: readonly Role[];
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Press Releases", href: "/releases", icon: FileText },
  { label: "Official Archive", href: "/archive", icon: Archive },
  {
    label: "Master Data",
    href: "/master-data",
    icon: Database,
    roles: [Role.ADMIN],
  },
  {
    label: "Audit Logs",
    href: "/audit-logs",
    icon: History,
    roles: [Role.ADMIN, Role.APPROVER],
  },
  {
    label: "User Management",
    href: "/users",
    icon: Users,
    roles: [Role.ADMIN],
  },
];

function buildBreadcrumbs(pathname: string): { label: string; href: string }[] {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) {
    return [{ label: "Dashboard", href: "/" }];
  }

  const labelMap: Record<string, string> = {
    releases: "Press Releases",
    new: "New Press Release",
    archive: "Official Archive",
    "master-data": "Master Data",
    "audit-logs": "Audit Logs",
    users: "User Management",
  };

  const crumbs: { label: string; href: string }[] = [
    { label: "Dashboard", href: "/" },
  ];

  let currentPath = "";
  segments.forEach((segment, idx) => {
    currentPath += `/${segment}`;
    const isUuidLike = segment.length > 20 && segment.includes("-");
    crumbs.push({
      label:
        labelMap[segment] ??
        (isUuidLike && idx > 0 && segments[idx - 1] === "releases"
          ? "Release Detail"
          : segment),
      href: currentPath,
    });
  });

  return crumbs;
}

function SidebarContent({
  user,
  pathname,
  onNavigate,
  onSignOut,
  signingOut,
}: {
  user: UserRecord;
  pathname: string;
  onNavigate?: () => void;
  onSignOut: () => void;
  signingOut: boolean;
}) {
  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(user.role)
  );

  return (
    <div className="flex h-full flex-col bg-white">
      {/* Wordmark */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 px-5">
        <InstitutionalSeal className="size-8 shrink-0" />
        <div className="min-w-0">
          <p className="truncate font-serif text-[15px] leading-tight font-semibold text-[#0F172A]">
            PRO Portal
          </p>
          <p className="truncate text-[10px] font-medium tracking-wider text-slate-500 uppercase">
            Press Release Desk
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
        {visibleItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[#0F172A] text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]"
              )}
            >
              <Icon
                className={cn(
                  "size-4 shrink-0",
                  isActive ? "text-amber-300" : "text-slate-400"
                )}
                strokeWidth={1.75}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Profile Card */}
      <div className="shrink-0 border-t border-slate-200 p-3">
        <div className="rounded-lg border border-slate-200 bg-[#FAFAFA] p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#0F172A]">
                {user.full_name}
              </p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <RoleBadge role={user.role} />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onSignOut}
              disabled={signingOut}
              className="h-7 px-2 text-xs text-slate-600 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="size-3.5" />
              <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DashboardShell({
  user,
  children,
}: {
  user: UserRecord;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  const breadcrumbs = buildBreadcrumbs(pathname);
  const canCompose =
    user.role === Role.CONTENT_STAFF || user.role === Role.ADMIN;

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) {
        toast.error(error.message);
        setSigningOut(false);
        return;
      }
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Unable to sign out right now. Please try again.");
      setSigningOut(false);
    }
  }

  return (
    <AuthProvider user={user}>
      <div className="flex min-h-screen bg-[#FAFAFA]">
        {/* Fixed Desktop Sidebar */}
        <aside className="hidden w-[240px] shrink-0 border-r border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:flex-col">
          <SidebarContent
            user={user}
            pathname={pathname}
            onSignOut={handleSignOut}
            signingOut={signingOut}
          />
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col lg:pl-[240px]">
          {/* Sticky Top Bar */}
          <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetTrigger
                  render={
                    <Button
                      variant="outline"
                      size="icon-sm"
                      className="lg:hidden"
                      aria-label="Open navigation menu"
                    />
                  }
                >
                  <Menu className="size-4" />
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="w-[260px] p-0"
                  showCloseButton={false}
                >
                  <SheetHeader className="sr-only">
                    <SheetTitle>Navigation Menu</SheetTitle>
                  </SheetHeader>
                  <SidebarContent
                    user={user}
                    pathname={pathname}
                    onNavigate={() => setMobileOpen(false)}
                    onSignOut={handleSignOut}
                    signingOut={signingOut}
                  />
                </SheetContent>
              </Sheet>

              <nav
                aria-label="Breadcrumb"
                className="flex min-w-0 items-center gap-1.5 text-sm"
              >
                {breadcrumbs.map((crumb, index) => {
                  const isLast = index === breadcrumbs.length - 1;
                  return (
                    <React.Fragment key={crumb.href}>
                      {index > 0 ? (
                        <ChevronRight className="size-3.5 shrink-0 text-slate-400" />
                      ) : null}
                      {isLast ? (
                        <span className="truncate font-medium text-[#0F172A]">
                          {crumb.label}
                        </span>
                      ) : (
                        <Link
                          href={crumb.href}
                          className="truncate text-slate-500 transition-colors hover:text-[#0F172A]"
                        >
                          {crumb.label}
                        </Link>
                      )}
                    </React.Fragment>
                  );
                })}
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {canCompose && pathname !== "/releases/new" ? (
                <Link
                  href="/releases/new"
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#0F172A] px-3 text-xs font-medium text-white transition-colors hover:bg-[#1E293B] sm:text-sm"
                >
                  <Plus className="size-4" />
                  <span className="hidden sm:inline">New Press Release</span>
                  <span className="sm:hidden">New</span>
                </Link>
              ) : null}
            </div>
          </header>

          {/* Page Canvas */}
          <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </main>
        </div>
      </div>
    </AuthProvider>
  );
}
