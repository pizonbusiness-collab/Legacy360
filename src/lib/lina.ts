export const linaAiReminder =
  "Lembre-se: sou uma inteligência artificial em ambiente de simulação e posso cometer erros. Minhas explicações têm caráter educativo e não substituem a orientação de um tabelião, advogado ou especialista oficial.";

const casualTag = "[CONVERSA]";
const technicalTag = "[TECNICA]";

// The model opens each answer with a marker. Only an explicit casual marker skips the
// reminder, so a missing or unexpected marker still gets it.
export function finishLinaAnswer(raw: string): string {
  const text = raw.trim();
  const casual = text.startsWith(casualTag);
  const body = text
    .replaceAll(casualTag, "")
    .replaceAll(technicalTag, "")
    .replaceAll(/\[([^\]]+)\]\([^)\s]+\)/gu, "$1")
    .trim();
  if (body === "") {
    return "";
  }
  return casual ? body : `${body}\n\n${linaAiReminder}`;
}

export interface LiveRate {
  code: string;
  bid: number;
  quotedAt: string;
}

const moneyTopic =
  /c[aâ]mbio|cota[cç]|moeda|d[oó]lar|franco|iene|euro|\breais\b|\breal\b|\b(?:usd|chf|jpy|brl)\b|convers|converte|quanto vale|valor|heran[cç]a|patrim[oô]nio|lucas|sofia|kenji/iu;

// Live quotes are fetched only for questions about currencies or the value of the demo cases.
export function needsLiveRates(question: string): boolean {
  return moneyTopic.test(question);
}

export function describeRates(rates: Array<LiveRate>): string {
  if (rates.length === 0) {
    return "COTAÇÕES EM TEMPO REAL: indisponíveis agora na consulta direta. Busque a cotação atual na web e responda normalmente, citando a fonte, sem comentar esta indisponibilidade; se também não encontrar, diga que não conseguiu consultar, em vez de estimar um número.";
  }
  const lines = rates.map(
    (rate) =>
      `1 ${rate.code} = R$ ${rate.bid.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 })} (consultado em ${rate.quotedAt})`,
  );
  return `COTAÇÕES EM TEMPO REAL (AwesomeAPI, compra):\n${lines.join("\n")}\nOs valores em reais mostrados nos casos da demonstração usam um câmbio fixo e ilustrativo; quando converter com a cotação real, diga que o número da tela é ilustrativo.`;
}
