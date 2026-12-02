import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

// Hourly reading of the public news feeds, called only by the managed schedule.
export const Route = createFileRoute("/api/public/jobs/boletim")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure !== null) {
          return authFailure;
        }
        const { refreshBoletim } = await import("@/lib/boletim.server");
        const result = await refreshBoletim();
        return Response.json({ success: true, ...result });
      },
    },
  },
});
