import { authenticateRequest } from "@/server/controllers/auth.helper";
import { pressReleaseController } from "@/server/controllers/press-release.controller";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  const { id } = await context.params;
  return pressReleaseController.getById(id);
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  const { id } = await context.params;
  return pressReleaseController.update(id, request, auth.actor);
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  const { id } = await context.params;
  return pressReleaseController.remove(id, auth.actor);
}
