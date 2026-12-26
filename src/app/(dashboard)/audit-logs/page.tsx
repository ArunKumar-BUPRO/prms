"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  History,
  Search,
  ShieldAlert,
} from "lucide-react";
import { Role } from "@/generated/prisma/enums";
import { apiRequest } from "@/lib/api-client";
import { formatDateTime } from "@/lib/format";
import type { ActivityLogRecord, PaginationMeta } from "@/types/frontend";
import { useCurrentUser } from "@/components/layout/auth-context";
import {
  ReferenceBadge,
  RoleBadge,
} from "@/components/shared/status-badge";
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

export default function AuditLogsPage() {
  const user = useCurrentUser();
  const canAccess = user.role === Role.ADMIN || user.role === Role.APPROVER;

  const [logs, setLogs] = React.useState<ActivityLogRecord[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 20,
  });
  const [loading, setLoading] = React.useState(canAccess);
  const [error, setError] = React.useState<string | null>(null);

  const [actionInput, setActionInput] = React.useState("");
  const [debouncedAction, setDebouncedAction] = React.useState("");
  const [page, setPage] = React.useState(1);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedAction(actionInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [actionInput]);

  React.useEffect(() => {
    if (!canAccess) {
      return;
    }

    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "20",
        });
        if (debouncedAction) params.set("action", debouncedAction);

        const res = await apiRequest<ActivityLogRecord[]>(
          `/api/audit-logs?${params.toString()}`
        );
        if (!active) return;
        setLogs(res.data);
        if (res.meta) setMeta(res.meta);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load audit logs."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [canAccess, page, debouncedAction]);

  if (!canAccess) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Compliance logs restricted"
        description="Only Administrators and Approving Authorities can view the audit trail."
      />
    );
  }

  const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#0F172A]">
            Audit Logs
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Immutable compliance trail recording creations, revisions, workflow
            decisions, attachments, and admin changes.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={actionInput}
            onChange={(e) => setActionInput(e.target.value)}
            placeholder="Filter by action keyword..."
            className="h-9 bg-white pl-9"
          />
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

      <div className="rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={History}
              title="No audit events found"
              description="Try adjusting your keyword filter or check back after new activity occurs."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/70">
                    <TableHead className="pl-5 text-xs">Timestamp</TableHead>
                    <TableHead className="text-xs">Actor</TableHead>
                    <TableHead className="text-xs">Role</TableHead>
                    <TableHead className="text-xs">Release Ref</TableHead>
                    <TableHead className="pr-5 text-xs">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.log_id}>
                      <TableCell className="pl-5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateTime(log.action_time)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <p className="text-xs font-semibold text-[#0F172A]">
                          {log.user.full_name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {log.user.email}
                        </p>
                      </TableCell>
                      <TableCell>
                        <RoleBadge role={log.user.role} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {log.pressRelease ? (
                          <Link
                            href={`/releases/${log.pressRelease.release_id}`}
                            className="hover:opacity-80"
                          >
                            <ReferenceBadge
                              referenceNumber={
                                log.pressRelease.reference_number
                              }
                            />
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </TableCell>
                      <TableCell className="max-w-md pr-5 text-xs leading-relaxed text-slate-700">
                        {log.action}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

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
                events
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
