import prisma from "@/lib/prisma";
import type {
  IApprovalWithApprover,
  ICreateApprovalDTO,
} from "@/server/interfaces/approval.interface";

const APPROVER_SELECT = {
  user_id: true,
  full_name: true,
  email: true,
  role: true,
} as const;

export const approvalDao = {
  async create(data: ICreateApprovalDTO): Promise<IApprovalWithApprover> {
    return prisma.approval.create({
      data: {
        release_id: data.release_id,
        approver_id: data.approver_id,
        decision: data.decision,
        remarks: data.remarks ?? null,
      },
      include: {
        approver: { select: APPROVER_SELECT },
      },
    });
  },

  async findByReleaseId(releaseId: string): Promise<IApprovalWithApprover[]> {
    return prisma.approval.findMany({
      where: { release_id: releaseId },
      include: {
        approver: { select: APPROVER_SELECT },
      },
      orderBy: { action_date: "asc" },
    });
  },
};
