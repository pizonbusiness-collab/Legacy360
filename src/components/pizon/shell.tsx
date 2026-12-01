import { useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  Activity,
  ArrowUpRight,
  Bell,
  BookOpen,
  ChevronRight,
  Fingerprint,
  Globe2,
  Hexagon,
  LockKeyhole,
  MessageCircle,
  Radar,
  Scale,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePizon } from "./store";
import { getOpinion } from "@/lib/pizon";

const navigation = [
  { to: "/", label: "PizoN T-Scan", icon: Radar },
  { to: "/validacao", label: "Validação & Reivindicação", icon: Scale },
  { to: "/jurisdicoes", label: "Motor de Jurisdições", icon: Globe2 },
  { to: "/auditoria", label: "Trilha de Auditoria", icon: Fingerprint },
];

const legalNotices = [
  {
    title: "Direitos autorais",
    text: "Textos, layout, identidade visual, ícones, fluxos, código-fonte e documentação do PizoN T-Scan são obras protegidas pela Lei nº 9.610/1998 (Direitos Autorais) e pela Lei nº 9.609/1998 (Lei do Software). É proibido copiar, reproduzir, modificar, distribuir ou explorar comercialmente qualquer parte sem autorização prévia e por escrito dos titulares.",
  },
  {
    title: "Proteção da marca PizoN",
    text: "O nome PizoN, a expressão PizoN T-Scan, o símbolo hexagonal, as cores e a apresentação visual identificam este projeto e não podem ser usados, imitados ou associados a produtos e serviços de terceiros sem autorização, nos termos da Lei nº 9.279/1996 (Propriedade Industrial), inclusive quanto à concorrência desleal e à confusão do público.",
  },
  {
    title: "Uso permitido",
    text: "O acesso é concedido apenas para demonstração e avaliação. Não é permitido fazer engenharia reversa, extrair dados de forma automatizada, criar obras derivadas, remover avisos de autoria ou apresentar o PizoN como serviço próprio. Citações são permitidas com indicação clara da fonte.",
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
  const [linaOpen, setLinaOpen] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const opinion = getOpinion(state.selected, state.rule, state);
  const current = navigation.find((item) => item.to === location.pathname);
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="sidebar-brand flex items-center gap-3 px-6 py-7">
          <span className="brand-mark">
            <Hexagon size={25} strokeWidth={1.5} />
          </span>
          <div>
            <div className="text-xl font-semibold">
              PizoN<span className="text-primary">.</span>
            </div>
            <div className="eyebrow mt-1">DIGITAL NOTARY ENGINE</div>
          </div>
        </Link>
        <p className="sidebar-label eyebrow px-7 pb-3 pt-6">Workspace / Cartório digital</p>
        <nav className="space-y-2 px-4">
          {navigation.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`nav-item ${location.pathname === item.to ? "active" : ""}`}
            >
              <item.icon size={19} strokeWidth={1.6} />
              <span>{item.label}</span>
              {location.pathname === item.to && (
                <ChevronRight size={14} className="ml-auto hidden md:block" />
              )}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom mt-auto px-5 pb-5">
          <div className="border-b border-border pb-5">
            <div className="flex items-center gap-2 text-xs text-gold">
              <ShieldCheck size={16} /> Ambiente protegido
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-muted-foreground">
              Provas digitais. Integridade verificável.
              <br />
              Sigilo por princípio.
            </p>
          </div>
          <div className="mt-5 flex items-center gap-3">
            <div className="grid size-9 place-items-center rounded-md bg-secondary text-xs text-primary">
              AD
            </div>
            <div>
              <p className="text-xs">Operador de demonstração</p>
              <p className="mt-1 text-[10px] text-muted-foreground">Hacklab Glina 2026</p>
            </div>
          </div>
        </div>
      </aside>
      <div className="app-body">
        <div className="simulation-banner">
          <ShieldCheck size={12} className="shrink-0" />
          <span>
            AMBIENTE DE SIMULAÇÃO (HACKLAB GLINA 2026){" "}
            <span className="hidden sm:inline">
              — Dados 100% fictícios. Nenhuma operação financeira real.
            </span>
          </span>
        </div>
        <header className="topbar">
          <div className="flex items-center gap-2 text-xs">
            <span className="mobile-brand text-lg font-semibold">
              PizoN<span className="text-primary">.</span>
            </span>
            <span className="hidden text-muted-foreground md:inline">Workspace</span>
            <ChevronRight size={13} className="hidden text-muted-foreground md:block" />
            <span className="hidden sm:inline">{current?.label ?? "Cartório digital"}</span>
          </div>
          <div className="flex items-center gap-5">
            <span className="flex items-center gap-2 font-mono text-[9px] text-success">
              <span className="status-dot" /> SISTEMA OPERACIONAL
            </span>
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
                </div>
              )}
            </div>
          </div>
        </header>
        {children}
        <footer className="legal-footer">
          <div className="mb-2 flex items-center gap-2 text-gold">
            <LockKeyhole size={11} />
            <span>PizoN T-Scan · Digital Probate & Multi-Jurisdiction Notary Engine</span>
          </div>
          <p>
            AMBIENTE DE SIMULAÇÃO (HACKLAB GLINA 2026) — Dados 100% fictícios. O sistema sinaliza
            ativos e gera dossiês probatórios respeitando o sigilo bancário e a legislação vigente.
            Regras ilustrativas, sem validade cartorial. Dados desta demonstração duram apenas nesta
            sessão.
          </p>
          <section aria-label="Avisos legais e proteção da marca" className="legal-grid">
            {legalNotices.map((notice) => (
              <div key={notice.title}>
                <h2 className="legal-title">{notice.title}</h2>
                <p>{notice.text}</p>
              </div>
            ))}
          </section>
          <p className="legal-copyright">
            © 2026 PizoN T-Scan. Todos os direitos reservados. PizoN™ e PizoN T-Scan™ são sinais
            distintivos de seus titulares.
          </p>
        </footer>
      </div>
      <div className="lina-dock">
        {linaOpen && (
          <div className="lina-dialog panel p-5">
            <div className="flex items-center gap-3">
              <span className="lina-face">
                <MessageCircle size={18} />
              </span>
              <div>
                <p className="text-sm font-medium">Lina</p>
                <p className="text-[10px] text-primary">Guia do cartório digital</p>
              </div>
              <Button
                className="ml-auto"
                variant="ghost"
                size="icon"
                aria-label="Fechar Lina"
                onClick={() => {
                  setLinaOpen(false);
                }}
              >
                <X />
              </Button>
            </div>
            <p className="mt-4 text-xs leading-6 text-muted-foreground">
              {state.certificate === null
                ? state.scanned
                  ? opinion.explanation
                  : "Olá! Sou a Lina. Os três exemplos mostram como uma família pode encontrar um patrimônio de seus bisavós. Tudo aqui é fictício: encontrar um ativo não significa que ele já pode ser transferido."
                : "Seu certificado de demonstração está pronto. O código e o hash permitem conferir se o documento mudou. Ele não realiza uma transferência real."}
            </p>
            <p className="mt-4 border-t border-border pt-3 text-[10px] text-muted-foreground">
              Informação educativa, não é aconselhamento jurídico ou financeiro.
            </p>
          </div>
        )}
        <Button
          variant="outline"
          onClick={() => {
            setLinaOpen(!linaOpen);
          }}
          className="h-11 gap-3 bg-card px-4 shadow-sm"
        >
          <span className="lina-face">
            <MessageCircle size={16} />
          </span>
          <span className="lina-label">Fale com PizoN T-Scan</span>
          <span className="status-dot" />
        </Button>
      </div>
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
        <p className="mt-2 text-xs leading-5 text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function Metrics(): ReactElement {
  const { rules, ledger } = usePizon();
  return (
    <div className="mb-7 grid grid-cols-3 gap-3 md:gap-4">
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
          note: "SHA-256 · integridade real",
          color: "text-success",
        },
      ].map((metric) => (
        <div key={metric.label} className="metric">
          <div className={`metric-icon ${metric.color}`}>
            <metric.icon size={21} strokeWidth={1.6} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-muted-foreground">{metric.label}</p>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <strong className="font-mono text-2xl font-medium">{metric.value}</strong>
              <span className="hidden font-mono text-[9px] text-muted-foreground xl:inline">
                {metric.note}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyDossier(): ReactElement {
  return (
    <div className="panel py-16 text-center">
      <BookOpen size={36} className="mx-auto text-primary" />
      <h2 className="mt-5 text-lg font-medium">Nenhum dossiê em validação</h2>
      <p className="mt-2 text-xs text-muted-foreground">
        Selecione um caso e conclua a varredura patrimonial.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">
          <Radar />
          Abrir PizoN T-Scan
          <ArrowUpRight />
        </Link>
      </Button>
    </div>
  );
}
