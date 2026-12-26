import type { IPaginationQuery } from "./api.interface";
import type { IUserSummary } from "./user.interface";

export interface IActivityLog {
  log_id: string;
  user_id: string;
  release_id: string | null;
  action: string;
  action_time: Date;
}

export interface IActivityLogReleaseSummary {
  release_id: string;
  reference_number: string;
  title: string;
}

export interface IActivityLogWithRelations extends IActivityLog {
  user: IUserSummary;
  pressRelease: IActivityLogReleaseSummary | null;
}

export interface ICreateActivityLogDTO {
  user_id: string;
  release_id?: string | null;
  action: string;
}

export interface IActivityLogQueryParams extends IPaginationQuery {
  user_id?: string;
  release_id?: string;
  action?: string;
  dateFrom?: Date;
  dateTo?: Date;
}
