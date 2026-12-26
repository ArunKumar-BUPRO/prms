"use client";

import * as React from "react";
import {
  Database,
  Edit3,
  Loader2,
  Plus,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Role } from "@/generated/prisma/enums";
import { apiRequest } from "@/lib/api-client";
import type { MasterDataBundle } from "@/types/frontend";
import { useCurrentUser } from "@/components/layout/auth-context";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type EntityType = "category" | "department" | "district";

interface ModalState {
  open: boolean;
  mode: "create" | "edit";
  type: EntityType;
  id?: string;
  name: string;
  description: string;
}

const TYPE_LABELS: Record<EntityType, string> = {
  category: "Category",
  department: "Department",
  district: "District",
};

export default function MasterDataPage() {
  const user = useCurrentUser();
  const isAdmin = user.role === Role.ADMIN;

  const [data, setData] = React.useState<MasterDataBundle | null>(null);
  const [loading, setLoading] = React.useState(isAdmin);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const [modal, setModal] = React.useState<ModalState>({
    open: false,
    mode: "create",
    type: "category",
    name: "",
    description: "",
  });
  const [formError, setFormError] = React.useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = React.useState<{
    type: EntityType;
    id: string;
    name: string;
  } | null>(null);

  const loadMasterData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<MasterDataBundle>("/api/master-data");
      setData(res.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load master data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    if (!isAdmin) {
      return;
    }
    let active = true;
    apiRequest<MasterDataBundle>("/api/master-data")
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load master data."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  function openCreate(type: EntityType) {
    setFormError(null);
    setModal({
      open: true,
      mode: "create",
      type,
      name: "",
      description: "",
    });
  }

  function openEdit(
    type: EntityType,
    id: string,
    name: string,
    description?: string | null
  ) {
    setFormError(null);
    setModal({
      open: true,
      mode: "edit",
      type,
      id,
      name,
      description: description ?? "",
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (modal.name.trim().length < 2) {
      setFormError(`${TYPE_LABELS[modal.type]} name must be at least 2 characters.`);
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (modal.mode === "create") {
        await apiRequest("/api/master-data", {
          method: "POST",
          body: JSON.stringify({
            type: modal.type,
            name: modal.name.trim(),
            ...(modal.type === "category"
              ? { description: modal.description.trim() || null }
              : {}),
          }),
        });
        toast.success(`${TYPE_LABELS[modal.type]} added.`);
      } else {
        await apiRequest("/api/master-data", {
          method: "PATCH",
          body: JSON.stringify({
            type: modal.type,
            id: modal.id,
            name: modal.name.trim(),
            ...(modal.type === "category"
              ? { description: modal.description.trim() || null }
              : {}),
          }),
        });
        toast.success(`${TYPE_LABELS[modal.type]} updated.`);
      }

      setModal((prev) => ({ ...prev, open: false }));
      await loadMasterData();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save record."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await apiRequest(
        `/api/master-data?type=${encodeURIComponent(deleteTarget.type)}&id=${encodeURIComponent(deleteTarget.id)}`,
        { method: "DELETE" }
      );
      toast.success(`${TYPE_LABELS[deleteTarget.type]} deleted.`);
      setDeleteTarget(null);
      await loadMasterData();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Cannot delete this entry while it is referenced by existing releases."
      );
    } finally {
      setSaving(false);
    }
  }

  if (!isAdmin) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Administrator access required"
        description="Only Administrators can manage categories, departments, and districts."
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#0F172A]">
          Master Data
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Maintain institutional reference lists used across press releases and
          reporting breakdowns.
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

      <Tabs defaultValue="categories" className="space-y-4">
        <TabsList className="bg-slate-100">
          <TabsTrigger value="categories">
            Categories ({data?.categories.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="departments">
            Departments ({data?.departments.length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="districts">
            Districts ({data?.districts.length ?? 0})
          </TabsTrigger>
        </TabsList>

        {/* Categories */}
        <TabsContent value="categories">
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  Release Categories
                </h2>
                <p className="text-xs text-slate-500">
                  Classifications assigned to official press notes
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => openCreate("category")}
                className="bg-[#0F172A] text-white hover:bg-[#1E293B]"
              >
                <Plus className="size-4" />
                Add Category
              </Button>
            </div>

            {loading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : !data || data.categories.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={Database}
                  title="No categories configured"
                  description="Add a release category to enable composing."
                />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/70">
                    <TableHead className="pl-5 text-xs">Name</TableHead>
                    <TableHead className="text-xs">Description</TableHead>
                    <TableHead className="pr-5 text-right text-xs">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.categories.map((cat) => (
                    <TableRow key={cat.category_id}>
                      <TableCell className="pl-5 text-sm font-medium text-[#0F172A]">
                        {cat.category_name}
                      </TableCell>
                      <TableCell className="max-w-md text-xs text-slate-600">
                        {cat.description || "—"}
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() =>
                              openEdit(
                                "category",
                                cat.category_id,
                                cat.category_name,
                                cat.description
                              )
                            }
                            aria-label={`Edit ${cat.category_name}`}
                          >
                            <Edit3 className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() =>
                              setDeleteTarget({
                                type: "category",
                                id: cat.category_id,
                                name: cat.category_name,
                              })
                            }
                            aria-label={`Delete ${cat.category_name}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </TabsContent>

        {/* Departments */}
        <TabsContent value="departments">
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  University Departments
                </h2>
                <p className="text-xs text-slate-500">
                  Offices and academic departments issuing releases
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => openCreate("department")}
                className="bg-[#0F172A] text-white hover:bg-[#1E293B]"
              >
                <Plus className="size-4" />
                Add Department
              </Button>
            </div>

            {loading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : !data || data.departments.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={Database}
                  title="No departments configured"
                  description="Add university departments to attribute press releases."
                />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/70">
                    <TableHead className="pl-5 text-xs">
                      Department Name
                    </TableHead>
                    <TableHead className="pr-5 text-right text-xs">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.departments.map((dept) => (
                    <TableRow key={dept.department_id}>
                      <TableCell className="pl-5 text-sm font-medium text-[#0F172A]">
                        {dept.department_name}
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() =>
                              openEdit(
                                "department",
                                dept.department_id,
                                dept.department_name
                              )
                            }
                            aria-label={`Edit ${dept.department_name}`}
                          >
                            <Edit3 className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() =>
                              setDeleteTarget({
                                type: "department",
                                id: dept.department_id,
                                name: dept.department_name,
                              })
                            }
                            aria-label={`Delete ${dept.department_name}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </TabsContent>

        {/* Districts */}
        <TabsContent value="districts">
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  Districts &amp; Campuses
                </h2>
                <p className="text-xs text-slate-500">
                  Regional campus jurisdictions for media distribution
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => openCreate("district")}
                className="bg-[#0F172A] text-white hover:bg-[#1E293B]"
              >
                <Plus className="size-4" />
                Add District
              </Button>
            </div>

            {loading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : !data || data.districts.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={Database}
                  title="No districts configured"
                  description="Add districts to tag regional press coverage."
                />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/70">
                    <TableHead className="pl-5 text-xs">District Name</TableHead>
                    <TableHead className="pr-5 text-right text-xs">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.districts.map((dist) => (
                    <TableRow key={dist.district_id}>
                      <TableCell className="pl-5 text-sm font-medium text-[#0F172A]">
                        {dist.district_name}
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() =>
                              openEdit(
                                "district",
                                dist.district_id,
                                dist.district_name
                              )
                            }
                            aria-label={`Edit ${dist.district_name}`}
                          >
                            <Edit3 className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                            onClick={() =>
                              setDeleteTarget({
                                type: "district",
                                id: dist.district_id,
                                name: dist.district_name,
                              })
                            }
                            aria-label={`Delete ${dist.district_name}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Add / Edit Modal */}
      <Dialog
        open={modal.open}
        onOpenChange={(open) => setModal((prev) => ({ ...prev, open }))}
      >
        <DialogContent className="border border-slate-200 bg-white p-6 sm:max-w-md">
          <form onSubmit={handleSave}>
            <DialogHeader>
              <DialogTitle className="font-serif text-lg font-semibold text-[#0F172A]">
                {modal.mode === "create" ? "Add" : "Edit"}{" "}
                {TYPE_LABELS[modal.type]}
              </DialogTitle>
              <DialogDescription className="text-sm text-slate-600">
                {modal.mode === "create"
                  ? `Create a new ${modal.type} entry for the portal.`
                  : `Update this ${modal.type} entry.`}
              </DialogDescription>
            </DialogHeader>

            <div className="mt-4 space-y-4">
              {formError ? (
                <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {formError}
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="md-name">Name</Label>
                <Input
                  id="md-name"
                  value={modal.name}
                  onChange={(e) =>
                    setModal((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder={`Enter ${modal.type} name`}
                  className="bg-white"
                  required
                />
              </div>

              {modal.type === "category" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="md-desc">Description (optional)</Label>
                  <Textarea
                    id="md-desc"
                    value={modal.description}
                    onChange={(e) =>
                      setModal((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Short description of this release category"
                    rows={3}
                    className="bg-white"
                  />
                </div>
              ) : null}
            </div>

            <DialogFooter className="mt-5 -mx-6 -mb-6 rounded-b-xl border-t border-slate-200 bg-slate-50 px-6 py-3.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModal((prev) => ({ ...prev, open: false }))}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-[#0F172A] text-white hover:bg-[#1E293B]"
              >
                {saving ? <Loader2 className="size-4 animate-spin" /> : null}
                {modal.mode === "create" ? "Create" : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={`Delete ${deleteTarget ? TYPE_LABELS[deleteTarget.type] : "Entry"}`}
        description={`Delete "${deleteTarget?.name ?? ""}"? Entries currently linked to existing press releases cannot be removed.`}
        confirmLabel="Delete"
        variant="destructive"
        loading={saving}
        onConfirm={handleDelete}
      />
    </div>
  );
}
