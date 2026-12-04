import { familyCases, sha256 } from "@/lib/pizon";
import type { EstatePlan, PlanVersion } from "@/lib/estate";

export interface DemoFamily {
  id: string;
  title: string;
  caseId: string;
  holderId: string;
  plan: EstatePlan;
  history: Array<PlanVersion>;
}

const GENESIS = "0".repeat(64);

// Pre-loaded instructions: fixed fictitious dates and their own chained SHA-256, not live audit rows.
export const demoFamilies: Array<DemoFamily> = [
  {
    id: "alpha",
    title: "Família Fictícia Alpha (Jurisdição A)",
    caseId: "lucas",
    holderId: "antonio",
    plan: {
      assets: [
        { id: 1, name: "Cotas fictícias · Fundo patrimonial Helvetia", value: 1_580_250_000 },
        { id: 2, name: "Cotas tokenizadas Glina (simuladas)", value: 420_000_000 },
      ],
      beneficiaries: [
        { id: 1, name: "José Almeida", share: 60 },
        { id: 2, name: "Roberto Almeida", share: 40 },
      ],
      version: 1,
      status: "active",
    },
    history: [
      {
        version: 1,
        kind: "signed",
        at: "1996-05-20T14:10:00.000Z",
        eventId: "DEMO-ALPHA-01",
        hash: "604f11f3e3e5497237d01239ddc73c33e8c224f80dd459b6a26a3a312c4ecf44",
        shares: "José Almeida 60% · Roberto Almeida 40%",
        replaces: "",
        late: false,
        preloaded: true,
      },
    ],
  },
  {
    id: "beta",
    title: "Família Fictícia Beta (Jurisdição B — com Revogação de Instrução)",
    caseId: "kenji",
    holderId: "yukio",
    plan: {
      assets: [{ id: 1, name: "Cotas fictícias · Fundo imobiliário Sakura Trust", value: 1_347_500 }],
      beneficiaries: [
        { id: 1, name: "Akira Takahashi", share: 50 },
        { id: 2, name: "Hiroshi Takahashi", share: 30 },
        { id: 3, name: "Kenji Takahashi", share: 20 },
      ],
      version: 2,
      status: "active",
    },
    history: [
      {
        version: 1,
        kind: "signed",
        at: "2007-03-12T13:00:00.000Z",
        eventId: "DEMO-BETA-01",
        hash: "c98bc434bab8ec6f6fd65773394bc0d8fb2126c15b7849d21a312ebf3d5a49c5",
        shares: "Akira Takahashi 70% · Hiroshi Takahashi 30%",
        replaces: "",
        late: false,
        preloaded: true,
      },
      {
        version: 1,
        kind: "revoked",
        at: "2008-09-04T12:30:00.000Z",
        eventId: "DEMO-BETA-02",
        hash: "59580edd472660ba3776f4e92bb8bbbe5bf738c04124cdffd080dbdba91a059f",
        shares: "Akira Takahashi 70% · Hiroshi Takahashi 30%",
        replaces: "",
        late: false,
        preloaded: true,
      },
      {
        version: 2,
        kind: "signed",
        at: "2008-09-04T12:45:00.000Z",
        eventId: "DEMO-BETA-03",
        hash: "e43ca15c68a757a460a8128ce5c3562cc1d052f6aa85961c1fe6a01aa0fd14ae",
        shares: "Akira Takahashi 50% · Hiroshi Takahashi 30% · Kenji Takahashi 20%",
        replaces: "v1: Akira Takahashi 70% · Hiroshi Takahashi 30%",
        late: false,
        preloaded: true,
      },
    ],
  },
];

export function familyOfCase(caseId: string): DemoFamily | undefined {
  return demoFamilies.find((item) => item.caseId === caseId);
}

export function familyOfHolder(holderId: string): DemoFamily | undefined {
  return demoFamilies.find((item) => item.holderId === holderId);
}

// Suggestions follow the holder's fixed family; account investors use the selected demo case.
export function relativesForPlan(
  holderId: string,
  caseId: string,
): { label: string; names: Array<string> } | null {
  const family = familyOfHolder(holderId) ?? familyOfCase(caseId);
  const person = familyCases.find((item) => item.id === family?.caseId);
  if (family === undefined || person === undefined) {
    return null;
  }
  return {
    label: `Família ${person.country.toUpperCase()} · ${person.ancestor}`,
    names: [person.grandparent, person.parent, person.name],
  };
}

export function versionSeal(
  holderId: string,
  entry: PlanVersion,
  previousHash: string,
): Promise<string> {
  return sha256(
    JSON.stringify({
      id: entry.eventId,
      holder: holderId,
      version: entry.version,
      kind: entry.kind,
      at: entry.at,
      shares: entry.shares,
      replaces: entry.replaces,
      previousHash,
    }),
  );
}

// Recomputes every pre-loaded seal against the one before it; a single edited field breaks the chain.
export async function verifyFamily(family: DemoFamily): Promise<boolean> {
  const seals = await Promise.all(
    family.history.map((entry, index) =>
      versionSeal(family.holderId, entry, family.history[index - 1]?.hash ?? GENESIS),
    ),
  );
  return seals.every((seal, index) => seal === family.history[index]?.hash);
}
