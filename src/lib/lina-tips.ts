// Hover tips of the Lina mascot: one entry per area, so a new tip is one data change.
export interface LinaTip {
  pose: string;
  text: string;
}

export const linaTips = {
  scan: {
    pose: "/lina/explicando.png",
    text: "Escaneio sua linhagem documental até a 3ª geração para localizar ativos e contas esquecidas no Brasil e no exterior.",
  },
  validation: {
    pose: "/lina/prancheta.png",
    text: "Conferimos sua identidade, a confirmação das 2 pessoas de confiança e os prazos legais de contestação antes de liberar qualquer bem.",
  },
  jurisdictions: {
    pose: "/lina/comparando.png",
    text: "Cruzo automaticamente as leis do país do ativo com as regras do herdeiro — e você pode cadastrar novos países sem programar.",
  },
  audit: {
    pose: "/lina/bracos-cruzados.png",
    text: "Cada passo gera uma impressão digital criptográfica SHA-256 à prova de adulteração para auditoria completa.",
  },
  express: {
    pose: "/lina/comemorando.png",
    text: "Emita autenticações digitais, reconhecimentos de firma e Apostila de Haia online sem burocracia — e baixe seu comprovante.",
  },
  portal: {
    pose: "/lina/pensando.png",
    text: "Pesquise dúvidas reais sobre cartórios, inventários, custos e mudanças na lei com respostas claras e fontes oficiais.",
  },
  alert: {
    pose: "/lina/alerta.png",
    text: "Atenção: este registro possui sinalização patrimonial ou restrição legal que exige análise antes da transferência.",
  },
  fees: {
    pose: "/lina/cofrinho.png",
    text: "Veja de forma transparente os emolumentos simulados ou solicite isenção integral de taxas mediante declaração de hipossuficiência.",
  },
  identity: {
    pose: "/lina/ola.png",
    text: "Identifique-se com segurança ou alterne entre perfis de Herdeiro, Titular e Tabelião para testar todas as permissões.",
  },
} satisfies Record<string, LinaTip>;

export type LinaTipId = keyof typeof linaTips;

export const TIP_DELAY_MS = 1000;
export const TIP_WIDTH = 440;
export const TIP_HEIGHT = 124;
const GAP = 10;
const EDGE = 8;

export function parseTipId(value: string | undefined): LinaTipId | null {
  const ids: Array<LinaTipId> = [
    "scan",
    "validation",
    "jurisdictions",
    "audit",
    "express",
    "portal",
    "alert",
    "fees",
    "identity",
  ];
  return ids.find((id) => id === value) ?? null;
}

export interface TipBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TipSpot {
  left: number;
  top: number;
  width: number;
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), Math.max(low, high));
}

// Places the card next to its target without covering it and always inside the screen:
// beside it when asked (side menu), otherwise above, then below.
export function placeTip(
  target: TipBox,
  screen: { width: number; height: number },
  beside: boolean,
): TipSpot {
  const width = Math.min(TIP_WIDTH, screen.width - EDGE * 2);
  const right = target.left + target.width + GAP;
  if (beside && right + width <= screen.width - EDGE) {
    const middle = target.top + target.height / 2 - TIP_HEIGHT / 2;
    return { left: right, top: clamp(middle, EDGE, screen.height - TIP_HEIGHT - EDGE), width };
  }
  const centred = target.left + target.width / 2 - width / 2;
  const left = clamp(centred, EDGE, screen.width - width - EDGE);
  const above = target.top - TIP_HEIGHT - GAP;
  if (above >= EDGE) {
    return { left, top: above, width };
  }
  const below = target.top + target.height + GAP;
  return { left, top: clamp(below, EDGE, screen.height - TIP_HEIGHT - EDGE), width };
}
