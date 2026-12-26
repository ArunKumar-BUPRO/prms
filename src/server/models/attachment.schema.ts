import { z } from "zod";
import type {
  ICreateSignedUploadUrlDTO,
  ISignedDownloadUrlQuery,
} from "@/server/interfaces/attachment.interface";

export const attachmentIdParamSchema = z.uuid("Invalid attachment ID.");

export const createSignedUploadUrlSchema: z.ZodType<ICreateSignedUploadUrlDTO> =
  z.object({
    release_id: z.uuid("release_id must be a valid UUID."),
    file_name: z
      .string()
      .trim()
      .min(1, "file_name is required.")
      .max(255, "file_name must be at most 255 characters."),
    content_type: z.string().trim().max(120).optional(),
  });

export const signedDownloadUrlQuerySchema: z.ZodType<ISignedDownloadUrlQuery> =
  z
    .object({
      attachment_id: z.uuid("attachment_id must be a valid UUID.").optional(),
      storage_path: z.string().trim().min(1).max(500).optional(),
    })
    .refine(
      (data) =>
        data.attachment_id !== undefined || data.storage_path !== undefined,
      {
        message: "Either attachment_id or storage_path is required.",
      }
    );
