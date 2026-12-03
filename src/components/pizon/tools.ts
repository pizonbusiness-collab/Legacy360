import { Fingerprint, Globe2, Newspaper, Radar, Scale, Stamp, Workflow } from "lucide-react";

// Every technical tool lives behind "Painel do Cartório": a new tool is one entry here.
export const PANEL = { to: "/painel", label: "Painel do Cartório", tip: "panel" } as const;

export const panelTools = [
  {
    to: "/radar",
    label: "Radar 3 Gerações",
    text: "Busca por documento e a árvore da família até os bisavós.",
    icon: Radar,
    tip: "scan",
  },
  {
    to: "/jurisdicoes",
    label: "Tabela de Regras A/B",
    text: "Compare as duas regras fictícias: documentos, prazos e taxas.",
    icon: Globe2,
    tip: "jurisdictions",
  },
  {
    to: "/validacao",
    label: "Revisão Humana do Analista",
    text: "Conferência das testemunhas, do prazo e a aprovação do Analista.",
    icon: Scale,
    tip: "validation",
  },
  {
    to: "/auditoria",
    label: "Trilha de Auditoria",
    text: "Tudo o que foi feito, com registro SHA-256 e documentos protegidos.",
    icon: Fingerprint,
    tip: "audit",
  },
  {
    to: "/estados",
    label: "Estados & Limites Legais",
    text: "Em que etapa cada pedido está e os testes em 1 clique.",
    icon: Workflow,
    tip: "lifecycle",
  },
  {
    to: "/balcao",
    label: "Balcão Express",
    text: "Autenticações, firmas e apostila simuladas, com recibo.",
    icon: Stamp,
    tip: "express",
  },
  {
    to: "/portal",
    label: "Gazeta Cartorial & Portal",
    text: "Notícias, mudanças na lei e pesquisa sobre cartórios.",
    icon: Newspaper,
    tip: "portal",
  },
] as const;

export function isPanelPath(path: string): boolean {
  return path === PANEL.to || panelTools.some((item) => item.to === path);
}
