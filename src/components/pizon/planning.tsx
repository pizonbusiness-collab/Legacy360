import { useState } from "react";
import type { ReactElement } from "react";
import { Coins, FilePenLine, Landmark, Plus, ShieldCheck, Trash2, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { can } from "@/lib/access";
import {
  allocatedShare,
  canAddBeneficiary,
  canRegister,
  nextId,
  registerPlan,
  revokePlan,
} from "@/lib/estate";
import type { PlanStatus } from "@/lib/estate";
import { money } from "@/lib/pizon";
import { usePizon } from "./store";
import { PageHeading } from "./shell";
import { RestrictedNotice } from "./identity";

const statusLabels: Record<PlanStatus, string> = {
  draft: "RASCUNHO · NÃO REGISTRADA",
  active: "DISPOSIÇÃO VIGENTE",
  revoked: "REVOGADA · EM ALTERAÇÃO",
};

export function PlanningPage(): ReactElement {
  const { profile, plan, savePlan } = usePizon();
  const [assetName, setAssetName] = useState("");
  const [assetValue, setAssetValue] = useState("");
  const [heirName, setHeirName] = useState("");
  const [heirShare, setHeirShare] = useState("");
  const locked = plan.status === "active";
  const total = allocatedShare(plan);
  const value = Number(assetValue);
  const share = Number(heirShare);
  const assetReady = !locked && assetName.trim().length >= 2 && Number.isFinite(value) && value > 0;
  const heirReady = heirName.trim().length >= 2 && canAddBeneficiary(plan, share);

  return (
    <main className="page-content dock-clearance">
      <PageHeading
        eyebrow="PLANEJAMENTO SUCESSÓRIO / DISPOSIÇÃO EM VIDA"
        title="Planejamento em Vida"
        description="O titular define, ainda em vida, quem recebe cada parte dos seus ativos fictícios."
        action={
          <span className={`technical-pill mt-2 ${locked ? "verified" : ""}`}>
            <ShieldCheck size={12} />
            {statusLabels[plan.status]}
            {plan.version > 0 ? ` · v${String(plan.version)}` : ""}
          </span>
        }
      />
      {can(profile, "planEstate") ? (
        <>
          <div className="grid gap-5 xl:grid-cols-2">
            <section className="panel p-5">
              <h2 className="flex items-center gap-2 text-sm font-medium">
                <Landmark size={17} className="text-primary" />
                Ativos e cotas fictícias
              </h2>
              {plan.assets.length === 0 && (
                <p className="mt-4 text-xs text-muted-foreground">Nenhum ativo cadastrado.</p>
              )}
              {plan.assets.map((asset) => (
                <div key={asset.id} className="data-row items-center gap-3">
                  <span className="min-w-0 break-words">{asset.name}</span>
                  <span className="ml-auto shrink-0 font-mono">{money(asset.value)}</span>
                  <Button
                    size="icon"
                    variant="ghost"
                    disabled={locked}
                    aria-label={`Remover ativo ${asset.name}`}
                    onClick={() => {
                      savePlan(
                        { ...plan, assets: plan.assets.filter((item) => item.id !== asset.id) },
                        `Ativo fictício removido: ${asset.name}`,
                      );
                    }}
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
              <form
                className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_140px_auto]"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!assetReady) {
                    return;
                  }
                  savePlan(
                    {
                      ...plan,
                      assets: [
                        ...plan.assets,
                        { id: nextId(plan.assets), name: assetName.trim(), value },
                      ],
                    },
                    `Ativo fictício cadastrado: ${assetName.trim()} · ${money(value)}`,
                  );
                  setAssetName("");
                  setAssetValue("");
                }}
              >
                <label className="text-[10px] text-muted-foreground">
                  Ativo ou cota
                  <input
                    className="field mt-2"
                    value={assetName}
                    maxLength={80}
                    disabled={locked}
                    onChange={(event) => {
                      setAssetName(event.target.value);
                    }}
                  />
                </label>
                <label className="text-[10px] text-muted-foreground">
                  Valor simulado (R$)
                  <input
                    className="field mt-2 font-mono"
                    type="number"
                    min="1"
                    value={assetValue}
                    disabled={locked}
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
            </section>
            <section className="panel p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-medium">
                  <UsersRound size={17} className="text-primary" />
                  Beneficiários nomeados
                </h2>
                <span
                  className={`font-mono text-[11px] ${total === 100 ? "text-success" : "text-gold"}`}
                >
                  {String(total)}% DE 100% DISTRIBUÍDO
                </span>
              </div>
              {plan.beneficiaries.length === 0 && (
                <p className="mt-4 text-xs text-muted-foreground">Nenhum beneficiário nomeado.</p>
              )}
              {plan.beneficiaries.map((person) => (
                <div key={person.id} className="data-row items-center gap-3">
                  <span className="min-w-0 break-words">{person.name}</span>
                  <span className="ml-auto shrink-0 font-mono">{String(person.share)}%</span>
                  <Button
                    size="icon"
                    variant="ghost"
                    disabled={locked}
                    aria-label={`Remover beneficiário ${person.name}`}
                    onClick={() => {
                      savePlan(
                        {
                          ...plan,
                          beneficiaries: plan.beneficiaries.filter((item) => item.id !== person.id),
                        },
                        `Beneficiário removido: ${person.name} · ${String(person.share)}%`,
                      );
                    }}
                  >
                    <Trash2 />
                  </Button>
                </div>
              ))}
              <form
                className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_110px_auto]"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!heirReady) {
                    return;
                  }
                  savePlan(
                    {
                      ...plan,
                      beneficiaries: [
                        ...plan.beneficiaries,
                        { id: nextId(plan.beneficiaries), name: heirName.trim(), share },
                      ],
                    },
                    `Beneficiário nomeado: ${heirName.trim()} · ${String(share)}%`,
                  );
                  setHeirName("");
                  setHeirShare("");
                }}
              >
                <label className="text-[10px] text-muted-foreground">
                  Nome do beneficiário
                  <input
                    className="field mt-2"
                    value={heirName}
                    maxLength={80}
                    disabled={locked}
                    onChange={(event) => {
                      setHeirName(event.target.value);
                    }}
                  />
                </label>
                <label className="text-[10px] text-muted-foreground">
                  Percentual (%)
                  <input
                    className="field mt-2 font-mono"
                    type="number"
                    min="1"
                    max="100"
                    value={heirShare}
                    disabled={locked}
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
              {!locked && total < 100 && (
                <p className="mt-3 text-[10px] text-muted-foreground">
                  Faltam {String(100 - total)}% para completar a distribuição.
                </p>
              )}
            </section>
          </div>
          <section className="panel mt-5 flex flex-wrap items-center gap-3 p-5">
            <Coins size={18} className="text-gold" />
            <p className="min-w-0 flex-1 text-xs leading-5 text-muted-foreground">
              {locked
                ? "Disposição vigente e travada. Para mudar ativos ou beneficiários, revogue-a primeiro."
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
          <p className="mt-4 text-[10px] leading-5 text-muted-foreground">
            Simulação sem validade de testamento ou escritura. Cada alteração é registrada na Trilha
            de Auditoria SHA-256 e vale apenas nesta sessão.
          </p>
        </>
      ) : (
        <RestrictedNotice
          title="Área exclusiva do Titular em Vida"
          text="Somente o titular cadastra ativos, nomeia beneficiários e revoga a própria disposição. Entre como Antônio / Titular em Vida para experimentar."
        />
      )}
    </main>
  );
}
