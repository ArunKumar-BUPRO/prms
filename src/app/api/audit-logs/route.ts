import { authenticateRequest } from "@/server/controllers/auth.helper";
import { activityLogController } from "@/server/controllers/report.controller";

export async function GET(request: Request) {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  return activityLogController.list(request, auth.actor);
}
