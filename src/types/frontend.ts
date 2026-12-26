import type {
  ApprovalDecision,
  ReleaseStatus,
  Role,
  UserStatus,
} from "@/generated/prisma/enums";

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
}

export interface ApiEnvelope<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  meta?: PaginationMeta;
}

export interface UserSummary {
  user_id: string;
  full_name: string;
  email: string;
  role: Role;
}

export interface UserRecord extends UserSummary {
  status: UserStatus;
  created_at: string;
}

export interface CategoryRecord {
  category_id: string;
  category_name: string;
  description: string | null;
}

export interface DepartmentRecord {
  department_id: string;
  department_name: string;
}

export interface DistrictRecord {
  district_id: string;
  district_name: string;
}

export interface MasterDataBundle {
  categories: CategoryRecord[];
  departments: DepartmentRecord[];
  districts: DistrictRecord[];
}

export interface AttachmentRecord {
  attachment_id: string;
  release_id: string;
  file_name: string;
  storage_path: string;
  uploaded_by: string;
  uploaded_at: string;
  uploader?: UserSummary;
}

export interface ApprovalRecord {
  approval_id: string;
  release_id: string;
  approver_id: string;
  decision: ApprovalDecision;
  remarks: string | null;
  action_date: string;
  approver: UserSummary;
}

export interface PressReleaseRecord {
  release_id: string;
  reference_number: string;
  title: string;
  content: string;
  release_date: string;
  category_id: string;
  department_id: string;
  district_id: string;
  language: string;
  status: ReleaseStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
  category: CategoryRecord;
  department: DepartmentRecord;
  district: DistrictRecord;
  creator: UserSummary;
  attachments: AttachmentRecord[];
  approvals: ApprovalRecord[];
}

export interface ActivityLogRecord {
  log_id: string;
  user_id: string;
  release_id: string | null;
  action: string;
  action_time: string;
  user: UserSummary;
  pressRelease: {
    release_id: string;
    reference_number: string;
    title: string;
  } | null;
}

export interface DashboardReport {
  kpis: {
    total: number;
    draft: number;
    pending_review: number;
    returned: number;
    approved: number;
    published: number;
  };
  byCategory: { id: string; name: string; count: number }[];
  byDepartment: { id: string; name: string; count: number }[];
  byDistrict: { id: string; name: string; count: number }[];
  byMonth: { month: string; count: number }[];
}

export interface SignedUploadUrlResponse {
  attachment: AttachmentRecord;
  signed_url: string;
  token: string;
  storage_path: string;
  expires_in: number;
}

export interface SignedDownloadUrlResponse {
  signed_url: string;
  storage_path: string;
  file_name?: string;
  expires_in: number;
}
