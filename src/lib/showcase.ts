import { normalizeDocument } from "@/lib/access";
import { demoFamilies } from "@/lib/families";
import { familyCases, jurisdictions } from "@/lib/pizon";

export const SHOWCASE_LABEL = "Heranças & Editais Públicos";

export const SHOWCASE_INTRO =
  "Vitrine pública protegida: aqui aparecem só o código do caso, as iniciais de quem deixou, a regra, o prazo e a situação. Nome completo, documento e valores ficam guardados e só aparecem para quem comprova que é o herdeiro.";

export const SHOWCASE_NOTE =
  "Casos fictícios de demonstração: não são processos reais de tribunais nem valores reais a resgatar. Dados pessoais ficam fora desta vitrine; a auditoria tem acesso controlado.";

export const SHOWCASE_HEADING = "Editais fictícios do laboratório";

export const SHOWCASE_BADGE = "AVISO SIMULADO DE LABORATÓRIO";

export const SHOWCASE_CARD_NOTE = "Não é processo real de tribunal.";

export const SHOWCASE_STATUS = "Aguardando habilitação de herdeiro";

export const SHOWCASE_QUESTION =
  "Explique em palavras simples por que a vitrine pública de heranças mostra só código do caso, iniciais, regra, prazo e hash, e como o herdeiro vê o resto.";

// The only fields a public card may carry: no full name, document, address, asset or value.
export interface PublicNotice {
  title: string;
  code: string;
  caseId: string;
  holder: string;
  rule: string;
  status: string;
  hash: string;
}

export function initialsOf(name: string): string {
  return name
    .split(/\s+/u)
    .filter((part) => part !== "")
    .map((part) => `${part.charAt(0).toUpperCase()}.`)
    .join(" ");
}

function capitalize(value: string): string {
  return `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

// Derived from the demo families and their fictitious rule, so the window never drifts from the cases.
export function publicNotices(): Array<PublicNotice> {
  return demoFamilies.flatMap((family, index) => {
    const person = familyCases.find((item) => item.id === family.caseId);
    const rule = jurisdictions.find((item) => item.id === person?.country);
    const seal = family.history.at(-1);
    if (person === undefined || rule === undefined || seal === undefined) {
      return [];
    }
    const review = rule.humanReview ? " · com revisão humana" : "";
    const number = String(index + 1).padStart(2, "0");
    return [
      {
        title: `EDITAL FICTÍCIO #${number} — Família ${capitalize(family.id)} · Jurisdição ${rule.id.toUpperCase()}`,
        code: `CASO-${family.id.toUpperCase()}-01`,
        caseId: person.id,
        holder: `${initialsOf(person.ancestor)} — Família ${capitalize(family.id)}`,
        rule: `Jurisdição ${rule.id.toUpperCase()} · Prazo de ${String(rule.contestDays)} dias para manifestação${review}`,
        status: SHOWCASE_STATUS,
        hash: seal.hash,
      },
    ];
  });
}

export const CONFIRM_TITLE = "Confirme que você é o herdeiro";

export const CONFIRM_INTRO =
  "Apenas uma simulação: digite o código do caso e um documento fictício. Nada é consultado em bases oficiais e nenhum dado real deve ser usado.";

export const CONFIRM_DENIED =
  "O código ou o documento não confere. Os detalhes continuam protegidos.";

function heirOf(code: string): { caseId: string; document: string } | undefined {
  const wanted = code.trim().toUpperCase();
  const notice = publicNotices().find((item) => item.code === wanted);
  const person = familyCases.find((item) => item.id === notice?.caseId);
  return person === undefined ? undefined : { caseId: person.id, document: person.document };
}

// Simulated proof: the case opens only when the code and that case's fictitious heir document match.
export function confirmHeir(code: string, document: string): string | null {
  const heir = heirOf(code);
  if (heir === undefined || normalizeDocument(document) === "") {
    return null;
  }
  return normalizeDocument(document) === normalizeDocument(heir.document) ? heir.caseId : null;
}

// Demo shortcut for evaluators: the fictitious document that passes for a case code.
export function demoDocument(code: string): string {
  return heirOf(code)?.document ?? "";
}
