"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Globe,
  Loader2,
  Paperclip,
  RotateCcw,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  ApprovalDecision,
  ReleaseStatus,
  Role,
} from "@/generated/prisma/enums";
import { apiRequest } from "@/lib/api-client";
import {
  formatDateTime,
  formatShortDate,
  STATUS_CONFIG,
} from "@/lib/format";
import type {
  MasterDataBundle,
  PressReleaseRecord,
  SignedDownloadUrlResponse,
} from "@/types/frontend";
import { useCurrentUser } from "@/components/layout/auth-context";
import { PressReleaseComposer } from "@/components/releases/press-release-composer";
import { PressReleaseLetterhead } from "@/components/shared/press-release-letterhead";
import {
  ReferenceBadge,
  StatusBadge,
} from "@/components/shared/status-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DownloadPdfButton } from "@/components/pdf/DownloadPdfButton";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function ReleaseDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const user = useCurrentUser();
  const releaseId = params.id;

  const [release, setRelease] = React.useState<PressReleaseRecord | null>(null);
  const [masterData, setMasterData] = React.useState<MasterDataBundle | null>(
    null
  );
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [isEditing, setIsEditing] = React.useState(false);

  // Workflow states
  const [acting, setActing] = React.useState(false);
  const [approveRemarks, setApproveRemarks] = React.useState("");
  const [returnDialogOpen, setReturnDialogOpen] = React.useState(false);
  const [returnRemarks, setReturnRemarks] = React.useState("");
  const [returnError, setReturnError] = React.useState<string | null>(null);
  const [publishDialogOpen, setPublishDialogOpen] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [downloadingAttachmentId, setDownloadingAttachmentId] = React.useState<
    string | null
  >(null);

  React.useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<PressReleaseRecord>(`/api/releases/${releaseId}`),
      apiRequest<MasterDataBundle>("/api/master-data"),
    ])
      .then(([releaseRes, masterRes]) => {
        if (!active) return;
        setRelease(releaseRes.data);
        setMasterData(masterRes.data);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load press release."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [releaseId]);

  async function runWorkflow(
    action: "submit" | "approve" | "return" | "publish",
    remarks?: string
  ) {
    if (!release) return;
    setActing(true);
    try {
      const res = await apiRequest<PressReleaseRecord>(
        `/api/releases/${release.release_id}/workflow`,
        {
          method: "POST",
          body: JSON.stringify({
            action,
            ...(remarks?.trim() ? { remarks: remarks.trim() } : {}),
          }),
        }
      );
      setRelease(res.data);

      const messageMap = {
        submit: "Submitted for review.",
        approve: "Press release approved.",
        return: "Returned with remarks for revision.",
        publish: "Published to the Official Archive.",
      };
      toast.success(messageMap[action]);
      setApproveRemarks("");
      setReturnRemarks("");
      setReturnDialogOpen(false);
      setPublishDialogOpen(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Workflow action failed."
      );
    } finally {
      setActing(false);
    }
  }

  async function handleReturnSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!returnRemarks.trim()) {
      setReturnError("Please provide revision remarks before returning.");
      return;
    }
    setReturnError(null);
    await runWorkflow("return", returnRemarks);
  }

  async function handleDelete() {
    if (!release) return;
    setActing(true);
    try {
      await apiRequest(`/api/releases/${release.release_id}`, {
        method: "DELETE",
      });
      toast.success(`Deleted ${release.reference_number}.`);
      setDeleteDialogOpen(false);
      router.replace("/releases");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete press release."
      );
    } finally {
      setActing(false);
    }
  }

  async function handleDownloadAttachment(attachmentId: string) {
    setDownloadingAttachmentId(attachmentId);
    try {
      const res = await apiRequest<SignedDownloadUrlResponse>(
        `/api/attachments/signed-url?attachment_id=${encodeURIComponent(attachmentId)}`
      );
      window.open(res.data.signed_url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Failed to generate attachment download link."
      );
    } finally {
      setDownloadingAttachmentId(null);
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-20 w-full rounded-xl" />
        <div className="grid gap-6 xl:grid-cols-12">
          <Skeleton className="h-[600px] rounded-xl xl:col-span-8" />
          <Skeleton className="h-[420px] rounded-xl xl:col-span-4" />
        </div>
      </div>
    );
  }

  if (error || !release) {
    return (
      <div className="space-y-4">
        <Link
          href="/releases"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0F172A]"
        >
          <ArrowLeft className="size-3.5" />
          Back to Press Releases
        </Link>
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error ?? "Press release not found."}
        </div>
      </div>
    );
  }

  const isEditableStatus =
    release.status === ReleaseStatus.DRAFT ||
    release.status === ReleaseStatus.RETURNED;
  const isStaffOrAdmin =
    user.role === Role.CONTENT_STAFF || user.role === Role.ADMIN;
  const isApproverOrAdmin =
    user.role === Role.APPROVER || user.role === Role.ADMIN;

  const canEdit = isStaffOrAdmin && isEditableStatus;
  const canSubmit = isStaffOrAdmin && isEditableStatus;
  const canReview =
    isApproverOrAdmin && release.status === ReleaseStatus.PENDING_REVIEW;
  const canPublish =
    isApproverOrAdmin && release.status === ReleaseStatus.APPROVED;
  const canDelete =
    user.role === Role.ADMIN || (isStaffOrAdmin && isEditableStatus);
  const canExportPdf =
    release.status === ReleaseStatus.APPROVED ||
    release.status === ReleaseStatus.PUBLISHED;

  const statusMeta = STATUS_CONFIG[release.status];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link
            href="/releases"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-[#0F172A]"
          >
            <ArrowLeft className="size-3.5" />
            Back to Press Releases
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <ReferenceBadge referenceNumber={release.reference_number} />
            <StatusBadge status={release.status} />
          </div>
          <h1 className="mt-2 font-serif text-2xl font-semibold tracking-tight text-[#0F172A] sm:text-3xl">
            {release.title}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Created by{" "}
            <span className="font-medium text-slate-700">
              {release.creator.full_name}
            </span>{" "}
            · Updated {formatDateTime(release.updated_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canExportPdf && !isEditing ? (
            <DownloadPdfButton
              release={release}
              variant="outline"
              className="bg-white"
            />
          ) : null}
          {canEdit && !isEditing ? (
            <Button
              variant="outline"
              size="sm"
              className="bg-white"
              onClick={() => setIsEditing(true)}
            >
              <Edit3 className="size-3.5" />
              Edit Draft
            </Button>
          ) : null}
          {canDelete && !isEditing ? (
            <Button
              variant="outline"
              size="sm"
              className="border-rose-200 bg-white text-rose-700 hover:bg-rose-50 hover:text-rose-800"
              onClick={() => setDeleteDialogOpen(true)}
            >
              <Trash2 className="size-3.5" />
              Delete
            </Button>
          ) : null}
        </div>
      </div>

      {/* Status Banner */}
      <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 text-sm text-slate-700">
          <Clock className="size-4 shrink-0 text-slate-400" />
          <span>{statusMeta.description}</span>
        </div>
        <span className="text-xs text-slate-500 tabular-nums">
          Release Date: {formatShortDate(release.release_date)}
        </span>
      </div>

      {/* Edit Mode vs View + Review Panel */}
      {isEditing && masterData ? (
        <PressReleaseComposer
          masterData={masterData}
          initialRelease={release}
          onSaved={(updated) => {
            setRelease(updated);
            setIsEditing(false);
          }}
          onCancel={() => setIsEditing(false)}
          submitLabel="Save Revisions"
        />
      ) : (
        <div className="grid gap-6 xl:grid-cols-12">
          {/* Official Letterhead Preview */}
          <div className="xl:col-span-8">
            <PressReleaseLetterhead
              referenceNumber={release.reference_number}
              title={release.title}
              content={release.content}
              releaseDate={release.release_date}
              categoryName={release.category.category_name}
              departmentName={release.department.department_name}
              districtName={release.district.district_name}
              language={release.language}
              status={release.status}
            />
          </div>

          {/* Right Rail: Workflow, Attachments, Approval Timeline */}
          <aside className="space-y-5 xl:col-span-4">
            {/* Role-Aware Workflow Panel */}
            {canSubmit || canReview || canPublish ? (
              <section className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  Workflow Actions
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Available actions based on your role and release status.
                </p>

                <div className="mt-4 space-y-3">
                  {canSubmit ? (
                    <Button
                      type="button"
                      disabled={acting}
                      onClick={() => runWorkflow("submit")}
                      className="h-9 w-full bg-[#0F172A] text-white hover:bg-[#1E293B]"
                    >
                      {acting ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Send className="size-4" />
                      )}
                      Submit for Review
                    </Button>
                  ) : null}

                  {canReview ? (
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="approve-remarks" className="text-xs">
                          Approval Note (optional)
                        </Label>
                        <Textarea
                          id="approve-remarks"
                          value={approveRemarks}
                          onChange={(e) => setApproveRemarks(e.target.value)}
                          placeholder="Add an optional clearance note..."
                          rows={2}
                          className="bg-white text-xs"
                        />
                      </div>
                      <Button
                        type="button"
                        disabled={acting}
                        onClick={() => runWorkflow("approve", approveRemarks)}
                        className="h-9 w-full bg-emerald-700 text-white hover:bg-emerald-800"
                      >
                        {acting ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="size-4" />
                        )}
                        Approve Release
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={acting}
                        onClick={() => {
                          setReturnError(null);
                          setReturnDialogOpen(true);
                        }}
                        className="h-9 w-full border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                      >
                        <RotateCcw className="size-4" />
                        Return with Remarks
                      </Button>
                    </div>
                  ) : null}

                  {canPublish ? (
                    <Button
                      type="button"
                      disabled={acting}
                      onClick={() => setPublishDialogOpen(true)}
                      className="h-9 w-full bg-[#0F172A] text-white hover:bg-[#1E293B]"
                    >
                      <Globe className="size-4" />
                      Publish Release
                    </Button>
                  ) : null}
                </div>
              </section>
            ) : null}

            {/* Attachments */}
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  Attachments
                </h2>
                <span className="text-xs text-slate-400 tabular-nums">
                  {release.attachments.length}
                </span>
              </div>

              {release.attachments.length === 0 ? (
                <p className="mt-3 text-xs text-slate-400">
                  No supporting files attached to this release.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {release.attachments.map((att) => (
                    <li
                      key={att.attachment_id}
                      className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-[#FAFAFA] px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Paperclip className="size-3.5 shrink-0 text-slate-400" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[#0F172A]">
                            {att.file_name}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {formatShortDate(att.uploaded_at)}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={downloadingAttachmentId === att.attachment_id}
                        onClick={() =>
                          handleDownloadAttachment(att.attachment_id)
                        }
                        aria-label={`Download ${att.file_name}`}
                      >
                        {downloadingAttachmentId === att.attachment_id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Download className="size-3.5" />
                        )}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Approval & Remarks History Timeline */}
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Approval &amp; Remarks History
              </h2>

              {release.approvals.length === 0 ? (
                <p className="mt-3 text-xs text-slate-400">
                  No review decisions recorded yet.
                </p>
              ) : (
                <ol className="mt-4 space-y-4">
                  {release.approvals.map((entry, idx) => {
                    const isApproved =
                      entry.decision === ApprovalDecision.APPROVED;
                    return (
                      <li key={entry.approval_id} className="relative flex gap-3">
                        {idx < release.approvals.length - 1 ? (
                          <span
                            className="absolute top-6 bottom-[-16px] left-[9px] w-px bg-slate-200"
                            aria-hidden="true"
                          />
                        ) : null}
                        <span
                          className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border ${
                            isApproved
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-rose-200 bg-rose-50 text-rose-700"
                          }`}
                        >
                          {isApproved ? (
                            <CheckCircle2 className="size-3" />
                          ) : (
                            <RotateCcw className="size-3" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#0F172A]">
                            {isApproved ? "Approved" : "Returned for Revision"}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {entry.approver.full_name} ·{" "}
                            <span className="tabular-nums">
                              {formatDateTime(entry.action_date)}
                            </span>
                          </p>
                          {entry.remarks ? (
                            <p className="mt-1.5 rounded-md border border-slate-200 bg-[#FAFAFA] px-2.5 py-2 text-xs leading-relaxed text-slate-700">
                              {entry.remarks}
                            </p>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          </aside>
        </div>
      )}

      {/* Mandatory Return Remarks Modal */}
      <Dialog open={returnDialogOpen} onOpenChange={setReturnDialogOpen}>
        <DialogContent className="border border-slate-200 bg-white p-6 sm:max-w-md">
          <form onSubmit={handleReturnSubmit}>
            <DialogHeader>
              <DialogTitle className="font-serif text-lg font-semibold text-[#0F172A]">
                Return for Revision
              </DialogTitle>
              <DialogDescription className="text-sm text-slate-600">
                Provide clear remarks explaining what needs to be revised before{" "}
                {release.reference_number} is resubmitted.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-4 space-y-1.5">
              <Label htmlFor="return-remarks">Remarks (required)</Label>
              <Textarea
                id="return-remarks"
                value={returnRemarks}
                onChange={(e) => {
                  setReturnRemarks(e.target.value);
                  if (returnError) setReturnError(null);
                }}
                placeholder="e.g., Please confirm the convocation time with the Controller of Examinations and correct paragraph 2."
                rows={4}
                className="bg-white"
                required
              />
              {returnError ? (
                <p className="text-xs text-rose-600">{returnError}</p>
              ) : null}
            </div>
            <DialogFooter className="mt-5 -mx-6 -mb-6 rounded-b-xl border-t border-slate-200 bg-slate-50 px-6 py-3.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setReturnDialogOpen(false)}
                disabled={acting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={acting}
                className="bg-rose-600 text-white hover:bg-rose-700"
              >
                {acting ? <Loader2 className="size-4 animate-spin" /> : null}
                Return Release
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Publish Dialog */}
      <ConfirmDialog
        open={publishDialogOpen}
        onOpenChange={setPublishDialogOpen}
        title="Publish Official Press Release"
        description={`Publishing ${release.reference_number} will move it to the Official Archive and make it available for official PDF export. This action cannot be reverted through the standard workflow.`}
        confirmLabel="Publish Release"
        loading={acting}
        onConfirm={() => runWorkflow("publish")}
      />

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete Press Release"
        description={`Permanently delete ${release.reference_number} ("${release.title}")? This action cannot be undone, though the compliance audit log will retain the record.`}
        confirmLabel="Delete Release"
        variant="destructive"
        loading={acting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
