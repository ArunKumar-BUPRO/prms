import { Role, UserStatus } from "@/generated/prisma/enums";
import { activityLogDao } from "@/server/dao/activity-log.dao";
import { userDao } from "@/server/dao/user.dao";
import type { IAuthenticatedUser } from "@/server/interfaces/api.interface";
import type {
  IUpdateUserDTO,
  IUser,
  IUserQueryParams,
} from "@/server/interfaces/user.interface";
import { ServiceError } from "@/server/services/errors";

export const userService = {
  async syncFromAuth(authUser: {
    id: string;
    email: string;
    fullName?: string;
  }): Promise<IUser> {
    const existing = await userDao.findById(authUser.id);
    const derivedName =
      authUser.fullName?.trim() || authUser.email.split("@")[0] || "PRO User";

    if (existing) {
      return userDao.upsert({
        user_id: authUser.id,
        email: authUser.email,
        full_name: authUser.fullName?.trim() || existing.full_name,
      });
    }

    // Bootstrap the very first user as ADMIN; subsequent self-synced users default to CONTENT_STAFF.
    const totalUsers = await userDao.countUsers();
    const assignedRole = totalUsers === 0 ? Role.ADMIN : Role.CONTENT_STAFF;

    const created = await userDao.upsert({
      user_id: authUser.id,
      email: authUser.email,
      full_name: derivedName,
      role: assignedRole,
      status: UserStatus.ACTIVE,
    });

    await activityLogDao.create({
      user_id: created.user_id,
      release_id: null,
      action: `USER_SYNCED (${created.email}, role: ${created.role})`,
    });

    return created;
  },

  async getById(userId: string): Promise<IUser | null> {
    return userDao.findById(userId);
  },

  async list(
    params: IUserQueryParams
  ): Promise<{ items: IUser[]; total: number }> {
    return userDao.findMany(params);
  },

  async update(
    dto: IUpdateUserDTO,
    actor: IAuthenticatedUser
  ): Promise<IUser> {
    const target = await userDao.findById(dto.user_id);
    if (!target) {
      throw new ServiceError("User not found.", 404);
    }

    if (
      dto.user_id === actor.user_id &&
      (dto.status === UserStatus.INACTIVE ||
        (dto.role !== undefined && dto.role !== Role.ADMIN))
    ) {
      throw new ServiceError(
        "Administrators cannot deactivate or demote their own account.",
        409
      );
    }

    const updated = await userDao.update(dto);

    await activityLogDao.create({
      user_id: actor.user_id,
      release_id: null,
      action: `USER_UPDATED (${updated.email}, role: ${updated.role}, status: ${updated.status})`,
    });

    return updated;
  },
};
