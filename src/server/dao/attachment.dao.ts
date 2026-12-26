import prisma from "@/lib/prisma";
import { ATTACHMENTS_BUCKET, getSupabaseAdmin } from "@/lib/supabase/admin";
import type {
  IAttachment,
  IAttachmentWithUploader,
  ICreateAttachmentDTO,
} from "@/server/interfaces/attachment.interface";

const UPLOADER_SELECT = {
  user_id: true,
  full_name: true,
  email: true,
  role: true,
} as const;

export const SIGNED_DOWNLOAD_EXPIRES_IN_SECONDS = 60 * 60; // 1 hour

export const attachmentDao = {
  async create(data: ICreateAttachmentDTO): Promise<IAttachment> {
    return prisma.attachment.create({
      data: {
        release_id: data.release_id,
        file_name: data.file_name,
        storage_path: data.storage_path,
        uploaded_by: data.uploaded_by,
      },
    });
  },

  async findById(
    attachmentId: string
  ): Promise<IAttachmentWithUploader | null> {
    return prisma.attachment.findUnique({
      where: { attachment_id: attachmentId },
      include: { uploader: { select: UPLOADER_SELECT } },
    });
  },

  async findByStoragePath(storagePath: string): Promise<IAttachment | null> {
    return prisma.attachment.findFirst({
      where: { storage_path: storagePath },
    });
  },

  async findByReleaseId(releaseId: string): Promise<IAttachmentWithUploader[]> {
    return prisma.attachment.findMany({
      where: { release_id: releaseId },
      include: { uploader: { select: UPLOADER_SELECT } },
      orderBy: { uploaded_at: "asc" },
    });
  },

  async delete(attachmentId: string): Promise<IAttachment> {
    return prisma.attachment.delete({
      where: { attachment_id: attachmentId },
    });
  },

  async createSignedUploadUrl(
    storagePath: string
  ): Promise<{ signedUrl: string; token: string; path: string }> {
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin.storage
      .from(ATTACHMENTS_BUCKET)
      .createSignedUploadUrl(storagePath);

    if (error || !data) {
      throw new Error(
        error?.message ?? "Failed to create signed upload URL from storage."
      );
    }

    return data;
  },

  async createSignedDownloadUrl(
    storagePath: string,
    expiresIn: number = SIGNED_DOWNLOAD_EXPIRES_IN_SECONDS
  ): Promise<string> {
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin.storage
      .from(ATTACHMENTS_BUCKET)
      .createSignedUrl(storagePath, expiresIn);

    if (error || !data?.signedUrl) {
      throw new Error(
        error?.message ?? "Failed to create signed download URL from storage."
      );
    }

    return data.signedUrl;
  },

  async removeFromStorage(storagePath: string): Promise<void> {
    const supabaseAdmin = getSupabaseAdmin();
    const { error } = await supabaseAdmin.storage
      .from(ATTACHMENTS_BUCKET)
      .remove([storagePath]);

    if (error) {
      throw new Error(error.message);
    }
  },
};
