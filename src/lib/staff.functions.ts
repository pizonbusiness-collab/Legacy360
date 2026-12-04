import { createServerFn } from "@tanstack/react-start";
import { setResponseStatus } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { isStaff } from "./staff.server";

// Only a real session passes the middleware: this confirmation is what unlocks plan editing.
export const getAccountAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => ({ account: context.userId !== "" }));

// No session is refused by the middleware; a session without the role gets 403.
export const getStaffAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ notary: boolean }> => {
    const notary = await isStaff(context.supabase, context.userId);
    if (!notary) {
      setResponseStatus(403);
    }
    return { notary };
  });
