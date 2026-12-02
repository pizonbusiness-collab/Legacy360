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
      rule: "ch",
      previousHash: "0000000000000000000000000000000000000000000000000000000000000000",
    },
    hash: "d72ee9a081c715d0da672cc19c060a243e20502c84be32ae70c66891caecc669",
  },
  {
    payload: {
      id: "EVT-00002",
      timestamp: "2026-12-02T18:36:01.000Z",
      actor: "Tabelião Oficial · Tabelião / Auditor Oficial",
      action: "Cadastro inicial demonstrativo · Sofia Mendes",
      rule: "us",
      previousHash: "d72ee9a081c715d0da672cc19c060a243e20502c84be32ae70c66891caecc669",
    },
    hash: "e5113b0c9ee62455e417236dcd9bebc9c24737bc77d3fd9eef5ff7f3bb013eb1",
  },
  {
    payload: {
      id: "EVT-00003",
      timestamp: "2026-12-02T18:36:02.000Z",
      actor: "Tabelião Oficial · Tabelião / Auditor Oficial",
      action: "Cadastro inicial demonstrativo · Kenji Takahashi",
      rule: "jp",
      previousHash: "e5113b0c9ee62455e417236dcd9bebc9c24737bc77d3fd9eef5ff7f3bb013eb1",
    },
    hash: "a697f57671583cd2720db437d1c4881f5c9588582ca25a832f681b4be1be70e7",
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
