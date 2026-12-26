"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { Role } from "@/generated/prisma/enums";
import { apiRequest } from "@/lib/api-client";
import type { MasterDataBundle } from "@/types/frontend";
import { useCurrentUser } from "@/components/layout/auth-context";
import { PressReleaseComposer } from "@/components/releases/press-release-composer";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

export default function NewReleasePage() {
  const user = useCurrentUser();
  const router = useRouter();
  const canCompose =
    user.role === Role.CONTENT_STAFF || user.role === Role.ADMIN;

  const [masterData, setMasterData] = React.useState<MasterDataBundle | null>(
    null
  );
  const [loading, setLoading] = React.useState(canCompose);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!canCompose) {
      return;
    }

    let active = true;
    apiRequest<MasterDataBundle>("/api/master-data")
      .then((res) => {
        if (active) setMasterData(res.data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load categories, departments, and districts."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [canCompose]);

  if (!canCompose) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Composer restricted"
        description="Only Content Staff and Administrators can compose new press releases."
        action={
          <Link
            href="/releases"
            className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
          >
            Return to Press Releases
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/releases"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-[#0F172A]"
        >
          <ArrowLeft className="size-3.5" />
          Back to Press Releases
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#0F172A]">
          New Press Release
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Draft on the left and preview the official university letterhead live
          on the right.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      ) : null}

      {loading || !masterData ? (
        <div className="grid gap-6 xl:grid-cols-12">
          <Skeleton className="h-[580px] rounded-xl xl:col-span-6" />
          <Skeleton className="h-[580px] rounded-xl xl:col-span-6" />
        </div>
      ) : (
        <PressReleaseComposer
          masterData={masterData}
          onSaved={(release) => router.push(`/releases/${release.release_id}`)}
          onCancel={() => router.push("/releases")}
        />
      )}
    </div>
  );
}
