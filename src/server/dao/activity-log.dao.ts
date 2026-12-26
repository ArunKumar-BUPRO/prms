import prisma from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import type {
  IActivityLog,
  IActivityLogQueryParams,
  IActivityLogWithRelations,
  ICreateActivityLogDTO,
} from "@/server/interfaces/activity-log.interface";

const USER_SUMMARY_SELECT = {
  user_id: true,
  full_name: true,
  email: true,
  role: true,
} as const;

const RELEASE_SUMMARY_SELECT = {
  release_id: true,
  reference_number: true,
  title: true,
} as const;

export const activityLogDao = {
  async create(data: ICreateActivityLogDTO): Promise<IActivityLog> {
    return prisma.activityLog.create({
      data: {
        user_id: data.user_id,
        release_id: data.release_id ?? null,
        action: data.action,
      },
    });
  },

  async findMany(
    params: IActivityLogQueryParams
  ): Promise<{ items: IActivityLogWithRelations[]; total: number }> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 25;
    const skip = (page - 1) * limit;

    const where: Prisma.ActivityLogWhereInput = {};

    if (params.user_id) {
      where.user_id = params.user_id;
    }
    if (params.release_id) {
      where.release_id = params.release_id;
    }
    if (params.action) {
      where.action = { contains: params.action, mode: "insensitive" };
    }
    if (params.dateFrom || params.dateTo) {
      where.action_time = {};
      if (params.dateFrom) {
        where.action_time.gte = params.dateFrom;
      }
      if (params.dateTo) {
        where.action_time.lte = params.dateTo;
      }
    }

    const [items, total] = await Promise.all([
      prisma.activityLog.findMany({
        where,
        include: {
          user: { select: USER_SUMMARY_SELECT },
          pressRelease: { select: RELEASE_SUMMARY_SELECT },
        },
        orderBy: { action_time: "desc" },
        skip,
        take: limit,
      }),
      prisma.activityLog.count({ where }),
    ]);

    return { items, total };
  },
};
