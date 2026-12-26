import { activityLogDao } from "@/server/dao/activity-log.dao";
import { masterDataDao } from "@/server/dao/master-data.dao";
import type { IAuthenticatedUser } from "@/server/interfaces/api.interface";
import type {
  ICategory,
  IDepartment,
  IDistrict,
  IMasterDataBundle,
  IMasterDataCreateRequest,
  IMasterDataDeleteRequest,
  IMasterDataUpdateRequest,
} from "@/server/interfaces/master-data.interface";
import { ServiceError } from "@/server/services/errors";

export const masterDataService = {
  async getAll(): Promise<IMasterDataBundle> {
    return masterDataDao.getAll();
  },

  async create(
    dto: IMasterDataCreateRequest,
    actor: IAuthenticatedUser
  ): Promise<ICategory | IDepartment | IDistrict> {
    let created: ICategory | IDepartment | IDistrict;

    switch (dto.type) {
      case "category":
        created = await masterDataDao.createCategory({
          category_name: dto.name,
          description: dto.description ?? null,
        });
        break;
      case "department":
        created = await masterDataDao.createDepartment({
          department_name: dto.name,
        });
        break;
      case "district":
        created = await masterDataDao.createDistrict({
          district_name: dto.name,
        });
        break;
      default:
        throw new ServiceError("Invalid master data type.", 400);
    }

    await activityLogDao.create({
      user_id: actor.user_id,
      release_id: null,
      action: `MASTER_DATA_CREATED (${dto.type}): ${dto.name}`,
    });

    return created;
  },

  async update(
    dto: IMasterDataUpdateRequest,
    actor: IAuthenticatedUser
  ): Promise<ICategory | IDepartment | IDistrict> {
    let updated: ICategory | IDepartment | IDistrict;

    switch (dto.type) {
      case "category":
        updated = await masterDataDao.updateCategory({
          id: dto.id,
          ...(dto.name !== undefined ? { category_name: dto.name } : {}),
          ...(dto.description !== undefined
            ? { description: dto.description }
            : {}),
        });
        break;
      case "department":
        if (!dto.name) {
          throw new ServiceError("name is required for updating a department.", 400);
        }
        updated = await masterDataDao.updateDepartment({
          id: dto.id,
          department_name: dto.name,
        });
        break;
      case "district":
        if (!dto.name) {
          throw new ServiceError("name is required for updating a district.", 400);
        }
        updated = await masterDataDao.updateDistrict({
          id: dto.id,
          district_name: dto.name,
        });
        break;
      default:
        throw new ServiceError("Invalid master data type.", 400);
    }

    await activityLogDao.create({
      user_id: actor.user_id,
      release_id: null,
      action: `MASTER_DATA_UPDATED (${dto.type}): ${dto.id}`,
    });

    return updated;
  },

  async remove(
    dto: IMasterDataDeleteRequest,
    actor: IAuthenticatedUser
  ): Promise<void> {
    switch (dto.type) {
      case "category":
        await masterDataDao.deleteCategory(dto.id);
        break;
      case "department":
        await masterDataDao.deleteDepartment(dto.id);
        break;
      case "district":
        await masterDataDao.deleteDistrict(dto.id);
        break;
      default:
        throw new ServiceError("Invalid master data type.", 400);
    }

    await activityLogDao.create({
      user_id: actor.user_id,
      release_id: null,
      action: `MASTER_DATA_DELETED (${dto.type}): ${dto.id}`,
    });
  },
};
