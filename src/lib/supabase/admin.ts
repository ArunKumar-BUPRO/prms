import { createClient, type SupabaseClient } from "@supabase/supabase-js";

if (typeof window !== "undefined") {
  throw new Error(
    "SECURITY VIOLATION: src/lib/supabase/admin.ts must never be imported in a browser/client bundle."
  );
}

export const ATTACHMENTS_BUCKET = "pro-attachments";

const globalForSupabaseAdmin = globalThis as unknown as {
  supabaseAdmin?: SupabaseClient;
};

function createAdminClient(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error(
      "SECURITY VIOLATION: Supabase admin client is strictly server-only."
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables."
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export function getSupabaseAdmin(): SupabaseClient {
  if (!globalForSupabaseAdmin.supabaseAdmin) {
    globalForSupabaseAdmin.supabaseAdmin = createAdminClient();
  }
  return globalForSupabaseAdmin.supabaseAdmin;
}
