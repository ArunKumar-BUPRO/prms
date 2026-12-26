import { Role } from "@/generated/prisma/enums";
import type { IAuthenticatedUser } from "@/server/interfaces/api.interface";
import { activityLogQuerySchema } from "@/server/models/approval.schema";
import {
  activityLogService,
  reportService,
} from "@/server/services/report.service";
import {
  assertRole,
  formatZodError,
  handleControllerError,
  jsonError,
  jsonSuccess,
  searchParamsToObject,
} from "./controller-utils";

export const reportController = {
  async getDashboardReport() {
    try {
      const report = await reportService.getDashboardReport();
      return jsonSuccess(report, 200);
    } catch (error) {
      return handleControllerError(error);
    }
  },
};

export const activityLogController = {
  async list(request: Request, actor: IAuthenticatedUser) {
    try {
      assertRole(actor, [Role.ADMIN, Role.APPROVER]);

      const url = new URL(request.url);
      const parsed = activityLogQuerySchema.safeParse(
        searchParamsToObject(url.searchParams)
      );
      if (!parsed.success) {
        return jsonError(formatZodError(parsed.error), 400);
      }

      const page = parsed.data.page ?? 1;
      const limit = parsed.data.limit ?? 25;
      const { items, total } = await activityLogService.list({
        ...parsed.data,
        page,
        limit,
      });

      return jsonSuccess(items, 200, { total, page, limit });
    } catch (error) {
      return handleControllerError(error);
    }
  },
};
