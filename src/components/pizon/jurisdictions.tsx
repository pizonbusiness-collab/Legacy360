import { useState } from "react";
import type { ReactElement } from "react";
import { Check, FlaskConical, Globe2, Plus, Save, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LAB_BANNER, destinations, penaltyFormula } from "@/lib/pizon";
import type { Jurisdiction } from "@/lib/pizon";
import { TRUSTED_REQUIRED, TRUSTED_TOTAL } from "@/lib/lifecycle";
import { usePizon } from "./store";
import { PageHeading } from "./shell";

const comparison: Array<{ label: string; value: (rule: Jurisdiction) => string }> = [
  { label: "Documentos fictícios exigidos", value: (rule) => rule.documents.join(" · ") },
  {
    label: "Confirmações independentes",
    value: (rule) =>
      `${String(TRUSTED_REQUIRED)} testemunhas distintas obrigatórias (de ${String(TRUSTED_TOTAL)} indicadas)${rule.humanReview ? " + Revisão Humana Obrigatória de um Analista" : ""}`,
  },
  {
    label: "Prazo fictício de contestação",
    value: (rule) => `${String(rule.contestDays)} dias corridos (simulados)`,
  },
  { label: "Destino e penalidade", value: destinations },
  { label: "Fórmula da penalidade no resgate", value: penaltyFormula },
  {
    label: "Revisão Humana de Analista",
    value: (rule) =>
      rule.humanReview ? "Obrigatória: sem a aprovação, a execução fica bloqueada" : "Não exigida",
  },
  { label: "Maioridade fictícia", value: (rule) => `${String(rule.minimumAge)} anos` },
  { label: "Em resumo", value: (rule) => rule.note },
];

export function JurisdictionsPage(): ReactElement {
  const state = usePizon();
  const [adding, setAdding] = useState(false);
  const [country, setCountry] = useState("");
  const [age, setAge] = useState(18);
  const [tax, setTax] = useState(10);
  const [portabilityFee, setPortabilityFee] = useState(0);
  const [apostille, setApostille] = useState(true);
  const [cash, setCash] = useState(true);
  const [prepayment, setPrepayment] = useState(false);
  const [humanReview, setHumanReview] = useState(false);
  const [contestDays, setContestDays] = useState(15);
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState("");
  function save(): void {
    const clean = country.trim();
    if (
      clean === "" ||
      !Number.isFinite(age) ||
      age < 1 ||
      age > 100 ||
      !Number.isFinite(tax) ||
      tax < 0 ||
      tax > 100 ||
      !Number.isFinite(portabilityFee) ||
      portabilityFee < 0 ||
      portabilityFee > 100 ||
      !Number.isInteger(contestDays) ||
      contestDays < 1 ||
      contestDays > 365
    ) {
      setFeedback(
        "Informe o nome da jurisdição fictícia, idade de 1 a 100, taxas de 0 a 100% e prazo de 1 a 365 dias.",
      );
      return;
    }
    if (
      state.rules.some(
        (rule) => rule.country.toLocaleLowerCase("pt-BR") === clean.toLocaleLowerCase("pt-BR"),
      )
    ) {
      setFeedback("Esta jurisdição já está cadastrada.");
      return;
    }
    state.addRule({
      id: crypto.randomUUID(),
      country: clean,
      flag: "🌐",
      minimumAge: age,
      tax,
      portabilityFee,
      apostille,
      cash,
      prepayment,
      documents: ["Certidão fictícia de vínculo familiar"],
      contestDays,
      humanReview,
      note: note.trim() || "Regra personalizada para demonstração, sem validade jurídica.",
    });
    setAdding(false);
    setCountry("");
    setFeedback(
      `${clean} adicionada. A regra já está disponível no scanner e no parecer jurídico.`,
    );
  }
  return (
    <main className="page-content dock-clearance" data-lina-tip="jurisdictions">
      <PageHeading
        eyebrow="NO-CODE RULES / MOTOR INTERNACIONAL"
        title="Motor de Jurisdições"
        description="Regras sucessórias por jurisdição fictícia. Uma estrutura, múltiplos contextos de laboratório."
        action={
          <Button
            onClick={() => {
              setAdding(true);
              setFeedback("");
            }}
          >
            <Plus />
            Adicionar jurisdição fictícia
          </Button>
        }
      />
      <p
        role="note"
        className="mb-5 flex items-start gap-3 border border-gold/60 bg-gold/10 p-4 text-sm leading-6 text-gold"
      >
        <FlaskConical size={18} className="mt-0.5 shrink-0" />
        <span>{LAB_BANNER}</span>
      </p>
      <div className="mb-6 flex items-center gap-3 border-y border-border py-4">
        <Globe2 size={18} className="text-primary" />
        <span className="text-xs">{String(state.rules.length)} jurisdições ativas</span>
        <span className="technical-pill ml-auto">
          <ShieldCheck size={11} />
          REGRAS DE SIMULAÇÃO
        </span>
      </div>
      {feedback !== "" && (
        <p role="status" className="mb-5 text-xs text-primary">
          {feedback}
        </p>
      )}
      {adding && (
        <form
          className="panel mb-6 p-6"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-sm font-medium">Nova jurisdição</h2>
            <Button
              variant="ghost"
              size="icon"
              type="button"
              aria-label="Fechar formulário"
              onClick={() => {
                setAdding(false);
              }}
            >
              <X />
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="text-xs text-muted-foreground">
              Nome da jurisdição fictícia
              <input
                className="field mt-2"
                placeholder="Ex.: Jurisdição Fictícia C"
                required
                value={country}
                onChange={(event) => {
                  setCountry(event.target.value);
                }}
              />
            </label>
            <label className="text-xs text-muted-foreground">
              Maioridade fictícia
              <input
                className="field mt-2"
                type="number"
                min={1}
                max={100}
                required
                value={age}
                onChange={(event) => {
                  setAge(event.target.valueAsNumber);
                }}
              />
            </label>
            <label className="text-xs text-muted-foreground">
              Penalidade fictícia no resgate (%)
              <input
                className="field mt-2"
                type="number"
                min={0}
                max={100}
                step="0.1"
                required
                value={tax}
                onChange={(event) => {
                  setTax(event.target.valueAsNumber);
                }}
              />
            </label>
            <label className="text-xs text-muted-foreground">
              Taxa fictícia na portabilidade (%)
              <input
                className="field mt-2"
                type="number"
                min={0}
                max={100}
                step="0.1"
                required
                value={portabilityFee}
                onChange={(event) => {
                  setPortabilityFee(event.target.valueAsNumber);
                }}
              />
            </label>
            <label className="text-xs text-muted-foreground">
              Prazo fictício de contestação (dias)
              <input
                className="field mt-2"
                type="number"
                min={1}
                max={365}
                required
                value={contestDays}
                onChange={(event) => {
                  setContestDays(event.target.valueAsNumber);
                }}
              />
            </label>
          </div>
          <div className="my-5 flex flex-wrap gap-5 text-xs">
            {[
              { label: "Exige apostila fictícia", value: apostille, setter: setApostille },
              { label: "Permite resgate em dinheiro", value: cash, setter: setCash },
              {
                label: "Exige quitação prévia do encargo",
                value: prepayment,
                setter: setPrepayment,
              },
              {
                label: "Exige Revisão Humana de Analista",
                value: humanReview,
                setter: setHumanReview,
              },
            ].map((item) => (
              <label key={item.label} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={item.value}
                  onChange={(event) => {
                    item.setter(event.target.checked);
                  }}
                />
                {item.label}
              </label>
            ))}
          </div>
          <label className="text-xs text-muted-foreground">
            Observação da regra fictícia
            <textarea
              className="field mt-2"
              rows={2}
              value={note}
              onChange={(event) => {
                setNote(event.target.value);
              }}
            />
          </label>
          <Button type="submit" variant="success" className="mt-4">
            <Save />
            Salvar jurisdição
          </Button>
        </form>
      )}
      <div className="panel overflow-hidden">
        <h2 className="border-b border-border p-5 text-sm font-medium">
          Tabela comparativa das jurisdições fictícias
        </h2>
        <div className="table-wrap">
          <table className="data-table min-w-[640px]">
            <thead>
              <tr>
                <th scope="col">Critério da regra fictícia</th>
                {state.rules.map((rule) => (
                  <th key={rule.id} scope="col">
                    <span className="mr-2 text-base">{rule.flag}</span>
                    {rule.country}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparison.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="w-36 align-top text-left font-medium sm:w-56">
                    {row.label}
                  </th>
                  {state.rules.map((rule) => (
                    <td key={rule.id} className="align-top text-xs leading-6 text-muted-foreground">
                      {row.value(rule)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="mt-5 flex items-start gap-2 text-xs leading-6 text-muted-foreground">
        <Check size={15} className="mt-1 shrink-0 text-primary" />
        <span>
          Novas regras são aplicadas imediatamente ao selecionar a jurisdição fictícia no dossiê.
          Percentuais, prazos e critérios são hipotéticos, criados para o Hacklab Glina 2026.
        </span>
      </div>
    </main>
  );
}
