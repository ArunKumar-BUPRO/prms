import type { Role, UserStatus } from "@/generated/prisma/enums";

export interface IPaginationMeta {
  total: number;
  page: number;
  limit: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  meta?: IPaginationMeta;
}

export interface IPaginationQuery {
  page?: number;
  limit?: number;
}

export interface IAuthenticatedUser {
  user_id: string;
  full_name: string;
  email: string;
  role: Role;
  status: UserStatus;
}
