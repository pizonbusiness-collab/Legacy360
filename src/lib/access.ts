import type { FamilyCase, LedgerEvent } from "@/lib/pizon";

export type Role = "visitor" | "heir" | "holder" | "notary";
export type Permission =
  | "claimOwnLineage"
  | "planEstate"
  | "mediateConflicts"
  | "validateWitnesses"
  | "globalAudit"
  | "humanReview";

export interface Profile {
  id: string;
  name: string;
  document: string;
  role: Role;
  quickLabel: string;
  email?: string;
  photo?: string;
}

export interface ProfileDraft {
  name: string;
  email: string;
  document: string;
  role: Role;
  photo: string;
}

export const roles: Array<Role> = ["holder", "heir", "notary"];

export const roleLabels: Record<Role, string> = {
  heir: "Herdeiro / Requerente",
  holder: "Titular em Vida",
  notary: "Tabelião / Auditor Oficial",
  visitor: "Visitante",
};

// Everyday names for the Identidade & Acesso window; `roleLabels` stays the audit wording.
export const roleNames: Record<Role, string> = {
  heir: "Herdeiro",
  holder: "Investidor",
  notary: "Analista / Tabelião",
  visitor: "Visitante",
};

export const roleSummaries: Record<Role, string> = {
  heir: "Consulta e recebe a herança",
  holder: "Deixa a herança e define beneficiários",
  notary: "Conferência e auditoria",
  visitor: "Conhece a demonstração sem permissões",
};

export function roleChoice(role: Role): string {
  return `${roleNames[role]} (${roleSummaries[role]})`;
}

const grants: Record<Role, ReadonlyArray<Permission>> = {
  heir: ["claimOwnLineage"],
  holder: ["planEstate"],
  notary: ["mediateConflicts", "validateWitnesses", "globalAudit", "humanReview"],
  visitor: [],
};

// Every visitor starts here: no permission at all until a profile is chosen.
export const visitorProfile: Profile = {
  id: "visitante",
  name: "Visitante",
  document: "VISITANTE",
  role: "visitor",
  quickLabel: "Visitante",
};

export const STAFF_ONLY =
  "Perfil restrito: só uma conta Google autorizada entra como Analista / Tabelião.";

// A role that reaches other people's cases is privileged: only a Google account whose role the
// server confirmed (`staff`) may hold it. Demo and typed profiles never can.
export function isPrivileged(role: Role): boolean {
  return grants[role].includes("globalAudit");
}

export function mayActivate(profile: Profile, staff: boolean): boolean {
  return !isPrivileged(profile.role) || (staff && isGoogleProfile(profile));
}

export const PLAN_ACCOUNT_ONLY =
  "Para cadastrar, alterar ou revogar, entre com a sua conta Google. Os exemplos ficam só para leitura.";

// Changing a plan needs an account the server confirmed (`account`); demo and typed profiles,
// whose role the visitor picks freely, only read.
export function mayEditPlan(profile: Profile, account: boolean): boolean {
  return can(profile, "planEstate") && account && isGoogleProfile(profile);
}

export function openRoles(staff: boolean): Array<Role> {
  return roles.filter((item) => staff || !isPrivileged(item));
}

export function grantedRole(role: Role, staff: boolean): Role {
  return isPrivileged(role) && !staff ? "heir" : role;
}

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
    id: "kenji",
    name: "Kenji Takahashi",
    document: "JP-8849201",
    role: "heir",
    quickLabel: "Kenji Takahashi (Herdeiro)",
  },
  {
    id: "antonio",
    name: "Antônio Almeida",
    document: "112.774.900-36",
    role: "holder",
    quickLabel: "Antônio / Titular em Vida",
  },
  {
    id: "yukio",
    name: "Yukio Takahashi",
    document: "JP-5530127",
    role: "holder",
    quickLabel: "Yukio / Titular em Vida (Família Beta)",
  },
  {
    id: "tabeliao",
    name: "Tabelião Oficial",
    document: "TAB-SIM-0001",
    role: "notary",
    quickLabel: "Tabelião Oficial",
  },
];

// One-click demo cards: a card with several people offers one entry per person.
export const quickAccess: ReadonlyArray<{
  id: string;
  title: string;
  text: string;
  profiles: ReadonlyArray<string>;
}> = [
  {
    id: "antonio",
    title: "Antônio — Investidor (Família Alpha / Regra A)",
    text: "Cadastra bens, escolhe herdeiros e altera instruções.",
    profiles: ["antonio"],
  },
  {
    id: "yukio",
    title: "Yukio — Investidor (Família Beta / Regra B)",
    text: "Cadastra bens, escolhe herdeiros e revoga versão antiga.",
    profiles: ["yukio"],
  },
  {
    id: "lucas",
    title: "Lucas Almeida — Herdeiro (Família Alpha)",
    text: "Recebe aviso, comprova vínculo e escolhe transferir ou sacar.",
    profiles: ["lucas"],
  },
  {
    id: "beta-heirs",
    title: "Kenji / Sofia — Herdeiros (Família Beta)",
    text: "Recebem aviso, comprovam vínculo e passam pela revisão.",
    profiles: ["kenji", "sofia"],
  },
  {
    id: "tabeliao",
    title: "Analista / Tabelião Oficial",
    text: "Faz a revisão humana, valida testemunhas e audita os registros.",
    profiles: ["tabeliao"],
  },
];

export function quickProfiles(ids: ReadonlyArray<string>): Array<Profile> {
  return ids.flatMap((id) => demoProfiles.filter((item) => item.id === id));
}

export function demoHeir(person: FamilyCase): Profile {
  const known = demoProfiles.find(
    (item) => normalizeDocument(item.document) === normalizeDocument(person.document),
  );
  return (
    known ?? {
      id: person.id,
      name: person.name,
      document: person.document,
      role: "heir",
      quickLabel: `${person.name} (Herdeiro)`,
    }
  );
}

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
  photo?: string;
}

const GOOGLE_PREFIX = "google-";

export function isGoogleProfile(profile: Profile): boolean {
  return profile.id.startsWith(GOOGLE_PREFIX);
}

export function googleProfile(account: GoogleAccount, role: Role): Profile {
  const code = account.id.replaceAll("-", "").slice(0, 8).toUpperCase();
  const created: Profile = {
    id: `${GOOGLE_PREFIX}${account.id}`,
    name: account.name,
    document: `GOOGLE-${code}`,
    role,
    quickLabel: `${account.name} (Conta Google)`,
    email: account.email,
  };
  if (account.photo !== undefined) {
    created.photo = account.photo;
  }
  return created;
}

export function parseRole(value: string | null): Role {
  return roles.find((item) => item === value) ?? "heir";
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u.test(value.trim());
}

export function isFullName(value: string): boolean {
  const parts = value.trim().split(/\s+/u);
  return parts.length >= 2 && parts.every((part) => part.length >= 2);
}

export function isPhotoLink(value: string): boolean {
  const link = value.trim();
  if (!URL.canParse(link)) {
    return false;
  }
  const { protocol } = new URL(link);
  return protocol === "https:" || protocol === "http:";
}

export function draftReady(draft: ProfileDraft): boolean {
  return isFullName(draft.name) && isValidEmail(draft.email) && draft.document.trim().length >= 3;
}

export function maskEmail(value: string): string {
  const [user = "", domain = ""] = value.trim().split("@");
  return `${user.slice(0, 1)}•••@${domain}`;
}

export function customProfile(draft: ProfileDraft, id: string): Profile {
  const name = draft.name.trim();
  const created: Profile = {
    id,
    name,
    document: draft.document.trim(),
    role: draft.role,
    quickLabel: `${name} (${roleNames[draft.role]})`,
    email: draft.email.trim().toLowerCase(),
  };
  if (draft.photo !== "") {
    created.photo = draft.photo;
  }
  return created;
}

// The living holder is linked to a case by profile id, so renaming either side never breaks it.
export function caseHolder(person: FamilyCase): Profile | undefined {
  return demoProfiles.find((item) => item.role === "holder" && item.id === person.holderId);
}

export type Goal = "investor" | "heir";

// Profile a one-click shortcut must switch to; null keeps the active one.
export function goalProfile(goal: Goal, profile: Profile, person: FamilyCase): Profile | null {
  if (goal === "investor") {
    if (can(profile, "planEstate")) {
      return null;
    }
    return caseHolder(person) ?? demoProfiles.find((item) => item.role === "holder") ?? null;
  }
  if (profile.role === "heir" && canViewCase(profile, person)) {
    return null;
  }
  return demoHeir(person);
}
