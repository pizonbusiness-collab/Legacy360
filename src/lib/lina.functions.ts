import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { answerLinaQuestion } from "./lina.server";

const linaQuestionSchema = z.object({
  question: z.string().trim().min(2).max(600),
  history: z
    .array(z.object({ from: z.enum(["lina", "user"]), text: z.string().max(3000) }))
    .max(20),
  screen: z.string().max(3000),
});

export const askLina = createServerFn({ method: "POST" })
  .validator((input) => linaQuestionSchema.parse(input))
  .handler(({ data }) => answerLinaQuestion(data.question, data.history, data.screen));
