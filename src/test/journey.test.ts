import { describe, expect, it } from "vitest";
import { familyCases, jurisdictions } from "@/lib/pizon";
import type { FamilyCase, Jurisdiction } from "@/lib/pizon";
import {
  canChoose,
  currentStep,
  emptyJourney,
  journeyOptions,
  journeySteps,
  proofReady,
} from "@/lib/journey";
import type { JourneyOption } from "@/lib/journey";

function person(id: string): FamilyCase {
  const found = familyCases.find((item) => item.id === id);
  if (found === undefined) {
    throw new Error("Caso ausente");
  }
  return found;
}
function rule(id: string): Jurisdiction {
  const found = jurisdictions.find((item) => item.id === id);
  if (found === undefined) {
    throw new Error("Regra ausente");
  }
  return found;
}
function option(list: Array<JourneyOption>, id: string): JourneyOption {
  const found = list.find((item) => item.id === id);
  if (found === undefined) {
    throw new Error("Opção ausente");
  }
  return found;
}
const ready = { opened: true, identified: true, proofHash: "abc", choice: null };

describe("Jornada do Beneficiário Notificado", () => {
  it("segue a ordem aviso, investimento, vínculo e escolha", () => {
    expect(journeySteps.map((step) => step.id)).toEqual(["notice", "asset", "proof", "choice"]);
    expect(currentStep(emptyJourney)).toBe(0);
    expect(currentStep({ ...emptyJourney, opened: true })).toBe(1);
    expect(currentStep(ready)).toBe(3);
    expect(currentStep({ ...ready, choice: "portability" })).toBe(4);
  });
  it("só aceita comprovação de vínculo com texto de verdade", () => {
    expect(proofReady("   sou neto   ")).toBe(false);
    expect(proofReady("Sou bisneto de Antônio Almeida.")).toBe(true);
  });
  it("na Jurisdição A a portabilidade é gratuita e o resgate retém 5% do bruto", () => {
    const list = journeyOptions(person("lucas"), rule("a"));
    expect(option(list, "portability").amounts.tax).toBe(0);
    const redemption = option(list, "redemption");
    expect(redemption.rate).toBe(5);
    expect(redemption.amounts.tax).toBeCloseTo(redemption.amounts.gross * 0.05);
  });
  it("na Jurisdição B a portabilidade custa 2% e o resgate retém 12% do bruto", () => {
    const list = journeyOptions(person("kenji"), rule("b"));
    const portability = option(list, "portability");
    expect(portability.amounts.tax).toBeCloseTo(portability.amounts.gross * 0.02);
    const redemption = option(list, "redemption");
    expect(redemption.amounts.tax).toBeCloseTo(redemption.amounts.gross * 0.12);
  });
  it("beneficiária menor só pode manter o investimento", () => {
    const list = journeyOptions(person("sofia"), rule("a"));
    expect(option(list, "portability").allowed).toBe(true);
    expect(option(list, "redemption").allowed).toBe(false);
    expect(canChoose(ready, option(list, "redemption"))).toBe(false);
  });
  it("a escolha só abre depois do vínculo e acontece uma única vez", () => {
    const list = journeyOptions(person("lucas"), rule("a"));
    const redemption = option(list, "redemption");
    expect(canChoose({ ...ready, proofHash: "" }, redemption)).toBe(false);
    expect(canChoose(ready, redemption)).toBe(true);
    expect(canChoose({ ...ready, choice: "portability" }, redemption)).toBe(false);
  });
});
