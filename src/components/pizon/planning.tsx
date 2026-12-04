import { useState } from "react";
import type { ReactElement } from "react";
import {
  Building2,
  Car,
  ChartNoAxesCombined,
  Check,
  Coins,
  FilePenLine,
  History,
  House,
  KeyRound,
  Landmark,
  Lock,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UsersRound,
  Wallet,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { can, PLAN_ACCOUNT_ONLY } from "@/lib/access";
import {
  allocatedShare,
  canAddBeneficiary,
  canRegister,
  editAsset,
  editBeneficiary,
  hasDuplicateBeneficiaries,
  isDuplicateBeneficiary,
  nextId,
  registerPlan,
  revokePlan,
} from "@/lib/estate";
import type { PlanStatus } from "@/lib/estate";
import { LAB_BANNER, money } from "@/lib/pizon";
import { usePizon } from "./store";
import { PageHeading } from "./shell";
import { RestrictedNotice } from "./identity";
import { VersionTimeline } from "./succession";
import { ViewSwitch } from "./journey";

const statusLabels: Record<PlanStatus, string> = {
  draft: "RASCUNHO · NÃO REGISTRADA",
  active: "DISPOSIÇÃO VIGENTE",
  revoked: "REVOGADA · EM ALTERAÇÃO",
};

const assetSuggestions = [
  { name: "Imóvel / Matrícula", icon: House },
  { name: "Cotas de Empresa / Participação", icon: Building2 },
  { name: "Investimentos / Fundos Financeiros", icon: ChartNoAxesCombined },
  { name: "Bens Digitais / Criptoativos", icon: Wallet },
  { name: "Veículo / Outro Bem", icon: Car },
];

interface RowEditorProps {
  label: string;
  name: string;
  amount: number;
  amountLabel: string;
  max?: number;
  valid: (name: string, amount: number) => boolean;
  onSave: (name: string, amount: number) => void;
  onCancel: () => void;
}

// One listed row turned into fields; "Salvar" stays off until the plan rules accept the change.
function RowEditor(props: RowEditorProps): ReactElement {
  const [name, setName] = useState(props.name);
  const [amount, setAmount] = useState(String(props.amount));
  const number = Number(amount);
  const ready = amount.trim() !== "" && props.valid(name, number);
  return (
    <form
      className="border-b border-border py-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) {
          props.onSave(name, number);
        }
      }}
    >
      <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_150px]">
        <label className="min-w-0 text-xs text-muted-foreground">
          {props.label}
          <input
            className="field mt-2"
            value={name}
            maxLength={80}
            autoFocus
            onChange={(event) => {
              setName(event.target.value);
            }}
          />
        </label>
        <label className="text-xs text-muted-foreground">
          {props.amountLabel}
          <input
            className="field mt-2 font-mono"
            type="number"
            min="1"
            max={props.max}
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value);
            }}
          />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="submit" variant="outline" disabled={!ready}>
          <Check />
          Salvar
        </Button>
        <Button type="button" variant="ghost" onClick={props.onCancel}>
          <X />
          Cancelar
        </Button>
      </div>
      {!ready && (
        <p role="alert" className="mt-2 text-xs leading-5 text-destructive">
          {props.max === undefined
            ? "Informe um nome e um valor maior que zero."
            : "Confira: nome sem repetir outra pessoa e soma de no máximo 100%."}
        </p>
      )}
    </form>
  );
}

export function PlanningPage(): ReactElement {
  const {
    profile,
    plan,
    savePlan,
    planEditable,
    planWithAccount,
    googleAccount,
    distribution,
    rule,
    rules,
    setCountry,
  } = usePizon();
  const [assetName, setAssetName] = useState("");
  const [assetValue, setAssetValue] = useState("");
  const [heirName, setHeirName] = useState("");
  const [heirShare, setHeirShare] = useState("");
  const [editing, setEditing] = useState<{ list: "asset" | "heir"; id: number } | null>(null);
  const locked = plan.status === "active";
  const editingAsset = !locked && editing?.list === "asset" ? editing.id : null;
  const editingHeir = !locked && editing?.list === "heir" ? editing.id : null;
  // The pencil works in one click: a registered plan is reopened first, with the same audited
  // revocation as the red button, so nothing changes without a ledger entry.
  const revokeNote = `Disposição em vida v${String(plan.version)} revogada pelo titular para alteração`;
  // Adding or removing a line on a registered plan reopens it in the same audited step.
  const open = revokePlan(plan);
  const change = (text: string): string => (locked ? `${revokeNote} · ${text}` : text);
  const startEdit = (list: "asset" | "heir", id: number): void => {
    if (locked) {
      savePlan(open, revokeNote);
    }
    setEditing({ list, id });
  };
  const total = allocatedShare(plan);
  const value = Number(assetValue);
  const share = Number(heirShare);
  const assetReady = assetName.trim().length >= 2 && Number.isFinite(value) && value > 0;
  const heirReady = heirName.trim().length >= 2 && canAddBeneficiary(open, heirName, share);
  const duplicate = isDuplicateBeneficiary(plan, heirName);
  const overflow = Number.isFinite(share) && share > 0 && total + share > 100;

  return (
    <main className="page-content dock-clearance" data-lina-tip="planning">
      <PageHeading
        eyebrow="PLANEJAMENTO SUCESSÓRIO / DISPOSIÇÃO EM VIDA"
        title="Sou Investidor"
        description="Escolha quem recebe seus investimentos e quanto cada um recebe. A soma precisa dar 100%. Tudo simulado."
        action={
          <span className={`technical-pill mt-2 ${locked ? "verified" : ""}`}>
            <ShieldCheck size={12} />
            {statusLabels[plan.status]}
            {plan.version > 0 ? ` · v${String(plan.version)}` : ""}
          </span>
        }
      />
      <ViewSwitch active="investor" />
      {can(profile, "planEstate") ? (
        <>
          {!planEditable && (
            <section
              className="panel mb-5 flex flex-wrap items-center gap-3 border-gold/60 p-5"
              data-testid="plan-readonly"
            >
              <Lock size={18} className="shrink-0 text-gold" />
              <p className="min-w-0 flex-1 text-sm leading-6">
                <strong className="font-medium">Exemplo só para leitura.</strong>{" "}
                {PLAN_ACCOUNT_ONLY}
              </p>
              <Button
                variant="outline"
                className="h-auto min-h-9 whitespace-normal py-2"
                onClick={planWithAccount}
              >
                <KeyRound />
                {googleAccount === null
                  ? "Entrar com Google para alterar"
                  : "Usar minha conta Google como Investidor"}
              </Button>
            </section>
          )}
          <p
            className="mb-5 border border-primary/60 bg-primary/5 p-4 text-base leading-7"
            data-testid="investor-answer"
          >
            <span className="text-muted-foreground">Quem recebe hoje: </span>
            <strong className="font-medium">
              {plan.beneficiaries.length === 0
                ? "ninguém escolhido ainda"
                : plan.beneficiaries
                    .map((person) => `${person.name} (${String(person.share)}%)`)
                    .join(" · ")}
            </strong>
          </p>
          <section
            className="panel mb-5 p-5"
            aria-labelledby="rule-title"
            data-testid="investor-rule"
          >
            <h2 id="rule-title" className="text-base font-medium">
              Qual regra vale para o seu investimento?
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{LAB_BANNER}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {rules.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={item.id === rule.id}
                  className={`border p-4 text-left transition-colors ${
                    item.id === rule.id
                      ? "border-primary bg-primary/10"
                      : "border-border bg-card hover:border-primary/60"
                  }`}
                  onClick={() => {
                    if (item.id !== rule.id) {
                      setCountry(item.id);
                    }
                  }}
                >
                  <span className="block font-medium">{item.country}</span>
                  <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                    Prazo de {String(item.contestDays)} dias · transferir{" "}
                    {item.portabilityFee.toLocaleString("pt-BR")}% · sacar{" "}
                    {item.tax.toLocaleString("pt-BR")}%
                    {item.humanReview ? " · precisa da aprovação de um Analista" : ""}
                  </span>
                </button>
              ))}
            </div>
          </section>
          <div className="grid gap-5 xl:grid-cols-2">
            <section className="panel p-5">
              <h2 className="flex items-center gap-2 text-sm font-medium">
                <Landmark size={17} className="text-primary" />
                Ativos e cotas fictícias
              </h2>
              {plan.assets.length === 0 && (
                <p className="mt-4 text-xs text-muted-foreground">Nenhum ativo cadastrado.</p>
              )}
              {plan.assets.map((asset) =>
                asset.id === editingAsset ? (
                  <RowEditor
                    key={asset.id}
                    label="Ativo ou cota"
                    name={asset.name}
                    amount={asset.value}
                    amountLabel="Valor simulado (R$)"
                    valid={(name, amount) => editAsset(plan, asset.id, name, amount) !== null}
                    onCancel={() => {
                      setEditing(null);
                    }}
                    onSave={(name, amount) => {
                      const next = editAsset(plan, asset.id, name, amount);
                      if (next !== null) {
                        savePlan(
                          next,
                          `Ativo fictício alterado: ${asset.name} · ${money(asset.value)} → ${name.trim()} · ${money(amount)}`,
                        );
                        setEditing(null);
                      }
                    }}
                  />
                ) : (
                  <div key={asset.id} className="data-row items-center gap-3">
                    <span className="min-w-0 break-words">{asset.name}</span>
                    <span className="ml-auto shrink-0 font-mono">{money(asset.value)}</span>
                    {planEditable && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Editar ativo ${asset.name}`}
                        onClick={() => {
                          startEdit("asset", asset.id);
                        }}
                      >
                        <Pencil />
                      </Button>
                    )}
                    {planEditable && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Remover ativo ${asset.name}`}
                        onClick={() => {
                          savePlan(
                            { ...open, assets: plan.assets.filter((item) => item.id !== asset.id) },
                            change(`Ativo fictício removido: ${asset.name}`),
                          );
                        }}
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                ),
              )}
              {planEditable && (
                <form
                  className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_140px_auto]"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!assetReady) {
                      return;
                    }
                    savePlan(
                      {
                        ...open,
                        assets: [
                          ...plan.assets,
                          { id: nextId(plan.assets), name: assetName.trim(), value },
                        ],
                      },
                      change(`Ativo fictício cadastrado: ${assetName.trim()} · ${money(value)}`),
                    );
                    setAssetName("");
                    setAssetValue("");
                  }}
                >
                  <div
                    className="flex min-w-0 flex-wrap gap-2 sm:col-span-3"
                    role="group"
                    aria-label="Sugestões de ativos fictícios"
                  >
                    {assetSuggestions.map(({ name, icon: Icon }) => (
                      <Button
                        key={name}
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-auto min-h-9 max-w-full whitespace-normal py-2 text-left"
                        onClick={() => {
                          setAssetName(name);
                        }}
                      >
                        <Icon className="shrink-0 text-primary" />
                        {name}
                      </Button>
                    ))}
                  </div>
                  <label className="text-xs text-muted-foreground">
                    Ativo ou cota
                    <input
                      className="field mt-2"
                      value={assetName}
                      maxLength={80}
                      onChange={(event) => {
                        setAssetName(event.target.value);
                      }}
                    />
                  </label>
                  <label className="text-xs text-muted-foreground">
                    Valor simulado (R$)
                    <input
                      className="field mt-2 font-mono"
                      type="number"
                      min="1"
                      value={assetValue}
                      onChange={(event) => {
                        setAssetValue(event.target.value);
                      }}
                    />
                  </label>
                  <Button type="submit" variant="outline" disabled={!assetReady}>
                    <Plus />
                    Cadastrar ativo
                  </Button>
                </form>
              )}
            </section>
            <section className="panel p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-medium">
                  <UsersRound size={17} className="text-primary" />
                  Beneficiários nomeados
                </h2>
                <span
                  className={`font-mono text-xs ${total === 100 ? "text-success" : "text-gold"}`}
                >
                  {String(total)}% DE 100% DISTRIBUÍDO
                </span>
              </div>
              {plan.beneficiaries.length === 0 && (
                <p className="mt-4 text-xs text-muted-foreground">Nenhum beneficiário nomeado.</p>
              )}
              {plan.beneficiaries.map((person) =>
                person.id === editingHeir ? (
                  <RowEditor
                    key={person.id}
                    label="Nome do beneficiário"
                    name={person.name}
                    amount={person.share}
                    amountLabel="Percentual (%)"
                    max={100}
                    valid={(name, amount) =>
                      editBeneficiary(plan, person.id, name, amount) !== null
                    }
                    onCancel={() => {
                      setEditing(null);
                    }}
                    onSave={(name, amount) => {
                      const next = editBeneficiary(plan, person.id, name, amount);
                      if (next !== null) {
                        savePlan(
                          next,
                          `Beneficiário alterado: ${person.name} · ${String(person.share)}% → ${name.trim()} · ${String(amount)}%`,
                        );
                        setEditing(null);
                      }
                    }}
                  />
                ) : (
                  <div key={person.id} className="data-row items-center gap-3">
                    <span className="min-w-0 break-words">{person.name}</span>
                    <span className="ml-auto shrink-0 font-mono">{String(person.share)}%</span>
                    {planEditable && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Editar beneficiário ${person.name}`}
                        onClick={() => {
                          startEdit("heir", person.id);
                        }}
                      >
                        <Pencil />
                      </Button>
                    )}
                    {planEditable && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Remover beneficiário ${person.name}`}
                        onClick={() => {
                          savePlan(
                            {
                              ...open,
                              beneficiaries: plan.beneficiaries.filter(
                                (item) => item.id !== person.id,
                              ),
                            },
                            change(
                              `Beneficiário removido: ${person.name} · ${String(person.share)}%`,
                            ),
                          );
                        }}
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                ),
              )}
              {planEditable && (
                <form
                  className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_110px_auto]"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!heirReady) {
                      return;
                    }
                    savePlan(
                      {
                        ...open,
                        beneficiaries: [
                          ...plan.beneficiaries,
                          { id: nextId(plan.beneficiaries), name: heirName.trim(), share },
                        ],
                      },
                      change(`Beneficiário nomeado: ${heirName.trim()} · ${String(share)}%`),
                    );
                    setHeirName("");
                    setHeirShare("");
                  }}
                >
                  <label className="text-xs text-muted-foreground">
                    Nome do beneficiário
                    <input
                      className="field mt-2"
                      value={heirName}
                      maxLength={80}
                      onChange={(event) => {
                        setHeirName(event.target.value);
                      }}
                    />
                  </label>
                  <label className="text-xs text-muted-foreground">
                    Percentual (%)
                    <input
                      className="field mt-2 font-mono"
                      type="number"
                      min="1"
                      max="100"
                      value={heirShare}
                      onChange={(event) => {
                        setHeirShare(event.target.value);
                      }}
                    />
                  </label>
                  <Button type="submit" variant="outline" disabled={!heirReady}>
                    <Plus />
                    Nomear
                  </Button>
                </form>
              )}
              {duplicate && (
                <p role="alert" className="mt-3 text-xs leading-5 text-destructive">
                  Beneficiário duplicado: {heirName.trim()} já foi indicado nesta instrução. Altere
                  o percentual existente em vez de indicar a mesma pessoa duas vezes.
                </p>
              )}
              {overflow && (
                <p role="alert" className="mt-3 text-xs leading-5 text-destructive">
                  A soma ficaria em {String(total + share)}%. O total precisa fechar em 100%: use o
                  lápis para diminuir a parte de alguém antes de incluir outra pessoa.
                </p>
              )}
              {!locked && hasDuplicateBeneficiaries(plan) && (
                <p role="alert" className="mt-3 text-xs leading-5 text-destructive">
                  Há beneficiário repetido nesta instrução. Remova a duplicidade para registrar.
                </p>
              )}
              {!locked && total < 100 && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Faltam {String(100 - total)}% para completar a distribuição.
                </p>
              )}
            </section>
          </div>
          {planEditable && (
            <section className="panel mt-5 flex flex-wrap items-center gap-3 p-5 pr-20 md:pr-64">
              <Coins size={18} className="text-gold" />
              <p className="min-w-0 flex-1 text-xs leading-5 text-muted-foreground">
                {locked
                  ? "Disposição registrada. Você pode alterar, incluir ou remover linhas: ela é reaberta e você registra de novo ao terminar."
                  : "Registre a disposição quando houver ao menos um ativo e 100% distribuído."}
              </p>
              <Button
                variant="success"
                className="h-auto min-h-9 whitespace-normal py-2"
                disabled={!canRegister(plan)}
                onClick={() => {
                  const next = registerPlan(plan);
                  savePlan(
                    next,
                    `Disposição em vida v${String(next.version)} registrada · ${String(next.assets.length)} ativo(s) · ${next.beneficiaries.map((person) => `${person.name} ${String(person.share)}%`).join(", ")}`,
                  );
                }}
              >
                <ShieldCheck />
                Registrar disposição em vida
              </Button>
              <Button
                variant="destructive"
                className="h-auto min-h-9 whitespace-normal py-2"
                disabled={!locked}
                onClick={() => {
                  savePlan(
                    revokePlan(plan),
                    `Disposição em vida v${String(plan.version)} revogada pelo titular para alteração`,
                  );
                }}
              >
                <FilePenLine />
                Revogar / Alterar Disposição em Vida
              </Button>
            </section>
          )}
          {distribution !== null && distribution.own && (
            <section className="panel mt-5 p-5">
              <h2 className="flex items-center gap-2 text-sm font-medium">
                <History size={17} className="shrink-0 text-primary" />
                Histórico de versões e revogações
              </h2>
              {distribution.family !== null && (
                <p className="mt-2 break-words text-xs font-medium text-primary">
                  {distribution.family.title}
                </p>
              )}
              <VersionTimeline history={distribution.history} />
            </section>
          )}
          <p className="mt-4 text-xs leading-5 text-muted-foreground">
            Simulação sem validade de testamento ou escritura. Cada alteração é registrada na Trilha
            de Auditoria SHA-256 e vale apenas nesta sessão.
          </p>
        </>
      ) : (
        <RestrictedNotice
          title="Área exclusiva do Titular em Vida"
          text="Somente o titular cadastra ativos, nomeia beneficiários e revoga a própria disposição. Entre como Antônio — Investidor (Família Alpha) ou Yukio — Investidor (Família Beta) para ver um exemplo, ou use a sua conta Google para montar o seu."
        />
      )}
    </main>
  );
}
