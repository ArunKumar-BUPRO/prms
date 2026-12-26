import prisma from "@/lib/prisma";
import type {
  ICategory,
  ICreateCategoryDTO,
  ICreateDepartmentDTO,
  ICreateDistrictDTO,
  IDepartment,
  IDistrict,
  IMasterDataBundle,
  IUpdateCategoryDTO,
  IUpdateDepartmentDTO,
  IUpdateDistrictDTO,
} from "@/server/interfaces/master-data.interface";

export const masterDataDao = {
  async getAll(): Promise<IMasterDataBundle> {
    const [categories, departments, districts] = await Promise.all([
      prisma.category.findMany({ orderBy: { category_name: "asc" } }),
      prisma.department.findMany({ orderBy: { department_name: "asc" } }),
      prisma.district.findMany({ orderBy: { district_name: "asc" } }),
    ]);
    return { categories, departments, districts };
  },

  // Categories
  async findCategoryById(id: string): Promise<ICategory | null> {
    return prisma.category.findUnique({ where: { category_id: id } });
  },

  async createCategory(data: ICreateCategoryDTO): Promise<ICategory> {
    return prisma.category.create({
      data: {
        category_name: data.category_name,
        description: data.description ?? null,
      },
    });
  },

  async updateCategory(data: IUpdateCategoryDTO): Promise<ICategory> {
    return prisma.category.update({
      where: { category_id: data.id },
      data: {
        ...(data.category_name !== undefined
          ? { category_name: data.category_name }
          : {}),
        ...(data.description !== undefined
          ? { description: data.description }
          : {}),
      },
    });
  },

  async deleteCategory(id: string): Promise<void> {
    await prisma.category.delete({ where: { category_id: id } });
  },

  // Departments
  async findDepartmentById(id: string): Promise<IDepartment | null> {
    return prisma.department.findUnique({ where: { department_id: id } });
  },

  async createDepartment(data: ICreateDepartmentDTO): Promise<IDepartment> {
    return prisma.department.create({
      data: { department_name: data.department_name },
    });
  },

  async updateDepartment(data: IUpdateDepartmentDTO): Promise<IDepartment> {
    return prisma.department.update({
      where: { department_id: data.id },
      data: { department_name: data.department_name },
    });
  },

  async deleteDepartment(id: string): Promise<void> {
    await prisma.department.delete({ where: { department_id: id } });
  },

  // Districts
  async findDistrictById(id: string): Promise<IDistrict | null> {
    return prisma.district.findUnique({ where: { district_id: id } });
  },

  async createDistrict(data: ICreateDistrictDTO): Promise<IDistrict> {
    return prisma.district.create({
      data: { district_name: data.district_name },
    });
  },

  async updateDistrict(data: IUpdateDistrictDTO): Promise<IDistrict> {
    return prisma.district.update({
      where: { district_id: data.id },
      data: { district_name: data.district_name },
    });
  },

  async deleteDistrict(id: string): Promise<void> {
    await prisma.district.delete({ where: { district_id: id } });
  },
};
