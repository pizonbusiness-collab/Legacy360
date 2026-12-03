import { useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  Activity,
  ArrowUpRight,
  Bell,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Fingerprint,
  Globe2,
  LayoutGrid,
  LockKeyhole,
  Newspaper,
  Radar,
  Scale,
  ShieldCheck,
  Stamp,
  Workflow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { roleLabels } from "@/lib/access";
import { initialLedger } from "@/lib/ledger";
import { ProfilePhoto } from "./photo-field";
import { usePizon } from "./store";
import { IdentityDialog } from "./identity";
import { GOV_BADGE, GovButton, GovDialog } from "./govbr";
import { InstallAppButton } from "./install";
import { LinaDock } from "./lina";
import { GoalNav } from "./goals";
import { BoletimSection, BoletimTicker } from "./boletim";
import { LinaSmartTooltip } from "./lina-tips";
import logoPizon from "@/assets/logo-pizon-tscan.png.asset.json";

const home = { to: "/", label: "PizoN T-Scan", icon: Radar, tip: "scan" };
const tools = [
  { to: "/validacao", label: "Validação & Reivindicação", icon: Scale, tip: "validation" },
  { to: "/jurisdicoes", label: "Motor de Jurisdições", icon: Globe2, tip: "jurisdictions" },
  { to: "/estados", label: "Estados & Limites Legais", icon: Workflow, tip: "lifecycle" },
  { to: "/auditoria", label: "Trilha de Auditoria", icon: Fingerprint, tip: "audit" },
  { to: "/balcao", label: "Balcão Express", icon: Stamp, tip: "express" },
  { to: "/portal", label: "Portal do Cartório", icon: Newspaper, tip: "portal" },
];
const titles = [
  home,
  ...tools,
  { to: "/jornada", label: "Jornada do Beneficiário" },
  { to: "/planejamento", label: "Planejamento em Vida" },
];

const legalNotices = [
  {
    title: "Direitos autorais",
    text: "Os elementos proprietários do PizoN T-Scan, incluindo marca, logotipo, identidade visual, ativos gráficos e textos institucionais, permanecem protegidos pela legislação aplicável, com referência à Lei nº 9.610/1998 (Direitos Autorais) e à Lei nº 9.609/1998 (Lei do Software), esta última no que couber aos programas de computador. O código-fonte aberto deste protótipo é regido pela licença MIT definida no repositório público oficial do GitHub para o Hacklab Glina 2026. Essa licença não concede direitos sobre as marcas PizoN™ e PizoN T-Scan™, sua identidade visual ou sinais distintivos; o uso comercial da marca PizoN™ permanece reservado aos seus titulares e depende de autorização prévia e por escrito.",
  },
  {
    title: "Proteção da marca PizoN",
    text: "O nome PizoN, a expressão PizoN T-Scan, o brasão notarial-tecnológico, as cores e a apresentação visual identificam este projeto e não podem ser usados, imitados ou associados a produtos e serviços de terceiros sem autorização, nos termos da Lei nº 9.279/1996 (Propriedade Industrial), inclusive quanto à concorrência desleal e à confusão do público.",
  },
  {
    title: "Uso permitido",
    text: "Acesso concedido para avaliação técnica e demonstração no Hacklab Glina 2026. O código-fonte deste protótipo segue a licença aberta (MIT) definida no repositório oficial do GitHub para fins de auditoria, estudo e replicação técnica, preservando-se integralmente os direitos exclusivos sobre as marcas PizoN™ e PizoN T-Scan™, bem como sua identidade visual e sinais distintivos.",
  },
  {
    title: "Regras e regulamento",
    text: "Use somente dados fictícios: não insira dados pessoais, bancários ou documentos reais. Os resultados, pareceres e certificados são simulados, não têm fé pública nem substituem cartório, advogado ou instituição financeira. O uso indevido é de responsabilidade exclusiva de quem o praticar.",
  },
  {
    title: "Privacidade e dados",
    text: "A demonstração segue os princípios da Lei nº 13.709/2018 (LGPD). As informações digitadas ficam apenas nesta sessão do navegador e são descartadas ao fechar ou recarregar a página.",
  },
  {
    title: "Limitação de responsabilidade",
    text: "O PizoN T-Scan é fornecido no estado em que se encontra, sem garantias. Nenhuma operação financeira, transferência de bens ou ato jurídico real é realizado. Estas regras podem ser atualizadas a qualquer momento e seguem a legislação brasileira.",
  },
];

export function AppShell({ children }: { children: ReactNode }): ReactElement {
  const location = useLocation();
  const state = usePizon();
  const [notifications, setNotifications] = useState(false);
  const [tips, setTips] = useState(true);
  const [toolsOpen, setToolsOpen] = useState(false);
  const current = titles.find((item) => item.to === location.pathname);
  const showTools = toolsOpen || tools.some((item) => item.to === location.pathname);
  const links = showTools ? [home, ...tools] : [home];
  const initials = state.profile.name
    .split(" ")
    .map((part) => part.slice(0, 1))
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link
          to="/"
          className="sidebar-brand"
          aria-label="PizoN T-Scan — Three Generation Scan"
          data-lina-tip="scan"
        >
          <img
            className="sidebar-brand-image"
            src={logoPizon.url}
            alt="PizoN T-Scan — Three Generation Scan"
          />
        </Link>
        <p className="sidebar-label eyebrow px-7 pb-3 pt-6">Comece por aqui</p>
        <nav className="space-y-2 px-4" aria-label="Menu principal">
          <GoalNav />
          {links.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              data-lina-tip={item.tip}
              className={`nav-item ${location.pathname === item.to ? "active" : ""}`}
            >
              <item.icon size={19} strokeWidth={1.6} />
              <span>{item.label}</span>
              {location.pathname === item.to && (
                <ChevronRight size={14} className="ml-auto hidden md:block" />
              )}
            </Link>
          ))}
          <button
            type="button"
            className="nav-item w-full text-left"
            aria-expanded={showTools}
            onClick={() => {
              setToolsOpen(!showTools);
            }}
          >
            <LayoutGrid size={19} strokeWidth={1.6} />
            <span>{showTools ? "Mostrar menos" : "Área do Cartório"}</span>
            <ChevronDown
              size={14}
              className={`ml-auto hidden md:block ${showTools ? "rotate-180" : ""}`}
            />
          </button>
        </nav>
        <div className="sidebar-bottom mt-auto px-5 pb-5">
          <div className="border-b border-border pb-5" data-lina-tip="protection">
            <div className="flex items-center gap-2 text-xs text-gold">
              <ShieldCheck size={16} /> Ambiente protegido
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Provas digitais. Integridade verificável.
              <br />
              Sigilo por princípio.
            </p>
          </div>
          <Button
            variant="ghost"
            className="mt-4 h-auto w-full justify-start gap-3 whitespace-normal rounded-md border border-primary/60 px-2 py-2 text-left hover:border-primary"
            data-lina-tip="identity"
            aria-label="Identidade e acesso: trocar perfil ou criar conta"
            onClick={() => {
              state.setIdentityOpen(true);
            }}
          >
            {state.profile.photo === undefined ? (
              <span className="grid size-9 shrink-0 place-items-center rounded-md bg-secondary text-xs text-primary">
                {initials}
              </span>
            ) : (
              <ProfilePhoto src={state.profile.photo} className="size-9" />
            )}
            <span className="min-w-0">
              <span className="block truncate text-xs">{state.profile.name}</span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {roleLabels[state.profile.role]}
              </span>
              {state.govVerified && (
                <span className="mt-1 block font-mono text-[11px] leading-4 text-success">
                  {GOV_BADGE}
                </span>
              )}
              <span className="mt-1 block text-xs text-primary">Trocar perfil</span>
            </span>
          </Button>
        </div>
      </aside>
      <div className="app-body">
        <div className="simulation-banner" data-lina-tip="simulation">
          <ShieldCheck size={12} className="shrink-0" />
          <span>
            AMBIENTE DE SIMULAÇÃO (HACKLAB GLINA 2026){" "}
            <span className="hidden sm:inline">
              — Dados 100% fictícios. Nenhuma operação financeira real.
            </span>
          </span>
        </div>
        <header className="topbar" data-lina-tip="topbar">
          <div className="flex shrink-0 items-center gap-2 text-xs">
            <span className="mobile-brand text-lg font-semibold">
              PizoN<span className="text-primary">.</span>
            </span>
            <span className="hidden text-muted-foreground md:inline">Workspace</span>
            <ChevronRight size={13} className="hidden text-muted-foreground md:block" />
            <span className="hidden sm:inline">{current?.label ?? "Cartório digital"}</span>
          </div>
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-3 md:gap-5">
            <span className="hidden items-center gap-2 font-mono text-[11px] text-success lg:flex">
              <span className="status-dot" /> SISTEMA OPERACIONAL
            </span>
            <Button
              variant="ghost"
              size="sm"
              aria-pressed={tips}
              className="hidden h-9 px-2 text-xs text-muted-foreground md:inline-flex"
              onClick={() => {
                setTips(!tips);
              }}
            >
              Dicas da Lina: {tips ? "ON" : "OFF"}
            </Button>
            <GovButton compact />
            <Button
              variant="outline"
              size="sm"
              className="h-9 min-w-0 gap-2 px-2 text-xs sm:px-3"
              data-lina-tip="identity"
              aria-label="Trocar Perfil / Criar Conta"
              onClick={() => {
                state.setIdentityOpen(true);
              }}
            >
              {state.profile.photo === undefined ? (
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary text-[11px] text-primary">
                  {initials}
                </span>
              ) : (
                <ProfilePhoto src={state.profile.photo} className="size-6" />
              )}
              <span className="min-w-0 max-w-[5.5rem] truncate sm:max-w-40 lg:max-w-56">
                {state.profile.name}
              </span>
            </Button>
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Notificações"
                onClick={() => {
                  setNotifications(!notifications);
                }}
              >
                <Bell size={18} className="text-muted-foreground" />
              </Button>
              {notifications && (
                <div className="panel absolute right-0 top-12 z-50 w-64 p-4">
                  <p className="text-xs font-medium">Central de notificações</p>
                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    {state.ledger.length > 0
                      ? `${String(state.ledger.length)} eventos registrados nesta sessão. Consulte a trilha de auditoria.`
                      : "Nenhuma notificação. Os casos fictícios estão prontos para consulta."}
                  </p>
                  <Link
                    to="/portal"
                    className="mt-3 block text-xs text-primary underline-offset-4 hover:underline"
                    onClick={() => {
                      setNotifications(false);
                    }}
                  >
                    Ver notícias e mudanças na lei
                  </Link>
                </div>
              )}
            </div>
          </div>
        </header>
        {children}
        <BoletimSection />
        <BoletimTicker />
        <footer className="legal-footer" data-lina-tip="legal">
          <div className="mb-2 flex items-center gap-2 text-gold">
            <LockKeyhole size={11} />
            <span>PizoN T-Scan · Digital Probate & Multi-Jurisdiction Notary Engine</span>
          </div>
          <details className="legal-details">
            <summary>
              <ChevronRight size={12} className="legal-chevron" />
              Avisos legais, regras e proteção da marca
            </summary>
            <p>
              AMBIENTE DE SIMULAÇÃO (HACKLAB GLINA 2026) — Dados 100% fictícios. O sistema sinaliza
              ativos e gera dossiês probatórios respeitando o sigilo bancário e a legislação
              vigente. Regras ilustrativas, sem validade cartorial. Dados desta demonstração duram
              apenas nesta sessão.
            </p>
            <section aria-label="Avisos legais e proteção da marca" className="legal-grid">
              {legalNotices.map((notice) => (
                <div key={notice.title}>
                  <h2 className="legal-title">{notice.title}</h2>
                  <p>{notice.text}</p>
                </div>
              ))}
            </section>
          </details>
          <p className="legal-copyright">
            © 2026 PizoN T-Scan. Todos os direitos reservados. PizoN™ e PizoN T-Scan™ são sinais
            distintivos de seus titulares.
          </p>
        </footer>
      </div>
      <IdentityDialog />
      <GovDialog />
      <InstallAppButton />
      <LinaDock />
      <LinaSmartTooltip enabled={tips} />
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}): ReactElement {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <p className="eyebrow mb-2 flex items-center gap-2">
          <Activity size={11} className="text-primary" />
          {eyebrow}
        </p>
        <h1 className="text-2xl font-semibold md:text-[28px]">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function Metrics(): ReactElement {
  const { rules, ledger } = usePizon();
  return (
    <div className="mb-7 grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4" data-lina-tip="metrics">
      {[
        {
          label: "Ativos sinalizados",
          value: "03",
          icon: Radar,
          note: "3 casos demonstrativos",
          color: "text-primary",
        },
        {
          label: "Jurisdições ativas",
          value: String(rules.length).padStart(2, "0"),
          icon: Globe2,
          note: "Regras conectadas",
          color: "text-gold",
        },
        {
          label: "Registros auditados",
          value: String(ledger.length).padStart(2, "0"),
          icon: Fingerprint,
          note: "SHA-256 · sessão demonstrativa",
          color: "text-success",
        },
      ].map((metric) => (
        <div
          key={metric.label}
          className={`metric ${metric.label === "Registros auditados" ? "col-span-2 sm:col-span-1" : ""}`}
        >
          <div className={`metric-icon ${metric.color}`}>
            <metric.icon size={21} strokeWidth={1.6} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">{metric.label}</p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <strong className="font-mono text-2xl font-medium">{metric.value}</strong>
              <span className="hidden font-mono text-[11px] text-muted-foreground xl:inline">
                {metric.note}
              </span>
            </div>
            {metric.label === "Registros auditados" && (
              <span className="mt-2 block text-xs leading-5 text-muted-foreground">
                {String(initialLedger.length).padStart(2, "0")} iniciais demonstrativos ·{" "}
                {String(ledger.length - initialLedger.length).padStart(2, "0")} ações da sessão
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyDossier(): ReactElement {
  return (
    <div className="panel py-16 text-center" data-lina-tip="validation">
      <BookOpen size={36} className="mx-auto text-primary" />
      <h2 className="mt-5 text-lg font-medium">Nenhum dossiê em validação</h2>
      <p className="mt-2 text-xs text-muted-foreground">
        Selecione um caso e conclua a varredura patrimonial.
      </p>
      <Button asChild className="mt-6">
        <Link to="/" data-lina-tip="scan">
          <Radar />
          Abrir PizoN T-Scan
          <ArrowUpRight />
        </Link>
      </Button>
    </div>
  );
}
