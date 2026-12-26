export type MasterDataType = "category" | "department" | "district";

export interface ICategory {
  category_id: string;
  category_name: string;
  description: string | null;
}

export interface IDepartment {
  department_id: string;
  department_name: string;
}

export interface IDistrict {
  district_id: string;
  district_name: string;
}

export interface IMasterDataBundle {
  categories: ICategory[];
  departments: IDepartment[];
  districts: IDistrict[];
}

export interface ICreateCategoryDTO {
  category_name: string;
  description?: string | null;
}

export interface IUpdateCategoryDTO {
  id: string;
  category_name?: string;
  description?: string | null;
}

export interface ICreateDepartmentDTO {
  department_name: string;
}

export interface IUpdateDepartmentDTO {
  id: string;
  department_name: string;
}

export interface ICreateDistrictDTO {
  district_name: string;
}

export interface IUpdateDistrictDTO {
  id: string;
  district_name: string;
}

export interface IMasterDataCreateRequest {
  type: MasterDataType;
  name: string;
  description?: string | null;
}

export interface IMasterDataUpdateRequest {
  type: MasterDataType;
  id: string;
  name?: string;
  description?: string | null;
}

export interface IMasterDataDeleteRequest {
  type: MasterDataType;
  id: string;
}

export interface IReportCountByStatus {
  total: number;
  draft: number;
  pending_review: number;
  returned: number;
  approved: number;
  published: number;
}

export interface IReportGroupItem {
  id: string;
  name: string;
  count: number;
}

export interface IMonthlyReportItem {
  month: string;
  count: number;
}

export interface IDashboardReport {
  kpis: IReportCountByStatus;
  byCategory: IReportGroupItem[];
  byDepartment: IReportGroupItem[];
  byDistrict: IReportGroupItem[];
  byMonth: IMonthlyReportItem[];
}
