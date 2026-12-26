import { Role } from "@/generated/prisma/enums";
import type { IAuthenticatedUser } from "@/server/interfaces/api.interface";
import { workflowActionSchema } from "@/server/models/approval.schema";
import {
  createPressReleaseSchema,
  pressReleaseFilterSchema,
  releaseIdParamSchema,
  updatePressReleaseSchema,
} from "@/server/models/press-release.schema";
import { pressReleaseService } from "@/server/services/press-release.service";
import {
  assertRole,
  formatZodError,
  handleControllerError,
  jsonError,
  jsonSuccess,
  parseJsonBody,
  searchParamsToObject,
} from "./controller-utils";

export const pressReleaseController = {
  async list(request: Request) {
    try {
      const url = new URL(request.url);
      const parsed = pressReleaseFilterSchema.safeParse(
        searchParamsToObject(url.searchParams)
      );
      if (!parsed.success) {
        return jsonError(formatZodError(parsed.error), 400);
      }

      const page = parsed.data.page ?? 1;
      const limit = parsed.data.limit ?? 20;
      const { items, total } = await pressReleaseService.list({
        ...parsed.data,
        page,
        limit,
      });

      return jsonSuccess(items, 200, { total, page, limit });
    } catch (error) {
      return handleControllerError(error);
    }
  },

  async getById(id: string) {
    try {
      const parsedId = releaseIdParamSchema.safeParse(id);
      if (!parsedId.success) {
        return jsonError(formatZodError(parsedId.error), 400);
      }

      const release = await pressReleaseService.getById(parsedId.data);
      return jsonSuccess(release, 200);
    } catch (error) {
      return handleControllerError(error);
    }
  },

  async create(request: Request, actor: IAuthenticatedUser) {
    try {
      assertRole(actor, [Role.CONTENT_STAFF, Role.ADMIN]);

      const body = await parseJsonBody(request);
      const parsed = createPressReleaseSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(formatZodError(parsed.error), 400);
      }

      const created = await pressReleaseService.create(parsed.data, actor);
      return jsonSuccess(created, 201);
    } catch (error) {
      return handleControllerError(error);
    }
  },

  async update(id: string, request: Request, actor: IAuthenticatedUser) {
    try {
      assertRole(actor, [Role.CONTENT_STAFF, Role.ADMIN]);

      const parsedId = releaseIdParamSchema.safeParse(id);
      if (!parsedId.success) {
        return jsonError(formatZodError(parsedId.error), 400);
      }

      const body = await parseJsonBody(request);
      const parsed = updatePressReleaseSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(formatZodError(parsed.error), 400);
      }

      const updated = await pressReleaseService.update(
        parsedId.data,
        parsed.data,
        actor
      );
      return jsonSuccess(updated, 200);
    } catch (error) {
      return handleControllerError(error);
    }
  },

  async remove(id: string, actor: IAuthenticatedUser) {
    try {
      assertRole(actor, [Role.CONTENT_STAFF, Role.ADMIN]);

      const parsedId = releaseIdParamSchema.safeParse(id);
      if (!parsedId.success) {
        return jsonError(formatZodError(parsedId.error), 400);
      }

      await pressReleaseService.delete(parsedId.data, actor);
      return jsonSuccess({ deleted: true, release_id: parsedId.data }, 200);
    } catch (error) {
      return handleControllerError(error);
    }
  },

  async workflow(id: string, request: Request, actor: IAuthenticatedUser) {
    try {
      const parsedId = releaseIdParamSchema.safeParse(id);
      if (!parsedId.success) {
        return jsonError(formatZodError(parsedId.error), 400);
      }

      const body = await parseJsonBody(request);
      const parsed = workflowActionSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(formatZodError(parsed.error), 400);
      }

      const updated = await pressReleaseService.transitionWorkflow(
        parsedId.data,
        parsed.data,
        actor
      );
      return jsonSuccess(updated, 200);
    } catch (error) {
      return handleControllerError(error);
    }
  },
};
