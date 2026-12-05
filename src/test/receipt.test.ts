import { describe, expect, it } from "vitest";
import type { ExpressRecord } from "@/lib/express";
import type { ReceiptDocument } from "@/lib/receipt";
import {
  RECEIPT_FOOTER,
  firstDownload,
  receiptAmount,
  receiptEvent,
  receiptFileName,
  receiptHtml,
} from "@/lib/receipt";

const paid: ExpressRecord = {
  service: "copy",
  title: "Cópia autenticada · <teste>.pdf",
  hash: "a".repeat(64),
  rule: "",
  caseId: "",
  id: "EVT-00007",
  seal: "PZN-AUT-AAAAAAAAAAAA",
  issuedAt: "2026-12-02T06:40:00.000Z",
  actor: "Lucas Almeida · Herdeiro / Requerente",
  charge: "R$ 14,90",
  receipt: [],
  requester: "Lucas Almeida",
  requesterDocument: "•••••••••11",
  auditHash: "c0ffee".padEnd(64, "9"),
  price: 14.9,
  settled: "paid",
  proof: "",
};
const exempt: ExpressRecord = {
  ...paid,
  settled: "exempt",
  proof: "Comprovante CadÚnico Fictício",
};
const dossier: ReceiptDocument = {
  ...paid,
  service: "dossier",
  title: "Varredura e Emissão Notarial · Dossiê Jurídico",
  price: 49.9,
};

function plain(value: string): string {
  return value.replaceAll("\u00A0", " ");
}

describe("recibo simulado do Balcão Express", () => {
  it("mantém R$ 49,90 no recibo pago do Dossiê Jurídico", () => {
    expect(plain(receiptAmount(dossier))).toBe("R$ 49,90 · PAGAMENTO SIMULADO APROVADO");
  });

  it("mantém a isenção integral no recibo do Dossiê Jurídico", () => {
    expect(receiptAmount({ ...dossier, settled: "exempt" })).toBe(
      "R$ 0,00 · ISENÇÃO INTEGRAL CONCEDIDA",
    );
  });

  it("não registra novamente o download do mesmo Dossiê Jurídico", () => {
    expect(firstDownload([], dossier.id)).toBe(true);
    expect(firstDownload([dossier.id], dossier.id)).toBe(false);
  });
  it("nomeia o arquivo com o registro da auditoria", () => {
    expect(receiptFileName(paid)).toBe("recibo-legacy360-EVT-00007.html");
  });

  it("mostra o valor e o pagamento simulado aprovado", () => {
    expect(plain(receiptAmount(paid))).toBe("R$ 14,90 · PAGAMENTO SIMULADO APROVADO");
    expect(receiptHtml(paid)).not.toContain("GRATUIDADE LEGAL VERIFICADA");
  });

  it("mostra a isenção integral, o selo de gratuidade e o comprovante", () => {
    const html = receiptHtml(exempt);
    expect(html).toContain("R$ 0,00 · ISENÇÃO INTEGRAL CONCEDIDA");
    expect(html).toContain("GRATUIDADE LEGAL VERIFICADA (Declaração de Hipossuficiência)");
    expect(html).toContain("Comprovante CadÚnico Fictício");
  });

  it("traz cabeçalho, dados do ato, hash completo de 64 caracteres e o aviso legal", () => {
    const html = receiptHtml(paid);
    expect(html).toContain("Legacy360 — Three Generation Scan");
    expect(html).toContain("Balcão Express · Transmissão de Legado &amp; Cartório Digital");
    expect(html).toContain("Protocolo: PZN-REC-C0FFEE999999");
    expect(html).toContain("Autenticação Digital de Documento");
    expect(html).toContain("Lucas Almeida");
    expect(html).toContain("2026-12-02T06:40:00.000Z");
    expect(html).toContain("EVT-00007");
    expect(html).toContain(paid.auditHash);
    expect(paid.auditHash).toHaveLength(64);
    expect(html).toContain(RECEIPT_FOOTER);
    expect(RECEIPT_FOOTER).toBe(
      "COMPROVANTE DE SIMULAÇÃO (HACKLAB GLINA 2026) — Documento gerado em ambiente de testes com dados fictícios. Sem validade jurídica ou cartorial real.",
    );
  });

  it("não deixa o título do documento virar código no arquivo", () => {
    expect(receiptHtml(paid)).toContain("&lt;teste&gt;.pdf");
  });

  it("registra RECEIPT_DOWNLOADED só no primeiro download, sem nova cobrança", () => {
    expect(receiptEvent(paid)).toContain("RECEIPT_DOWNLOADED");
    expect(receiptEvent(paid)).toContain("sem nova cobrança");
    expect(firstDownload([], "EVT-00007")).toBe(true);
    expect(firstDownload(["EVT-00007"], "EVT-00007")).toBe(false);
  });
});
