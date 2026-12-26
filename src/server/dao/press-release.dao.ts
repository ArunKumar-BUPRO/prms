import prisma from "@/lib/prisma";
import type { Prisma, ReleaseStatus } from "@/generated/prisma/client";
import type {
  ICreatePressReleaseDTO,
  IPressReleaseFilterParams,
  IPressReleaseWithRelations,
  IUpdatePressReleaseDTO,
} from "@/server/interfaces/press-release.interface";

const USER_SUMMARY_SELECT = {
  user_id: true,
  full_name: true,
  email: true,
  role: true,
} as const;

export const PRESS_RELEASE_INCLUDE = {
  category: true,
  department: true,
  district: true,
  creator: { select: USER_SUMMARY_SELECT },
  attachments: {
    include: { uploader: { select: USER_SUMMARY_SELECT } },
    orderBy: { uploaded_at: "asc" as const },
  },
  approvals: {
    include: { approver: { select: USER_SUMMARY_SELECT } },
    orderBy: { action_date: "asc" as const },
  },
} as const;

export const pressReleaseDao = {
  async findMany(
    filters: IPressReleaseFilterParams
  ): Promise<{ items: IPressReleaseWithRelations[]; total: number }> {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.PressReleaseWhereInput = {};

    if (filters.status) {
      where.status = filters.status;
    }
    if (filters.category_id) {
      where.category_id = filters.category_id;
    }
    if (filters.department_id) {
      where.department_id = filters.department_id;
    }
    if (filters.district_id) {
      where.district_id = filters.district_id;
    }
    if (filters.language) {
      where.language = { equals: filters.language, mode: "insensitive" };
    }
    if (filters.reference_number) {
      where.reference_number = {
        contains: filters.reference_number,
        mode: "insensitive",
      };
    }
    if (filters.search) {
      where.OR = [
        { title: { contains: filters.search, mode: "insensitive" } },
        { content: { contains: filters.search, mode: "insensitive" } },
        {
          reference_number: {
            contains: filters.search,
            mode: "insensitive",
          },
        },
      ];
    }
    if (filters.dateFrom || filters.dateTo) {
      where.release_date = {};
      if (filters.dateFrom) {
        where.release_date.gte = filters.dateFrom;
      }
      if (filters.dateTo) {
        where.release_date.lte = filters.dateTo;
      }
    }

    const [items, total] = await Promise.all([
      prisma.pressRelease.findMany({
        where,
        include: PRESS_RELEASE_INCLUDE,
        orderBy: [{ created_at: "desc" }],
        skip,
        take: limit,
      }),
      prisma.pressRelease.count({ where }),
    ]);

    return { items, total };
  },

  async findById(
    releaseId: string
  ): Promise<IPressReleaseWithRelations | null> {
    return prisma.pressRelease.findUnique({
      where: { release_id: releaseId },
      include: PRESS_RELEASE_INCLUDE,
    });
  },

  async findByReferenceNumber(
    referenceNumber: string
  ): Promise<IPressReleaseWithRelations | null> {
    return prisma.pressRelease.findUnique({
      where: { reference_number: referenceNumber },
      include: PRESS_RELEASE_INCLUDE,
    });
  },

  async findReferenceNumbersByPrefix(prefix: string): Promise<string[]> {
    const records = await prisma.pressRelease.findMany({
      where: { reference_number: { startsWith: prefix } },
      select: { reference_number: true },
    });
    return records.map((r) => r.reference_number);
  },

  async create(
    data: ICreatePressReleaseDTO & {
      reference_number: string;
      created_by: string;
      status: ReleaseStatus;
    }
  ): Promise<IPressReleaseWithRelations> {
    return prisma.pressRelease.create({
      data: {
        reference_number: data.reference_number,
        title: data.title,
        content: data.content,
        release_date: data.release_date,
        category_id: data.category_id,
        department_id: data.department_id,
        district_id: data.district_id,
        language: data.language ?? "English",
        status: data.status,
        created_by: data.created_by,
      },
      include: PRESS_RELEASE_INCLUDE,
    });
  },

  async update(
    releaseId: string,
    data: IUpdatePressReleaseDTO
  ): Promise<IPressReleaseWithRelations> {
    return prisma.pressRelease.update({
      where: { release_id: releaseId },
      data,
      include: PRESS_RELEASE_INCLUDE,
    });
  },

  async updateStatus(
    releaseId: string,
    status: ReleaseStatus
  ): Promise<IPressReleaseWithRelations> {
    return prisma.pressRelease.update({
      where: { release_id: releaseId },
      data: { status },
      include: PRESS_RELEASE_INCLUDE,
    });
  },

  async delete(releaseId: string): Promise<void> {
    await prisma.pressRelease.delete({
      where: { release_id: releaseId },
    });
  },
};
