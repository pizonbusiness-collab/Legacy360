import { describe, expect, it } from "vitest";
import {
  calculatePortability,
  calculateRedemption,
  familyCases,
  getOpinion,
  jurisdictions,
  penaltyFormula,
} from "@/lib/pizon";
import { caseHolder } from "@/lib/access";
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
  it("Jurisdição Fictícia A: 15 dias, portabilidade gratuita e resgate com 5%", () => {
    const rule = ruleAt(0);
    expect(rule.documents).toEqual([
      "Comunicado de Óbito Simulado",
      "Documento de Identidade Fictício",
      "Comprovante de Vínculo Familiar",
    ]);
    expect(rule.contestDays).toBe(15);
    expect(rule.humanReview).toBe(false);
    expect(rule.portabilityFee).toBe(0);
    expect(rule.tax).toBe(5);
    expect(calculatePortability(personAt(0), rule).tax).toBe(0);
    expect(calculateRedemption(personAt(0), rule).tax).toBeCloseTo(1_580_250 * 0.05);
  });
  it("Jurisdição Fictícia B: 30 dias, analista, portabilidade com 2% e resgate com 12%", () => {
    const rule = ruleAt(1);
    expect(rule.documents).toEqual([
      "Comunicado de Óbito Simulado",
      "Documento de Identidade Fictício",
      "Declaração de Herdeiros",
      "Termo de Ciência Multi-Jurisdição",
    ]);
    expect(rule.contestDays).toBe(30);
    expect(rule.humanReview).toBe(true);
    expect(rule.portabilityFee).toBe(2);
    expect(rule.tax).toBe(12);
    expect(penaltyFormula(rule)).toBe("Valor Bruto × 12% de retenção simulada");
    expect(calculatePortability(personAt(2), rule).tax).toBeCloseTo(1_347_500 * 0.02);
    expect(calculateRedemption(personAt(2), rule).tax).toBeCloseTo(1_347_500 * 0.12);
  });
  it("o titular do caso é ligado por ID e não pelo nome", () => {
    expect(caseHolder({ ...personAt(0), ancestor: "Nome Editado" })?.id).toBe("antonio");
    expect(caseHolder({ ...personAt(2), ancestor: "Outro Nome" })?.id).toBe("yukio");
    expect(caseHolder(personAt(1))).toBeUndefined();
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
