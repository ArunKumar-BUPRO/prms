import { ApprovalDecision, ReleaseStatus, Role } from "@/generated/prisma/enums";
import { activityLogDao } from "@/server/dao/activity-log.dao";
import { approvalDao } from "@/server/dao/approval.dao";
import { masterDataDao } from "@/server/dao/master-data.dao";
import { pressReleaseDao } from "@/server/dao/press-release.dao";
import type { IAuthenticatedUser } from "@/server/interfaces/api.interface";
import type { IWorkflowActionDTO } from "@/server/interfaces/approval.interface";
import type {
  ICreatePressReleaseDTO,
  IPressReleaseFilterParams,
  IPressReleaseWithRelations,
  IUpdatePressReleaseDTO,
} from "@/server/interfaces/press-release.interface";
import {
  isPrismaUniqueError,
  ServiceError,
} from "@/server/services/errors";

const MAX_REF_RETRIES = 5;

async function generateNextReferenceNumber(releaseDate: Date): Promise<string> {
  const year = releaseDate.getUTCFullYear();
  const prefix = `PRO/${year}/`;
  const existing = await pressReleaseDao.findReferenceNumbersByPrefix(prefix);

  let maxSeq = 0;
  for (const ref of existing) {
    const suffix = ref.slice(prefix.length);
    const num = Number.parseInt(suffix, 10);
    if (Number.isFinite(num) && num > maxSeq) {
      maxSeq = num;
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

async function assertMasterDataExists(input: {
  category_id?: string;
  department_id?: string;
  district_id?: string;
}): Promise<void> {
  const checks: Promise<unknown>[] = [];

  if (input.category_id) {
    checks.push(
      masterDataDao.findCategoryById(input.category_id).then((found) => {
        if (!found) {
          throw new ServiceError("Selected category does not exist.", 400);
        }
      })
    );
  }
  if (input.department_id) {
    checks.push(
      masterDataDao.findDepartmentById(input.department_id).then((found) => {
        if (!found) {
          throw new ServiceError("Selected department does not exist.", 400);
        }
      })
    );
  }
  if (input.district_id) {
    checks.push(
      masterDataDao.findDistrictById(input.district_id).then((found) => {
        if (!found) {
          throw new ServiceError("Selected district does not exist.", 400);
        }
      })
    );
  }

  await Promise.all(checks);
}

export const pressReleaseService = {
  async list(
    filters: IPressReleaseFilterParams
  ): Promise<{ items: IPressReleaseWithRelations[]; total: number }> {
    return pressReleaseDao.findMany(filters);
  },

  async getById(releaseId: string): Promise<IPressReleaseWithRelations> {
    const release = await pressReleaseDao.findById(releaseId);
    if (!release) {
      throw new ServiceError("Press release not found.", 404);
    }
    return release;
  },

  async create(
    dto: ICreatePressReleaseDTO,
    actor: IAuthenticatedUser
  ): Promise<IPressReleaseWithRelations> {
    await assertMasterDataExists({
      category_id: dto.category_id,
      department_id: dto.department_id,
      district_id: dto.district_id,
    });

    let created: IPressReleaseWithRelations | null = null;
    for (let attempt = 0; attempt < MAX_REF_RETRIES; attempt++) {
      const reference_number = await generateNextReferenceNumber(
        dto.release_date
      );
      try {
        created = await pressReleaseDao.create({
          ...dto,
          reference_number,
          created_by: actor.user_id,
          status: ReleaseStatus.DRAFT,
        });
        break;
      } catch (error) {
        if (isPrismaUniqueError(error) && attempt < MAX_REF_RETRIES - 1) {
          continue;
        }
        throw error;
      }
    }

    if (!created) {
      throw new ServiceError(
        "Failed to generate a unique reference number. Please try again.",
        409
      );
    }

    await activityLogDao.create({
      user_id: actor.user_id,
      release_id: created.release_id,
      action: `CREATED press release ${created.reference_number} (DRAFT)`,
    });

    return created;
  },

  async update(
    releaseId: string,
    dto: IUpdatePressReleaseDTO,
    actor: IAuthenticatedUser
  ): Promise<IPressReleaseWithRelations> {
    const existing = await pressReleaseDao.findById(releaseId);
    if (!existing) {
      throw new ServiceError("Press release not found.", 404);
    }

    if (
      existing.status !== ReleaseStatus.DRAFT &&
      existing.status !== ReleaseStatus.RETURNED
    ) {
      throw new ServiceError(
        `Cannot edit a press release in ${existing.status} status. Only DRAFT or RETURNED releases can be edited.`,
        409
      );
    }

    await assertMasterDataExists({
      category_id: dto.category_id,
      department_id: dto.department_id,
      district_id: dto.district_id,
    });

    const updated = await pressReleaseDao.update(releaseId, dto);

    await activityLogDao.create({
      user_id: actor.user_id,
      release_id: updated.release_id,
      action: `UPDATED press release ${updated.reference_number}`,
    });

    return updated;
  },

  async delete(releaseId: string, actor: IAuthenticatedUser): Promise<void> {
    const existing = await pressReleaseDao.findById(releaseId);
    if (!existing) {
      throw new ServiceError("Press release not found.", 404);
    }

    if (
      actor.role !== Role.ADMIN &&
      existing.status !== ReleaseStatus.DRAFT &&
      existing.status !== ReleaseStatus.RETURNED
    ) {
      throw new ServiceError(
        "Only DRAFT or RETURNED press releases can be deleted by content staff.",
        403
      );
    }

    // Record audit entry before deletion so ON DELETE SET NULL keeps the log.
    await activityLogDao.create({
      user_id: actor.user_id,
      release_id: existing.release_id,
      action: `DELETED press release ${existing.reference_number} (${existing.title})`,
    });

    await pressReleaseDao.delete(releaseId);
  },

  async transitionWorkflow(
    releaseId: string,
    dto: IWorkflowActionDTO,
    actor: IAuthenticatedUser
  ): Promise<IPressReleaseWithRelations> {
    const existing = await pressReleaseDao.findById(releaseId);
    if (!existing) {
      throw new ServiceError("Press release not found.", 404);
    }

    switch (dto.action) {
      case "submit": {
        if (
          actor.role !== Role.CONTENT_STAFF &&
          actor.role !== Role.ADMIN
        ) {
          throw new ServiceError(
            "Only CONTENT_STAFF or ADMIN can submit press releases for review.",
            403
          );
        }
        if (
          existing.status !== ReleaseStatus.DRAFT &&
          existing.status !== ReleaseStatus.RETURNED
        ) {
          throw new ServiceError(
            `Cannot submit a release in ${existing.status} status. Only DRAFT or RETURNED releases can be submitted.`,
            409
          );
        }

        const updated = await pressReleaseDao.updateStatus(
          releaseId,
          ReleaseStatus.PENDING_REVIEW
        );
        await activityLogDao.create({
          user_id: actor.user_id,
          release_id: releaseId,
          action: `SUBMITTED press release ${existing.reference_number} for review`,
        });
        return updated;
      }

      case "approve": {
        if (actor.role !== Role.APPROVER && actor.role !== Role.ADMIN) {
          throw new ServiceError(
            "Only APPROVER or ADMIN can approve press releases.",
            403
          );
        }
        if (existing.status !== ReleaseStatus.PENDING_REVIEW) {
          throw new ServiceError(
            `Cannot approve a release in ${existing.status} status. Only PENDING_REVIEW releases can be approved.`,
            409
          );
        }

        await approvalDao.create({
          release_id: releaseId,
          approver_id: actor.user_id,
          decision: ApprovalDecision.APPROVED,
          remarks: dto.remarks ?? null,
        });
        const updated = await pressReleaseDao.updateStatus(
          releaseId,
          ReleaseStatus.APPROVED
        );
        await activityLogDao.create({
          user_id: actor.user_id,
          release_id: releaseId,
          action: `APPROVED press release ${existing.reference_number}${
            dto.remarks ? ` — Remarks: ${dto.remarks}` : ""
          }`,
        });
        return updated;
      }

      case "return": {
        if (actor.role !== Role.APPROVER && actor.role !== Role.ADMIN) {
          throw new ServiceError(
            "Only APPROVER or ADMIN can return press releases.",
            403
          );
        }
        if (existing.status !== ReleaseStatus.PENDING_REVIEW) {
          throw new ServiceError(
            `Cannot return a release in ${existing.status} status. Only PENDING_REVIEW releases can be returned.`,
            409
          );
        }
        if (!dto.remarks || !dto.remarks.trim()) {
          throw new ServiceError(
            "Remarks are mandatory when returning a press release.",
            400
          );
        }

        const remarks = dto.remarks.trim();
        await approvalDao.create({
          release_id: releaseId,
          approver_id: actor.user_id,
          decision: ApprovalDecision.RETURNED,
          remarks,
        });
        const updated = await pressReleaseDao.updateStatus(
          releaseId,
          ReleaseStatus.RETURNED
        );
        await activityLogDao.create({
          user_id: actor.user_id,
          release_id: releaseId,
          action: `RETURNED press release ${existing.reference_number} — Remarks: ${remarks}`,
        });
        return updated;
      }

      case "publish": {
        if (actor.role !== Role.APPROVER && actor.role !== Role.ADMIN) {
          throw new ServiceError(
            "Only APPROVER or ADMIN can publish approved press releases.",
            403
          );
        }
        if (existing.status !== ReleaseStatus.APPROVED) {
          throw new ServiceError(
            `Cannot publish a release in ${existing.status} status. Only APPROVED releases can be published.`,
            409
          );
        }

        const updated = await pressReleaseDao.updateStatus(
          releaseId,
          ReleaseStatus.PUBLISHED
        );
        await activityLogDao.create({
          user_id: actor.user_id,
          release_id: releaseId,
          action: `PUBLISHED press release ${existing.reference_number}`,
        });
        return updated;
      }

      default:
        throw new ServiceError("Unsupported workflow action.", 400);
    }
  },
};
