import { describe, expect, it } from "vitest";
import { allocatedShare, editAsset, editBeneficiary } from "@/lib/estate";
import type { EstatePlan } from "@/lib/estate";

const open: EstatePlan = {
  assets: [{ id: 1, name: "Cota fictícia", value: 1000 }],
  beneficiaries: [
    { id: 1, name: "José Almeida", share: 60 },
    { id: 2, name: "Roberto Almeida", share: 40 },
  ],
  version: 1,
  status: "revoked",
};

describe("edição direta na lista do Investidor", () => {
  it("troca nome e valor de um ativo já listado", () => {
    expect(editAsset(open, 1, " Fundo novo ", 2500)?.assets).toEqual([
      { id: 1, name: "Fundo novo", value: 2500 },
    ]);
    expect(editAsset(open, 1, "Fundo", 0)).toBeNull();
    expect(editAsset(open, 1, "F", 10)).toBeNull();
    expect(editAsset(open, 9, "Fundo", 10)).toBeNull();
  });

  it("muda o percentual de um beneficiário sem passar de 100%", () => {
    const next = editBeneficiary(open, 1, "José Almeida", 50);
    expect(next === null ? null : allocatedShare(next)).toBe(90);
    expect(editBeneficiary(open, 1, "José Almeida", 61)).toBeNull();
    expect(editBeneficiary(open, 1, "José Almeida", 0)).toBeNull();
  });

  it("não deixa renomear para uma pessoa que já está na lista", () => {
    expect(editBeneficiary(open, 1, "roberto  almeida", 60)).toBeNull();
    expect(editBeneficiary(open, 1, "José A. Almeida", 60)?.beneficiaries[0]?.name).toBe(
      "José A. Almeida",
    );
  });

  it("nada muda enquanto a disposição está registrada e travada", () => {
    const locked: EstatePlan = { ...open, status: "active" };
    expect(editAsset(locked, 1, "Fundo novo", 2500)).toBeNull();
    expect(editBeneficiary(locked, 1, "José Almeida", 50)).toBeNull();
  });
});
