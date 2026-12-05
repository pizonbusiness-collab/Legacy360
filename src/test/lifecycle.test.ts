import { describe, expect, it } from "vitest";
import { amendPlan, registerPlan, shareRole, versionKind } from "@/lib/estate";
import type { EstatePlan } from "@/lib/estate";
import { caseHolder } from "@/lib/access";
import { familyCases, jurisdictions } from "@/lib/pizon";
import {
  canTransition,
  PENDING_REVIEW,
  dossierState,
  eventChannels,
  executionGate,
  gateStatus,
  scenarioPassed,
  scenarios,
  trustedReady,
} from "@/lib/lifecycle";
import type { Facts } from "@/lib/lifecycle";

const done: Facts = {
  revoked: false,
  living: false,
  notified: true,
  death: true,
  identity: true,
  trusted: [true, false, true],
  windowClosed: true,
  conflict: false,
  jurisdictionBlocked: false,
  reviewPending: false,
  minor: false,
  tutor: false,
  cashAllowed: true,
  outcome: null,
};

const plan: EstatePlan = {
  assets: [{ id: 1, name: "Cota", value: 100 }],
  beneficiaries: [
    { id: 1, name: "A", share: 60 },
    { id: 2, name: "B", share: 40 },
  ],
  version: 0,
  status: "draft",
};

describe("Dossier lifecycle", () => {
  it("needs 2 of the 3 trusted people", () => {
    expect(trustedReady([true, false, false])).toBe(false);
    expect(trustedReady([false, true, true])).toBe(true);
    expect(dossierState({ ...done, trusted: [true, false, false] })).toBe("EM_VERIFICACAO");
    expect(dossierState(done)).toBe("PARECER_EMITIDO");
  });

  it("walks from registered to the opinion only as each milestone is met", () => {
    expect(dossierState({ ...done, notified: false })).toBe("REGISTRADO");
    expect(dossierState({ ...done, death: false })).toBe("EM_VERIFICACAO");
    expect(dossierState({ ...done, windowClosed: false })).toBe("EM_VERIFICACAO");
    expect(dossierState({ ...done, conflict: true })).toBe("EM_CONTESTACAO");
    expect(dossierState({ ...done, jurisdictionBlocked: true })).toBe("BLOQUEADO_JURISDICAO");
    expect(dossierState({ ...done, revoked: true })).toBe("REVOGADO");
    expect(dossierState({ ...done, outcome: "REDEEM IN CASH" })).toBe("RESGATADO");
  });

  it("refuses cash to a minor and a contested release", () => {
    const minor = { ...done, minor: true, cashAllowed: false };
    expect(canTransition("PARECER_EMITIDO", "RESGATADO", minor)).toBe(false);
    expect(canTransition("PARECER_EMITIDO", "ASSUMIDO", minor)).toBe(false);
    expect(canTransition("PARECER_EMITIDO", "ASSUMIDO", { ...minor, tutor: true })).toBe(true);
    expect(canTransition("EM_CONTESTACAO", "PARECER_EMITIDO", { ...done, conflict: true })).toBe(
      false,
    );
    expect(canTransition("ASSUMIDO", "RESGATADO", done)).toBe(false);
  });

  it("passes the 5 scenarios shown to the jury", () => {
    expect(scenarios).toHaveLength(5);
    expect(scenarios.map((item) => scenarioPassed(item.run()))).toEqual(scenarios.map(() => true));
    expect(scenarioPassed([{ label: "falha", pass: false }])).toBe(false);
  });

  it("communicates through the 4 official channels", () => {
    expect(eventChannels.map((item) => item.label)).toEqual([
      "Telefone (SMS/Voz)",
      "E-mail Criptografado",
      "Aplicativo Legacy360",
      "Assessor Jurídico",
    ]);
  });
});

describe("Holder distribution", () => {
  it("signs a new version only when the percentages close at 100", () => {
    expect(amendPlan(plan, [70, 20])).toBe(plan);
    expect(amendPlan(plan, [100, 0])).toBe(plan);
    const next = amendPlan(registerPlan(plan), [70, 30]);
    expect(next.version).toBe(2);
    expect(next.status).toBe("active");
    expect(next.beneficiaries.map((item) => item.share)).toEqual([70, 30]);
  });

  it("records signatures and revocations as versions", () => {
    const signed = registerPlan(plan);
    expect(versionKind(plan, signed)).toBe("signed");
    expect(versionKind(signed, { ...signed, status: "revoked" })).toBe("revoked");
    expect(versionKind(plan, { ...plan, assets: [] })).toBeNull();
  });

  it("labels the largest share as the main beneficiary", () => {
    const [first, second] = plan.beneficiaries;
    expect(first === undefined ? "" : shareRole(plan, first)).toBe("Beneficiário Principal");
    expect(second === undefined ? "" : shareRole(plan, second)).toBe("Co-herdeiro");
  });

  it("links a case to its living holder only when one is registered", () => {
    const [lucas, sofia] = familyCases;
    expect(lucas === undefined ? undefined : caseHolder(lucas)?.id).toBe("antonio");
    expect(sofia === undefined ? undefined : caseHolder(sofia)).toBeUndefined();
  });
});

describe("Regra fictícia B · execução", () => {
  const ruleA = jurisdictions.find((item) => item.id === "a");
  const ruleB = jurisdictions.find((item) => item.id === "b");
  if (ruleA === undefined || ruleB === undefined) {
    throw new Error("Jurisdições fictícias ausentes");
  }
  const pending: Facts = { ...done, reviewPending: true };

  it("sem a revisão do analista fica Pendente de Revisão Humana e aponta o item 3", () => {
    const items = executionGate(ruleB, pending);
    expect(gateStatus(items)).toBe(PENDING_REVIEW);
    expect(items.filter((item) => !item.met).map((item) => item.label)).toEqual([
      "Item 3 da regra da Jurisdição Fictícia B: Revisão Humana de um Analista",
    ]);
    expect(dossierState(pending)).toBe("EM_VERIFICACAO");
    expect(canTransition("EM_VERIFICACAO", "PARECER_EMITIDO", pending)).toBe(false);
  });

  it("libera só com 2 testemunhas distintas, sem contestação e com a revisão humana", () => {
    expect(gateStatus(executionGate(ruleB, done))).toBe("Liberado para execução");
    expect(dossierState(done)).toBe("PARECER_EMITIDO");
    const one = executionGate(ruleB, { ...done, trusted: [true, false, false] });
    expect(one[0]?.met).toBe(false);
    const contested = executionGate(ruleB, { ...done, conflict: true });
    expect(contested[1]?.met).toBe(false);
  });

  it("a Jurisdição Fictícia A não exige revisão humana", () => {
    expect(executionGate(ruleA, done).map((item) => item.id)).toEqual(["confirmations", "contest"]);
  });
});
