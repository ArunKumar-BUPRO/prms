import { authenticateRequest } from "@/server/controllers/auth.helper";
import { reportController } from "@/server/controllers/report.controller";

export async function GET() {
  const auth = await authenticateRequest();
  if (!auth.actor) {
    return auth.response;
  }
  return reportController.getDashboardReport();
}
