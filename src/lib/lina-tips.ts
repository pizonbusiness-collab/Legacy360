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
  metrics: {
    pose: "/lina/explicando.png",
    text: "Um resumo rápido: ativos sinalizados, países com regras ativas e registros já gravados na auditoria.",
  },
  cases: {
    pose: "/lina/comparando.png",
    text: "Escolha um dos três casos fictícios para ver uma varredura completa — cada um termina de um jeito diferente.",
  },
  lineage: {
    pose: "/lina/pensando.png",
    text: "Esta é a linhagem rastreada em três gerações. Clique em um nome para ver os parentescos e a herança simulada.",
  },
  protection: {
    pose: "/lina/bracos-cruzados.png",
    text: "Suas provas digitais ficam protegidas: cada registro tem integridade verificável e o sigilo vem em primeiro lugar.",
  },
  simulation: {
    pose: "/lina/alerta.png",
    text: "Tudo aqui é uma simulação com dados fictícios: nenhuma operação financeira ou ato cartorial real acontece.",
  },
  topbar: {
    pose: "/lina/explicando.png",
    text: "No topo você entra com o gov.br simulado, troca de perfil, vê as notificações e liga ou desliga as minhas dicas.",
  },
  legal: {
    pose: "/lina/prancheta.png",
    text: "Aqui ficam os avisos legais, as regras de uso e a proteção da marca Legacy360. Clique no título para abrir e ler.",
  },
  install: {
    pose: "/lina/comemorando.png",
    text: "Leve o Legacy360 no celular: toque aqui para instalar o app na tela inicial e abrir com um toque.",
  },
  planning: {
    pose: "/lina/explicando.png",
    text: "Defina ainda em vida quem recebe cada parte dos seus ativos fictícios; registrar ou revogar fica gravado na auditoria.",
  },
  journey: {
    pose: "/lina/ola.png",
    text: "Recebeu um aviso de herança? Aqui você vê o que foi deixado, conta qual é o seu vínculo e escolhe entre ficar com o investimento ou resgatar.",
  },
  panel: {
    pose: "/lina/explicando.png",
    text: "Aqui ficam as ferramentas do cartório: a busca da família, as regras, a conferência, o histórico e as notícias.",
  },
  lifecycle: {
    pose: "/lina/prancheta.png",
    text: "Aqui você vê cada estado do dossiê, roda os testes das transições em 1 clique e confere o que só cartório, juiz e lei decidem.",
  },
} satisfies Record<string, LinaTip>;

export type LinaTipId = keyof typeof linaTips;

export const TIP_DELAY_MS = 1000;
// The card leaves on its own so it never sits over what the user is reading.
export const TIP_VISIBLE_MS = 3000;
export const TIP_WIDTH = 440;
export const TIP_HEIGHT = 124;
// Areas bigger than this get the card next to the pointer instead of next to their edge.
export const LARGE_AREA = { width: 520, height: 220 };
const GAP = 10;
const EDGE = 8;

function isTipId(value: string): value is LinaTipId {
  return Object.hasOwn(linaTips, value);
}

// Every entry of linaTips is valid, so a new tip never needs a second list.
export function parseTipId(value: string | undefined): LinaTipId | null {
  return value !== undefined && isTipId(value) ? value : null;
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

export function tipAnchor(target: TipBox, pointer: { x: number; y: number }): TipBox {
  if (target.width <= LARGE_AREA.width && target.height <= LARGE_AREA.height) {
    return target;
  }
  return { left: pointer.x - 14, top: pointer.y - 14, width: 28, height: 28 };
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

// Moves the card off a strip it must not cover (above it, else below), keeping it on screen.
export function avoidBox(spot: TipSpot, box: TipBox, screen: { height: number }): TipSpot {
  const clear = spot.top + TIP_HEIGHT <= box.top || spot.top >= box.top + box.height;
  if (clear) {
    return spot;
  }
  const above = box.top - TIP_HEIGHT - GAP;
  if (above >= EDGE) {
    return { ...spot, top: above };
  }
  const below = box.top + box.height + GAP;
  return { ...spot, top: clamp(below, EDGE, screen.height - TIP_HEIGHT - EDGE) };
}

export function unionBox(boxes: Array<TipBox>): TipBox | null {
  const [first] = boxes;
  if (first === undefined) {
    return null;
  }
  const left = Math.min(...boxes.map((box) => box.left));
  const top = Math.min(...boxes.map((box) => box.top));
  const right = Math.max(...boxes.map((box) => box.left + box.width));
  const bottom = Math.max(...boxes.map((box) => box.top + box.height));
  return { left, top, width: right - left, height: bottom - top };
}
