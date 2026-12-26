import { getSupabaseSessionUser } from "@/server/controllers/auth.helper";
import { userController } from "@/server/controllers/user.controller";

export async function POST(request: Request) {
  const auth = await getSupabaseSessionUser();
  if (!auth.user) {
    return auth.response;
  }
  return userController.sync(request, auth.user);
}
