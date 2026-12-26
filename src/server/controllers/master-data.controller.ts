import { Role } from "@/generated/prisma/enums";
import type { IAuthenticatedUser } from "@/server/interfaces/api.interface";
import {
  masterDataCreateSchema,
  masterDataDeleteSchema,
  masterDataUpdateSchema,
} from "@/server/models/master-data.schema";
import { masterDataService } from "@/server/services/master-data.service";
import {
  assertRole,
  formatZodError,
  handleControllerError,
  jsonError,
  jsonSuccess,
  parseJsonBody,
  searchParamsToObject,
} from "./controller-utils";

export const masterDataController = {
  async getAll() {
    try {
      const data = await masterDataService.getAll();
      return jsonSuccess(data, 200);
    } catch (error) {
      return handleControllerError(error);
    }
  },

  async create(request: Request, actor: IAuthenticatedUser) {
    try {
      assertRole(actor, [Role.ADMIN]);

      const body = await parseJsonBody(request);
      const parsed = masterDataCreateSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(formatZodError(parsed.error), 400);
      }

      const created = await masterDataService.create(parsed.data, actor);
      return jsonSuccess(created, 201);
    } catch (error) {
      return handleControllerError(error);
    }
  },

  async update(request: Request, actor: IAuthenticatedUser) {
    try {
      assertRole(actor, [Role.ADMIN]);

      const body = await parseJsonBody(request);
      const parsed = masterDataUpdateSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(formatZodError(parsed.error), 400);
      }

      const updated = await masterDataService.update(parsed.data, actor);
      return jsonSuccess(updated, 200);
    } catch (error) {
      return handleControllerError(error);
    }
  },

  async remove(request: Request, actor: IAuthenticatedUser) {
    try {
      assertRole(actor, [Role.ADMIN]);

      const url = new URL(request.url);
      const queryObj = searchParamsToObject(url.searchParams);
      const rawInput =
        queryObj.type || queryObj.id ? queryObj : await parseJsonBody(request);

      const parsed = masterDataDeleteSchema.safeParse(rawInput);
      if (!parsed.success) {
        return jsonError(formatZodError(parsed.error), 400);
      }

      await masterDataService.remove(parsed.data, actor);
      return jsonSuccess(
        { deleted: true, type: parsed.data.type, id: parsed.data.id },
        200
      );
    } catch (error) {
      return handleControllerError(error);
    }
  },
};
