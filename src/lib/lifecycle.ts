// Dossier lifecycle: states, transitions and guards are data, so a new state or rule is one entry.
import { familyCases, getOpinion, jurisdictions } from "./pizon";
import type { FamilyCase, Jurisdiction } from "./pizon";
import { registerPlan, revokePlan } from "./estate";

export type DossierState =
  | "REGISTRADO"
  | "EVENTO_COMUNICADO"
  | "EM_VERIFICACAO"
  | "EM_CONTESTACAO"
  | "BLOQUEADO_JURISDICAO"
  | "PARECER_EMITIDO"
  | "ASSUMIDO"
  | "RESGATADO"
  | "REVOGADO";

export type Destination = "ASSUME POSITION" | "REDEEM IN CASH";
export type Tone = "neutral" | "warning" | "danger" | "success";

export const TRUSTED_TOTAL = 3;
export const TRUSTED_REQUIRED = 2;
export const LIFECYCLE_RULE = "Máquina de estados do dossiê";
export const EVENT_RULE = "Comunicação do evento sucessório · 4 canais";

export const eventChannels = [
  { id: "phone", label: "Telefone (SMS/Voz)", detail: "Aviso por SMS e ligação de voz" },
  { id: "email", label: "E-mail Criptografado", detail: "Mensagem cifrada com o protocolo" },
  { id: "app", label: "Aplicativo PizoN", detail: "Notificação no aplicativo instalado" },
  { id: "advisor", label: "Assessor Jurídico", detail: "Comunicado ao assessor indicado" },
];

export const stateInfo: Record<DossierState, { tone: Tone; text: string }> = {
  REGISTRADO: {
    tone: "neutral",
    text: "Dossiê aberto após a varredura. Nenhum beneficiário foi avisado ainda.",
  },
  EVENTO_COMUNICADO: {
    tone: "neutral",
    text: "O evento sucessório foi comunicado pelos 4 canais oficiais; aguarda a primeira prova.",
  },
  EM_VERIFICACAO: {
    tone: "neutral",
    text: "Atestado de óbito, identidade, pessoas de confiança e prazo de contestação em conferência.",
  },
  EM_CONTESTACAO: {
    tone: "danger",
    text: "Há impugnação ativa: a liberação fica travada até termo de partilha ou decisão arbitral.",
  },
  BLOQUEADO_JURISDICAO: {
    tone: "danger",
    text: "A regra do país do ativo impede a liberação até a exigência local ser cumprida.",
  },
  PARECER_EMITIDO: {
    tone: "warning",
    text: "Os 4 marcos estão cumpridos e o parecer libera a escolha do destino do ativo.",
  },
  ASSUMIDO: {
    tone: "success",
    text: "O beneficiário assumiu a posição do ativo, sem venda. Estado final.",
  },
  RESGATADO: {
    tone: "success",
    text: "O ativo foi resgatado em dinheiro, com as deduções demonstradas. Estado final.",
  },
  REVOGADO: {
    tone: "danger",
    text: "O titular em vida revogou as instruções. Nada pode ser liberado. Estado final.",
  },
};

// Columns of the diagram, in the order the dossier walks through them.
export const stages: Array<Array<DossierState>> = [
  ["REGISTRADO"],
  ["EVENTO_COMUNICADO"],
  ["EM_VERIFICACAO"],
  ["EM_CONTESTACAO", "BLOQUEADO_JURISDICAO"],
  ["PARECER_EMITIDO"],
  ["ASSUMIDO", "RESGATADO"],
];

export interface Facts {
  revoked: boolean;
  living: boolean;
  notified: boolean;
  death: boolean;
  identity: boolean;
  trusted: Array<boolean>;
  windowClosed: boolean;
  conflict: boolean;
  jurisdictionBlocked: boolean;
  minor: boolean;
  tutor: boolean;
  cashAllowed: boolean;
  outcome: Destination | null;
}

export interface Evidence {
  revoked: boolean;
  living: boolean;
  notified: boolean;
  deathCertified: boolean;
  identity: boolean;
  biometric: boolean;
  witnesses: Array<boolean>;
  windowClosed: boolean;
  conflict: boolean;
  taxPaid: boolean;
  certificate: { choice: Destination } | null;
}

export function factsFor(
  person: FamilyCase,
  rule: Jurisdiction,
  evidence: Evidence,
  tutor: boolean,
): Facts {
  const opinion = getOpinion(person, rule, evidence);
  return {
    revoked: evidence.revoked,
    living: evidence.living,
    notified: evidence.notified,
    death: evidence.deathCertified,
    identity: evidence.identity && evidence.biometric,
    trusted: evidence.witnesses,
    windowClosed: evidence.windowClosed,
    conflict: evidence.conflict,
    jurisdictionBlocked: rule.prepayment && !evidence.taxPaid,
    minor: opinion.minor,
    tutor,
    cashAllowed: opinion.cashAllowed,
    outcome: evidence.certificate?.choice ?? null,
  };
}

export function trustedCount(confirmations: Array<boolean>): number {
  return confirmations.filter(Boolean).length;
}

export function trustedReady(confirmations: Array<boolean>): boolean {
  return trustedCount(confirmations) >= TRUSTED_REQUIRED;
}

export function proofComplete(facts: Facts): boolean {
  return facts.death && facts.identity && trustedReady(facts.trusted);
}

function started(facts: Facts): boolean {
  return facts.death || facts.identity || trustedCount(facts.trusted) > 0 || facts.windowClosed;
}

function cleared(facts: Facts): boolean {
  return (
    !facts.conflict && !facts.jurisdictionBlocked && proofComplete(facts) && facts.windowClosed
  );
}

export interface Transition {
  from: DossierState;
  to: DossierState;
  label: string;
  allowed: (facts: Facts) => boolean;
}

const revocable: Array<DossierState> = [
  "REGISTRADO",
  "EVENTO_COMUNICADO",
  "EM_VERIFICACAO",
  "EM_CONTESTACAO",
  "BLOQUEADO_JURISDICAO",
  "PARECER_EMITIDO",
];

export const transitions: Array<Transition> = [
  {
    from: "REGISTRADO",
    to: "EVENTO_COMUNICADO",
    label: "Evento sucessório comunicado pelos 4 canais oficiais",
    allowed: (facts) => facts.notified,
  },
  {
    from: "EVENTO_COMUNICADO",
    to: "EM_VERIFICACAO",
    label: "Primeira prova apresentada pelo beneficiário",
    allowed: (facts) => facts.notified && started(facts),
  },
  {
    from: "EM_VERIFICACAO",
    to: "EM_CONTESTACAO",
    label: "Impugnação registrada dentro do prazo",
    allowed: (facts) => facts.conflict,
  },
  {
    from: "EM_VERIFICACAO",
    to: "BLOQUEADO_JURISDICAO",
    label: "Regra do país do ativo impede a liberação",
    allowed: (facts) => !facts.conflict && facts.jurisdictionBlocked,
  },
  {
    from: "EM_VERIFICACAO",
    to: "PARECER_EMITIDO",
    label: "4 marcos cumpridos, sem contestação nem bloqueio",
    allowed: cleared,
  },
  {
    from: "EM_CONTESTACAO",
    to: "PARECER_EMITIDO",
    label: "Mediação concluída e 4 marcos cumpridos",
    allowed: cleared,
  },
  {
    from: "BLOQUEADO_JURISDICAO",
    to: "PARECER_EMITIDO",
    label: "Exigência do país cumprida e 4 marcos cumpridos",
    allowed: cleared,
  },
  {
    from: "PARECER_EMITIDO",
    to: "ASSUMIDO",
    label: "Assumir a posição (menor de idade só com tutor legal)",
    allowed: (facts) => !facts.minor || facts.tutor,
  },
  {
    from: "PARECER_EMITIDO",
    to: "RESGATADO",
    label: "Resgate em dinheiro (vedado a menor de idade)",
    allowed: (facts) => facts.cashAllowed,
  },
  ...revocable.map(
    (from): Transition => ({
      from,
      to: "REVOGADO",
      label: "Titular em vida revoga as instruções",
      allowed: (facts) => facts.living,
    }),
  ),
];

export function transitionsFrom(state: DossierState): Array<Transition> {
  return transitions.filter((item) => item.from === state);
}

export function canTransition(from: DossierState, to: DossierState, facts: Facts): boolean {
  const rule = transitions.find((item) => item.from === from && item.to === to);
  return rule !== undefined && rule.allowed(facts);
}

export function dossierState(facts: Facts): DossierState {
  if (facts.revoked) {
    return "REVOGADO";
  }
  if (facts.outcome !== null) {
    return facts.outcome === "ASSUME POSITION" ? "ASSUMIDO" : "RESGATADO";
  }
  if (!facts.notified) {
    return "REGISTRADO";
  }
  if (!started(facts)) {
    return "EVENTO_COMUNICADO";
  }
  if (facts.conflict) {
    return "EM_CONTESTACAO";
  }
  if (facts.jurisdictionBlocked) {
    return "BLOQUEADO_JURISDICAO";
  }
  return cleared(facts) ? "PARECER_EMITIDO" : "EM_VERIFICACAO";
}

// Everything done and nothing in the way: the starting point of each test scenario.
const clearFacts: Facts = {
  revoked: false,
  living: false,
  notified: true,
  death: true,
  identity: true,
  trusted: [true, true, false],
  windowClosed: true,
  conflict: false,
  jurisdictionBlocked: false,
  minor: false,
  tutor: false,
  cashAllowed: true,
  outcome: null,
};
const cleanLegal = { conflict: false, taxPaid: false, revoked: false };
const missing = [{ label: "Casos de demonstração disponíveis", pass: false }];

export interface Check {
  label: string;
  pass: boolean;
}

export interface Scenario {
  id: string;
  title: string;
  run: () => Array<Check>;
}

export const scenarios: Array<Scenario> = [
  {
    id: "minor",
    title: "Bloqueio de saque para menor de idade",
    run: (): Array<Check> => {
      const sofia = familyCases.find((item) => item.id === "sofia");
      const rule = jurisdictions.find((item) => item.id === sofia?.country);
      if (sofia === undefined || rule === undefined) {
        return missing;
      }
      const opinion = getOpinion(sofia, rule, cleanLegal);
      const facts = { ...clearFacts, minor: opinion.minor, cashAllowed: opinion.cashAllowed };
      return [
        { label: `Beneficiária de ${String(sofia.age)} anos tratada como menor`, pass: opinion.minor },
        {
          label: "PARECER_EMITIDO → RESGATADO recusado",
          pass: !canTransition("PARECER_EMITIDO", "RESGATADO", facts),
        },
        {
          label: "PARECER_EMITIDO → ASSUMIDO só com tutor legal",
          pass:
            !canTransition("PARECER_EMITIDO", "ASSUMIDO", facts) &&
            canTransition("PARECER_EMITIDO", "ASSUMIDO", { ...facts, tutor: true }),
        },
      ];
    },
  },
  {
    id: "contest",
    title: "Trava por contestação ativa",
    run: (): Array<Check> => {
      const facts = { ...clearFacts, conflict: true };
      return [
        { label: "Dossiê entra em EM_CONTESTACAO", pass: dossierState(facts) === "EM_CONTESTACAO" },
        {
          label: "EM_CONTESTACAO → PARECER_EMITIDO recusado",
          pass: !canTransition("EM_CONTESTACAO", "PARECER_EMITIDO", facts),
        },
        {
          label: "Liberado após a mediação concluída",
          pass: canTransition("EM_CONTESTACAO", "PARECER_EMITIDO", clearFacts),
        },
      ];
    },
  },
  {
    id: "trusted",
    title: "Bloqueio de transferência sem 2 de 3 pessoas de confiança",
    run: (): Array<Check> => {
      const one = { ...clearFacts, trusted: [true, false, false] };
      return [
        { label: "1 de 3 mantém o dossiê EM_VERIFICACAO", pass: dossierState(one) === "EM_VERIFICACAO" },
        {
          label: "EM_VERIFICACAO → PARECER_EMITIDO recusado com 1 de 3",
          pass: !canTransition("EM_VERIFICACAO", "PARECER_EMITIDO", one),
        },
        { label: "2 de 3 emite o parecer", pass: dossierState(clearFacts) === "PARECER_EMITIDO" },
      ];
    },
  },
  {
    id: "revoke",
    title: "Revogação pelo titular em vida",
    run: (): Array<Check> => {
      const signed = registerPlan({
        assets: [{ id: 1, name: "Cota de teste", value: 1000 }],
        beneficiaries: [
          { id: 1, name: "Beneficiário de teste A", share: 60 },
          { id: 2, name: "Beneficiário de teste B", share: 40 },
        ],
        version: 0,
        status: "draft",
      });
      const revoked = { ...clearFacts, revoked: true };
      return [
        { label: "Disposição assinada passa a revogada", pass: revokePlan(signed).status === "revoked" },
        {
          label: "Só o titular vivo aciona → REVOGADO",
          pass:
            canTransition("EM_VERIFICACAO", "REVOGADO", { ...clearFacts, living: true }) &&
            !canTransition("EM_VERIFICACAO", "REVOGADO", clearFacts),
        },
        {
          label: "REVOGADO é final: nenhuma transição de saída",
          pass: dossierState(revoked) === "REVOGADO" && transitionsFrom("REVOGADO").length === 0,
        },
      ];
    },
  },
  {
    id: "country",
    title: "Adição de novo país sem código",
    run: (): Array<Check> => {
      const lucas = familyCases.find((item) => item.id === "lucas");
      if (lucas === undefined) {
        return missing;
      }
      const rule: Jurisdiction = {
        id: "zz",
        country: "País de Teste",
        flag: "🏳️",
        minimumAge: lucas.age + 1,
        tax: 12,
        apostille: true,
        cash: true,
        prepayment: true,
        note: "Regra fictícia criada só com dados, para o teste.",
      };
      const pending = getOpinion(lucas, rule, cleanLegal);
      const paid = getOpinion(lucas, rule, { ...cleanLegal, taxPaid: true });
      return [
        { label: "Imposto prévio do novo país bloqueia a liberação", pass: pending.blocked },
        { label: "Quitação do imposto libera o parecer", pass: !paid.blocked },
        {
          label: "Maioridade do novo país veda o resgate em dinheiro",
          pass: paid.minor && !paid.cashAllowed,
        },
      ];
    },
  },
];

export function scenarioPassed(checks: Array<Check>): boolean {
  return checks.length > 0 && checks.every((item) => item.pass);
}
