import { PAID_BADGE, WAIVER_BADGE } from "@/lib/billing";
import { expressServices } from "@/lib/express";
import type { ExpressRecord } from "@/lib/express";
import { money } from "@/lib/pizon";
import { RECEIPT_LOGO } from "@/lib/receipt-logo";

export const RECEIPT_BUTTON = "Baixar recibo";
export const RECEIPT_EVENT = "RECEIPT_DOWNLOADED";
export const RECEIPT_SYSTEM = "Legacy360 — Three Generation Scan";
export const RECEIPT_SUBTITLE = "Balcão Express · Transmissão de Legado & Cartório Digital";
export const RECEIPT_WAIVED = "R$ 0,00 · ISENÇÃO INTEGRAL CONCEDIDA";
export const RECEIPT_WAIVER_SEAL = `${WAIVER_BADGE} (Declaração de Hipossuficiência)`;
export const RECEIPT_FOOTER =
  "COMPROVANTE DE SIMULAÇÃO (HACKLAB GLINA 2026) — Documento gerado em ambiente de testes com dados fictícios. Sem validade jurídica ou cartorial real.";

export type ReceiptDocument = Pick<
  ExpressRecord,
  | "id"
  | "title"
  | "hash"
  | "seal"
  | "issuedAt"
  | "requester"
  | "requesterDocument"
  | "auditHash"
  | "price"
  | "settled"
  | "proof"
> & { service: string };

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function receiptProtocol(record: ReceiptDocument): string {
  return `PZN-REC-${record.auditHash.slice(0, 12).toUpperCase()}`;
}

export function receiptFileName(record: ReceiptDocument): string {
  return `recibo-legacy360-${record.id}.html`;
}

export function receiptAmount(record: ReceiptDocument): string {
  if (record.settled === "exempt") {
    return RECEIPT_WAIVED;
  }
  return `${money(record.price)} · ${PAID_BADGE}`;
}

export function receiptEvent(record: ReceiptDocument): string {
  return `${RECEIPT_EVENT} · recibo simulado ${receiptProtocol(record)} do documento ${record.id} baixado · sem nova cobrança`;
}

export function firstDownload(downloaded: ReadonlyArray<string>, id: string): boolean {
  return !downloaded.includes(id);
}

function row(label: string, value: string): string {
  return `<div class="row"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`;
}

export function receiptHtml(record: ReceiptDocument): string {
  const service = expressServices.find((item) => item.id === record.service);
  const subtitle = record.service === "dossier"
    ? "Dossiê Jurídico · Transmissão de Legado & Cartório Digital"
    : RECEIPT_SUBTITLE;
  const exempt = record.settled === "exempt";
  const waiver = exempt
    ? `<p class="seal">${escapeHtml(RECEIPT_WAIVER_SEAL)}</p>${row("Comprovante anexado", record.proof)}`
    : "";
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Recibo simulado ${escapeHtml(receiptProtocol(record))} · Legacy360</title>
<style>
*{box-sizing:border-box}
body{margin:0;padding:16px;background:#0A1120;color:#E6EDF7;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:15px;line-height:1.55;print-color-adjust:exact}
main{max-width:720px;margin:0 auto;background:#111C33;border:1px solid #00D4FF;border-radius:12px;padding:24px}
header{border-bottom:1px solid #24345A;padding-bottom:16px}
h1{margin:0;font-size:20px;color:#00D4FF}
.logo{display:block;margin:0 0 10px;opacity:.9}
h2{margin:24px 0 8px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#00D4FF}
.sub{margin:4px 0 0;font-style:italic;color:#B7C3D9}
.protocol{margin:12px 0 0;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:14px}
dl{margin:0}
.row{display:flex;flex-wrap:wrap;gap:4px 16px;padding:8px 0;border-bottom:1px solid #24345A}
dt{flex:0 0 190px;color:#B7C3D9}
dd{flex:1 1 220px;margin:0;overflow-wrap:anywhere}
.amount{margin:0;padding:14px;border:1px solid #10B981;border-radius:8px;font-size:17px;font-weight:700;color:#10B981}
.seal{display:inline-block;margin:12px 0 4px;padding:6px 10px;border-radius:6px;background:#10B981;color:#04130D;font-size:13px;font-weight:700}
.hash{margin:0;padding:14px;border:1px solid #24345A;border-radius:8px;background:#0A1120;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;overflow-wrap:anywhere;word-break:break-all}
.note{margin:8px 0 0;font-size:13px;color:#B7C3D9}
footer{margin-top:24px;padding-top:16px;border-top:1px solid #D92638;font-size:13px;font-weight:600;color:#FFB4BB}
button{margin-top:20px;width:100%;min-height:44px;border:0;border-radius:8px;background:#00D4FF;color:#0A1120;font-size:15px;font-weight:700;cursor:pointer}
@media (min-width:640px){body{padding:32px}button{width:auto;padding:0 24px}}
@page{size:A4;margin:12mm}
@media print{body{padding:0;background:#fff;color:#0A1120}main{border-color:#0A1120;background:#fff}h1,h2{color:#0A1120}.sub,dt,.note{color:#44506A}.hash{background:#fff;border-color:#0A1120}.row{border-color:#C9D2E3}footer{color:#8A1220}button{display:none}}
</style>
</head>
<body>
<main>
<header>
<img class="logo" src="${RECEIPT_LOGO}" alt="" width="57" height="56">
<h1>${escapeHtml(RECEIPT_SYSTEM)}</h1>
<p class="sub">${escapeHtml(subtitle)}</p>
<p class="protocol">Protocolo: ${escapeHtml(receiptProtocol(record))}</p>
</header>
<h2>Dados do ato notarial</h2>
<dl>
${row("Serviço realizado", service?.title ?? record.title)}
${row("Título do documento", record.title)}
${row("Requerente", record.requester)}
${row("Documento fictício", record.requesterDocument)}
${row("Emissão (timestamp ISO)", record.issuedAt)}
${row("Selo simulado", record.seal)}
${row("Registro na Trilha de Auditoria", record.id)}
</dl>
<h2>Quadro financeiro e isenção social</h2>
<p class="amount">${escapeHtml(receiptAmount(record))}</p>
<dl>${waiver}</dl>
<h2>Prova criptográfica de integridade</h2>
<p class="hash">${escapeHtml(record.auditHash)}</p>
<p class="note">Hash SHA-256 do registro ${escapeHtml(record.id)} na Trilha de Auditoria. SHA-256 do documento emitido: <span style="overflow-wrap:anywhere;word-break:break-all">${escapeHtml(record.hash)}</span></p>
<button type="button" onclick="window.print()">Salvar como PDF</button>
<footer>${escapeHtml(RECEIPT_FOOTER)}</footer>
</main>
</body>
</html>
`;
}
