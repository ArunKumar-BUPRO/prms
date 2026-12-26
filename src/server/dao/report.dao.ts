import prisma from "@/lib/prisma";
import { ReleaseStatus } from "@/generated/prisma/enums";
import type { IDashboardReport } from "@/server/interfaces/master-data.interface";

export const reportDao = {
  async getDashboardReport(): Promise<IDashboardReport> {
    const [
      statusGroups,
      categories,
      departments,
      districts,
      categoryGroups,
      departmentGroups,
      districtGroups,
      releaseDates,
    ] = await Promise.all([
      prisma.pressRelease.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      prisma.category.findMany({ orderBy: { category_name: "asc" } }),
      prisma.department.findMany({ orderBy: { department_name: "asc" } }),
      prisma.district.findMany({ orderBy: { district_name: "asc" } }),
      prisma.pressRelease.groupBy({
        by: ["category_id"],
        _count: { _all: true },
      }),
      prisma.pressRelease.groupBy({
        by: ["department_id"],
        _count: { _all: true },
      }),
      prisma.pressRelease.groupBy({
        by: ["district_id"],
        _count: { _all: true },
      }),
      prisma.pressRelease.findMany({
        select: { release_date: true },
        orderBy: { release_date: "asc" },
      }),
    ]);

    const statusCountMap = new Map<ReleaseStatus, number>();
    let total = 0;
    for (const row of statusGroups) {
      statusCountMap.set(row.status, row._count._all);
      total += row._count._all;
    }

    const categoryCountMap = new Map(
      categoryGroups.map((g) => [g.category_id, g._count._all])
    );
    const departmentCountMap = new Map(
      departmentGroups.map((g) => [g.department_id, g._count._all])
    );
    const districtCountMap = new Map(
      districtGroups.map((g) => [g.district_id, g._count._all])
    );

    const monthCountMap = new Map<string, number>();
    for (const row of releaseDates) {
      const year = row.release_date.getUTCFullYear();
      const month = String(row.release_date.getUTCMonth() + 1).padStart(2, "0");
      const key = `${year}-${month}`;
      monthCountMap.set(key, (monthCountMap.get(key) ?? 0) + 1);
    }

    return {
      kpis: {
        total,
        draft: statusCountMap.get(ReleaseStatus.DRAFT) ?? 0,
        pending_review: statusCountMap.get(ReleaseStatus.PENDING_REVIEW) ?? 0,
        returned: statusCountMap.get(ReleaseStatus.RETURNED) ?? 0,
        approved: statusCountMap.get(ReleaseStatus.APPROVED) ?? 0,
        published: statusCountMap.get(ReleaseStatus.PUBLISHED) ?? 0,
      },
      byCategory: categories.map((c) => ({
        id: c.category_id,
        name: c.category_name,
        count: categoryCountMap.get(c.category_id) ?? 0,
      })),
      byDepartment: departments.map((d) => ({
        id: d.department_id,
        name: d.department_name,
        count: departmentCountMap.get(d.department_id) ?? 0,
      })),
      byDistrict: districts.map((d) => ({
        id: d.district_id,
        name: d.district_name,
        count: districtCountMap.get(d.district_id) ?? 0,
      })),
      byMonth: Array.from(monthCountMap.entries()).map(([month, count]) => ({
        month,
        count,
      })),
    };
  },
};
