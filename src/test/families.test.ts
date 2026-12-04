import { describe, expect, it } from "vitest";
import { caseHolder } from "@/lib/access";
import {
  amendPlan,
  canAddBeneficiary,
  canRegister,
  isDuplicateBeneficiary,
  isLateChange,
  replacedNomination,
} from "@/lib/estate";
import type { EstatePlan } from "@/lib/estate";
import { demoFamilies, familyOfCase, relativesForPlan, verifyFamily } from "@/lib/families";
import type { DemoFamily } from "@/lib/families";
import { familyCases } from "@/lib/pizon";

function family(id: string): DemoFamily {
  const found = demoFamilies.find((item) => item.id === id);
  if (found === undefined) {
    throw new Error("Família ausente");
  }
  return found;
}

const draft: EstatePlan = {
  assets: [{ id: 1, name: "Cota fictícia", value: 1000 }],
  beneficiaries: [
    { id: 1, name: "José Almeida", share: 60 },
    { id: 2, name: "Roberto Almeida", share: 30 },
  ],
  version: 0,
  status: "draft",
};

describe("Famílias fictícias e versões das instruções", () => {
  it("lista somente os parentes da família A para Antônio, mesmo com o caso Beta selecionado", () => {
    expect(relativesForPlan("antonio", "kenji")?.names).toEqual([
      "José Almeida",
      "Roberto Almeida",
      "Lucas Almeida",
    ]);
    expect(family("alpha").plan.beneficiaries.map((person) => person.share)).toEqual([60, 40]);
  });

  it("lista somente os parentes da família B para Yukio, mesmo com o caso Alpha selecionado", () => {
    expect(relativesForPlan("yukio", "lucas")?.names).toEqual([
      "Akira Takahashi",
      "Hiroshi Takahashi",
      "Kenji Takahashi",
    ]);
    expect(family("beta").plan.beneficiaries.map((person) => person.share)).toEqual([50, 30, 20]);
  });

  it("usa a família do caso selecionado para conta própria, sem inventar parentes para outros casos", () => {
    expect(relativesForPlan("conta-google", "kenji")?.names).toEqual([
      "Akira Takahashi",
      "Hiroshi Takahashi",
      "Kenji Takahashi",
    ]);
    expect(relativesForPlan("conta-google", "sofia")).toBeNull();
  });

  it("pré-carrega Alpha na Jurisdição A e Beta na Jurisdição B, cada uma ligada ao seu titular", () => {
    expect(demoFamilies.map((item) => item.title)).toEqual([
      "Família Fictícia Alpha (Jurisdição A)",
      "Família Fictícia Beta (Jurisdição B — com Revogação de Instrução)",
    ]);
    for (const [id, country] of [
      ["alpha", "a"],
      ["beta", "b"],
    ]) {
      const item = family(id ?? "");
      const person = familyCases.find((entry) => entry.id === item.caseId);
      if (person === undefined) {
        throw new Error("Caso ausente");
      }
      expect(person.country).toBe(country);
      expect(caseHolder(person)?.id).toBe(item.holderId);
      expect(familyOfCase(person.id)).toBe(item);
    }
  });

  it("Beta traz v1 assinada, v1 revogada e v2 vigente que revoga a indicação anterior", () => {
    const beta = family("beta");
    expect(beta.history.map((entry) => `v${String(entry.version)} ${entry.kind}`)).toEqual([
      "v1 signed",
      "v1 revoked",
      "v2 signed",
    ]);
    expect(beta.history.at(-1)?.replaces).toBe(`v1: ${beta.history[0]?.shares ?? ""}`);
    expect(beta.plan.version).toBe(2);
    expect(beta.plan.status).toBe("active");
  });

  it("os selos SHA-256 pré-carregados conferem em cadeia e quebram se um dado mudar", async () => {
    const checks = await Promise.all(demoFamilies.map((item) => verifyFamily(item)));
    expect(checks).toEqual([true, true]);
    const beta = family("beta");
    const [first, ...rest] = beta.history;
    if (first === undefined) {
      throw new Error("Histórico ausente");
    }
    const tampered = {
      ...beta,
      history: [{ ...first, shares: "Akira Takahashi 100%" }, ...rest],
    };
    expect(await verifyFamily(tampered)).toBe(false);
  });

  it("toda instrução pré-carregada soma 100%, e só registra com soma igual a 100%", () => {
    for (const item of demoFamilies) {
      expect(item.plan.beneficiaries.reduce((total, person) => total + person.share, 0)).toBe(100);
    }
    expect(canRegister(draft)).toBe(false);
    const full = {
      ...draft,
      beneficiaries: [...draft.beneficiaries, { id: 3, name: "Lucas Almeida", share: 10 }],
    };
    expect(canRegister(full)).toBe(true);
    expect(amendPlan(full, [60, 30, 20])).toBe(full);
    expect(amendPlan(full, [50, 30, 20]).version).toBe(1);
  });

  it("bloqueia beneficiário duplicado, mesmo com outra grafia", () => {
    expect(isDuplicateBeneficiary(draft, "  jose   ALMEIDA ")).toBe(true);
    expect(canAddBeneficiary(draft, "José Almeida", 10)).toBe(false);
    expect(canAddBeneficiary(draft, "Lucas Almeida", 10)).toBe(true);
    const repeated = {
      ...draft,
      beneficiaries: [...draft.beneficiaries, { id: 3, name: "Jose Almeida", share: 10 }],
    };
    expect(canRegister(repeated)).toBe(false);
    expect(amendPlan(repeated, [50, 30, 20])).toBe(repeated);
  });

  it("alerta só quando uma assinatura ou revogação ocorre após o início da análise", () => {
    expect(isLateChange("signed", true)).toBe(true);
    expect(isLateChange("revoked", true)).toBe(true);
    expect(isLateChange("signed", false)).toBe(false);
    expect(isLateChange(null, true)).toBe(false);
  });

  it("uma nova versão assinada registra qual indicação anterior ela revoga", () => {
    const alpha = family("alpha");
    expect(replacedNomination(alpha.plan, "signed")).toBe(
      "v1: José Almeida 60% · Roberto Almeida 40%",
    );
    expect(replacedNomination(alpha.plan, "revoked")).toBe("");
    expect(replacedNomination(draft, "signed")).toBe("");
  });
});
