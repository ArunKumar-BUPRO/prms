import { authenticateRequest } from "@/server/controllers/auth.helper";
import { pressReleaseController } from "@/server/controllers/press-release.controller";

export async function GET(request: Request) {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  return pressReleaseController.list(request);
}

export async function POST(request: Request) {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  return pressReleaseController.create(request, auth.actor);
}
