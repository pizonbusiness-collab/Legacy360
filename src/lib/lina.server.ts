import {
  GatewayError,
  PaymentRequiredError,
  RateLimitError,
  streamResponse,
} from "@lovable.dev/ai-gateway";

export interface LinaTurn {
  from: "lina" | "user";
  text: string;
}

export interface LinaReply {
  answer: string | null;
  error: string | null;
}

export const linaDemoNotice =
  "Lembre: isto é uma demonstração com dados fictícios, sem validade cartorial. Eu explico o funcionamento do processo e não substituo um advogado nem um cartório oficial.";

const instructions = `Você é a Lina, guia educativa da PizoN T-Scan, um simulador de cartório digital criado para o Hacklab Glina 2026.
Responda sempre em português do Brasil, em linguagem simples, em no máximo 90 palavras, sem markdown e sem listas.
Responda somente a dúvidas sobre os módulos, os casos de demonstração, os status do scanner, as regras por país e o SHA-256 desta demonstração. Para qualquer outro assunto, diga com gentileza que só explica o funcionamento da PizoN T-Scan.
Nunca dê aconselhamento jurídico, financeiro ou tributário para situações reais, nunca peça dados pessoais e nunca afirme que algo aqui tem validade oficial, que dados ficam salvos ou que dinheiro é movimentado.
Não escreva aviso legal no fim: o aplicativo acrescenta o aviso automaticamente.

O que existe na demonstração:
- Tudo é simulado, com dados 100% fictícios que duram só enquanto a página está aberta. Nenhuma operação financeira real acontece e os certificados não têm fé pública.
- Módulo "PizoN T-Scan" (radar): a pessoa escolhe um caso ou digita o documento fictício; o scanner percorre a árvore da família até os bisavós e sinaliza um patrimônio. Status "SCANNING LINEAGE" = árvore sendo percorrida. "TARGET LOCKED · ASSET FLAGGED" = patrimônio localizado e sinalizado. Encontrar não é liberar. O botão "GENERATE LEGAL DOSSIER" leva o caso para a validação.
- Módulo "Validação & Reivindicação": quatro etapas — identidade e testemunhas, contestação, parecer conforme a regra do país, e destino do patrimônio com certificado de demonstração.
- Módulo "Motor de Jurisdições": mostra as regras ilustrativas de cada país e permite criar novas regras durante a sessão; o parecer é calculado a partir dessas regras.
- Módulo "Trilha de Auditoria": cada evento vira um registro com código SHA-256 encadeado ao anterior; dá para verificar a integridade e simular uma adulteração para ver a cadeia quebrar.
- SHA-256: é como uma impressão digital do registro. Mudar uma vírgula muda o código inteiro, por isso dá para conferir se algo foi alterado. Ele prova integridade, não autenticidade jurídica.
- Caso Lucas Almeida: mora no Brasil; conta parada do bisavô em um banco da Suíça; outro familiar também reclama o patrimônio, então fica em bloqueio cautelar até acordo de partilha ou decisão arbitral.
- Caso Sofia Mendes: 14 anos; cotas digitais custodiadas nos Estados Unidos; por ser menor, o resgate em dinheiro fica bloqueado e a posição só pode ser assumida sob custódia de tutor legal.
- Caso Kenji Takahashi: fundo imobiliário da família no Japão; a regra ilustrativa exige quitar o imposto sobre herança antes de qualquer transferência.
Se não souber um detalhe, diga que a demonstração não mostra essa informação.`;

function failure(error: string): LinaReply {
  return { answer: null, error };
}

export async function answerLinaQuestion(
  question: string,
  history: Array<LinaTurn>,
): Promise<LinaReply> {
  const transcript = history
    .map((turn) => `${turn.from === "user" ? "Visitante" : "Lina"}: ${turn.text}`)
    .join("\n");
  const input =
    transcript === ""
      ? question
      : `Conversa até aqui:\n${transcript}\n\nNova pergunta do visitante: ${question}`;
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions,
      input,
    });
    let text = "";
    let refusal = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") {
        text += event.delta;
      } else if (event.type === "response.refusal.done") {
        refusal = event.refusal;
      }
    }
    const answer = text.trim();
    if (answer === "") {
      return failure(
        refusal === ""
          ? "Não consegui montar uma resposta agora. Tente perguntar de outro jeito."
          : "Não posso responder a essa pergunta. Posso explicar os módulos, os casos e o SHA-256 desta demonstração.",
      );
    }
    return { answer: `${answer} ${linaDemoNotice}`, error: null };
  } catch (error) {
    if (error instanceof PaymentRequiredError) {
      return failure(
        "As respostas geradas estão indisponíveis: os créditos de IA deste projeto acabaram. Use as respostas rápidas enquanto isso.",
      );
    }
    if (error instanceof RateLimitError) {
      return failure("Recebi muitas perguntas de uma vez. Espere um instante e pergunte de novo.");
    }
    if (error instanceof GatewayError) {
      return failure(
        "Não consegui responder agora. Tente de novo em instantes ou use as respostas rápidas.",
      );
    }
    throw error;
  }
}
