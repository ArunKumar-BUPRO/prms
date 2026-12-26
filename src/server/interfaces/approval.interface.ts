import type { ApprovalDecision } from "@/generated/prisma/enums";
import type { IUserSummary } from "./user.interface";

export type WorkflowAction = "submit" | "approve" | "return" | "publish";

export interface IApproval {
  approval_id: string;
  release_id: string;
  approver_id: string;
  decision: ApprovalDecision;
  remarks: string | null;
  action_date: Date;
}

export interface IApprovalWithApprover extends IApproval {
  approver: IUserSummary;
}

export interface ICreateApprovalDTO {
  release_id: string;
  approver_id: string;
  decision: ApprovalDecision;
  remarks?: string | null;
}

export interface IWorkflowActionDTO {
  action: WorkflowAction;
  remarks?: string;
}
