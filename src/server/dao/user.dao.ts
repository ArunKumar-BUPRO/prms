import prisma from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";
import type {
  IUpdateUserDTO,
  IUpsertUserInput,
  IUser,
  IUserQueryParams,
} from "@/server/interfaces/user.interface";

export const userDao = {
  async findById(userId: string): Promise<IUser | null> {
    return prisma.user.findUnique({ where: { user_id: userId } });
  },

  async findByEmail(email: string): Promise<IUser | null> {
    return prisma.user.findUnique({ where: { email } });
  },

  async countUsers(): Promise<number> {
    return prisma.user.count();
  },

  async upsert(data: IUpsertUserInput): Promise<IUser> {
    return prisma.user.upsert({
      where: { user_id: data.user_id },
      create: {
        user_id: data.user_id,
        full_name: data.full_name,
        email: data.email,
        ...(data.role !== undefined ? { role: data.role } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
      },
      update: {
        email: data.email,
        full_name: data.full_name,
      },
    });
  },

  async findMany(
    params: IUserQueryParams
  ): Promise<{ items: IUser[]; total: number }> {
    const page = params.page ?? 1;
    const limit = params.limit ?? 25;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {};

    if (params.role) {
      where.role = params.role;
    }
    if (params.status) {
      where.status = params.status;
    }
    if (params.search) {
      where.OR = [
        { full_name: { contains: params.search, mode: "insensitive" } },
        { email: { contains: params.search, mode: "insensitive" } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { created_at: "desc" },
        skip,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    return { items, total };
  },

  async update(data: IUpdateUserDTO): Promise<IUser> {
    return prisma.user.update({
      where: { user_id: data.user_id },
      data: {
        ...(data.role !== undefined ? { role: data.role } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.full_name !== undefined ? { full_name: data.full_name } : {}),
      },
    });
  },
};
