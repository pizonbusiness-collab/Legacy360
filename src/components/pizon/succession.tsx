import { useState } from "react";
import type { ReactElement } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Check,
  FilePenLine,
  History,
  Hourglass,
  Megaphone,
  PieChart,
  Send,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { canViewCase, PLAN_ACCOUNT_ONLY, roleLabels } from "@/lib/access";
import {
  allocatedShare,
  amendPlan,
  LATE_CHANGE_ALERT,
  canRegister,
  registerPlan,
  revokePlan,
  shareRole,
  sharesSummary,
} from "@/lib/estate";
import type { PlanStatus, PlanVersion } from "@/lib/estate";
import {
  TRUSTED_REQUIRED,
  TRUSTED_TOTAL,
  dossierState,
  eventChannels,
  trustedCount,
  trustedReady,
} from "@/lib/lifecycle";
import type { Facts } from "@/lib/lifecycle";
import { usePizon } from "./store";

const statusLabels: Record<PlanStatus, string> = {
  draft: "RASCUNHO · AINDA NÃO ASSINADA",
  active: "VIGENTE",
  revoked: "REVOGADA",
};

function when(value: string): string {
  return new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "medium" });
}

export function VersionTimeline({ history }: { history: Array<PlanVersion> }): ReactElement {
  if (history.length === 0) {
    return (
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Nenhuma versão assinada nesta sessão. Cada assinatura ou revogação aparece aqui com o
        registro da Trilha de Auditoria.
      </p>
    );
  }
  return (
    <ol className="mt-4 space-y-4 border-l border-border pl-4">
      {history.map((entry) => (
        <li key={entry.eventId} className="text-xs leading-5">
          <p className={entry.kind === "signed" ? "text-success" : "text-destructive"}>
            Instrução v{String(entry.version)} · {entry.kind === "signed" ? "ASSINADA" : "REVOGADA"}
          </p>
          <p className="break-words">{entry.shares}</p>
          {entry.replaces !== "" && (
            <p className="break-words text-gold">Revoga a indicação anterior {entry.replaces}</p>
          )}
          {entry.late && (
            <p className="flex items-start gap-1.5 break-words text-destructive">
              <AlertTriangle size={13} className="mt-0.5 shrink-0" />
              Alterada após o início da análise
            </p>
          )}
          <p className="break-all font-mono text-muted-foreground">
            {when(entry.at)} · {entry.eventId} · SHA-256 {entry.hash.slice(0, 16)}…
          </p>
          {entry.preloaded && (
            <p className="text-muted-foreground">
              Registro demonstrativo pré-carregado · data fictícia
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}

export function DistributionBlock(): ReactElement | null {
  const state = usePizon();
  const view = state.distribution;
  const [draft, setDraft] = useState<Array<string> | null>(null);
  const visible = canViewCase(state.profile, state.selected);
  if (view === null) {
    return visible ? (
      <section className="panel mb-6 p-5" data-lina-tip="planning">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <PieChart size={18} className="shrink-0 text-primary" />
          Distribuição Sucessória & Histórico do Titular
        </h2>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          O titular deste caso não registrou disposição em vida nesta demonstração, então não há
          percentuais nem versões a mostrar.
        </p>
      </section>
    ) : null;
  }
  if (!view.own && !visible) {
    return null;
  }
  const { plan, history, holder, family, analysis } = view;
  const lateChange = history.some((entry) => entry.late);
  const amended = draft === null ? plan : amendPlan(plan, draft.map(Number));
  const draftTotal = draft === null ? 0 : draft.reduce((total, share) => total + Number(share), 0);
  return (
    <section className="panel mb-6 p-5" data-lina-tip="planning">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-medium">
            <PieChart size={18} className="shrink-0 text-primary" />
            Distribuição Sucessória & Histórico do Titular
          </h2>
          {family !== null && (
            <p className="mt-2 break-words text-xs font-medium text-primary">{family.title}</p>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            Titular: {holder.name} · {roleLabels[holder.role]} · dados fictícios
          </p>
        </div>
        <span
          className={`technical-pill whitespace-normal ${plan.status === "active" ? "verified" : plan.status === "revoked" ? "danger" : ""}`}
        >
          <ShieldCheck size={12} className="shrink-0" />
          {statusLabels[plan.status]}
          {plan.version > 0 ? ` · v${String(plan.version)}` : ""}
        </span>
      </div>
      {lateChange && (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-md border border-destructive/60 bg-destructive/10 p-3 text-xs leading-5 text-destructive"
        >
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          <span className="min-w-0 break-words">{LATE_CHANGE_ALERT}</span>
        </p>
      )}
      <div className="mt-5 grid gap-6 lg:grid-cols-2">
        <div className="min-w-0">
          {plan.beneficiaries.length === 0 && (
            <p className="text-xs text-muted-foreground">Nenhum beneficiário nomeado ainda.</p>
          )}
          <ul className="space-y-4">
            {plan.beneficiaries.map((person, index) => (
              <li key={person.id}>
                <div className="flex items-baseline justify-between gap-3 text-xs">
                  <span className="min-w-0 break-words">
                    <span className="text-muted-foreground">{shareRole(plan, person)}:</span>{" "}
                    {person.name}
                  </span>
                  <span className="shrink-0 font-mono text-sm">{String(person.share)}%</span>
                </div>
                <div
                  className="mt-2 h-2.5 overflow-hidden rounded-full bg-secondary"
                  role="img"
                  aria-label={`${person.name}: ${String(person.share)}%`}
                >
                  <div
                    className={`h-full rounded-full ${index === 0 ? "bg-primary" : "bg-success"}`}
                    style={{ width: `${String(Math.min(person.share, 100))}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          {plan.beneficiaries.length > 0 && (
            <p className="mt-3 font-mono text-xs text-muted-foreground">
              {String(allocatedShare(plan))}% DE 100% DISTRIBUÍDO
            </p>
          )}
          {view.own && analysis && (
            <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-gold">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span className="min-w-0">
                A análise deste caso já começou: qualquer nova versão ou revogação ficará sinalizada
                no histórico e na Trilha de Auditoria.
              </span>
            </p>
          )}
          {view.own && state.planEditable ? (
            <div className="mt-5 flex flex-wrap gap-3">
              {plan.status !== "active" && (
                <Button
                  variant="success"
                  className="h-auto min-h-9 whitespace-normal py-2"
                  disabled={!canRegister(plan)}
                  onClick={() => {
                    const next = registerPlan(plan);
                    state.savePlan(
                      next,
                      `Disposição em vida v${String(next.version)} registrada · ${String(next.assets.length)} ativo(s) · ${sharesSummary(next)}`,
                    );
                  }}
                >
                  <ShieldCheck />
                  Assinar disposição em vida
                </Button>
              )}
              <Button
                variant="outline"
                className="h-auto min-h-9 whitespace-normal py-2"
                disabled={plan.beneficiaries.length === 0 || plan.assets.length === 0}
                onClick={() => {
                  setDraft(
                    draft === null ? plan.beneficiaries.map((item) => String(item.share)) : null,
                  );
                }}
              >
                <FilePenLine />
                Alterar percentuais
              </Button>
              <Button
                variant="destructive"
                className="h-auto min-h-9 whitespace-normal py-2"
                disabled={plan.status !== "active"}
                onClick={() => {
                  setDraft(null);
                  state.savePlan(
                    revokePlan(plan),
                    `Disposição em vida v${String(plan.version)} revogada pelo titular para alteração`,
                  );
                }}
              >
                Revogar instruções
              </Button>
            </div>
          ) : (
            <div className="mt-5">
              <p className="text-xs leading-5 text-muted-foreground">
                Exemplo só para leitura. {PLAN_ACCOUNT_ONLY}
              </p>
              <Button
                variant="outline"
                className="mt-3 h-auto min-h-9 whitespace-normal py-2"
                onClick={state.planWithAccount}
              >
                <FilePenLine />
                {state.googleAccount === null
                  ? "Entrar com Google para alterar"
                  : "Usar minha conta Google como Investidor"}
              </Button>
            </div>
          )}
          {view.own && state.planEditable && draft !== null && (
            <form
              className="mt-5 rounded-md border border-border bg-background p-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (amended === plan) {
                  return;
                }
                state.savePlan(
                  amended,
                  `Disposição em vida v${String(amended.version)} assinada · percentuais alterados · ${sharesSummary(amended)}`,
                );
                setDraft(null);
              }}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                {plan.beneficiaries.map((person, index) => (
                  <label key={person.id} className="text-xs text-muted-foreground">
                    {person.name} (%)
                    <input
                      className="field mt-2 font-mono"
                      type="number"
                      min="1"
                      max="100"
                      value={draft[index] ?? ""}
                      onChange={(event) => {
                        setDraft(
                          draft.map((share, position) =>
                            position === index ? event.target.value : share,
                          ),
                        );
                      }}
                    />
                  </label>
                ))}
              </div>
              <p
                className={`mt-3 font-mono text-xs ${draftTotal === 100 ? "text-success" : "text-gold"}`}
              >
                {String(draftTotal)}% DE 100% · a soma precisa fechar em 100%
              </p>
              <Button type="submit" variant="success" className="mt-3" disabled={amended === plan}>
                <ShieldCheck />
                Assinar nova versão
              </Button>
            </form>
          )}
        </div>
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-sm font-medium">
            <History size={16} className="shrink-0 text-primary" />
            Histórico de versões e revogações
          </h3>
          <VersionTimeline history={history} />
        </div>
      </div>
    </section>
  );
}

export function EventCard(): ReactElement {
  const state = usePizon();
  const [sending, setSending] = useState(false);
  const { notice } = state;
  return (
    <section className="panel p-5" data-lina-tip="validation">
      <h2 className="flex items-center gap-2 text-base font-medium">
        <Megaphone size={18} className="shrink-0 text-primary" />
        Comunicação do Evento Sucessório
      </h2>
      <ul className="mt-4">
        {eventChannels.map((channel) => (
          <li key={channel.id} className="data-row items-center gap-3">
            <span className="min-w-0">
              <span className="block break-words">{channel.label}</span>
              <span className="block text-xs text-muted-foreground">{channel.detail}</span>
            </span>
            <span
              className={`technical-pill ml-auto shrink-0 ${notice === null ? "" : "verified"}`}
            >
              {notice === null ? "AGUARDANDO" : "ENVIADO"}
            </span>
          </li>
        ))}
      </ul>
      {notice !== null && (
        <p className="mt-3 break-words font-mono text-xs text-success">
          Disparo simulado em {when(notice.at)} · registro {notice.eventId}
        </p>
      )}
      <Button
        className="mt-4 h-auto min-h-9 w-full whitespace-normal py-2 sm:w-auto"
        disabled={notice !== null || sending}
        onClick={() => {
          setSending(true);
          void state.notifyEvent().finally(() => {
            setSending(false);
          });
        }}
      >
        <Send />
        {notice === null ? "Comunicar pelos 4 canais (simulação)" : "Evento comunicado"}
      </Button>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Simulação: nenhum SMS, ligação, e-mail ou notificação real é enviado.
      </p>
    </section>
  );
}

export function MilestoneCard({
  facts,
  mediator,
  onContest,
  onClose,
}: {
  facts: Facts;
  mediator: boolean;
  onContest: () => void;
  onClose: () => void;
}): ReactElement {
  const confirmed = trustedCount(facts.trusted);
  const marks = [
    { label: "Atestado de óbito validado", done: facts.death, note: "", alert: false },
    { label: "Prova de identidade (Gov.br Ouro)", done: facts.identity, note: "", alert: false },
    {
      label: `${String(TRUSTED_REQUIRED)} de ${String(TRUSTED_TOTAL)} pessoas de confiança confirmadas`,
      done: trustedReady(facts.trusted),
      note: `${String(confirmed)} de ${String(TRUSTED_TOTAL)}`,
      alert: false,
    },
    {
      label: `Prazo de contestação · ${facts.windowClosed ? "encerrado" : "correndo"}`,
      done: facts.windowClosed && !facts.conflict,
      note: facts.conflict ? "CONTESTAÇÃO ATIVA" : "",
      alert: true,
    },
  ];
  return (
    <section className="panel p-5" data-lina-tip="validation">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <ShieldCheck size={18} className="shrink-0 text-primary" />
          Checklist de verificação do beneficiário
        </h2>
        <Link to="/estados" className="technical-pill whitespace-normal">
          <Workflow size={12} className="shrink-0" />
          {dossierState(facts)}
        </Link>
      </div>
      <ul className="mt-4" aria-label="Marcos da verificação">
        {marks.map((mark) => (
          <li
            key={mark.label}
            className="flex items-center gap-3 border-b border-border py-3 text-xs last:border-b-0"
          >
            {mark.done ? (
              <Check size={16} className="shrink-0 text-success" aria-label="Concluído" />
            ) : (
              <Hourglass size={16} className="shrink-0 text-gold" aria-label="Pendente" />
            )}
            <span className="min-w-0 break-words">{mark.label}</span>
            {mark.note !== "" && (
              <span
                className={`ml-auto shrink-0 font-mono text-xs ${mark.alert ? "text-destructive" : "text-muted-foreground"}`}
              >
                {mark.note}
              </span>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button
          variant="outline"
          className="h-auto min-h-9 whitespace-normal py-2"
          disabled={facts.conflict || !mediator}
          onClick={onContest}
        >
          Simular contestação
        </Button>
        <Button
          variant="outline"
          className="h-auto min-h-9 whitespace-normal py-2"
          disabled={facts.windowClosed}
          onClick={onClose}
        >
          Simular encerramento do prazo
        </Button>
      </div>
      {!mediator && (
        <p className="mt-3 text-xs text-muted-foreground">
          A contestação é registrada pelo Tabelião / Auditor Oficial.
        </p>
      )}
    </section>
  );
}
