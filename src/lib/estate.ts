export interface EstateAsset {
  id: number;
  name: string;
  value: number;
}

export interface Beneficiary {
  id: number;
  name: string;
  share: number;
}

export type PlanStatus = "draft" | "active" | "revoked";

export interface EstatePlan {
  assets: Array<EstateAsset>;
  beneficiaries: Array<Beneficiary>;
  version: number;
  status: PlanStatus;
}

export const emptyPlan: EstatePlan = { assets: [], beneficiaries: [], version: 0, status: "draft" };

export function allocatedShare(plan: EstatePlan): number {
  return plan.beneficiaries.reduce((total, person) => total + person.share, 0);
}

function nameKey(name: string): string {
  return name
    .normalize("NFD")
    .replaceAll(/\p{M}/gu, "")
    .replaceAll(/\s+/gu, " ")
    .trim()
    .toLowerCase();
}

// The same person written with other capitals, accents or spacing is still a duplicate.
export function isDuplicateBeneficiary(plan: EstatePlan, name: string): boolean {
  const key = nameKey(name);
  return key !== "" && plan.beneficiaries.some((person) => nameKey(person.name) === key);
}

export function hasDuplicateBeneficiaries(plan: EstatePlan): boolean {
  const keys = plan.beneficiaries.map((person) => nameKey(person.name));
  return new Set(keys).size !== keys.length;
}

export function canAddBeneficiary(plan: EstatePlan, name: string, share: number): boolean {
  return (
    plan.status !== "active" &&
    !isDuplicateBeneficiary(plan, name) &&
    Number.isFinite(share) &&
    share > 0 &&
    allocatedShare(plan) + share <= 100
  );
}

const MIN_NAME = 2;

// Editing a listed asset in place: only while the plan is open, with a real name and value.
export function editAsset(
  plan: EstatePlan,
  id: number,
  name: string,
  value: number,
): EstatePlan | null {
  const clean = name.trim();
  const known = plan.assets.some((item) => item.id === id);
  if (
    plan.status === "active" ||
    !known ||
    clean.length < MIN_NAME ||
    !Number.isFinite(value) ||
    value <= 0
  ) {
    return null;
  }
  return {
    ...plan,
    assets: plan.assets.map((item) => (item.id === id ? { id, name: clean, value } : item)),
  };
}

// Editing a listed beneficiary in place keeps the two nomination rules: nobody twice, never over 100%.
export function editBeneficiary(
  plan: EstatePlan,
  id: number,
  name: string,
  share: number,
): EstatePlan | null {
  const clean = name.trim();
  const others = plan.beneficiaries.filter((person) => person.id !== id);
  const rest = { ...plan, beneficiaries: others };
  if (
    others.length === plan.beneficiaries.length ||
    clean.length < MIN_NAME ||
    !canAddBeneficiary(rest, clean, share)
  ) {
    return null;
  }
  return {
    ...plan,
    beneficiaries: plan.beneficiaries.map((person) =>
      person.id === id ? { id, name: clean, share } : person,
    ),
  };
}

export function canRegister(plan: EstatePlan): boolean {
  return (
    plan.status !== "active" &&
    plan.assets.length > 0 &&
    allocatedShare(plan) === 100 &&
    !hasDuplicateBeneficiaries(plan)
  );
}

export function registerPlan(plan: EstatePlan): EstatePlan {
  return canRegister(plan) ? { ...plan, version: plan.version + 1, status: "active" } : plan;
}

export function revokePlan(plan: EstatePlan): EstatePlan {
  return plan.status === "active" ? { ...plan, status: "revoked" } : plan;
}

export function nextId(items: Array<{ id: number }>): number {
  return items.reduce((highest, item) => Math.max(highest, item.id), 0) + 1;
}

export type VersionKind = "signed" | "revoked";

export interface PlanVersion {
  version: number;
  kind: VersionKind;
  at: string;
  eventId: string;
  hash: string;
  shares: string;
  replaces: string;
  late: boolean;
  preloaded: boolean;
}

export const LATE_CHANGE_ALERT =
  "ALERTA: instrução do titular alterada após o início da análise — conferência humana necessária antes de qualquer decisão.";

// Only a signature or a revocation counts as a change; drafts never raise the alert.
export function isLateChange(kind: VersionKind | null, analysisStarted: boolean): boolean {
  return kind !== null && analysisStarted;
}

// What a newly signed version revokes: the nomination that was in force before it.
export function replacedNomination(previous: EstatePlan, kind: VersionKind | null): string {
  return kind === "signed" && previous.version > 0
    ? `v${String(previous.version)}: ${sharesSummary(previous)}`
    : "";
}

export function sharesSummary(plan: EstatePlan): string {
  return plan.beneficiaries.map((person) => `${person.name} ${String(person.share)}%`).join(" · ");
}

// A new signed version replaces the percentages in one step; anything else leaves the plan as is.
export function amendPlan(plan: EstatePlan, shares: Array<number>): EstatePlan {
  const valid =
    plan.assets.length > 0 &&
    !hasDuplicateBeneficiaries(plan) &&
    shares.length === plan.beneficiaries.length &&
    shares.every((share) => Number.isFinite(share) && share > 0) &&
    shares.reduce((total, share) => total + share, 0) === 100;
  if (!valid) {
    return plan;
  }
  return {
    ...plan,
    beneficiaries: plan.beneficiaries.map((person, index) => ({
      ...person,
      share: shares[index] ?? person.share,
    })),
    version: plan.version + 1,
    status: "active",
  };
}

export function versionKind(previous: EstatePlan, next: EstatePlan): VersionKind | null {
  if (next.status === "active" && next.version > previous.version) {
    return "signed";
  }
  return previous.status === "active" && next.status === "revoked" ? "revoked" : null;
}

export function shareRole(plan: EstatePlan, person: Beneficiary): string {
  const top = plan.beneficiaries.reduce((highest, item) => Math.max(highest, item.share), 0);
  const first = plan.beneficiaries.find((item) => item.share === top);
  return first?.id === person.id ? "Beneficiário Principal" : "Co-herdeiro";
}
