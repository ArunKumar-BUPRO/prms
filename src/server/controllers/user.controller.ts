import { Role } from "@/generated/prisma/enums";
import type { IAuthenticatedUser } from "@/server/interfaces/api.interface";
import {
  syncUserSchema,
  updateUserSchema,
  userQuerySchema,
} from "@/server/models/user.schema";
import { userService } from "@/server/services/user.service";
import type { SupabaseSessionUser } from "./auth.helper";
import {
  assertRole,
  formatZodError,
  handleControllerError,
  jsonError,
  jsonSuccess,
  parseJsonBody,
  searchParamsToObject,
} from "./controller-utils";

export const userController = {
  async sync(request: Request, sessionUser: SupabaseSessionUser) {
    try {
      let body: unknown = {};
      const contentLength = request.headers.get("content-length");
      if (contentLength && contentLength !== "0") {
        body = await parseJsonBody(request);
      }

      const parsed = syncUserSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(formatZodError(parsed.error), 400);
      }

      const user = await userService.syncFromAuth({
        id: sessionUser.id,
        email: sessionUser.email,
        fullName: parsed.data.full_name ?? sessionUser.fullName,
      });

      return jsonSuccess(user, 200);
    } catch (error) {
      return handleControllerError(error);
    }
  },

  async list(request: Request, actor: IAuthenticatedUser) {
    try {
      assertRole(actor, [Role.ADMIN]);

      const url = new URL(request.url);
      const parsed = userQuerySchema.safeParse(
        searchParamsToObject(url.searchParams)
      );
      if (!parsed.success) {
        return jsonError(formatZodError(parsed.error), 400);
      }

      const page = parsed.data.page ?? 1;
      const limit = parsed.data.limit ?? 25;
      const { items, total } = await userService.list({
        ...parsed.data,
        page,
        limit,
      });

      return jsonSuccess(items, 200, { total, page, limit });
    } catch (error) {
      return handleControllerError(error);
    }
  },

  async update(request: Request, actor: IAuthenticatedUser) {
    try {
      assertRole(actor, [Role.ADMIN]);

      const body = await parseJsonBody(request);
      const parsed = updateUserSchema.safeParse(body);
      if (!parsed.success) {
        return jsonError(formatZodError(parsed.error), 400);
      }

      const updated = await userService.update(parsed.data, actor);
      return jsonSuccess(updated, 200);
    } catch (error) {
      return handleControllerError(error);
    }
  },
};
