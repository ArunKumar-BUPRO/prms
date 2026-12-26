import { activityLogDao } from "@/server/dao/activity-log.dao";
import { reportDao } from "@/server/dao/report.dao";
import type {
  IActivityLogQueryParams,
  IActivityLogWithRelations,
} from "@/server/interfaces/activity-log.interface";
import type { IDashboardReport } from "@/server/interfaces/master-data.interface";

export const reportService = {
  async getDashboardReport(): Promise<IDashboardReport> {
    return reportDao.getDashboardReport();
  },
};

export const activityLogService = {
  async list(
    params: IActivityLogQueryParams
  ): Promise<{ items: IActivityLogWithRelations[]; total: number }> {
    return activityLogDao.findMany(params);
  },
};
