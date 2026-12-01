import { useState } from "react";
import type { ReactElement } from "react";
import { Check, Globe2, Plus, Save, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePizon } from "./store";
import { PageHeading } from "./shell";

export function JurisdictionsPage(): ReactElement {
  const state = usePizon();
  const [adding, setAdding] = useState(false);
  const [country, setCountry] = useState("");
  const [age, setAge] = useState(18);
  const [tax, setTax] = useState(10);
  const [apostille, setApostille] = useState(true);
  const [cash, setCash] = useState(true);
  const [prepayment, setPrepayment] = useState(false);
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
      tax > 100
    ) {
      setFeedback("Informe o país, idade de 1 a 100 e imposto de 0 a 100%.");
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
      apostille,
      cash,
      prepayment,
      note: note.trim() || "Regra personalizada para demonstração, sem validade jurídica.",
    });
    setAdding(false);
    setCountry("");
    setFeedback(
      `${clean} adicionada. A regra já está disponível no scanner e no parecer jurídico.`,
    );
  }
  return (
    <main className="page-content dock-clearance">
      <PageHeading
        eyebrow="NO-CODE RULES / MOTOR INTERNACIONAL"
        title="Motor de Jurisdições"
        description="Regras sucessórias por país. Uma estrutura, múltiplos contextos legais."
        action={
          <Button
            onClick={() => {
              setAdding(true);
              setFeedback("");
            }}
          >
            <Plus />
            Adicionar novo país
          </Button>
        }
      />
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
              País
              <input
                className="field mt-2"
                placeholder="Ex.: Portugal"
                required
                value={country}
                onChange={(event) => {
                  setCountry(event.target.value);
                }}
              />
            </label>
            <label className="text-xs text-muted-foreground">
              Idade mínima legal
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
              Imposto sucessório (%)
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
          </div>
          <div className="my-5 flex flex-wrap gap-5 text-xs">
            {[
              { label: "Exige Apostila de Haia", value: apostille, setter: setApostille },
              { label: "Permite resgate em dinheiro", value: cash, setter: setCash },
              { label: "Exige imposto prévio", value: prepayment, setter: setPrepayment },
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
            Observação jurídica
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
        <div className="table-wrap">
          <table className="data-table min-w-[900px]">
            <thead>
              <tr>
                {[
                  "Jurisdição",
                  "Idade mínima",
                  "Imposto",
                  "Apostila de Haia",
                  "Resgate em dinheiro",
                  "Observação jurídica",
                ].map((title) => (
                  <th key={title}>{title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {state.rules.map((rule) => (
                <tr key={rule.id}>
                  <td>
                    <span className="mr-2 text-lg">{rule.flag}</span>
                    <span className="whitespace-nowrap font-medium">{rule.country}</span>
                  </td>
                  <td className="font-mono">{String(rule.minimumAge)} anos</td>
                  <td className="font-mono text-gold">{String(rule.tax)}%</td>
                  <td>{rule.apostille ? "Sim" : "Não"}</td>
                  <td>
                    <span className={rule.cash ? "text-success" : "text-destructive"}>
                      {rule.cash ? "Sim" : "Não"}
                    </span>
                  </td>
                  <td className="max-w-80 text-[11px] leading-6 text-muted-foreground">
                    {rule.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="mt-5 flex items-start gap-2 text-xs leading-6 text-muted-foreground">
        <Check size={15} className="mt-1 shrink-0 text-primary" />
        <span>
          Novas regras são aplicadas imediatamente ao selecionar o país no dossiê. Alíquotas e
          critérios são ilustrativos para o Hacklab Glina 2026.
        </span>
      </div>
    </main>
  );
}
