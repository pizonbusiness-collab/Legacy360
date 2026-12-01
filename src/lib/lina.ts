export const linaAiReminder =
  "Lembre-se: sou uma inteligência artificial em ambiente de simulação e posso cometer erros. Minhas explicações têm caráter educativo e não substituem a orientação de um tabelião, advogado ou especialista oficial.";

const casualTag = "[CONVERSA]";
const technicalTag = "[TECNICA]";

// The model opens each answer with a marker. Only an explicit casual marker skips the
// reminder, so a missing or unexpected marker still gets it.
export function finishLinaAnswer(raw: string): string {
  const text = raw.trim();
  const casual = text.startsWith(casualTag);
  const body = text.replaceAll(casualTag, "").replaceAll(technicalTag, "").trim();
  if (body === "") {
    return "";
  }
  return casual ? body : `${body}\n\n${linaAiReminder}`;
}
