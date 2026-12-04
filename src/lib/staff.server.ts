import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// The database decides: `has_role` reads the protected `user_roles` table for the session user.
export async function isStaff(client: SupabaseClient<Database>, userId: string): Promise<boolean> {
  const { data, error } = await client.rpc("has_role", { _user_id: userId, _role: "notary" });
  return error === null && data;
}
