import type { Role, UserStatus } from "@/generated/prisma/enums";
import type { IPaginationQuery } from "./api.interface";

export interface IUser {
  user_id: string;
  full_name: string;
  email: string;
  role: Role;
  status: UserStatus;
  created_at: Date;
}

export interface IUserSummary {
  user_id: string;
  full_name: string;
  email: string;
  role: Role;
}

export interface ISyncUserDTO {
  full_name?: string;
}

export interface IUpsertUserInput {
  user_id: string;
  full_name: string;
  email: string;
  role?: Role;
  status?: UserStatus;
}

export interface IUpdateUserDTO {
  user_id: string;
  role?: Role;
  status?: UserStatus;
  full_name?: string;
}

export interface IUserQueryParams extends IPaginationQuery {
  search?: string;
  role?: Role;
  status?: UserStatus;
}
