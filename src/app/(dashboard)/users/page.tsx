"use client";

import * as React from "react";
import { Loader2, Search, ShieldAlert, Users } from "lucide-react";
import { toast } from "sonner";
import { Role, UserStatus } from "@/generated/prisma/enums";
import { apiRequest } from "@/lib/api-client";
import { formatShortDate } from "@/lib/format";
import type { PaginationMeta, UserRecord } from "@/types/frontend";
import { useCurrentUser } from "@/components/layout/auth-context";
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

export default function UsersPage() {
  const currentUser = useCurrentUser();
  const isAdmin = currentUser.role === Role.ADMIN;

  const [users, setUsers] = React.useState<UserRecord[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 25,
  });
  const [loading, setLoading] = React.useState(isAdmin);
  const [error, setError] = React.useState<string | null>(null);
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  React.useEffect(() => {
    if (!isAdmin) {
      return;
    }
    let active = true;
    const params = new URLSearchParams({ page: "1", limit: "50" });
    if (debouncedSearch) params.set("search", debouncedSearch);

    apiRequest<UserRecord[]>(`/api/users?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setUsers(res.data);
        if (res.meta) setMeta(res.meta);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load users.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAdmin, debouncedSearch]);

  async function updateUser(
    target: UserRecord,
    updates: { role?: Role; status?: UserStatus }
  ) {
    setUpdatingId(target.user_id);
    try {
      const res = await apiRequest<UserRecord>("/api/users", {
        method: "PATCH",
        body: JSON.stringify({
          user_id: target.user_id,
          ...updates,
        }),
      });
      setUsers((prev) =>
        prev.map((u) => (u.user_id === target.user_id ? res.data : u))
      );
      toast.success(`Updated ${res.data.full_name}.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update user."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Administrator access required"
        description="Only Administrators can manage portal user roles and account status."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#0F172A]">
            User Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Assign editorial permissions ({meta.total} registered accounts) and
            manage active access.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or email..."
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
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Users}
              title="No users found"
              description="Registered staff accounts will appear here after signing in."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/70">
                  <TableHead className="pl-5 text-xs">Staff Member</TableHead>
                  <TableHead className="text-xs">Role</TableHead>
                  <TableHead className="text-xs">Joined</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="pr-5 text-right text-xs">
                    Access
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((member) => {
                  const isSelf = member.user_id === currentUser.user_id;
                  const isBusy = updatingId === member.user_id;
                  const isActive = member.status === UserStatus.ACTIVE;

                  return (
                    <TableRow key={member.user_id}>
                      <TableCell className="pl-5">
                        <p className="text-sm font-semibold text-[#0F172A]">
                          {member.full_name}
                          {isSelf ? (
                            <span className="ml-2 rounded border border-amber-200 bg-[#FEF3C7] px-1.5 py-0.5 text-[10px] font-semibold text-[#B45309]">
                              YOU
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-slate-500">{member.email}</p>
                      </TableCell>
                      <TableCell className="w-48">
                        <NativeSelect
                          aria-label={`Role for ${member.full_name}`}
                          value={member.role}
                          disabled={isSelf || isBusy}
                          onChange={(e) =>
                            updateUser(member, {
                              role: e.target.value as Role,
                            })
                          }
                          className="h-8 text-xs"
                        >
                          <option value={Role.ADMIN}>ADMIN</option>
                          <option value={Role.APPROVER}>APPROVER</option>
                          <option value={Role.CONTENT_STAFF}>
                            CONTENT_STAFF
                          </option>
                        </NativeSelect>
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatShortDate(member.created_at)}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                            isActive
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-slate-100 text-slate-600"
                          }`}
                        >
                          {member.status}
                        </span>
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isSelf || isBusy}
                          onClick={() =>
                            updateUser(member, {
                              status: isActive
                                ? UserStatus.INACTIVE
                                : UserStatus.ACTIVE,
                            })
                          }
                          className={
                            isActive
                              ? "h-8 border-rose-200 text-xs text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                              : "h-8 border-emerald-200 text-xs text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                          }
                        >
                          {isBusy ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : isActive ? (
                            "Deactivate"
                          ) : (
                            "Activate"
                          )}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
