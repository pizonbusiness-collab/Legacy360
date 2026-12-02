import { canTrackDocument, canViewCase, maskDocument, normalizeDocument } from "@/lib/access";
import type { Profile } from "@/lib/access";
import { familyCases } from "@/lib/pizon";
import type { FamilyCase } from "@/lib/pizon";

export type DocumentKind = "cpf" | "passport" | "rg" | "cnj";

export interface DocumentType {
  id: DocumentKind;
  label: string;
  keyLabel: string;
  example: string;
  hint: string;
}

export const documentTypes: Array<DocumentType> = [
  {
    id: "cpf",
    label: "CPF / CIN",
    keyLabel: "CPF / CIN BRASIL",
    example: "348.912.400-11",
    hint: "Padrão Brasil",
  },
  {
    id: "passport",
    label: "Passaporte",
    keyLabel: "PASSAPORTE INTERNACIONAL",
    example: "JP-8849201 ou CH-992104",
    hint: "Internacional",
  },
  {
    id: "rg",
    label: "RG Histórico",
    keyLabel: "RG HISTÓRICO",
    example: "12.489.302-X",
    hint: "Registros antigos de 2ª/3ª geração",
  },
  {
    id: "cnj",
    label: "Certidão CNJ",
    keyLabel: "CERTIDÃO CNJ · MATRÍCULA",
    example: "114280 01 55 1984 4 00012...",
    hint: "Matrícula de 32 dígitos",
  },
];

export interface DocumentKey {
  kind: DocumentKind;
  value: string;
  detail: string;
}

interface HistoricKey extends DocumentKey {
  caseId: string;
}

// Fictional alternate keys that lead to a demo case through an older record.
export const historicKeys: Array<HistoricKey> = [
  { caseId: "lucas", kind: "rg", value: "12.489.302-X", detail: "3ª GERAÇÃO" },
  {
    caseId: "sofia",
    kind: "cnj",
    value: "114280 01 55 1984 4 00012 045 0003921 77",
    detail: "",
  },
];

const CPF_DIGITS = /^\d{11}$/u;

export function detectKind(document: string): DocumentKind {
  return CPF_DIGITS.test(normalizeDocument(document)) ? "cpf" : "passport";
}

export function documentType(kind: DocumentKind): DocumentType {
  const found = documentTypes.find((item) => item.id === kind);
  if (found === undefined) {
    throw new Error("Tipo de documento não cadastrado");
  }
  return found;
}

export function primaryKey(person: FamilyCase): DocumentKey {
  return { kind: detectKind(person.document), value: person.document, detail: "" };
}

export interface KeyMatch {
  person: FamilyCase;
  key: DocumentKey;
}

// Finds the demo case a typed document leads to; the record's own type wins over the selector.
export function findKey(document: string): KeyMatch | null {
  const clean = normalizeDocument(document);
  const own = familyCases.find((item) => normalizeDocument(item.document) === clean);
  if (own !== undefined) {
    return { person: own, key: primaryKey(own) };
  }
  const historic = historicKeys.find((item) => normalizeDocument(item.value) === clean);
  const person = familyCases.find((item) => item.id === historic?.caseId);
  if (historic === undefined || person === undefined) {
    return null;
  }
  return {
    person,
    key: { kind: historic.kind, value: historic.value, detail: historic.detail },
  };
}

// A historic record is trackable only by whoever may already see the case it leads to.
export function canTrackKey(profile: Profile, document: string): boolean {
  if (canTrackDocument(profile, document)) {
    return true;
  }
  const match = findKey(document);
  return match !== null && canViewCase(profile, match.person);
}

function keyName(key: DocumentKey): string {
  const base = documentType(key.kind).keyLabel;
  return key.detail === "" ? base : `${base} ${key.detail}`;
}

export function keyTag(key: DocumentKey): string {
  return `CHAVE: ${keyName(key)} [${key.value}]`;
}

// Audit wording: the document is masked because heirs read their own audit rows.
export function keyAudit(key: DocumentKey): string {
  return `chave de cruzamento ${keyName(key)} [${maskDocument(key.value)}]`;
}
