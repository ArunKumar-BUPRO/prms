"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  FileCheck2,
  FileText,
  History,
  RotateCcw,
} from "lucide-react";
import { ReleaseStatus, Role } from "@/generated/prisma/enums";
import { apiRequest } from "@/lib/api-client";
import { formatRelativeTime, formatShortDate } from "@/lib/format";
import type {
  ActivityLogRecord,
  DashboardReport,
  PressReleaseRecord,
} from "@/types/frontend";
import { useCurrentUser } from "@/components/layout/auth-context";
import {
  HorizontalBarList,
  MonthlyTrendChart,
} from "@/components/dashboard/report-charts";
import {
  ReferenceBadge,
  StatusBadge,
} from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function DashboardPage() {
  const user = useCurrentUser();
  const canViewAuditLogs =
    user.role === Role.ADMIN || user.role === Role.APPROVER;

  const [report, setReport] = React.useState<DashboardReport | null>(null);
  const [pendingReleases, setPendingReleases] = React.useState<
    PressReleaseRecord[]
  >([]);
  const [auditLogs, setAuditLogs] = React.useState<ActivityLogRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [reportRes, pendingRes, auditRes] = await Promise.all([
          apiRequest<DashboardReport>("/api/reports"),
          apiRequest<PressReleaseRecord[]>(
            `/api/releases?status=${ReleaseStatus.PENDING_REVIEW}&limit=6`
          ),
          canViewAuditLogs
            ? apiRequest<ActivityLogRecord[]>("/api/audit-logs?limit=6")
            : Promise.resolve(null),
        ]);

        if (!active) return;
        setReport(reportRes.data);
        setPendingReleases(pendingRes.data);
        if (auditRes) {
          setAuditLogs(auditRes.data);
        }
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load dashboard overview."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [canViewAuditLogs]);

  const kpiCards = report
    ? [
        {
          label: "Total Releases",
          value: report.kpis.total,
          detail: `${report.kpis.draft} draft · ${report.kpis.approved} approved`,
          icon: FileText,
          iconClass: "bg-slate-100 text-[#0F172A]",
        },
        {
          label: "Pending Review",
          value: report.kpis.pending_review,
          detail: "Awaiting approver decision",
          icon: Clock,
          iconClass: "bg-[#FEF3C7] text-[#B45309]",
        },
        {
          label: "Published Releases",
          value: report.kpis.published,
          detail: "Live in Official Archive",
          icon: FileCheck2,
          iconClass: "bg-[#0F172A] text-white",
        },
        {
          label: "Returned for Revision",
          value: report.kpis.returned,
          detail: "Needs editorial follow-up",
          icon: RotateCcw,
          iconClass: "bg-rose-50 text-rose-700",
        },
      ]
    : [];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#0F172A]">
            Executive Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Overview of university press release activity, review queues, and
            departmental output.
          </p>
        </div>
        <Link
          href="/releases"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F172A] hover:underline"
        >
          <span>View all releases</span>
          <ArrowRight className="size-4" />
        </Link>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      ) : null}

      {/* KPI Stat Strip */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <Skeleton className="h-4 w-28" />
                <Skeleton className="mt-3 h-8 w-16" />
                <Skeleton className="mt-2 h-3 w-36" />
              </div>
            ))
          : kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                      {card.label}
                    </p>
                    <div
                      className={`flex size-8 items-center justify-center rounded-md ${card.iconClass}`}
                    >
                      <Icon className="size-4" strokeWidth={1.75} />
                    </div>
                  </div>
                  <p className="mt-3 text-3xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{card.detail}</p>
                </div>
              );
            })}
      </section>

      {/* Breakdown Charts */}
      <section className="grid gap-5 lg:grid-cols-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <Skeleton className="h-4 w-32" />
              <Skeleton className="mt-4 h-40 w-full" />
            </div>
          ))
        ) : report ? (
          <>
            <HorizontalBarList
              title="By Category"
              subtitle="Distribution across release classifications"
              items={report.byCategory}
              barColor="#0F172A"
            />
            <HorizontalBarList
              title="By Department"
              subtitle="Submissions by issuing university unit"
              items={report.byDepartment}
              barColor="#B45309"
            />
            <MonthlyTrendChart items={report.byMonth} />
          </>
        ) : null}
      </section>

      {/* Pending Review Queue + Recent Activity */}
      <section
        className={`grid gap-6 ${canViewAuditLogs ? "xl:grid-cols-12" : ""}`}
      >
        <div
          className={
            canViewAuditLogs
              ? "rounded-xl border border-slate-200 bg-white xl:col-span-7"
              : "rounded-xl border border-slate-200 bg-white"
          }
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Pending Review Queue
              </h2>
              <p className="text-xs text-slate-500">
                Press releases awaiting editorial clearance
              </p>
            </div>
            <Link
              href={`/releases?status=${ReleaseStatus.PENDING_REVIEW}`}
              className="text-xs font-medium text-[#B45309] hover:underline"
            >
              View queue
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : pendingReleases.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Clock}
                title="Review queue is clear"
                description="No press releases are currently waiting for approval."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/70 hover:bg-slate-50/70">
                    <TableHead className="pl-5 text-xs">Ref No.</TableHead>
                    <TableHead className="text-xs">Headline</TableHead>
                    <TableHead className="text-xs">Date</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="pr-5 text-right text-xs">
                      Action
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingReleases.map((release) => (
                    <TableRow key={release.release_id}>
                      <TableCell className="pl-5">
                        <ReferenceBadge
                          referenceNumber={release.reference_number}
                        />
                      </TableCell>
                      <TableCell className="max-w-[260px]">
                        <p className="truncate text-sm font-medium text-[#0F172A]">
                          {release.title}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {release.department.department_name}
                        </p>
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatShortDate(release.release_date)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={release.status} />
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        <Link
                          href={`/releases/${release.release_id}`}
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-slate-50"
                        >
                          Review
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        {canViewAuditLogs ? (
          <div className="rounded-xl border border-slate-200 bg-white xl:col-span-5">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  Recent Activity
                </h2>
                <p className="text-xs text-slate-500">
                  Latest compliance audit events
                </p>
              </div>
              <Link
                href="/audit-logs"
                className="text-xs font-medium text-[#0F172A] hover:underline"
              >
                Full log
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : auditLogs.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={History}
                  title="No activity recorded yet"
                  description="Actions across press releases, workflows, and attachments will appear here."
                />
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {auditLogs.map((log) => (
                  <li key={log.log_id} className="px-5 py-3.5">
                    <p className="text-xs leading-relaxed text-slate-800">
                      <span className="font-semibold text-[#0F172A]">
                        {log.user.full_name}
                      </span>{" "}
                      — {log.action}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
                      {formatRelativeTime(log.action_time)}
                      {log.pressRelease
                        ? ` · ${log.pressRelease.reference_number}`
                        : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
