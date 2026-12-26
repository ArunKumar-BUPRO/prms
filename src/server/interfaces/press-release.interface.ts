import type { ReleaseStatus } from "@/generated/prisma/enums";
import type { IPaginationQuery } from "./api.interface";
import type { IApprovalWithApprover } from "./approval.interface";
import type { IAttachmentWithUploader } from "./attachment.interface";
import type { ICategory, IDepartment, IDistrict } from "./master-data.interface";
import type { IUserSummary } from "./user.interface";

export interface IPressRelease {
  release_id: string;
  reference_number: string;
  title: string;
  content: string;
  release_date: Date;
  category_id: string;
  department_id: string;
  district_id: string;
  language: string;
  status: ReleaseStatus;
  created_by: string;
  created_at: Date;
  updated_at: Date;
}

export interface IPressReleaseWithRelations extends IPressRelease {
  category: ICategory;
  department: IDepartment;
  district: IDistrict;
  creator: IUserSummary;
  attachments: IAttachmentWithUploader[];
  approvals: IApprovalWithApprover[];
}

export interface ICreatePressReleaseDTO {
  title: string;
  content: string;
  release_date: Date;
  category_id: string;
  department_id: string;
  district_id: string;
  language?: string;
}

export interface IUpdatePressReleaseDTO {
  title?: string;
  content?: string;
  release_date?: Date;
  category_id?: string;
  department_id?: string;
  district_id?: string;
  language?: string;
}

export interface IPressReleaseFilterParams extends IPaginationQuery {
  search?: string;
  reference_number?: string;
  status?: ReleaseStatus;
  category_id?: string;
  department_id?: string;
  district_id?: string;
  language?: string;
  dateFrom?: Date;
  dateTo?: Date;
}
