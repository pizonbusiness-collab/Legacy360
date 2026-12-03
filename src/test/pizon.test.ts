import { describe, expect, it } from "vitest";
import { calculateRedemption, familyCases, getOpinion, jurisdictions } from "@/lib/pizon";
import type { FamilyCase, Jurisdiction } from "@/lib/pizon";

function personAt(index: number): FamilyCase {
  const person = familyCases[index];
  if (person === undefined) {
    throw new Error("Caso ausente");
  }
  return person;
}
function ruleAt(index: number): Jurisdiction {
  const rule = jurisdictions[index];
  if (rule === undefined) {
    throw new Error("Regra ausente");
  }
  return rule;
}
const clear = { conflict: false, taxPaid: false, revoked: false };

describe("Regras sucessórias simuladas", () => {
  it("Lucas permanece bloqueado enquanto a impugnação está ativa", () => {
    expect(getOpinion(personAt(0), ruleAt(0), { ...clear, conflict: true }).blocked).toBe(true);
    expect(getOpinion(personAt(0), ruleAt(0), clear).blocked).toBe(false);
  });
  it("Sofia de 14 anos só pode assumir posição sob tutela até os 18", () => {
    expect(personAt(1).age).toBe(14);
    expect(ruleAt(0).minimumAge).toBe(18);
    const opinion = getOpinion(personAt(1), ruleAt(0), clear);
    expect(opinion.minor).toBe(true);
    expect(opinion.cashAllowed).toBe(false);
    expect(opinion.blocked).toBe(false);
  });
  it("Jurisdição Fictícia B cobra 15% antes de qualquer transferência", () => {
    expect(ruleAt(1).tax).toBe(15);
    expect(getOpinion(personAt(2), ruleAt(1), clear).blocked).toBe(true);
    expect(getOpinion(personAt(2), ruleAt(1), { ...clear, taxPaid: true }).blocked).toBe(false);
    expect(calculateRedemption(personAt(2), ruleAt(1)).tax).toBeCloseTo(202_125);
  });
  it("revogação pelo titular bloqueia todas as saídas", () => {
    const opinion = getOpinion(personAt(0), ruleAt(0), { ...clear, revoked: true });
    expect(opinion.blocked).toBe(true);
    expect(opinion.cashAllowed).toBe(false);
  });
  it("nova jurisdição é avaliada pelas regras sem lógica específica por jurisdição", () => {
    const custom = {
      ...ruleAt(0),
      id: "zz",
      country: "Jurisdição de Teste",
      cash: false,
      minimumAge: 21,
      tax: 12,
      prepayment: true,
    };
    const opinion = getOpinion(personAt(0), custom, clear);
    expect(opinion.blocked).toBe(true);
    expect(opinion.cashAllowed).toBe(false);
    expect(calculateRedemption(personAt(0), custom).tax).toBeCloseTo(189_630);
  });
});
