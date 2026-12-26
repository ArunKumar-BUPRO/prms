import { authenticateRequest } from "@/server/controllers/auth.helper";
import { pressReleaseController } from "@/server/controllers/press-release.controller";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  const { id } = await context.params;
  return pressReleaseController.workflow(id, request, auth.actor);
}
