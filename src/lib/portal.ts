export interface PortalTopic {
  id: string;
  label: string;
  query: string;
}

export const portalTopics: Array<PortalTopic> = [
  {
    id: "news",
    label: "Últimas notícias",
    query: "Quais são as notícias mais recentes sobre cartórios e tabelionatos no Brasil?",
  },
  {
    id: "laws",
    label: "Mudanças na lei",
    query:
      "Quais leis, provimentos do CNJ e normas sobre cartórios, registros e atos notariais mudaram recentemente no Brasil?",
  },
  {
    id: "digital",
    label: "Serviços digitais",
    query:
      "Quais serviços de cartório já podem ser feitos pela internet no Brasil hoje (e-Notariado, Registro Civil, registro de imóveis eletrônico) e como usar?",
  },
];

// Opened from the Gazeta tab; like every Portal topic it is answered only by a live web search.
export const heritageTopic: PortalTopic = {
  id: "heritage",
  label: "Heranças & Editais Públicos",
  query:
    "Quais editais e notícias recentes no Brasil falam de herança sem herdeiro conhecido (jacente ou vacante), chamada de herdeiros e valores esquecidos de pessoas falecidas (Valores a Receber do Banco Central, PIS/Pasep, FGTS)? Diga o que há, quem pode pedir e onde consultar.",
};

export const HERITAGE_INTRO =
  "Avisos públicos e notícias reais sobre heranças à espera de herdeiros e valores esquecidos de quem já faleceu. A busca é feita na internet na hora em que você abre esta aba. Aqui é só informação: o PizoN T-Scan não consulta o seu CPF em bases oficiais.";

export function heritageQuestion(heading: string): string {
  return `Explique em palavras simples este aviso sobre herança e o que um possível herdeiro deve fazer: "${heading}"`;
}

export interface NotaryOffice {
  name: string;
  summary: string;
  examples: string;
}

// Main office types under Lei nº 8.935/1994 (Lei dos Cartórios).
export const notaryOffices: Array<NotaryOffice> = [
  {
    name: "Tabelionato de Notas",
    summary: "Formaliza a vontade das pessoas em documentos com fé pública.",
    examples:
      "Escrituras, procurações, testamentos, inventário e divórcio consensuais, reconhecimento de firma e cópia autenticada.",
  },
  {
    name: "Registro Civil das Pessoas Naturais",
    summary: "Registra os fatos da vida de cada pessoa.",
    examples: "Certidões de nascimento, casamento e óbito, união estável e mudança de nome.",
  },
  {
    name: "Registro de Imóveis",
    summary: "Guarda a história de cada imóvel e diz quem é o dono.",
    examples: "Matrícula, registro de compra e venda, hipoteca, usucapião e certidão de ônus.",
  },
  {
    name: "Tabelionato de Protesto",
    summary: "Comprova oficialmente que uma dívida não foi paga.",
    examples: "Protesto de cheques, duplicatas e contratos, e certidão negativa de protesto.",
  },
  {
    name: "Registro de Títulos e Documentos e de Pessoas Jurídicas",
    summary: "Dá data certa e publicidade a contratos e registra associações e fundações.",
    examples:
      "Registro de contratos particulares, notificações extrajudiciais e atas de associações.",
  },
];

export const PORTAL_NOTE =
  "Resumo gerado por inteligência artificial a partir de buscas na internet. Pode conter erros: confirme na fonte oficial ou em um cartório antes de decidir.";

// The model separates items with blank lines; the first line of each block is its heading.
export function portalBlocks(answer: string): Array<{ heading: string; body: string }> {
  return answer
    .split(/\n\s*\n/u)
    .map((block) => block.trim())
    .filter((block) => block !== "")
    .map((block) => {
      const [heading = "", ...rest] = block.split("\n");
      return { heading: heading.trim(), body: rest.join("\n").trim() };
    });
}
