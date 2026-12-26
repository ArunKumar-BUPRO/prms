import { attachmentController } from "@/server/controllers/attachment.controller";
import { authenticateRequest } from "@/server/controllers/auth.helper";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  const { id } = await context.params;
  return attachmentController.remove(id, auth.actor);
}
