import { describe, expect, it } from "vitest";
import { finishLinaAnswer, linaAiReminder } from "@/lib/lina";

describe("Lembrete de IA da Lina", () => {
  it("usa exatamente o texto definido", () => {
    expect(linaAiReminder).toBe(
      "Lembre-se: sou uma inteligência artificial em ambiente de simulação e posso cometer erros. Minhas explicações têm caráter educativo e não substituem a orientação de um tabelião, advogado ou especialista oficial.",
    );
  });
  it("acrescenta o lembrete a respostas técnicas, jurídicas ou complexas", () => {
    const answer = finishLinaAnswer("[TECNICA]\nO SHA-256 é uma impressão digital do registro.");
    expect(answer.startsWith("O SHA-256 é uma impressão digital do registro.")).toBe(true);
    expect(answer.endsWith(linaAiReminder)).toBe(true);
  });
  it("acrescenta o lembrete quando a resposta vem sem marcador", () => {
    expect(
      finishLinaAnswer("A regra do Japão exige quitar o imposto.").endsWith(linaAiReminder),
    ).toBe(true);
  });
  it("não repete o lembrete em conversa leve", () => {
    expect(finishLinaAnswer("[CONVERSA]\nDe nada! Estou por aqui.")).toBe(
      "De nada! Estou por aqui.",
    );
  });
  it("devolve vazio quando o modelo não escreve nada além do marcador", () => {
    expect(finishLinaAnswer("[TECNICA]")).toBe("");
  });
});
