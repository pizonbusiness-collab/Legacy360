import { describe, expect, it } from "vitest";
import { demoFamilies } from "@/lib/families";
import { familyCases } from "@/lib/pizon";
import { confirmHeir, initialsOf, publicNotices } from "@/lib/showcase";

describe("vitrine pública de heranças", () => {
  it("mostra código, iniciais, regra com prazo, situação e hash de cada família", () => {
    const [alpha, beta] = publicNotices();
    expect(alpha?.title).toBe("EDITAL FICTÍCIO #01 — Família Alpha · Jurisdição A");
    expect(beta?.title).toBe("EDITAL FICTÍCIO #02 — Família Beta · Jurisdição B");
    expect(alpha).toMatchObject({
      code: "CASO-ALPHA-01",
      holder: "A. A. — Família Alpha",
      rule: "Jurisdição A · Prazo de 15 dias para manifestação",
      status: "Aguardando habilitação de herdeiro",
    });
    expect(beta?.code).toBe("CASO-BETA-01");
    expect(beta?.holder).toBe("Y. T. — Família Beta");
    expect(beta?.rule).toContain("Jurisdição B · Prazo de 30 dias para manifestação");
    expect(alpha?.hash).toMatch(/^[0-9a-f]{64}$/u);
    expect(beta?.hash).toMatch(/^[0-9a-f]{64}$/u);
  });

  it("nunca leva nome completo, documento, ativo ou valor para o cartão público", () => {
    const text = JSON.stringify(publicNotices().map(({ caseId: _caseId, ...shown }) => shown));
    const names = demoFamilies.flatMap((family) =>
      family.plan.beneficiaries.map((item) => item.name),
    );
    for (const person of familyCases) {
      for (const secret of [
        person.name,
        person.document,
        person.parent,
        person.grandparent,
        person.ancestor,
        person.asset,
        person.institution,
        ...names,
      ]) {
        expect(text).not.toContain(secret);
      }
    }
  });

  it("reduz o nome às iniciais", () => {
    expect(initialsOf("Antônio  Almeida")).toBe("A. A.");
  });

  it("só abre o caso quando o código e o documento fictício do herdeiro conferem", () => {
    expect(confirmHeir("CASO-ALPHA-01", "348.912.400-11")).toBe("lucas");
    expect(confirmHeir(" caso-beta-01 ", "jp 8849201")).toBe("kenji");
    expect(confirmHeir("CASO-ALPHA-01", "JP-8849201")).toBeNull();
    expect(confirmHeir("CASO-ALPHA-01", "")).toBeNull();
    expect(confirmHeir("CASO-GAMA-01", "348.912.400-11")).toBeNull();
  });
});
