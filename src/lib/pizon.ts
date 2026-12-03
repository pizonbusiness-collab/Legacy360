export interface Jurisdiction {
  id: string;
  country: string;
  flag: string;
  minimumAge: number;
  tax: number;
  portabilityFee: number;
  apostille: boolean;
  cash: boolean;
  prepayment: boolean;
  documents: Array<string>;
  contestDays: number;
  humanReview: boolean;
  note: string;
}

export interface FamilyCase {
  id: string;
  name: string;
  document: string;
  age: number;
  initials: string;
  country: string;
  parent: string;
  grandparent: string;
  ancestor: string;
  holderId: string | null;
  death: string;
  institution: string;
  asset: string;
  value: number;
  currency: string;
  exchange: number;
  conflict: boolean;
  description: string;
}

export const LAB_BANNER =
  "Regras hipotéticas de laboratório — não representam leis de países reais.";

// Fictitious laboratory rules only: never name a real country here.
export const jurisdictions: Array<Jurisdiction> = [
  {
    id: "a",
    country: "Jurisdição Fictícia A",
    flag: "🅰️",
    minimumAge: 18,
    tax: 5,
    portabilityFee: 0,
    apostille: true,
    cash: true,
    prepayment: false,
    documents: [
      "Comunicado de Óbito Simulado",
      "Documento de Identidade Fictício",
      "Comprovante de Vínculo Familiar",
    ],
    contestDays: 15,
    humanReview: false,
    note: "Regra padrão: com os documentos, as 2 testemunhas e o prazo de 15 dias cumpridos, o beneficiário escolhe entre portabilidade gratuita e resgate com 5% de penalidade.",
  },
  {
    id: "b",
    country: "Jurisdição Fictícia B",
    flag: "🅱️",
    minimumAge: 18,
    tax: 12,
    portabilityFee: 2,
    apostille: true,
    cash: true,
    prepayment: false,
    documents: [
      "Comunicado de Óbito Simulado",
      "Documento de Identidade Fictício",
      "Declaração de Herdeiros",
      "Termo de Ciência Multi-Jurisdição",
    ],
    contestDays: 30,
    humanReview: true,
    note: "Regra reforçada: além das 2 testemunhas e do prazo de 30 dias, um Analista precisa aprovar. Sem essa aprovação nada é executado.",
  },
];

function percent(value: number): string {
  return `${value.toLocaleString("pt-BR")}%`;
}

export function portabilityLabel(rule: Jurisdiction): string {
  return rule.portabilityFee === 0
    ? "Portabilidade gratuita (0% de taxa)"
    : `Portabilidade com taxa administrativa de ${percent(rule.portabilityFee)}`;
}

export function destinations(rule: Jurisdiction): string {
  return rule.cash
    ? `${portabilityLabel(rule)} ou Resgate com penalidade de ${percent(rule.tax)}`
    : `${portabilityLabel(rule)} · resgate não permitido`;
}

export function penaltyFormula(rule: Jurisdiction): string {
  return `Valor Bruto × ${percent(rule.tax)} de retenção simulada`;
}

export const familyCases: Array<FamilyCase> = [
  {
    id: "lucas",
    name: "Lucas Almeida",
    document: "348.912.400-11",
    age: 32,
    initials: "LA",
    country: "a",
    parent: "Roberto Almeida",
    grandparent: "José Almeida",
    ancestor: "Antônio Almeida",
    holderId: "antonio",
    death: "Falecido em 1998",
    institution: "Helvetia Private Bank · custódia fictícia",
    asset: "Conta dormente · Fundo patrimonial",
    value: 245_000,
    currency: "CHF",
    exchange: 6.45,
    conflict: true,
    description: "Jurisdição Fictícia A · Conflito de partes",
  },
  {
    id: "sofia",
    name: "Sofia Mendes",
    document: "519.204.880-05",
    age: 14,
    initials: "SM",
    country: "a",
    parent: "Mariana Mendes",
    grandparent: "Carlos Mendes",
    ancestor: "Elisa Mendes",
    holderId: null,
    death: "Falecida em 2021",
    institution: "Glina Digital Custody · custódia fictícia",
    asset: "Cotas tokenizadas Glina",
    value: 128_000,
    currency: "USD",
    exchange: 5.2,
    conflict: false,
    description: "Jurisdição Fictícia A · Beneficiária menor",
  },
  {
    id: "kenji",
    name: "Kenji Takahashi",
    document: "JP-8849201",
    age: 41,
    initials: "KT",
    country: "b",
    parent: "Hiroshi Takahashi",
    grandparent: "Akira Takahashi",
    ancestor: "Yukio Takahashi",
    holderId: "yukio",
    death: "Falecido em 2009",
    institution: "Sakura Trust · custódia fictícia",
    asset: "Fundo imobiliário patrimonial",
    value: 38_500_000,
    currency: "JPY",
    exchange: 0.035,
    conflict: false,
    description: "Jurisdição Fictícia B · Revisão humana obrigatória",
  },
];

export interface LegalState {
  conflict: boolean;
  taxPaid: boolean;
  revoked: boolean;
}

export interface Opinion {
  blocked: boolean;
  cashAllowed: boolean;
  minor: boolean;
  title: string;
  explanation: string;
}

export function getOpinion(person: FamilyCase, rule: Jurisdiction, state: LegalState): Opinion {
  const minor = person.age < rule.minimumAge;
  const cashAllowed = rule.cash && !minor;
  if (state.revoked) {
    return {
      blocked: true,
      cashAllowed: false,
      minor,
      title: "Reivindicação revogada pelo titular",
      explanation: "O titular vivo revogou a autorização. Nenhuma transferência está disponível.",
    };
  }
  if (state.conflict) {
    return {
      blocked: true,
      cashAllowed,
      minor,
      title: "Bloqueio cautelar · conflito sucessório",
      explanation:
        "Impugnação ativa. É necessário termo de partilha ou decisão arbitral para resolver a disputa antes de qualquer liberação.",
    };
  }
  if (rule.prepayment && !state.taxPaid) {
    return {
      blocked: true,
      cashAllowed,
      minor,
      title: "Quitação do encargo local pendente",
      explanation: `A regra da ${rule.country} exige quitação prévia do encargo fictício de ${String(rule.tax)}% antes de qualquer transferência.`,
    };
  }
  if (minor) {
    return {
      blocked: false,
      cashAllowed: false,
      minor,
      title: "Custódia de tutor legal obrigatória",
      explanation: `Beneficiária de ${String(person.age)} anos. Resgate em dinheiro bloqueado; permite exclusivamente assumir a posição sob custódia de tutor legal até os ${String(rule.minimumAge)} anos.`,
    };
  }
  return {
    blocked: false,
    cashAllowed,
    minor,
    title: "Elegível para transferência simulada",
    explanation: `Ativo sob a regra da ${rule.country}. ${rule.apostille ? "Apostila de Haia exigida." : "Apostila de Haia não exigida."} Validação documental e prazo de contestação devem estar concluídos.`,
  };
}

export interface Redemption {
  gross: number;
  tax: number;
  fee: number;
  net: number;
}

export const SUCCESS_FEE_RATE = 1.5;

export function calculateRedemption(person: FamilyCase, rule: Jurisdiction): Redemption {
  const gross = person.value * person.exchange;
  const tax = (gross * rule.tax) / 100;
  const fee = (gross * SUCCESS_FEE_RATE) / 100;
  return { gross, tax, fee, net: gross - tax - fee };
}

// Keeping the position: only the administrative fee of the rule and the success fee apply.
export function calculatePortability(person: FamilyCase, rule: Jurisdiction): Redemption {
  const gross = person.value * person.exchange;
  const tax = (gross * rule.portabilityFee) / 100;
  const fee = (gross * SUCCESS_FEE_RATE) / 100;
  return { gross, tax, fee, net: gross - tax - fee };
}

export function money(value: number, currency = "BRL"): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

export interface LedgerPayload {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  rule: string;
  previousHash: string;
}

export interface LedgerEvent {
  payload: LedgerPayload;
  hash: string;
}

export async function sha256(value: string): Promise<string> {
  const result = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(result), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function sha256Bytes(value: ArrayBuffer): Promise<string> {
  const result = await crypto.subtle.digest("SHA-256", value);
  return Array.from(new Uint8Array(result), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function hashPayload(payload: LedgerPayload): Promise<string> {
  return sha256(JSON.stringify(payload));
}
