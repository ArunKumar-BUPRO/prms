import crypto from "node:crypto";
import { ReleaseStatus, Role } from "@/generated/prisma/enums";
import { activityLogDao } from "@/server/dao/activity-log.dao";
import {
  attachmentDao,
  SIGNED_DOWNLOAD_EXPIRES_IN_SECONDS,
} from "@/server/dao/attachment.dao";
import { pressReleaseDao } from "@/server/dao/press-release.dao";
import type { IAuthenticatedUser } from "@/server/interfaces/api.interface";
import type {
  ICreateSignedUploadUrlDTO,
  ISignedDownloadUrlQuery,
  ISignedDownloadUrlResult,
  ISignedUploadUrlResult,
} from "@/server/interfaces/attachment.interface";
import { ServiceError } from "@/server/services/errors";

const SIGNED_UPLOAD_EXPIRES_IN_SECONDS = 60 * 2; // Supabase signed upload token TTL

function sanitizeFileName(fileName: string): string {
  const base = fileName.replaceAll("\\", "/").split("/").pop() ?? "file";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/_{2,}/g, "_");
  return cleaned.length > 0 ? cleaned.slice(0, 180) : "file";
}

export const attachmentService = {
  async createSignedUploadUrl(
    dto: ICreateSignedUploadUrlDTO,
    actor: IAuthenticatedUser
  ): Promise<ISignedUploadUrlResult> {
    const release = await pressReleaseDao.findById(dto.release_id);
    if (!release) {
      throw new ServiceError("Press release not found.", 404);
    }

    if (
      actor.role !== Role.ADMIN &&
      release.status !== ReleaseStatus.DRAFT &&
      release.status !== ReleaseStatus.RETURNED
    ) {
      throw new ServiceError(
        `Attachments cannot be added while a release is in ${release.status} status.`,
        409
      );
    }

    const safeFileName = sanitizeFileName(dto.file_name);
    const storagePath = `${dto.release_id}/${crypto.randomUUID()}-${safeFileName}`;

    const uploadTarget = await attachmentDao.createSignedUploadUrl(storagePath);

    const attachment = await attachmentDao.create({
      release_id: dto.release_id,
      file_name: dto.file_name,
      storage_path: uploadTarget.path,
      uploaded_by: actor.user_id,
    });

    await activityLogDao.create({
      user_id: actor.user_id,
      release_id: dto.release_id,
      action: `ATTACHMENT_UPLOAD_INITIATED (${dto.file_name}) on ${release.reference_number}`,
    });

    return {
      attachment,
      signed_url: uploadTarget.signedUrl,
      token: uploadTarget.token,
      storage_path: uploadTarget.path,
      expires_in: SIGNED_UPLOAD_EXPIRES_IN_SECONDS,
    };
  },

  async getSignedDownloadUrl(
    query: ISignedDownloadUrlQuery
  ): Promise<ISignedDownloadUrlResult> {
    let storagePath = query.storage_path;
    let fileName: string | undefined;

    if (query.attachment_id) {
      const attachment = await attachmentDao.findById(query.attachment_id);
      if (!attachment) {
        throw new ServiceError("Attachment not found.", 404);
      }
      storagePath = attachment.storage_path;
      fileName = attachment.file_name;
    } else if (storagePath) {
      const attachment = await attachmentDao.findByStoragePath(storagePath);
      if (!attachment) {
        throw new ServiceError("Attachment record not found.", 404);
      }
      fileName = attachment.file_name;
    }

    if (!storagePath) {
      throw new ServiceError(
        "Either attachment_id or storage_path is required.",
        400
      );
    }

    const signedUrl = await attachmentDao.createSignedDownloadUrl(
      storagePath,
      SIGNED_DOWNLOAD_EXPIRES_IN_SECONDS
    );

    return {
      signed_url: signedUrl,
      storage_path: storagePath,
      file_name: fileName,
      expires_in: SIGNED_DOWNLOAD_EXPIRES_IN_SECONDS,
    };
  },

  async deleteAttachment(
    attachmentId: string,
    actor: IAuthenticatedUser
  ): Promise<void> {
    const attachment = await attachmentDao.findById(attachmentId);
    if (!attachment) {
      throw new ServiceError("Attachment not found.", 404);
    }

    const release = await pressReleaseDao.findById(attachment.release_id);
    if (
      release &&
      actor.role !== Role.ADMIN &&
      release.status !== ReleaseStatus.DRAFT &&
      release.status !== ReleaseStatus.RETURNED
    ) {
      throw new ServiceError(
        `Attachments cannot be removed while a release is in ${release.status} status.`,
        409
      );
    }

    // Attempt storage cleanup first; if the file was never uploaded yet, continue deleting metadata.
    try {
      await attachmentDao.removeFromStorage(attachment.storage_path);
    } catch {
      // Storage removal failures for orphaned signed upload records shouldn't block DB cleanup.
    }

    await attachmentDao.delete(attachmentId);

    await activityLogDao.create({
      user_id: actor.user_id,
      release_id: attachment.release_id,
      action: `ATTACHMENT_DELETED (${attachment.file_name})${
        release ? ` from ${release.reference_number}` : ""
      }`,
    });
  },
};
