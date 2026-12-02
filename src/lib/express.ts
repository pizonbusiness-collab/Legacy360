import { actorLabel, can, canViewCase } from "@/lib/access";
import type { Profile } from "@/lib/access";
import type { FamilyCase, Jurisdiction } from "@/lib/pizon";
import { NOTARIAL_FEE, SIMPLE_FEE } from "@/lib/billing";

export type LegalForce = "govbr" | "notarial";
export type ServiceId = "signature" | "copy" | "firma" | "apostille";

export interface ExpressService {
  id: ServiceId;
  title: string;
  summary: string;
  force: LegalForce;
  basis: string;
  price: number;
}

export interface DocumentTemplate {
  id: string;
  title: string;
  body: string;
  enough: LegalForce;
  note: string;
}

export interface ExpressDraft {
  service: ServiceId;
  title: string;
  hash: string;
  rule: string;
  caseId: string;
}

export interface ExpressRecord extends ExpressDraft {
  id: string;
  seal: string;
  issuedAt: string;
  actor: string;
  charge: string;
  receipt: Array<string>;
  requester: string;
  requesterDocument: string;
  auditHash: string;
  price: number;
  settled: "paid" | "exempt";
  proof: string;
}

export const forces: Array<LegalForce> = ["govbr", "notarial"];

export const forceLabels: Record<LegalForce, string> = {
  govbr: "ASSINATURA GOV.BR",
  notarial: "FÉ PÚBLICA CARTORIAL",
};

export const forceNotes: Record<LegalForce, string> = {
  govbr:
    "Assinatura eletrônica avançada (Lei nº 14.063/2020). Comprova quem assinou e que o texto não mudou. Serve para declarações e termos particulares, mas não dá fé pública ao conteúdo.",
  notarial:
    "Ato de tabelião, com fé pública (Lei nº 8.935/1994; atos eletrônicos pelo e-Notariado, Provimento CNJ nº 149/2023). É o que autentica cópias, reconhece firma e emite a Apostila de Haia.",
};

export const EXPRESS_RULE = "Balcão Express · serviços simulados";
export const GOV_RULE = "gov.br · Nível Ouro (simulado)";

export const expressServices: Array<ExpressService> = [
  {
    id: "signature",
    title: "Assinatura Eletrônica Gov.br",
    summary: "Declarações e termos particulares: escolha um modelo pronto e assine na hora.",
    force: "govbr",
    basis: "Lei nº 14.063/2020",
    price: SIMPLE_FEE,
  },
  {
    id: "copy",
    title: "Autenticação Digital de Documento",
    summary: "Cópia fiel: o arquivo recebe um hash SHA-256 e um selo notarial digital com QR Code.",
    force: "notarial",
    basis: "Provimento CNJ nº 149/2023 · e-Notariado",
    price: SIMPLE_FEE,
  },
  {
    id: "firma",
    title: "Reconhecimento de Firma Digital",
    summary: "Termo de assinatura eletrônica das duas pessoas de confiança do processo sucessório.",
    force: "notarial",
    basis: "Provimento CNJ nº 149/2023 · e-Notariado",
    price: SIMPLE_FEE,
  },
  {
    id: "apostille",
    title: "Apostila de Haia Express",
    summary: "Carimbo internacional para os casos transfronteiriços, vinculado ao dossiê.",
    force: "notarial",
    basis: "Convenção da Apostila de Haia (1961) · Resolução CNJ nº 228/2016",
    price: NOTARIAL_FEE,
  },
];

export const documentTemplates: Array<DocumentTemplate> = [
  {
    id: "residencia",
    title: "Declaração de Residência",
    body: "Eu, {nome}, documento {documento}, declaro para os devidos fins que resido no endereço fictício informado nesta demonstração.",
    enough: "govbr",
    note: "A assinatura Gov.br costuma bastar para esta declaração.",
  },
  {
    id: "viagem",
    title: "Autorização de Viagem",
    body: "Eu, {nome}, documento {documento}, autorizo a viagem do menor sob minha responsabilidade, nos termos fictícios desta demonstração.",
    enough: "notarial",
    note: "No uso real, a autorização de viagem de menor pede reconhecimento de firma em cartório ou a Autorização Eletrônica de Viagem do e-Notariado.",
  },
  {
    id: "ciencia",
    title: "Termo de Ciência de Beneficiário",
    body: "Eu, {nome}, documento {documento}, declaro estar ciente da minha indicação como beneficiário no planejamento sucessório simulado do PizoN T-Scan.",
    enough: "govbr",
    note: "A assinatura Gov.br costuma bastar: o termo apenas registra a ciência do beneficiário.",
  },
];

const sealPrefixes: Record<ServiceId, string> = {
  signature: "GOV",
  copy: "AUT",
  firma: "FIR",
  apostille: "APO",
};

export function fillTemplate(template: DocumentTemplate, name: string, document: string): string {
  return template.body.replaceAll("{nome}", name).replaceAll("{documento}", document);
}

export function sealCode(service: ServiceId, hash: string): string {
  return `PZN-${sealPrefixes[service]}-${hash.slice(0, 12).toUpperCase()}`;
}

export function sealPayload(record: ExpressRecord): string {
  return [
    "PizoN T-Scan · SELO SIMULADO · sem validade cartorial",
    record.title,
    `Selo: ${record.seal}`,
    `Emolumento simulado: ${record.charge}`,
    `SHA-256: ${record.hash}`,
    `Registro de auditoria: ${record.id}`,
  ].join("\n");
}

export function witnessTerm(first: string, second: string, requester: string): string {
  return `Termo de assinatura eletrônica: ${first.trim()} e ${second.trim()} declaram conhecer ${requester} e confirmam sua identidade no processo sucessório simulado do PizoN T-Scan.`;
}

export function apostilleCases(
  profile: Profile,
  cases: Array<FamilyCase>,
  rules: Array<Jurisdiction>,
): Array<FamilyCase> {
  return cases.filter(
    (person) =>
      canViewCase(profile, person) &&
      rules.some((rule) => rule.id === person.country && rule.apostille),
  );
}

export function visibleRecords(
  profile: Profile,
  records: Array<ExpressRecord>,
): Array<ExpressRecord> {
  if (can(profile, "globalAudit")) {
    return records;
  }
  const actor = actorLabel(profile);
  return records.filter((record) => record.actor === actor);
}

export function apostilleFor(records: Array<ExpressRecord>, caseId: string): ExpressRecord | null {
  return (
    records.find((record) => record.service === "apostille" && record.caseId === caseId) ?? null
  );
}

export function findSeal(records: Array<ExpressRecord>, hash: string): ExpressRecord | null {
  return records.find((record) => record.hash === hash) ?? null;
}
