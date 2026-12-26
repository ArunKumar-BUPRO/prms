"use client";

import * as React from "react";
import Link from "next/link";
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Eye,
  Search,
} from "lucide-react";
import { ReleaseStatus } from "@/generated/prisma/enums";
import { apiRequest } from "@/lib/api-client";
import { formatOfficialDate } from "@/lib/format";
import type {
  MasterDataBundle,
  PaginationMeta,
  PressReleaseRecord,
} from "@/types/frontend";
import { ReferenceBadge } from "@/components/shared/status-badge";
import { NativeSelect } from "@/components/shared/native-select";
import { EmptyState } from "@/components/shared/empty-state";
import { DownloadPdfButton } from "@/components/pdf/DownloadPdfButton";
import { PressReleaseLetterhead } from "@/components/shared/press-release-letterhead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function ArchivePage() {
  const [releases, setReleases] = React.useState<PressReleaseRecord[]>([]);
  const [masterData, setMasterData] = React.useState<MasterDataBundle | null>(
    null
  );
  const [meta, setMeta] = React.useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 9,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [previewRelease, setPreviewRelease] =
    React.useState<PressReleaseRecord | null>(null);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  React.useEffect(() => {
    let active = true;
    apiRequest<MasterDataBundle>("/api/master-data")
      .then((res) => {
        if (active) setMasterData(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          status: ReleaseStatus.PUBLISHED,
          page: String(page),
          limit: "9",
        });
        if (debouncedSearch) params.set("search", debouncedSearch);
        if (categoryFilter) params.set("category_id", categoryFilter);

        const res = await apiRequest<PressReleaseRecord[]>(
          `/api/releases?${params.toString()}`
        );
        if (!active) return;
        setReleases(res.data);
        if (res.meta) setMeta(res.meta);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load official archive."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [page, debouncedSearch, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit));

  return (
    <div className="space-y-6">
      {/* Editorial Media Room Header */}
      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#0F172A]">
          Official Archive
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          Published university press notes cleared by the Public Relations
          Directorate. Download print-ready A4 PDF releases directly.
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1 max-w-xl">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search published releases by headline or reference..."
              className="h-9 bg-white pl-9"
            />
          </div>
          <div className="w-full sm:w-56">
            <NativeSelect
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Categories</option>
              {masterData?.categories.map((c) => (
                <option key={c.category_id} value={c.category_id}>
                  {c.category_name}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-60 rounded-xl" />
          ))}
        </div>
      ) : releases.length === 0 ? (
        <EmptyState
          icon={Archive}
          title="No published press releases found"
          description="Approved releases appear here once formally published to the university media room."
        />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {releases.map((release) => (
              <article
                key={release.release_id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div className="flex items-center justify-between gap-2">
                  <ReferenceBadge referenceNumber={release.reference_number} />
                  <span className="text-[11px] text-slate-500 tabular-nums">
                    {formatOfficialDate(release.release_date)}
                  </span>
                </div>

                <Link
                  href={`/releases/${release.release_id}`}
                  className="mt-3.5 block font-serif text-lg leading-snug font-semibold text-[#0F172A] hover:underline"
                >
                  {release.title}
                </Link>

                <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600">
                  {release.content}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] text-slate-500">
                  <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5">
                    {release.category.category_name}
                  </span>
                  <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5">
                    {release.district.district_name}
                  </span>
                  <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5">
                    {release.language}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
                  <DownloadPdfButton
                    release={release}
                    label="Official PDF"
                    className="flex-1 bg-[#0F172A] text-white hover:bg-[#1E293B]"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewRelease(release)}
                    className="bg-white"
                  >
                    <Eye className="size-3.5" />
                    Preview
                  </Button>
                </div>
              </article>
            ))}
          </div>

          {totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
              <p className="text-xs text-slate-500 tabular-nums">
                {meta.total} published press notes
              </p>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-4" />
                  Previous
                </Button>
                <span className="px-2 text-xs text-slate-600 tabular-nums">
                  {page} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}

      {/* Letterhead Preview Modal */}
      <Dialog
        open={Boolean(previewRelease)}
        onOpenChange={(open) => {
          if (!open) setPreviewRelease(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto border border-slate-200 bg-[#FAFAFA] p-4 sm:max-w-3xl sm:p-6">
          <DialogHeader className="mb-2 flex flex-row items-center justify-between gap-4 pr-8">
            <DialogTitle className="font-serif text-lg font-semibold text-[#0F172A]">
              {previewRelease?.reference_number} · Letterhead Preview
            </DialogTitle>
            {previewRelease ? (
              <DownloadPdfButton
                release={previewRelease}
                label="Download PDF"
                className="bg-[#0F172A] text-white hover:bg-[#1E293B]"
              />
            ) : null}
          </DialogHeader>
          {previewRelease ? (
            <PressReleaseLetterhead
              referenceNumber={previewRelease.reference_number}
              title={previewRelease.title}
              content={previewRelease.content}
              releaseDate={previewRelease.release_date}
              categoryName={previewRelease.category.category_name}
              departmentName={previewRelease.department.department_name}
              districtName={previewRelease.district.district_name}
              language={previewRelease.language}
              status={previewRelease.status}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
