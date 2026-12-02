import { SUCCESS_FEE_RATE, money } from "@/lib/pizon";

export type Settlement = "pending" | "paid" | "exempt";

export interface FeeLine {
  label: string;
  value: string;
  note: string;
}

export interface Receipt {
  owner: string;
  scope: string;
  kind: "paid" | "exempt";
  eventId: string;
  issuedAt: string;
  proof: string;
}

export const RECEIPT_TITLE = "RECIBO SIMULADO DE EMOLUMENTOS — nenhuma cobrança real foi efetuada";

export const NOTARIAL_FEE = 49.9;
export const SIMPLE_FEE = 14.9;
export const EXPRESS_SCOPE = "balcao-express";
export const BILLING_RULE = "Emolumentos simulados · modelo de negócios";
export const WAIVER_RULE = "Gratuidade da justiça · art. 98 do CPC (simulação)";
export const PAY_LABEL = "Simular Pagamento via PIX / Cartão";
export const PAID_BADGE = "PAGAMENTO SIMULADO APROVADO";
export const WAIVER_LABEL = "Solicitar Isenção (Gratuidade Jurídica / Hipossuficiência)";
export const WAIVER_TOTAL = "R$ 0,00 (ISENÇÃO INTEGRAL CONCEDIDA)";
export const WAIVER_BADGE = "GRATUIDADE LEGAL VERIFICADA";
export const SAMPLE_PROOF = "Comprovante CadÚnico Fictício";
export const BILLING_SEAL =
  "Simulação de modelo de negócios e inclusão social — nenhuma cobrança real é efetuada.";
export const WAIVER_DECLARATION =
  "Declaro, sob as penas da lei, que não tenho recursos suficientes para pagar custas, emolumentos e despesas sem prejuízo do meu sustento e do de minha família (art. 98 do CPC). Declaração simulada.";

export const successRateLabel = `${SUCCESS_FEE_RATE.toLocaleString("pt-BR")}%`;

export const feeLines: Array<FeeLine> = [
  {
    label: "Taxa de Varredura e Emissão Notarial",
    value: money(NOTARIAL_FEE),
    note: `Serviços simples a partir de ${money(SIMPLE_FEE)}.`,
  },
  {
    label: "Taxa de Sucesso Sucessória (Success Fee)",
    value: successRateLabel,
    note: "Aplicada exclusivamente quando há transferência ou resgate efetivo de patrimônio localizado.",
  },
];

export function dossierScope(caseId: string): string {
  return `dossie:${caseId}`;
}

export function scopeKey(profileId: string, scope: string): string {
  return `${profileId}|${scope}`;
}

export function settlementOf(waived: boolean, paid: boolean): Settlement {
  if (waived) {
    return "exempt";
  }
  return paid ? "paid" : "pending";
}

export function amountDue(amount: number, waived: boolean): number {
  return waived ? 0 : amount;
}

export function chargeLabel(amount: number, waived: boolean): string {
  return waived ? WAIVER_TOTAL : money(amount);
}

export function waiverReady(declared: boolean, proof: string): boolean {
  return declared && proof.trim() !== "";
}

export function findReceipt(
  receipts: Array<Receipt>,
  owner: string,
  scope: string,
): Receipt | null {
  const own = receipts.filter((item) => item.owner === owner);
  return (
    own.find((item) => item.kind === "exempt") ??
    own.find((item) => item.kind === "paid" && item.scope === scope) ??
    null
  );
}

export function receiptLines(receipt: Receipt | null, amount: number): Array<string> {
  if (receipt === null) {
    return [RECEIPT_TITLE, "Situação: emolumento simulado não quitado por este perfil"];
  }
  if (receipt.kind === "exempt") {
    return [
      RECEIPT_TITLE,
      `Valor: ${WAIVER_TOTAL}`,
      `Situação: ${WAIVER_BADGE} · declaração de hipossuficiência (art. 98 do CPC)`,
      `Comprovante simulado: ${receipt.proof}`,
      `Concedida em: ${receipt.issuedAt}`,
      `Registro de auditoria: ${receipt.eventId}`,
    ];
  }
  return [
    RECEIPT_TITLE,
    `Valor: ${money(amount)}`,
    `Situação: ${PAID_BADGE} · PIX / Cartão (simulado)`,
    `Aprovado em: ${receipt.issuedAt}`,
    `Registro de auditoria: ${receipt.eventId}`,
  ];
}
