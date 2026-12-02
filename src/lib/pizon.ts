export interface Jurisdiction {
  id: string;
  country: string;
  flag: string;
  minimumAge: number;
  tax: number;
  apostille: boolean;
  cash: boolean;
  prepayment: boolean;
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
  death: string;
  institution: string;
  asset: string;
  value: number;
  currency: string;
  exchange: number;
  conflict: boolean;
  description: string;
}

export const jurisdictions: Array<Jurisdiction> = [
  {
    id: "br",
    country: "Brasil",
    flag: "🇧🇷",
    minimumAge: 18,
    tax: 4,
    apostille: false,
    cash: true,
    prepayment: false,
    note: "ITCMD de 4% apenas para esta simulação; alíquota real varia por estado.",
  },
  {
    id: "ch",
    country: "Suíça",
    flag: "🇨🇭",
    minimumAge: 18,
    tax: 7,
    apostille: true,
    cash: true,
    prepayment: false,
    note: "Partilha ou decisão arbitral em caso de conflito; imposto ilustrativo.",
  },
  {
    id: "us",
    country: "Estados Unidos",
    flag: "🇺🇸",
    minimumAge: 18,
    tax: 10,
    apostille: true,
    cash: true,
    prepayment: false,
    note: "Menores assumem posição exclusivamente sob custódia de tutor legal.",
  },
  {
    id: "jp",
    country: "Japão",
    flag: "🇯🇵",
    minimumAge: 18,
    tax: 15,
    apostille: true,
    cash: true,
    prepayment: true,
    note: "Imposto sucessório de 15% deve ser quitado antes da transferência nesta simulação.",
  },
];

export const familyCases: Array<FamilyCase> = [
  {
    id: "lucas",
    name: "Lucas Almeida",
    document: "348.912.400-11",
    age: 32,
    initials: "LA",
    country: "ch",
    parent: "Roberto Almeida",
    grandparent: "José Almeida",
    ancestor: "Antônio Almeida",
    death: "Falecido em 1998",
    institution: "Helvetia Private Bank · Zurique",
    asset: "Conta dormente · Fundo patrimonial",
    value: 245_000,
    currency: "CHF",
    exchange: 6.45,
    conflict: true,
    description: "Brasil → Suíça · Conflito de partes",
  },
  {
    id: "sofia",
    name: "Sofia Mendes",
    document: "519.204.880-05",
    age: 14,
    initials: "SM",
    country: "us",
    parent: "Mariana Mendes",
    grandparent: "Carlos Mendes",
    ancestor: "Elisa Mendes",
    death: "Falecida em 2021",
    institution: "Glina Digital Custody · Delaware",
    asset: "Cotas tokenizadas Glina",
    value: 128_000,
    currency: "USD",
    exchange: 5.2,
    conflict: false,
    description: "Brasil → EUA · Beneficiária menor",
  },
  {
    id: "kenji",
    name: "Kenji Takahashi",
    document: "JP-8849201",
    age: 41,
    initials: "KT",
    country: "jp",
    parent: "Hiroshi Takahashi",
    grandparent: "Akira Takahashi",
    ancestor: "Yukio Takahashi",
    death: "Falecido em 2009",
    institution: "Sakura Trust · Tóquio",
    asset: "Fundo imobiliário patrimonial",
    value: 38_500_000,
    currency: "JPY",
    exchange: 0.035,
    conflict: false,
    description: "Japão → Brasil · Regra local impeditiva",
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
      title: "Quitação de imposto local pendente",
      explanation: `A jurisdição ${rule.country} exige pagamento prévio de ${String(rule.tax)}% de imposto sucessório antes da transferência ao Brasil.`,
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
    explanation: `Herdeiro no Brasil, ativo em ${rule.country}. ${rule.apostille ? "Apostila de Haia exigida." : "Apostila de Haia não exigida."} Validação documental e prazo de contestação devem estar concluídos.`,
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
