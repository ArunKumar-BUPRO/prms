import { z } from "zod";
import { Role, UserStatus } from "@/generated/prisma/enums";
import type {
  ISyncUserDTO,
  IUpdateUserDTO,
  IUserQueryParams,
} from "@/server/interfaces/user.interface";

const roleSchema = z.enum([Role.ADMIN, Role.CONTENT_STAFF, Role.APPROVER]);
const userStatusSchema = z.enum([UserStatus.ACTIVE, UserStatus.INACTIVE]);

export const syncUserSchema: z.ZodType<ISyncUserDTO> = z.object({
  full_name: z.string().trim().min(1).max(120).optional(),
});

export const updateUserSchema: z.ZodType<IUpdateUserDTO> = z
  .object({
    user_id: z.string().trim().min(1, "user_id is required"),
    role: roleSchema.optional(),
    status: userStatusSchema.optional(),
    full_name: z.string().trim().min(1).max(120).optional(),
  })
  .refine(
    (data) =>
      data.role !== undefined ||
      data.status !== undefined ||
      data.full_name !== undefined,
    {
      message: "At least one of role, status, or full_name must be provided.",
    }
  );

export const userQuerySchema: z.ZodType<IUserQueryParams> = z.object({
  search: z.string().trim().max(200).optional(),
  role: roleSchema.optional(),
  status: userStatusSchema.optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});
