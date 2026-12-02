import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { ArrowDown, ArrowRight, Check, FlaskConical, Scale, Workflow, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { canViewCase } from "@/lib/access";
import {
  LIFECYCLE_RULE,
  dossierState,
  factsFor,
  scenarioPassed,
  scenarios,
  stages,
  stateInfo,
  transitionsFrom,
} from "@/lib/lifecycle";
import type { Check as ScenarioCheck, DossierState, Tone } from "@/lib/lifecycle";
import { usePizon } from "./store";
import { PageHeading } from "./shell";

const toneText: Record<Tone, string> = {
  neutral: "text-foreground",
  warning: "text-gold",
  danger: "text-destructive",
  success: "text-success",
};

const softwareDoes = [
  "Organiza as provas do dossiê e mostra o que falta em cada etapa.",
  "Calcula e confere os hashes SHA-256 de cada registro da Trilha de Auditoria.",
  "Sinaliza ativos e aplica as regras cadastradas de cada país para emitir o parecer.",
];

const lawDecides = [
  {
    title: "Abertura de inventário",
    text: "Só é feita por escritura em cartório oficial ou por processo judicial, com advogado.",
  },
  {
    title: "Quebra de sigilo bancário",
    text: "Depende de ordem judicial; nenhum sistema consulta saldos ou contas de terceiros por conta própria.",
  },
  {
    title: "Homologação de partilha com menores",
    text: "Exige decisão de juiz, com participação do Ministério Público, para proteger o menor.",
  },
  {
    title: "Expedição de alvará judicial",
    text: "É ato exclusivo do juiz; sem ele a instituição financeira não libera valores.",
  },
];

function StateNode({
  id,
  current,
  selected,
  onSelect,
}: {
  id: DossierState;
  current: boolean;
  selected: boolean;
  onSelect: (id: DossierState) => void;
}): ReactElement {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={id}
      className={`w-full rounded-md border px-2 py-3 text-center font-mono text-[11px] leading-4 transition-colors ${current ? "border-primary bg-primary/10" : selected ? "border-primary/60 bg-secondary" : "border-border bg-background hover:border-primary/40"} ${toneText[stateInfo[id].tone]}`}
      onClick={() => {
        onSelect(id);
      }}
    >
      {id.split("_").map((part, index) => (
        <span key={part}>
          {index > 0 && (
            <>
              _<wbr />
            </>
          )}
          {part}
        </span>
      ))}
      {current && <span className="mt-1 block text-[10px] text-primary">ESTADO ATUAL</span>}
    </button>
  );
}

export function LifecyclePage(): ReactElement {
  const state = usePizon();
  const live = state.dossier && canViewCase(state.profile, state.selected);
  const facts = factsFor(state.selected, state.rule, state, false);
  const current = live ? dossierState(facts) : null;
  const [picked, setPicked] = useState<DossierState | null>(null);
  const selected = picked ?? current ?? "REGISTRADO";
  const [results, setResults] = useState<Array<Array<ScenarioCheck>>>([]);
  const [shown, setShown] = useState(0);
  const running = shown < results.length;
  const passed = results.filter((item) => scenarioPassed(item)).length;

  useEffect(() => {
    const timer = setTimeout(() => {
      if (shown < results.length) {
        setShown(shown + 1);
      }
    }, 350);
    return (): void => {
      clearTimeout(timer);
    };
  }, [shown, results.length]);

  function runTests(): void {
    const next = scenarios.map((item) => item.run());
    setResults(next);
    setShown(0);
    void state.log(
      `Suíte de testes das transições executada · ${String(next.filter((item) => scenarioPassed(item)).length)}/${String(next.length)} PASS`,
      LIFECYCLE_RULE,
    );
  }

  return (
    <main className="page-content dock-clearance" data-lina-tip="lifecycle">
      <PageHeading
        eyebrow="BANCA TÉCNICA / MÁQUINA DE ESTADOS"
        title="Estados & Limites Legais"
        description="O ciclo de vida do dossiê, os testes das transições e o que continua dependendo da lei."
      />
      <section className="panel p-5 md:p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <Workflow size={18} className="shrink-0 text-primary" />
          Painel A — Máquina de Estados e Transições
        </h2>
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          {current === null
            ? "Nenhum dossiê aberto para este perfil: gere o dossiê no PizoN T-Scan para acompanhar o estado ao vivo. Toque em um estado para ver suas transições."
            : `Dossiê de ${state.selected.name} em ${current}. Toque em um estado para ver suas transições.`}
        </p>
        <div className="mt-5 flex flex-col gap-2 xl:flex-row xl:items-stretch">
          {stages.map((stage, index) => (
            <div key={stage.join("-")} className="contents">
              {index > 0 && (
                <>
                  <ArrowRight
                    size={16}
                    className="hidden shrink-0 self-center text-muted-foreground xl:block"
                  />
                  <ArrowDown size={16} className="self-center text-muted-foreground xl:hidden" />
                </>
              )}
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
                {stage.map((id) => (
                  <StateNode
                    key={id}
                    id={id}
                    current={current === id}
                    selected={selected === id}
                    onSelect={setPicked}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 grid items-center gap-3 border-t border-border pt-4 sm:grid-cols-[minmax(0,1fr)_auto_220px]">
          <p className="text-xs leading-5 text-muted-foreground">
            A qualquer momento antes do destino final, o titular em vida pode revogar as instruções.
          </p>
          <ArrowRight size={16} className="hidden text-muted-foreground sm:block" />
          <StateNode
            id="REVOGADO"
            current={current === "REVOGADO"}
            selected={selected === "REVOGADO"}
            onSelect={setPicked}
          />
        </div>
        <div className="mt-5 rounded-md border border-border bg-background p-4" aria-live="polite">
          <p className={`font-mono text-sm ${toneText[stateInfo[selected].tone]}`}>{selected}</p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">{stateInfo[selected].text}</p>
          <ul className="mt-3 space-y-2">
            {transitionsFrom(selected).map((item) => (
              <li key={item.to} className="flex flex-wrap items-center gap-2 text-xs leading-5">
                <span className="font-mono text-primary">→ {item.to}</span>
                <span className="min-w-0 break-words text-muted-foreground">{item.label}</span>
                {current === selected && (
                  <span
                    className={`technical-pill ${item.allowed(facts) ? "verified" : "danger"}`}
                  >
                    {item.allowed(facts) ? "LIBERADA AGORA" : "TRAVADA AGORA"}
                  </span>
                )}
              </li>
            ))}
            {transitionsFrom(selected).length === 0 && (
              <li className="text-xs text-muted-foreground">
                Estado final: nenhuma transição de saída.
              </li>
            )}
          </ul>
        </div>
      </section>
      <section className="panel mt-5 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-medium">
            <FlaskConical size={18} className="shrink-0 text-primary" />
            Painel B — Suite de Testes das Transições
          </h2>
          <Button className="min-h-11 w-full sm:w-auto" disabled={running} onClick={runTests}>
            <FlaskConical />
            Executar Testes Automatizados
          </Button>
        </div>
        <p className="mt-2 text-xs leading-5 text-muted-foreground">
          Os 5 cenários rodam agora, no seu navegador, contra as mesmas regras que decidem o dossiê.
        </p>
        <ol className="mt-4 space-y-3">
          {scenarios.map((scenario, index) => {
            const checks = index < shown ? results[index] : undefined;
            const ok = checks !== undefined && scenarioPassed(checks);
            return (
              <li key={scenario.id} className="rounded-md border border-border bg-background p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="min-w-0 break-words text-sm">
                    {String(index + 1).padStart(2, "0")} · {scenario.title}
                  </p>
                  {checks === undefined ? (
                    <span className="technical-pill">
                      {index < results.length ? "EXECUTANDO…" : "AGUARDANDO"}
                    </span>
                  ) : (
                    <span className={`technical-pill ${ok ? "verified" : "danger"}`}>
                      {ok ? "PASS ✓" : "FAIL ✗"}
                    </span>
                  )}
                </div>
                {checks !== undefined && (
                  <ul className="mt-3 space-y-1">
                    {checks.map((item) => (
                      <li
                        key={item.label}
                        className="flex items-start gap-2 font-mono text-xs leading-5 text-muted-foreground"
                      >
                        {item.pass ? (
                          <Check size={14} className="mt-0.5 shrink-0 text-success" />
                        ) : (
                          <X size={14} className="mt-0.5 shrink-0 text-destructive" />
                        )}
                        <span className="min-w-0 break-words">{item.label}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
        {results.length > 0 && !running && (
          <p
            role="status"
            className={`mt-4 font-mono text-xs ${passed === results.length ? "text-success" : "text-destructive"}`}
          >
            {String(passed)} DE {String(results.length)} CENÁRIOS APROVADOS · execução registrada na
            Trilha de Auditoria
          </p>
        )}
      </section>
      <section className="panel mt-5 p-5 md:p-6">
        <h2 className="flex items-center gap-2 text-base font-medium">
          <Scale size={18} className="shrink-0 text-primary" />
          Painel C — O que Continua Dependendo da Lei
        </h2>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="text-sm font-medium text-success">O que o software faz</h3>
            <ul className="mt-3 space-y-2">
              {softwareDoes.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm leading-6">
                  <Check size={15} className="mt-1 shrink-0 text-success" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-medium text-gold">O que só a lei decide</h3>
            <ul className="mt-3 space-y-3">
              {lawDecides.map((item) => (
                <li key={item.title} className="text-sm leading-6">
                  <span className="block">{item.title}</span>
                  <span className="block text-xs leading-5 text-muted-foreground">{item.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-5 border-t border-border pt-4 text-xs leading-6 text-muted-foreground">
          O PizoN T-Scan prepara e organiza o caso, mas não substitui ninguém: esses atos continuam
          dependendo exclusivamente de cartório oficial, de juiz e da legislação de cada país. Nesta
          demonstração, nenhum deles é praticado.
        </p>
      </section>
    </main>
  );
}
