"use client";

import * as React from "react";
import {
  FileText,
  Loader2,
  Paperclip,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api-client";
import { createClient } from "@/lib/supabase/client";
import { LANGUAGE_OPTIONS, toDateInputValue } from "@/lib/format";
import type {
  AttachmentRecord,
  MasterDataBundle,
  PressReleaseRecord,
  SignedUploadUrlResponse,
} from "@/types/frontend";
import { PressReleaseLetterhead } from "@/components/shared/press-release-letterhead";
import { NativeSelect } from "@/components/shared/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface FormErrors {
  title?: string;
  content?: string;
  release_date?: string;
  category_id?: string;
  department_id?: string;
  district_id?: string;
}

export function PressReleaseComposer({
  masterData,
  initialRelease,
  onSaved,
  onCancel,
  submitLabel,
}: {
  masterData: MasterDataBundle;
  initialRelease?: PressReleaseRecord;
  onSaved: (release: PressReleaseRecord) => void;
  onCancel?: () => void;
  submitLabel?: string;
}) {
  const isEditing = Boolean(initialRelease);

  const [title, setTitle] = React.useState(initialRelease?.title ?? "");
  const [content, setContent] = React.useState(initialRelease?.content ?? "");
  const [releaseDate, setReleaseDate] = React.useState(
    toDateInputValue(initialRelease?.release_date)
  );
  const [categoryId, setCategoryId] = React.useState(
    initialRelease?.category_id ?? masterData.categories[0]?.category_id ?? ""
  );
  const [departmentId, setDepartmentId] = React.useState(
    initialRelease?.department_id ??
      masterData.departments[0]?.department_id ??
      ""
  );
  const [districtId, setDistrictId] = React.useState(
    initialRelease?.district_id ?? masterData.districts[0]?.district_id ?? ""
  );
  const [language, setLanguage] = React.useState(
    initialRelease?.language ?? "English"
  );

  const [errors, setErrors] = React.useState<FormErrors>({});
  const [saving, setSaving] = React.useState(false);

  // Attachments state: queued locally for new drafts, or uploaded immediately when editing an existing release.
  const [queuedFiles, setQueuedFiles] = React.useState<File[]>([]);
  const [existingAttachments, setExistingAttachments] = React.useState<
    AttachmentRecord[]
  >(initialRelease?.attachments ?? []);
  const [uploadingFile, setUploadingFile] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const selectedCategory = masterData.categories.find(
    (c) => c.category_id === categoryId
  );
  const selectedDepartment = masterData.departments.find(
    (d) => d.department_id === departmentId
  );
  const selectedDistrict = masterData.districts.find(
    (d) => d.district_id === districtId
  );

  function validate(): boolean {
    const next: FormErrors = {};
    if (title.trim().length < 3) {
      next.title = "Headline must be at least 3 characters.";
    }
    if (content.trim().length < 10) {
      next.content = "Press release body must be at least 10 characters.";
    }
    if (!releaseDate) {
      next.release_date = "Please choose a release date.";
    }
    if (!categoryId) {
      next.category_id = "Please select a category.";
    }
    if (!departmentId) {
      next.department_id = "Please select a department.";
    }
    if (!districtId) {
      next.district_id = "Please select a district.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function uploadSingleAttachment(releaseId: string, file: File) {
    const { data } = await apiRequest<SignedUploadUrlResponse>(
      "/api/attachments/signed-url",
      {
        method: "POST",
        body: JSON.stringify({
          release_id: releaseId,
          file_name: file.name,
          content_type: file.type || "application/octet-stream",
        }),
      }
    );

    const supabase = createClient();
    const { error } = await supabase.storage
      .from("pro-attachments")
      .uploadToSignedUrl(data.storage_path, data.token, file, {
        contentType: file.type || "application/octet-stream",
      });

    if (error) {
      throw new Error(`Upload failed for ${file.name}: ${error.message}`);
    }

    return data.attachment;
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    if (!isEditing || !initialRelease) {
      setQueuedFiles((prev) => [...prev, ...files]);
      toast.info(
        `${files.length} file${files.length > 1 ? "s" : ""} queued. Will upload after saving the draft.`
      );
      return;
    }

    setUploadingFile(true);
    try {
      const uploaded: AttachmentRecord[] = [];
      for (const file of files) {
        const attachment = await uploadSingleAttachment(
          initialRelease.release_id,
          file
        );
        uploaded.push(attachment);
      }
      setExistingAttachments((prev) => [...prev, ...uploaded]);
      toast.success(
        `Uploaded ${uploaded.length} attachment${uploaded.length > 1 ? "s" : ""}.`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to upload attachment."
      );
    } finally {
      setUploadingFile(false);
    }
  }

  async function handleDeleteExistingAttachment(attachmentId: string) {
    try {
      await apiRequest(`/api/attachments/${attachmentId}`, {
        method: "DELETE",
      });
      setExistingAttachments((prev) =>
        prev.filter((a) => a.attachment_id !== attachmentId)
      );
      toast.success("Attachment removed.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to remove attachment."
      );
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        content: content.trim(),
        release_date: new Date(`${releaseDate}T00:00:00.000Z`).toISOString(),
        category_id: categoryId,
        department_id: departmentId,
        district_id: districtId,
        language,
      };

      let savedRelease: PressReleaseRecord;

      if (isEditing && initialRelease) {
        const res = await apiRequest<PressReleaseRecord>(
          `/api/releases/${initialRelease.release_id}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          }
        );
        savedRelease = res.data;
        toast.success(
          `Saved changes to ${savedRelease.reference_number}.`
        );
      } else {
        const res = await apiRequest<PressReleaseRecord>("/api/releases", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        savedRelease = res.data;

        if (queuedFiles.length > 0) {
          let failedCount = 0;
          for (const file of queuedFiles) {
            try {
              const att = await uploadSingleAttachment(
                savedRelease.release_id,
                file
              );
              savedRelease.attachments = [...savedRelease.attachments, att];
            } catch (err) {
              failedCount += 1;
              toast.error(
                err instanceof Error
                  ? err.message
                  : `Could not upload ${file.name}.`
              );
            }
          }
          setQueuedFiles([]);
          if (failedCount === 0) {
            toast.success(
              `Created draft ${savedRelease.reference_number} with attachments.`
            );
          } else {
            toast.warning(
              `Created draft ${savedRelease.reference_number}, though ${failedCount} attachment(s) failed to upload.`
            );
          }
        } else {
          toast.success(`Created draft ${savedRelease.reference_number}.`);
        }
      }

      onSaved(savedRelease);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save press release."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      {/* Left Pane: Editorial Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 xl:col-span-6"
      >
        <div className="border-b border-slate-200 pb-4">
          <h2 className="font-serif text-xl font-semibold text-[#0F172A]">
            {isEditing ? "Edit Press Release" : "Compose Official Press Release"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {isEditing
              ? `Editing ${initialRelease?.reference_number}. Changes reflect live in the letterhead preview.`
              : "A sequential reference number (PRO/2026/XXX) is assigned automatically when saved."}
          </p>
        </div>

        {/* Headline */}
        <div className="space-y-1.5">
          <Label htmlFor="pr-title">Headline</Label>
          <Input
            id="pr-title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
            }}
            placeholder="e.g., University Announces 42nd Annual Convocation Ceremony"
            className="h-10 bg-white font-medium"
            aria-invalid={Boolean(errors.title)}
          />
          {errors.title ? (
            <p className="text-xs text-rose-600">{errors.title}</p>
          ) : null}
        </div>

        {/* Date & Language */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pr-date">Release Date</Label>
            <Input
              id="pr-date"
              type="date"
              value={releaseDate}
              onChange={(e) => setReleaseDate(e.target.value)}
              className="h-9 bg-white"
              aria-invalid={Boolean(errors.release_date)}
            />
            {errors.release_date ? (
              <p className="text-xs text-rose-600">{errors.release_date}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pr-language">Language</Label>
            <NativeSelect
              id="pr-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {LANGUAGE_OPTIONS.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </NativeSelect>
          </div>
        </div>

        {/* Category, Department, District */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pr-category">Category</Label>
            <NativeSelect
              id="pr-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              error={Boolean(errors.category_id)}
            >
              <option value="">Select category</option>
              {masterData.categories.map((cat) => (
                <option key={cat.category_id} value={cat.category_id}>
                  {cat.category_name}
                </option>
              ))}
            </NativeSelect>
            {errors.category_id ? (
              <p className="text-xs text-rose-600">{errors.category_id}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pr-district">District / Campus</Label>
            <NativeSelect
              id="pr-district"
              value={districtId}
              onChange={(e) => setDistrictId(e.target.value)}
              error={Boolean(errors.district_id)}
            >
              <option value="">Select district</option>
              {masterData.districts.map((dist) => (
                <option key={dist.district_id} value={dist.district_id}>
                  {dist.district_name}
                </option>
              ))}
            </NativeSelect>
            {errors.district_id ? (
              <p className="text-xs text-rose-600">{errors.district_id}</p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pr-department">Issuing Department</Label>
          <NativeSelect
            id="pr-department"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            error={Boolean(errors.department_id)}
          >
            <option value="">Select department</option>
            {masterData.departments.map((dept) => (
              <option key={dept.department_id} value={dept.department_id}>
                {dept.department_name}
              </option>
            ))}
          </NativeSelect>
          {errors.department_id ? (
            <p className="text-xs text-rose-600">{errors.department_id}</p>
          ) : null}
        </div>

        {/* Body Content */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="pr-content">Official Body Text</Label>
            <span className="text-xs text-slate-400 tabular-nums">
              {content.trim().length} chars
            </span>
          </div>
          <Textarea
            id="pr-content"
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              if (errors.content)
                setErrors((prev) => ({ ...prev, content: undefined }));
            }}
            placeholder="Write the official press note here. Separate paragraphs with a blank line for clean print typesetting."
            rows={12}
            className="min-h-[240px] resize-y bg-white leading-relaxed"
            aria-invalid={Boolean(errors.content)}
          />
          {errors.content ? (
            <p className="text-xs text-rose-600">{errors.content}</p>
          ) : null}
        </div>

        {/* File Attachments */}
        <div className="space-y-2.5 rounded-lg border border-slate-200 bg-[#FAFAFA] p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-[#0F172A]">
                Supporting Attachments
              </p>
              <p className="text-xs text-slate-500">
                Upload PDFs, press photographs, or official circulars to{" "}
                <span className="font-mono">pro-attachments</span>.
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleFileSelect}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploadingFile}
              onClick={() => fileInputRef.current?.click()}
              className="shrink-0 bg-white"
            >
              {uploadingFile ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Upload className="size-3.5" />
              )}
              <span>Add Files</span>
            </Button>
          </div>

          {existingAttachments.length > 0 || queuedFiles.length > 0 ? (
            <ul className="space-y-1.5 pt-1">
              {existingAttachments.map((att) => (
                <li
                  key={att.attachment_id}
                  className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <span className="flex min-w-0 items-center gap-2 text-slate-700">
                    <Paperclip className="size-3.5 shrink-0 text-slate-400" />
                    <span className="truncate font-medium">{att.file_name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleDeleteExistingAttachment(att.attachment_id)
                    }
                    className="rounded p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Remove ${att.file_name}`}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
              {queuedFiles.map((file, idx) => (
                <li
                  key={`${file.name}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-dashed border-amber-300 bg-[#FEF3C7]/40 px-3 py-2 text-xs"
                >
                  <span className="flex min-w-0 items-center gap-2 text-[#92400E]">
                    <FileText className="size-3.5 shrink-0" />
                    <span className="truncate font-medium">{file.name}</span>
                    <span className="shrink-0 text-[10px] uppercase">
                      Queued
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQueuedFiles((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded p-1 text-amber-700 hover:bg-amber-100"
                    aria-label={`Remove ${file.name}`}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-400">No files attached yet.</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-4">
          {onCancel ? (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={saving}
            >
              Cancel
            </Button>
          ) : null}
          <Button
            type="submit"
            disabled={saving || uploadingFile}
            className="h-9 bg-[#0F172A] px-4 text-white hover:bg-[#1E293B]"
          >
            {saving ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="size-4" />
                {submitLabel ?? (isEditing ? "Save Changes" : "Save as Draft")}
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Right Pane: Live Letterhead Preview */}
      <div className="xl:col-span-6">
        <div className="xl:sticky xl:top-24">
          <div className="mb-2.5 flex items-center justify-between px-1">
            <span className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              Live Letterhead Preview
            </span>
            <span className="text-xs text-slate-400">A4 Print Format</span>
          </div>
          <PressReleaseLetterhead
            referenceNumber={initialRelease?.reference_number}
            title={title}
            content={content}
            releaseDate={
              releaseDate ? `${releaseDate}T00:00:00.000Z` : undefined
            }
            categoryName={selectedCategory?.category_name}
            departmentName={selectedDepartment?.department_name}
            districtName={selectedDistrict?.district_name}
            language={language}
            status={initialRelease?.status}
          />
        </div>
      </div>
    </div>
  );
}
