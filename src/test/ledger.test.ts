import { describe, expect, it } from "vitest";
import { initialLedger, nextLedgerEvent } from "@/lib/ledger";
import { hashPayload } from "@/lib/pizon";

describe("Auditoria inicial demonstrativa", () => {
  it("inicia em 03 com os cadastros de Lucas, Sofia e Kenji", () => {
    expect(initialLedger).toHaveLength(3);
    expect(initialLedger.map((event) => event.payload.action.split(" · ")[1])).toEqual([
      "Lucas Almeida",
      "Sofia Mendes",
      "Kenji Takahashi",
    ]);
    expect(initialLedger.map((event) => event.payload.id)).toEqual([
      "EVT-00001",
      "EVT-00002",
      "EVT-00003",
    ]);
  });

  it("cada cadastro tem timestamp válido e hash SHA-256 encadeado verificável", async () => {
    await Promise.all(
      initialLedger.map(async (event, index) => {
        expect(Number.isFinite(Date.parse(event.payload.timestamp))).toBe(true);
        expect(event.hash).toMatch(/^[a-f0-9]{64}$/u);
        expect(event.hash).toBe(await hashPayload(event.payload));
        expect(event.payload.previousHash).toBe(initialLedger[index - 1]?.hash ?? "0".repeat(64));
      }),
    );
    expect(new Set(initialLedger.map((event) => event.hash)).size).toBe(3);
  });

  it("as novas ações incrementam para 04, 05 e 06 mantendo a cadeia", async () => {
    const ledger = [...initialLedger];
    await ["EVT-00004", "EVT-00005", "EVT-00006"].reduce(async (previous, id) => {
      await previous;
      const previousHash = ledger.at(-1)?.hash;
      const event = await nextLedgerEvent(ledger, "Nova ação simulada", "ch", "Avaliador");
      expect(event.payload.id).toBe(id);
      expect(event.payload.previousHash).toBe(previousHash);
      expect(event.hash).toBe(await hashPayload(event.payload));
      ledger.push(event);
    }, Promise.resolve());
    expect(ledger).toHaveLength(6);
    expect(initialLedger).toHaveLength(3);
  });
});
