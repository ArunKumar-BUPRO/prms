import { z } from "zod";
import type { IWorkflowActionDTO } from "@/server/interfaces/approval.interface";
import type { IActivityLogQueryParams } from "@/server/interfaces/activity-log.interface";

export const workflowActionSchema: z.ZodType<IWorkflowActionDTO> = z
  .object({
    action: z.enum(["submit", "approve", "return", "publish"]),
    remarks: z.string().trim().max(2000).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.action === "return" && !data.remarks) {
      ctx.addIssue({
        code: "custom",
        path: ["remarks"],
        message: "Remarks are mandatory when returning a press release.",
      });
    }
  });

export const activityLogQuerySchema: z.ZodType<IActivityLogQueryParams> =
  z.object({
    user_id: z.string().trim().min(1).optional(),
    release_id: z.uuid("release_id must be a valid UUID.").optional(),
    action: z.string().trim().max(120).optional(),
    dateFrom: z.coerce.date().optional(),
    dateTo: z.coerce.date().optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  });
