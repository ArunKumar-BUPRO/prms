"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Plus,
  Search,
  X,
} from "lucide-react";
import { ReleaseStatus, Role } from "@/generated/prisma/enums";
import { apiRequest } from "@/lib/api-client";
import {
  formatShortDate,
  LANGUAGE_OPTIONS,
  STATUS_CONFIG,
} from "@/lib/format";
import type {
  MasterDataBundle,
  PaginationMeta,
  PressReleaseRecord,
} from "@/types/frontend";
import { useCurrentUser } from "@/components/layout/auth-context";
import {
  ReferenceBadge,
  StatusBadge,
} from "@/components/shared/status-badge";
import { NativeSelect } from "@/components/shared/native-select";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const STATUS_TABS: Array<{ value: string; label: string }> = [
  { value: "", label: "All" },
  { value: ReleaseStatus.DRAFT, label: "Draft" },
  { value: ReleaseStatus.PENDING_REVIEW, label: "Pending Review" },
  { value: ReleaseStatus.RETURNED, label: "Returned" },
  { value: ReleaseStatus.APPROVED, label: "Approved" },
  { value: ReleaseStatus.PUBLISHED, label: "Published" },
];

function ReleasesListContent() {
  const user = useCurrentUser();
  const searchParams = useSearchParams();
  const canCompose =
    user.role === Role.CONTENT_STAFF || user.role === Role.ADMIN;

  const [masterData, setMasterData] = React.useState<MasterDataBundle | null>(
    null
  );
  const [releases, setReleases] = React.useState<PressReleaseRecord[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 12,
  });
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState(
    searchParams.get("status") ?? ""
  );
  const [categoryFilter, setCategoryFilter] = React.useState("");
  const [departmentFilter, setDepartmentFilter] = React.useState("");
  const [districtFilter, setDistrictFilter] = React.useState("");
  const [languageFilter, setLanguageFilter] = React.useState("");
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [page, setPage] = React.useState(1);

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
      .catch(() => {
        // Non-fatal for table rendering; filter dropdowns remain empty.
      });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    let active = true;

    async function loadReleases() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        params.set("page", String(page));
        params.set("limit", "12");
        if (debouncedSearch) params.set("search", debouncedSearch);
        if (statusFilter) params.set("status", statusFilter);
        if (categoryFilter) params.set("category_id", categoryFilter);
        if (departmentFilter) params.set("department_id", departmentFilter);
        if (districtFilter) params.set("district_id", districtFilter);
        if (languageFilter) params.set("language", languageFilter);
        if (dateFrom) params.set("dateFrom", `${dateFrom}T00:00:00.000Z`);
        if (dateTo) params.set("dateTo", `${dateTo}T23:59:59.999Z`);

        const res = await apiRequest<PressReleaseRecord[]>(
          `/api/releases?${params.toString()}`
        );
        if (!active) return;
        setReleases(res.data);
        if (res.meta) setMeta(res.meta);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load press releases."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadReleases();
    return () => {
      active = false;
    };
  }, [
    page,
    debouncedSearch,
    statusFilter,
    categoryFilter,
    departmentFilter,
    districtFilter,
    languageFilter,
    dateFrom,
    dateTo,
  ]);

  const hasActiveFilters = Boolean(
    searchInput ||
      statusFilter ||
      categoryFilter ||
      departmentFilter ||
      districtFilter ||
      languageFilter ||
      dateFrom ||
      dateTo
  );

  function clearAllFilters() {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("");
    setCategoryFilter("");
    setDepartmentFilter("");
    setDistrictFilter("");
    setLanguageFilter("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#0F172A]">
            Press Releases
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Search, filter, and manage official university press releases across
            their editorial lifecycle.
          </p>
        </div>
        {canCompose ? (
          <Link
            href="/releases/new"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#0F172A] px-4 text-sm font-medium text-white transition-colors hover:bg-[#1E293B]"
          >
            <Plus className="size-4" />
            New Press Release
          </Link>
        ) : null}
      </div>

      {/* Status Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_TABS.map((tab) => {
          const isSelected = statusFilter === tab.value;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(1);
              }}
              className={`inline-flex h-8 items-center rounded-full border px-3.5 text-xs font-medium transition-colors ${
                isSelected
                  ? "border-[#0F172A] bg-[#0F172A] text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search & Multi-filter Panel */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search headline, body text, or reference number (e.g. PRO/2026/001)..."
              className="h-9 bg-white pl-9"
            />
          </div>
          {hasActiveFilters ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearAllFilters}
              className="h-9 shrink-0"
            >
              <X className="size-3.5" />
              Clear filters
            </Button>
          ) : null}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <NativeSelect
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {masterData?.categories.map((cat) => (
              <option key={cat.category_id} value={cat.category_id}>
                {cat.category_name}
              </option>
            ))}
          </NativeSelect>

          <NativeSelect
            aria-label="Filter by department"
            value={departmentFilter}
            onChange={(e) => {
              setDepartmentFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Departments</option>
            {masterData?.departments.map((dept) => (
              <option key={dept.department_id} value={dept.department_id}>
                {dept.department_name}
              </option>
            ))}
          </NativeSelect>

          <NativeSelect
            aria-label="Filter by district"
            value={districtFilter}
            onChange={(e) => {
              setDistrictFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Districts</option>
            {masterData?.districts.map((dist) => (
              <option key={dist.district_id} value={dist.district_id}>
                {dist.district_name}
              </option>
            ))}
          </NativeSelect>

          <NativeSelect
            aria-label="Filter by language"
            value={languageFilter}
            onChange={(e) => {
              setLanguageFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Languages</option>
            {LANGUAGE_OPTIONS.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </NativeSelect>

          <div className="grid grid-cols-2 gap-1.5">
            <Input
              type="date"
              aria-label="Date from"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="h-9 bg-white px-2 text-xs"
              title="From release date"
            />
            <Input
              type="date"
              aria-label="Date to"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="h-9 bg-white px-2 text-xs"
              title="To release date"
            />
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

      {/* Data Table */}
      <div className="rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : releases.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={FileText}
              title={
                hasActiveFilters
                  ? "No matching press releases"
                  : "No press releases yet"
              }
              description={
                hasActiveFilters
                  ? "Try clearing or adjusting your search and filter criteria."
                  : canCompose
                    ? "Create your first draft on the official university letterhead."
                    : "Press releases will appear here once submitted by content staff."
              }
              action={
                hasActiveFilters ? (
                  <Button variant="outline" size="sm" onClick={clearAllFilters}>
                    Clear filters
                  </Button>
                ) : canCompose ? (
                  <Link
                    href="/releases/new"
                    className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#0F172A] px-3 text-xs font-medium text-white hover:bg-[#1E293B]"
                  >
                    <Plus className="size-3.5" />
                    New Press Release
                  </Link>
                ) : null
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/70 hover:bg-slate-50/70">
                    <TableHead className="pl-5 text-xs">Ref No.</TableHead>
                    <TableHead className="text-xs">Headline &amp; Dept</TableHead>
                    <TableHead className="text-xs">Category</TableHead>
                    <TableHead className="text-xs">District</TableHead>
                    <TableHead className="text-xs">Language</TableHead>
                    <TableHead className="text-xs">Date</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="pr-5 text-right text-xs">
                      Open
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {releases.map((release) => (
                    <TableRow key={release.release_id} className="group">
                      <TableCell className="pl-5">
                        <ReferenceBadge
                          referenceNumber={release.reference_number}
                        />
                      </TableCell>
                      <TableCell className="max-w-[300px]">
                        <Link
                          href={`/releases/${release.release_id}`}
                          className="block truncate text-sm font-medium text-[#0F172A] group-hover:underline"
                        >
                          {release.title}
                        </Link>
                        <p className="truncate text-xs text-slate-500">
                          {release.department.department_name}
                        </p>
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                        {release.category.category_name}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                        {release.district.district_name}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                        {release.language}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatShortDate(release.release_date)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={release.status}
                          title={STATUS_CONFIG[release.status].description}
                        />
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        <Link
                          href={`/releases/${release.release_id}`}
                          className="inline-flex h-7 items-center rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-50"
                        >
                          {release.status === ReleaseStatus.PENDING_REVIEW &&
                          (user.role === Role.APPROVER ||
                            user.role === Role.ADMIN)
                            ? "Review"
                            : "View"}
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-5 py-3.5 sm:flex-row">
              <p className="text-xs text-slate-500 tabular-nums">
                Showing{" "}
                <strong className="font-medium text-[#0F172A]">
                  {(meta.page - 1) * meta.limit + 1}
                </strong>
                –
                <strong className="font-medium text-[#0F172A]">
                  {Math.min(meta.page * meta.limit, meta.total)}
                </strong>{" "}
                of{" "}
                <strong className="font-medium text-[#0F172A]">
                  {meta.total}
                </strong>{" "}
                releases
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
                  Page {page} / {totalPages}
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
          </>
        )}
      </div>
    </div>
  );
}

export default function ReleasesPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      }
    >
      <ReleasesListContent />
    </Suspense>
  );
}
