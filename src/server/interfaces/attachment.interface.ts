import type { IUserSummary } from "./user.interface";

export interface IAttachment {
  attachment_id: string;
  release_id: string;
  file_name: string;
  storage_path: string;
  uploaded_by: string;
  uploaded_at: Date;
}

export interface IAttachmentWithUploader extends IAttachment {
  uploader: IUserSummary;
}

export interface ICreateAttachmentDTO {
  release_id: string;
  file_name: string;
  storage_path: string;
  uploaded_by: string;
}

export interface ICreateSignedUploadUrlDTO {
  release_id: string;
  file_name: string;
  content_type?: string;
}

export interface ISignedUploadUrlResult {
  attachment: IAttachment;
  signed_url: string;
  token: string;
  storage_path: string;
  expires_in: number;
}

export interface ISignedDownloadUrlQuery {
  attachment_id?: string;
  storage_path?: string;
}

export interface ISignedDownloadUrlResult {
  signed_url: string;
  storage_path: string;
  file_name?: string;
  expires_in: number;
}
