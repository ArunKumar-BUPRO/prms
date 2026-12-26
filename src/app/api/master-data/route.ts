import { authenticateRequest } from "@/server/controllers/auth.helper";
import { masterDataController } from "@/server/controllers/master-data.controller";

export async function GET() {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  return masterDataController.getAll();
}

export async function POST(request: Request) {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  return masterDataController.create(request, auth.actor);
}

export async function PATCH(request: Request) {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  return masterDataController.update(request, auth.actor);
}

export async function DELETE(request: Request) {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  return masterDataController.remove(request, auth.actor);
}
