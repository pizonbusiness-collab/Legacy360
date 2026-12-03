import { useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BellRing, Check, FlaskConical, Lock, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { canViewCase } from "@/lib/access";
import type { Goal } from "@/lib/access";
import { LAB_BANNER, money } from "@/lib/pizon";
import {
  PROOF_MIN,
  canChoose,
  choiceAction,
  choiceLabel,
  currentStep,
  journeyOptions,
  journeySteps,
  proofReady,
} from "@/lib/journey";
import type { JourneyOption } from "@/lib/journey";
import { eventChannels } from "@/lib/lifecycle";
import { successRateLabel } from "@/lib/billing";
import { usePizon } from "./store";
import { PageHeading } from "./shell";
import { goals, useGoal } from "./goals";
import { RestrictedNotice } from "./identity";

// The same strip on both pages, so it is always clear which side of the story is on screen.
export function ViewSwitch({ active }: { active: Goal }): ReactElement {
  const go = useGoal();
  return (
    <nav aria-label="Visão do Investidor ou do Herdeiro" className="mb-6 grid gap-3 sm:grid-cols-2">
      {goals.map((view) => (
        <button
          key={view.id}
          type="button"
          aria-current={view.id === active ? "page" : undefined}
          className={`flex items-center gap-3 border p-4 text-left transition-colors ${
            view.id === active
              ? "border-primary bg-primary/10"
              : "border-border bg-card hover:border-primary/60"
          }`}
          onClick={() => {
            go(view.id);
          }}
        >
          <view.icon
            size={22}
            className={
              view.id === active ? "shrink-0 text-primary" : "shrink-0 text-muted-foreground"
            }
          />
          <span className="min-w-0">
            <span className="block font-mono text-xs tracking-wide">{view.view}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{view.viewText}</span>
          </span>
          {view.id === active && (
            <span className="technical-pill verified ml-auto shrink-0">VOCÊ ESTÁ AQUI</span>
          )}
        </button>
      ))}
    </nav>
  );
}

function StepCard({
  index,
  current,
  preview = false,
  children,
}: {
  index: number;
  current: number;
  preview?: boolean;
  children: ReactNode;
}): ReactElement {
  const step = journeySteps[index];
  const done = index < current;
  const locked = index > current;
  return (
    <section
      className={`panel p-5 md:p-6 ${index === current ? "border-primary" : ""} ${locked ? "opacity-60" : ""}`}
      data-testid={`journey-step-${String(index + 1)}`}
    >
      <h2 className="flex items-center gap-3 text-base font-medium">
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-full border font-mono text-xs ${
            done ? "border-success bg-success/15 text-success" : "border-primary text-primary"
          }`}
        >
          {done ? <Check size={15} /> : String(index + 1)}
        </span>
        <span className="min-w-0">{step?.title ?? ""}</span>
        {locked && <Lock size={15} className="ml-auto shrink-0 text-muted-foreground" />}
      </h2>
      {locked && (
        <p className="mt-3 text-sm text-muted-foreground">
          {preview
            ? "Conclua os passos acima para liberar os botões."
            : "Conclua o passo anterior para abrir."}
        </p>
      )}
      {(!locked || preview) && <div className="mt-4">{children}</div>}
    </section>
  );
}

function OptionCard({
  option,
  chosen,
  open,
  onChoose,
}: {
  option: JourneyOption;
  chosen: boolean;
  open: boolean;
  onChoose: () => void;
}): ReactElement {
  return (
    <div
      className={`border p-4 ${chosen ? "border-success bg-success/5" : "border-border"}`}
      data-testid={`journey-option-${option.id}`}
    >
      <h3 className="text-base font-medium">{option.title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{option.summary}</p>
      <div className="data-row mt-4">
        <span className="text-muted-foreground">Valor bruto</span>
        <span>{money(option.amounts.gross)}</span>
      </div>
      <div className="data-row">
        <span className="text-muted-foreground">
          {option.costLabel} · {option.rate.toLocaleString("pt-BR")}%
        </span>
        <span>− {money(option.amounts.tax)}</span>
      </div>
      <div className="data-row">
        <span className="text-muted-foreground">Taxa de sucesso · {successRateLabel}</span>
        <span>− {money(option.amounts.fee)}</span>
      </div>
      <div className="data-row text-success">
        <span>Você fica com</span>
        <span className="font-mono">{money(option.amounts.net)}</span>
      </div>
      {option.reason !== "" && (
        <p className="mt-3 text-sm leading-6 text-destructive">{option.reason}</p>
      )}
      <Button
        variant={chosen ? "success" : "outline"}
        className="mt-4 h-auto min-h-9 w-full whitespace-normal py-2"
        disabled={!open}
        onClick={onChoose}
      >
        {chosen ? <Check /> : <ArrowRight />}
        {chosen ? "Escolhido" : choiceAction(option.id)}
      </Button>
    </div>
  );
}

export function JourneyPage(): ReactElement {
  const state = usePizon();
  const [proof, setProof] = useState("");
  const person = state.selected;
  const journey = state.journey;
  const current = currentStep(journey);
  const options = journeyOptions(person, state.rule);
  const remaining = Math.max(PROOF_MIN - proof.trim().length, 0);

  return (
    <main className="page-content dock-clearance" data-lina-tip="journey">
      <PageHeading
        eyebrow="JORNADA DO BENEFICIÁRIO / DESCOBERTA DE ATIVO"
        title="Sou Herdeiro"
        description="Veja quem deixou herança para você e, em 4 passos simples, escolha o que fazer. Tudo simulado."
      />
      <ViewSwitch active="heir" />
      <p
        role="note"
        className="mb-5 flex items-start gap-3 border border-gold/60 bg-gold/10 p-4 text-sm leading-6 text-gold"
      >
        <FlaskConical size={18} className="mt-0.5 shrink-0" />
        <span>{LAB_BANNER}</span>
      </p>
      {canViewCase(state.profile, person) ? (
        <div className="grid grid-cols-1 gap-4">
          <p
            className="border border-primary/60 bg-primary/5 p-4 text-base leading-7"
            data-testid="heir-answer"
          >
            <span className="text-muted-foreground">Quem deixou herança para você: </span>
            <strong className="font-medium">{person.ancestor}</strong>
            <span className="text-muted-foreground">
              {" "}
              · {person.asset} · ≈ {money(person.value * person.exchange)}
            </span>
          </p>
          <StepCard index={0} current={current}>
            <div className="flex items-start gap-3 border border-border bg-background p-4">
              <BellRing size={20} className="mt-0.5 shrink-0 text-primary" />
              <p className="text-sm leading-6">
                Olá, {person.name}. Você foi indicado(a) como beneficiário(a) de um investimento
                deixado por um familiar. Abra o aviso para saber mais.
              </p>
            </div>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              Aviso simulado por {eventChannels.map((item) => item.label).join(" · ")}. Nada é
              enviado de verdade.
            </p>
            {journey.opened ? (
              <p className="mt-3 text-sm text-success">Aviso aberto.</p>
            ) : (
              <Button
                className="mt-4"
                onClick={() => {
                  void state.openJourneyNotice();
                }}
              >
                <BellRing />
                Abrir o aviso
              </Button>
            )}
          </StepCard>
          <StepCard index={1} current={current}>
            <div className="data-row">
              <span className="text-muted-foreground">Quem deixou</span>
              <span>{person.ancestor}</span>
            </div>
            <div className="data-row">
              <span className="text-muted-foreground">O que é</span>
              <span>{person.asset}</span>
            </div>
            <div className="data-row">
              <span className="text-muted-foreground">Onde está</span>
              <span>{person.institution}</span>
            </div>
            <div className="data-row">
              <span className="text-muted-foreground">Valor estimado</span>
              <span className="font-mono">
                {money(person.value, person.currency)} · ≈ {money(person.value * person.exchange)}
              </span>
            </div>
            <div className="data-row">
              <span className="text-muted-foreground">Regra aplicada</span>
              <span>{state.rule.country}</span>
            </div>
            {journey.identified ? (
              <p className="mt-3 text-sm text-success">Investimento reconhecido.</p>
            ) : (
              <Button
                className="mt-4"
                onClick={() => {
                  state.identifyJourneyAsset();
                }}
              >
                <Check />
                Entendi, continuar
              </Button>
            )}
          </StepCard>
          <StepCard index={2} current={current}>
            {journey.proofHash === "" ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void state.submitJourneyProof(proof);
                }}
              >
                <label className="text-sm text-muted-foreground">
                  Escreva, com suas palavras, qual é a sua ligação com {person.ancestor}. Use só
                  dados fictícios.
                  <textarea
                    className="field mt-2"
                    rows={3}
                    placeholder={`Ex.: Sou bisneto(a) de ${person.ancestor}, por parte de ${person.parent}.`}
                    value={proof}
                    onChange={(event) => {
                      setProof(event.target.value);
                    }}
                  />
                </label>
                <p className="mt-2 text-xs text-muted-foreground">
                  {remaining > 0
                    ? `Faltam ${String(remaining)} caracteres.`
                    : "Pronto para enviar."}
                </p>
                <Button type="submit" className="mt-3" disabled={!proofReady(proof)}>
                  <Send />
                  Enviar comprovação
                </Button>
              </form>
            ) : (
              <>
                <p className="text-sm text-success">Comprovação recebida.</p>
                <p className="mt-2 break-all font-mono text-xs text-muted-foreground">
                  SHA-256 {journey.proofHash}
                </p>
              </>
            )}
          </StepCard>
          <StepCard index={3} current={current} preview>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {options.map((option) => (
                <OptionCard
                  key={option.id}
                  option={option}
                  chosen={journey.choice === option.id}
                  open={canChoose(journey, option)}
                  onChoose={() => {
                    state.chooseJourney(option);
                  }}
                />
              ))}
            </div>
            {journey.choice !== null && (
              <div className="mt-5 border-l-2 border-success bg-success/5 p-4" role="status">
                <p className="text-sm font-medium text-success">
                  Escolha registrada: {choiceLabel(journey.choice)}.
                </p>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Nada foi transferido ainda. Falta a conferência: 2 testemunhas, prazo de{" "}
                  {String(state.rule.contestDays)} dias
                  {state.rule.humanReview ? " e aprovação de um Analista" : ""}.
                </p>
                <Button asChild variant="outline" className="mt-3">
                  <Link to="/validacao">
                    Acompanhar a conferência
                    <ArrowRight />
                  </Link>
                </Button>
              </div>
            )}
          </StepCard>
        </div>
      ) : (
        <RestrictedNotice
          title="Jornada de outro beneficiário"
          text="Por proteção de dados (LGPD), só o próprio beneficiário ou o Tabelião acompanha esta jornada. Troque para o perfil do herdeiro para continuar."
        />
      )}
    </main>
  );
}
