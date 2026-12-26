import { attachmentController } from "@/server/controllers/attachment.controller";
import { authenticateRequest } from "@/server/controllers/auth.helper";

export async function POST(request: Request) {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  return attachmentController.createSignedUploadUrl(request, auth.actor);
}

export async function GET(request: Request) {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  return attachmentController.getSignedDownloadUrl(request);
}
