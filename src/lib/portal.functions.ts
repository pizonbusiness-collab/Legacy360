import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { searchPortal } from "./portal.server";

const portalSearchSchema = z.object({ query: z.string().trim().min(3).max(300) });

// Each search is paid: the middleware refuses any call without a signed-in session.
export const askPortal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input) => portalSearchSchema.parse(input))
  .handler(({ data }) => searchPortal(data.query));
