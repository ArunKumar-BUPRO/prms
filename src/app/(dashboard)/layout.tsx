import { Suspense } from "react";
import { redirect } from "next/navigation";
import { UserStatus } from "@/generated/prisma/enums";
import { createClient } from "@/lib/supabase/server";
import { userService } from "@/server/services/user.service";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserRecord } from "@/types/frontend";

function ShellLoadingSkeleton() {
  return (
    <div className="flex min-h-screen bg-[#FAFAFA]">
      <div className="hidden w-[240px] border-r border-slate-200 bg-white p-5 lg:block">
        <Skeleton className="h-9 w-40" />
        <div className="mt-8 space-y-2.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      </div>
      <div className="flex-1">
        <div className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-8 w-36" />
        </div>
        <div className="mx-auto max-w-[1400px] space-y-6 p-6 lg:p-8">
          <Skeleton className="h-8 w-64" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-lg" />
            ))}
          </div>
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}

async function AuthenticatedDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user: authUser },
    error,
  } = await supabase.auth.getUser();

  if (error || !authUser || !authUser.email) {
    redirect("/login");
  }

  let profile = await userService.getById(authUser.id);

  // If the user authenticated via Supabase directly without hitting /api/auth/sync yet,
  // bootstrap their profile seamlessly on the server.
  if (!profile) {
    const metadata = authUser.user_metadata as Record<string, unknown> | undefined;
    const fullName =
      typeof metadata?.full_name === "string"
        ? metadata.full_name
        : typeof metadata?.name === "string"
          ? metadata.name
          : undefined;
    profile = await userService.syncFromAuth({
      id: authUser.id,
      email: authUser.email,
      fullName,
    });
  }

  if (profile.status !== UserStatus.ACTIVE) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-4">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="font-serif text-xl font-semibold text-[#0F172A]">
            Account Inactive
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your account ({profile.email}) is currently marked inactive. Please
            contact your University PRO Portal Administrator to restore access.
          </p>
        </div>
      </div>
    );
  }

  const serializedUser: UserRecord = {
    user_id: profile.user_id,
    full_name: profile.full_name,
    email: profile.email,
    role: profile.role,
    status: profile.status,
    created_at: profile.created_at.toISOString(),
  };

  return <DashboardShell user={serializedUser}>{children}</DashboardShell>;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<ShellLoadingSkeleton />}>
      <AuthenticatedDashboardLayout>{children}</AuthenticatedDashboardLayout>
    </Suspense>
  );
}
