import { createFileRoute } from "@tanstack/react-router";
import { LINA_SIGN_IN, linaQuestionSchema } from "@/lib/lina";

// Lina's answer as a plain-text stream, so the chat shows the first words while the rest is
// still being written. Each answer is paid, so only a valid session token gets one.
export const Route = createFileRoute("/api/lina")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { sessionUser } = await import("@/lib/session.server");
        if ((await sessionUser(request)) === null) {
          return Response.json({ error: LINA_SIGN_IN }, { status: 401 });
        }
        const payload: unknown = await request.json().catch(() => null);
        const parsed = linaQuestionSchema.safeParse(payload);
        if (!parsed.success) {
          return Response.json({ error: "Pergunta inválida." }, { status: 400 });
        }
        const { streamLinaAnswer } = await import("@/lib/lina.server");
        const reply = await streamLinaAnswer(parsed.data);
        if (reply.body === null) {
          return Response.json({ error: reply.error }, { status: 503 });
        }
        return new Response(reply.body, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Accel-Buffering": "no",
          },
        });
      },
    },
  },
});
