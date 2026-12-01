import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { answerLinaQuestion } from "./lina.server";

const linaQuestionSchema = z.object({
  question: z.string().trim().min(2).max(400),
  history: z.array(z.object({ from: z.enum(["lina", "user"]), text: z.string().max(1200) })).max(8),
});

export const askLina = createServerFn({ method: "POST" })
  .validator((input) => linaQuestionSchema.parse(input))
  .handler(({ data }) => answerLinaQuestion(data.question, data.history));
