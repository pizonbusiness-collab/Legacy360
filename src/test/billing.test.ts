import { describe, expect, it } from "vitest";
import {
  NOTARIAL_FEE,
  SIMPLE_FEE,
  WAIVER_TOTAL,
  amountDue,
  chargeLabel,
  settlementOf,
  waiverReady,
} from "@/lib/billing";
import { expressServices } from "@/lib/express";
import { calculateRedemption, familyCases, jurisdictions } from "@/lib/pizon";

describe("Monetização simulada", () => {
  it("cobra R$ 49,90 pela varredura e emissão notarial e R$ 14,90 nos serviços simples", () => {
    expect(NOTARIAL_FEE).toBe(49.9);
    expect(SIMPLE_FEE).toBe(14.9);
    expect(Math.min(...expressServices.map((service) => service.price))).toBe(14.9);
    expect(chargeLabel(NOTARIAL_FEE, false)).toContain("49,90");
  });

  it("aplica a taxa de sucesso de 1,5% sobre o patrimônio resgatado", () => {
    const person = familyCases[0];
    const rule = jurisdictions[1];
    if (person === undefined || rule === undefined) {
      throw new Error("Caso ausente");
    }
    const result = calculateRedemption(person, rule);
    expect(result.fee).toBeCloseTo(result.gross * 0.015, 6);
    expect(result.net).toBeCloseTo(result.gross - result.tax - result.fee, 6);
  });

  it("zera o total quando a isenção é concedida", () => {
    expect(amountDue(NOTARIAL_FEE, true)).toBe(0);
    expect(chargeLabel(NOTARIAL_FEE, true)).toBe("R$ 0,00 (ISENÇÃO INTEGRAL CONCEDIDA)");
    expect(WAIVER_TOTAL).toBe("R$ 0,00 (ISENÇÃO INTEGRAL CONCEDIDA)");
  });

  it("libera o certificado só com pagamento aprovado ou isenção", () => {
    expect(settlementOf(false, false)).toBe("pending");
    expect(settlementOf(false, true)).toBe("paid");
    expect(settlementOf(true, false)).toBe("exempt");
  });

  it("exige a declaração marcada e um comprovante para conceder a isenção", () => {
    expect(waiverReady(false, "comprovante.pdf")).toBe(false);
    expect(waiverReady(true, " ")).toBe(false);
    expect(waiverReady(true, "comprovante.pdf")).toBe(true);
  });
});
