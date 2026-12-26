import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { UserStatus } from "@/generated/prisma/enums";
import { createClient } from "@/lib/supabase/server";
import type {
  ApiResponse,
  IAuthenticatedUser,
} from "@/server/interfaces/api.interface";
import { userService } from "@/server/services/user.service";

export interface SupabaseSessionUser {
  id: string;
  email: string;
  fullName?: string;
}

export async function getSupabaseSessionUser(): Promise<
  | { user: SupabaseSessionUser; response?: undefined }
  | { user?: undefined; response: NextResponse<ApiResponse<never>> }
> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user || !user.email) {
      return {
        response: NextResponse.json(
          { success: false, error: "Authentication required." },
          { status: 401 }
        ),
      };
    }

    const metadata = user.user_metadata as Record<string, unknown> | undefined;
    const rawFullName =
      typeof metadata?.full_name === "string"
        ? metadata.full_name
        : typeof metadata?.name === "string"
          ? metadata.name
          : undefined;

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: rawFullName,
      },
    };
  } catch (error) {
    unstable_rethrow(error);
    console.error("[Auth Error]", error);
    return {
      response: NextResponse.json(
        { success: false, error: "Failed to verify authentication session." },
        { status: 401 }
      ),
    };
  }
}

export async function authenticateRequest(): Promise<
  | { actor: IAuthenticatedUser; response?: undefined }
  | { actor?: undefined; response: NextResponse<ApiResponse<never>> }
> {
  const session = await getSupabaseSessionUser();
  if (!session.user) {
    return { response: session.response };
  }

  try {
    const profile = await userService.getById(session.user.id);
    if (!profile) {
      return {
        response: NextResponse.json(
          {
            success: false,
            error:
              "User profile is not synced. Call POST /api/auth/sync first.",
          },
          { status: 403 }
        ),
      };
    }

    if (profile.status !== UserStatus.ACTIVE) {
      return {
        response: NextResponse.json(
          {
            success: false,
            error: "Your account is inactive. Contact an administrator.",
          },
          { status: 403 }
        ),
      };
    }

    return {
      actor: {
        user_id: profile.user_id,
        full_name: profile.full_name,
        email: profile.email,
        role: profile.role,
        status: profile.status,
      },
    };
  } catch (error) {
    console.error("[Profile Lookup Error]", error);
    return {
      response: NextResponse.json(
        { success: false, error: "Failed to load user profile." },
        { status: 500 }
      ),
    };
  }
}
