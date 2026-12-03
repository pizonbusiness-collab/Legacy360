import { calculatePortability, calculateRedemption, sha256 } from "@/lib/pizon";
import type { FamilyCase, Jurisdiction, Redemption } from "@/lib/pizon";

export const JOURNEY_RULE = "Jornada do Beneficiário · descoberta de ativo";
export const PROOF_MIN = 20;

export type JourneyChoice = "portability" | "redemption";

export interface Journey {
  opened: boolean;
  identified: boolean;
  proofHash: string;
  choice: JourneyChoice | null;
}

export const emptyJourney: Journey = {
  opened: false,
  identified: false,
  proofHash: "",
  choice: null,
};

// The order is the journey: a step only opens when every step before it is done.
export const journeySteps: Array<{
  id: string;
  title: string;
  done: (journey: Journey) => boolean;
}> = [
  { id: "notice", title: "Você recebeu um aviso", done: (journey) => journey.opened },
  { id: "asset", title: "Veja o que foi deixado", done: (journey) => journey.identified },
  { id: "proof", title: "Conte qual é o seu vínculo", done: (journey) => journey.proofHash !== "" },
  { id: "choice", title: "Escolha o que fazer", done: (journey) => journey.choice !== null },
];

export function currentStep(journey: Journey): number {
  const pending = journeySteps.findIndex((step) => !step.done(journey));
  return pending === -1 ? journeySteps.length : pending;
}

export function proofReady(text: string): boolean {
  return text.trim().length >= PROOF_MIN;
}

// Only the fingerprint of the text is kept and audited, never the text itself.
export function proofSeal(caseId: string, text: string): Promise<string> {
  return sha256(JSON.stringify({ caseId, proof: text.trim() }));
}

export interface JourneyOption {
  id: JourneyChoice;
  title: string;
  summary: string;
  costLabel: string;
  rate: number;
  amounts: Redemption;
  allowed: boolean;
  reason: string;
}

export function journeyOptions(person: FamilyCase, rule: Jurisdiction): Array<JourneyOption> {
  const minor = person.age < rule.minimumAge;
  const blocked = minor
    ? `Resgate bloqueado: beneficiário menor de ${String(rule.minimumAge)} anos só pode manter o investimento, com tutor legal.`
    : "Esta regra fictícia não permite resgate em dinheiro.";
  return [
    {
      id: "portability",
      title: "Portabilidade",
      summary: "Ficar com o investimento, agora em seu nome.",
      costLabel: "Taxa administrativa",
      rate: rule.portabilityFee,
      amounts: calculatePortability(person, rule),
      allowed: true,
      reason: "",
    },
    {
      id: "redemption",
      title: "Resgate",
      summary: "Vender e receber o valor em dinheiro.",
      costLabel: "Penalidade no resgate",
      rate: rule.tax,
      amounts: calculateRedemption(person, rule),
      allowed: rule.cash && !minor,
      reason: rule.cash && !minor ? "" : blocked,
    },
  ];
}

// One choice per case: a second click or a blocked option changes nothing.
export function canChoose(journey: Journey, option: JourneyOption): boolean {
  return currentStep(journey) === journeySteps.length - 1 && option.allowed;
}

// The button says what happens in everyday words, with the formal name beside it.
export function choiceAction(choice: JourneyChoice): string {
  return choice === "portability"
    ? "Transferir para meu nome (Portabilidade)"
    : "Sacar valor (Resgate)";
}

export function choiceLabel(choice: JourneyChoice): string {
  return choice === "portability" ? "Portabilidade" : "Resgate";
}
