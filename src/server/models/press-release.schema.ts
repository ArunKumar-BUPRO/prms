import { z } from "zod";
import { ReleaseStatus } from "@/generated/prisma/enums";
import type {
  ICreatePressReleaseDTO,
  IPressReleaseFilterParams,
  IUpdatePressReleaseDTO,
} from "@/server/interfaces/press-release.interface";

const releaseStatusSchema = z.enum([
  ReleaseStatus.DRAFT,
  ReleaseStatus.PENDING_REVIEW,
  ReleaseStatus.RETURNED,
  ReleaseStatus.APPROVED,
  ReleaseStatus.PUBLISHED,
]);

export const releaseIdParamSchema = z.uuid("Invalid press release ID.");

export const createPressReleaseSchema: z.ZodType<ICreatePressReleaseDTO> =
  z.object({
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters.")
      .max(300, "Title must be at most 300 characters."),
    content: z
      .string()
      .trim()
      .min(10, "Content must be at least 10 characters."),
    release_date: z.coerce.date(),
    category_id: z.uuid("category_id must be a valid UUID."),
    department_id: z.uuid("department_id must be a valid UUID."),
    district_id: z.uuid("district_id must be a valid UUID."),
    language: z.string().trim().min(2).max(50).optional(),
  });

export const updatePressReleaseSchema: z.ZodType<IUpdatePressReleaseDTO> = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Title must be at least 3 characters.")
      .max(300, "Title must be at most 300 characters.")
      .optional(),
    content: z
      .string()
      .trim()
      .min(10, "Content must be at least 10 characters.")
      .optional(),
    release_date: z.coerce.date().optional(),
    category_id: z.uuid("category_id must be a valid UUID.").optional(),
    department_id: z.uuid("department_id must be a valid UUID.").optional(),
    district_id: z.uuid("district_id must be a valid UUID.").optional(),
    language: z.string().trim().min(2).max(50).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update the press release.",
  });

export const pressReleaseFilterSchema: z.ZodType<IPressReleaseFilterParams> =
  z.object({
    search: z.string().trim().max(200).optional(),
    reference_number: z.string().trim().max(50).optional(),
    status: releaseStatusSchema.optional(),
    category_id: z.uuid("category_id must be a valid UUID.").optional(),
    department_id: z.uuid("department_id must be a valid UUID.").optional(),
    district_id: z.uuid("district_id must be a valid UUID.").optional(),
    language: z.string().trim().max(50).optional(),
    dateFrom: z.coerce.date().optional(),
    dateTo: z.coerce.date().optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  });
