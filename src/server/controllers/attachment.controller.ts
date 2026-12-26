import { Role } from "@/generated/prisma/enums";
import type { IAuthenticatedUser } from "@/server/interfaces/api.interface";
import {
  attachmentIdParamSchema,
  createSignedUploadUrlSchema,
  signedDownloadUrlQuerySchema,
} from "@/server/models/attachment.schema";
import { attachmentService } from "@/server/services/attachment.service";
import {
  assertRole,
  formatZodError,
  handleControllerError,
  jsonError,
  jsonSuccess,
  parseJsonBody,
  searchParamsToObject,
} from "./controller-utils";

export const attachmentController = {
  async createSignedUploadUrl(request: Request, actor: IAuthenticatedUser) {
    try {
      assertRole(actor, [Role.CONTENT_STAFF, Role.ADMIN]);

      const body = await parseJsonBody(request);
      const parsed = createSignedUploadUrlSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(formatZodError(parsed.error), 400);
      }

      const result = await attachmentService.createSignedUploadUrl(
        parsed.data,
        actor
      );
      return jsonSuccess(result, 201);
    } catch (error) {
      return handleControllerError(error);
    }
  },

  async getSignedDownloadUrl(request: Request) {
    try {
      const url = new URL(request.url);
      const parsed = signedDownloadUrlQuerySchema.safeParse(
        searchParamsToObject(url.searchParams)
      );
      if (!parsed.success) {
        return jsonError(formatZodError(parsed.error), 400);
      }

      const result = await attachmentService.getSignedDownloadUrl(parsed.data);
      return jsonSuccess(result, 200);
    } catch (error) {
      return handleControllerError(error);
    }
  },

  async remove(id: string, actor: IAuthenticatedUser) {
    try {
      assertRole(actor, [Role.CONTENT_STAFF, Role.ADMIN]);

      const parsedId = attachmentIdParamSchema.safeParse(id);
      if (!parsedId.success) {
        return jsonError(formatZodError(parsedId.error), 400);
      }

      await attachmentService.deleteAttachment(parsedId.data, actor);
      return jsonSuccess({ deleted: true, attachment_id: parsedId.data }, 200);
    } catch (error) {
      return handleControllerError(error);
    }
  },
};
