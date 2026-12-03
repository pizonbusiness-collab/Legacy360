import { hashPayload } from "@/lib/pizon";
import type { LedgerEvent } from "@/lib/pizon";

// Fixed demonstration timestamps: these registrations are pre-audited, not live acts.
export const initialLedger: Array<LedgerEvent> = [
  {
    payload: {
      id: "EVT-00001",
      timestamp: "2026-12-02T18:36:00.000Z",
      actor: "Tabelião Oficial · Tabelião / Auditor Oficial",
      action: "Cadastro inicial demonstrativo · Lucas Almeida",
      rule: "a",
      previousHash: "0000000000000000000000000000000000000000000000000000000000000000",
    },
    hash: "79eea9bab323d4b296d1d2ae25f26824c41cfe88fd696647fe2e4307ec3be2cd",
  },
  {
    payload: {
      id: "EVT-00002",
      timestamp: "2026-12-02T18:36:01.000Z",
      actor: "Tabelião Oficial · Tabelião / Auditor Oficial",
      action: "Cadastro inicial demonstrativo · Sofia Mendes",
      rule: "a",
      previousHash: "79eea9bab323d4b296d1d2ae25f26824c41cfe88fd696647fe2e4307ec3be2cd",
    },
    hash: "26c5eb19f1e4c49a6097b4110641c618602d2689ac4d982600677596302f43bc",
  },
  {
    payload: {
      id: "EVT-00003",
      timestamp: "2026-12-02T18:36:02.000Z",
      actor: "Tabelião Oficial · Tabelião / Auditor Oficial",
      action: "Cadastro inicial demonstrativo · Kenji Takahashi",
      rule: "b",
      previousHash: "26c5eb19f1e4c49a6097b4110641c618602d2689ac4d982600677596302f43bc",
    },
    hash: "b771bcc06a89688490b03d2e873cecffb02111ba48d0cf54ca4f4f125973dc48",
  },
];

export async function nextLedgerEvent(
  ledger: Array<LedgerEvent>,
  action: string,
  rule: string,
  actor: string,
): Promise<LedgerEvent> {
  const payload = {
    id: `EVT-${String(ledger.length + 1).padStart(5, "0")}`,
    timestamp: new Date().toISOString(),
    actor,
    action,
    rule,
    previousHash: ledger.at(-1)?.hash ?? "0".repeat(64),
  };
  return { payload, hash: await hashPayload(payload) };
}
