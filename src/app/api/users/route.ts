import { authenticateRequest } from "@/server/controllers/auth.helper";
import { userController } from "@/server/controllers/user.controller";

export async function GET(request: Request) {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  return userController.list(request, auth.actor);
}

export async function PATCH(request: Request) {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  return userController.update(request, auth.actor);
}
