import type { FamilyCase, LedgerEvent } from "@/lib/pizon";

export type Role = "heir" | "holder" | "notary";
export type Permission =
  "claimOwnLineage" | "planEstate" | "mediateConflicts" | "validateWitnesses" | "globalAudit";

export interface Profile {
  id: string;
  name: string;
  document: string;
  role: Role;
  quickLabel: string;
}

export interface ProfileDraft {
  name: string;
  document: string;
  role: Role;
}

export const roles: Array<Role> = ["heir", "holder", "notary"];

export const roleLabels: Record<Role, string> = {
  heir: "Herdeiro / Requerente",
  holder: "Titular em Vida",
  notary: "Tabelião / Auditor Oficial",
};

const grants: Record<Role, ReadonlyArray<Permission>> = {
  heir: ["claimOwnLineage"],
  holder: ["planEstate"],
  notary: ["mediateConflicts", "validateWitnesses", "globalAudit"],
};

export const LGPD_DENIED =
  "ACESSO NEGADO (LGPD) — Você só tem permissão para rastrear a sua própria linhagem documental.";
export const ACCESS_RULE = "Identidade & Acesso · RBAC";
export const LGPD_RULE = "LGPD · Lei nº 13.709/2018";

export const demoProfiles: Array<Profile> = [
  {
    id: "lucas",
    name: "Lucas Almeida",
    document: "348.912.400-11",
    role: "heir",
    quickLabel: "Lucas Almeida (Herdeiro)",
  },
  {
    id: "sofia",
    name: "Sofia Mendes",
    document: "519.204.880-05",
    role: "heir",
    quickLabel: "Sofia Mendes (Herdeira Menor)",
  },
  {
    id: "antonio",
    name: "Antônio Almeida",
    document: "112.774.900-36",
    role: "holder",
    quickLabel: "Antônio / Titular em Vida",
  },
  {
    id: "tabeliao",
    name: "Tabelião Oficial",
    document: "TAB-SIM-0001",
    role: "notary",
    quickLabel: "Tabelião Oficial",
  },
];

export function normalizeDocument(value: string): string {
  return value.replaceAll(/[.\s-]/gu, "").toUpperCase();
}

export function maskDocument(value: string): string {
  const clean = normalizeDocument(value);
  return `${"•".repeat(Math.max(clean.length - 2, 3))}${clean.slice(-2)}`;
}

export function can(profile: Profile, permission: Permission): boolean {
  return grants[profile.role].includes(permission);
}

export function canTrackDocument(profile: Profile, document: string): boolean {
  return (
    can(profile, "globalAudit") ||
    normalizeDocument(document) === normalizeDocument(profile.document)
  );
}

export function canViewCase(profile: Profile, person: FamilyCase): boolean {
  return (
    can(profile, "globalAudit") ||
    (can(profile, "claimOwnLineage") &&
      normalizeDocument(person.document) === normalizeDocument(profile.document))
  );
}

export function actorLabel(profile: Profile): string {
  return `${profile.name} · ${roleLabels[profile.role]}`;
}

export function visibleEvents(profile: Profile, ledger: Array<LedgerEvent>): Array<LedgerEvent> {
  if (can(profile, "globalAudit")) {
    return ledger;
  }
  const actor = actorLabel(profile);
  return ledger.filter((event) => event.payload.actor === actor);
}

export interface GoogleAccount {
  id: string;
  name: string;
  email: string;
}

const GOOGLE_PREFIX = "google-";

export function isGoogleProfile(profile: Profile): boolean {
  return profile.id.startsWith(GOOGLE_PREFIX);
}

export function googleProfile(account: GoogleAccount, role: Role): Profile {
  const code = account.id.replaceAll("-", "").slice(0, 8).toUpperCase();
  return {
    id: `${GOOGLE_PREFIX}${account.id}`,
    name: account.name,
    document: `GOOGLE-${code}`,
    role,
    quickLabel: `${account.name} (Conta Google)`,
  };
}

export function parseRole(value: string | null): Role {
  return roles.find((item) => item === value) ?? "heir";
}
