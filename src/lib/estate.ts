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

export function canAddBeneficiary(plan: EstatePlan, share: number): boolean {
  return (
    plan.status !== "active" &&
    Number.isFinite(share) &&
    share > 0 &&
    allocatedShare(plan) + share <= 100
  );
}

export function canRegister(plan: EstatePlan): boolean {
  return plan.status !== "active" && plan.assets.length > 0 && allocatedShare(plan) === 100;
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
}

export function sharesSummary(plan: EstatePlan): string {
  return plan.beneficiaries.map((person) => `${person.name} ${String(person.share)}%`).join(" · ");
}

// A new signed version replaces the percentages in one step; anything else leaves the plan as is.
export function amendPlan(plan: EstatePlan, shares: Array<number>): EstatePlan {
  const valid =
    plan.assets.length > 0 &&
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
