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
