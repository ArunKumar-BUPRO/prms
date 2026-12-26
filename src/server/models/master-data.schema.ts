import { z } from "zod";
import type {
  IMasterDataCreateRequest,
  IMasterDataDeleteRequest,
  IMasterDataUpdateRequest,
} from "@/server/interfaces/master-data.interface";

export const masterDataTypeSchema = z.enum([
  "category",
  "department",
  "district",
]);

export const masterDataCreateSchema: z.ZodType<IMasterDataCreateRequest> =
  z.object({
    type: masterDataTypeSchema,
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(150, "Name must be at most 150 characters."),
    description: z.string().trim().max(500).nullable().optional(),
  });

export const masterDataUpdateSchema: z.ZodType<IMasterDataUpdateRequest> = z
  .object({
    type: masterDataTypeSchema,
    id: z.uuid("id must be a valid UUID."),
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(150, "Name must be at most 150 characters.")
      .optional(),
    description: z.string().trim().max(500).nullable().optional(),
  })
  .refine(
    (data) => data.name !== undefined || data.description !== undefined,
    {
      message: "At least one of name or description must be provided.",
    }
  );

export const masterDataDeleteSchema: z.ZodType<IMasterDataDeleteRequest> =
  z.object({
    type: masterDataTypeSchema,
    id: z.uuid("id must be a valid UUID."),
  });
