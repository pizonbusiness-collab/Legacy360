import { useState } from "react";
import type { ReactElement } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Download,
  FileCheck2,
  Fingerprint,
  Gavel,
  LockKeyhole,
  Scale,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { can, canViewCase, maskDocument } from "@/lib/access";
import { RECEIPT_BUTTON } from "@/lib/receipt";
import {
  LAB_BANNER,
  calculatePortability,
  calculateRedemption,
  getOpinion,
  money,
  sha256,
} from "@/lib/pizon";
import { usePizon } from "./store";
import { EmptyDossier, PageHeading } from "./shell";
import { RestrictedNotice } from "./identity";
import { GovButton } from "./govbr";
import { DistributionBlock, EventCard, MilestoneCard } from "./succession";
import {
  TRUSTED_REQUIRED,
  TRUSTED_TOTAL,
  canTransition,
  dossierState,
  REVIEW_RULE,
  executionGate,
  factsFor,
  gateStatus,
  proofComplete,
} from "@/lib/lifecycle";
import type { Destination } from "@/lib/lifecycle";
import { apostilleFor } from "@/lib/express";
import {
  NOTARIAL_FEE,
  RECEIPT_TITLE,
  WAIVER_BADGE,
  dossierScope,
  receiptLines,
  successRateLabel,
} from "@/lib/billing";

export function ValidationPage(): ReactElement {
  const state = usePizon();
  const [step, setStep] = useState(0);
  const [witnessNames, setWitnessNames] = useState(["Ana Costa", "Pedro Santos", "Carla Nunes"]);
  const [witnessDocs, setWitnessDocs] = useState(["SIM-TEST-001", "SIM-TEST-002", "SIM-TEST-003"]);
  const [tutor, setTutor] = useState("Mariana Mendes");
  const [tutorConfirmed, setTutorConfirmed] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [feedback, setFeedback] = useState("");
  const opinion = getOpinion(state.selected, state.rule, state);
  const allowed = canViewCase(state.profile, state.selected);
  const restricted = !allowed;
  const apostille = apostilleFor(state.expressRecords, state.selected.id);
  const mediator = can(state.profile, "mediateConflicts");
  const validator = can(state.profile, "validateWitnesses");
  const analyst = can(state.profile, "humanReview");
  const financial = calculateRedemption(state.selected, state.rule);
  const portability = calculatePortability(state.selected, state.rule);
  const facts = factsFor(
    state.selected,
    state.rule,
    state,
    tutorConfirmed && tutor.trim().length > 0,
  );
  const proofReady = proofComplete(facts);
  const gate = executionGate(state.rule, facts);
  const gateLabel = gateStatus(gate);
  const gateOpen = gate.every((item) => item.met);
  // The lifecycle decides: a destination is only open once the opinion is issued.
  const eligible =
    dossierState({ ...facts, outcome: null }) === "PARECER_EMITIDO" &&
    canTransition("PARECER_EMITIDO", "ASSUMIDO", facts);

  const proofStep = proofReady
    ? `Encerre a janela de ${String(state.rule.contestDays)} dias na etapa 02.`
    : "Conclua o atestado de óbito, a identidade, a biometria e a confirmação de 2 das 3 pessoas de confiança na etapa 01.";
  const readyStep = facts.reviewPending
    ? `Registre a Revisão Humana do Analista, exigida pela regra da ${state.rule.country}, na etapa 03.`
    : "Confirme o tutor legal para assumir a posição da beneficiária menor.";
  const laterStep = proofReady && state.windowClosed ? readyStep : proofStep;
  const pendingStep = state.notified
    ? laterStep
    : "Comunique o evento sucessório pelos 4 canais oficiais, no card acima.";

  function closeWindow(): void {
    state.setWindowClosed(true);
    void state.log(
      `Prazo de contestação de ${String(state.rule.contestDays)} dias encerrado (simulação)`,
    );
  }

  function contest(): void {
    state.setConflict(true);
    state.setCertificate(null);
    void state.log("Nova impugnação sucessória registrada · bloqueio preventivo");
  }

  async function certify(choice: Destination): Promise<void> {
    if (
      !eligible ||
      generating ||
      state.certificate !== null ||
      (choice === "REDEEM IN CASH" && !opinion.cashAllowed)
    ) {
      return;
    }
    setGenerating(true);
    setFeedback("");
    try {
      const id = `PZN-${crypto.randomUUID()}`;
      const paper = state.receipt(dossierScope(state.selected.id));
      const text = [
        "PizoN T-Scan — CERTIFICADO NOTARIAL DIGITAL SIMULADO",
        "AMBIENTE DE SIMULAÇÃO HACKLAB GLINA 2026 — SEM VALIDADE LEGAL",
        `Código: ${id}`,
        `Data: ${new Date().toISOString()}`,
        `Beneficiário: ${state.selected.name}`,
        `Documento fictício: ${state.selected.document}`,
        `Ancestral: ${state.selected.ancestor}`,
        `Jurisdição: ${state.rule.country} (regra hipotética de laboratório)`,
        `Modalidade: ${choice}`,
        `Ativo: ${state.selected.asset}`,
        `Valor de origem: ${money(state.selected.value, state.selected.currency)}`,
        `Tutor: ${opinion.minor ? tutor : "Não aplicável"}`,
        `Pessoas de confiança confirmadas: ${witnessNames.filter((_, index) => state.witnesses[index] === true).join(", ")}`,
        `Taxa fictícia na portabilidade: ${String(state.rule.portabilityFee)}%`,
        `Penalidade fictícia no resgate: ${String(state.rule.tax)}%`,
        `Taxa de Sucesso Sucessória: ${successRateLabel}, apenas em transferência ou resgate efetivo`,
        `Valor líquido simulado (dinheiro): ${money(financial.net)}`,
        "Nenhuma operação ou transferência real foi realizada.",
        "",
        ...receiptLines(paper, NOTARIAL_FEE),
      ].join("\n");
      const hash = await sha256(text);
      const event = await state.log(`Certificado ${id} · ${choice} · SHA-256 ${hash}`);
      state.setCertificate({
        id,
        text,
        hash,
        choice,
        receipt:
          paper === null
            ? null
            : {
                service: "dossier",
                title: "Varredura e Emissão Notarial · Dossiê Jurídico",
                id: event.payload.id,
                seal: id,
                hash,
                issuedAt: event.payload.timestamp,
                requester: state.profile.name,
                requesterDocument: maskDocument(state.profile.document),
                auditHash: event.hash,
                price: NOTARIAL_FEE,
                settled: paper.kind,
                proof: paper.proof,
              },
      });
    } catch {
      setFeedback("Não foi possível gerar o certificado. Tente novamente.");
    } finally {
      setGenerating(false);
    }
  }

  function download(): void {
    if (state.certificate === null) {
      return;
    }
    const url = URL.createObjectURL(
      new Blob(
        [
          `${state.certificate.text}\n\nSHA-256 do conteúdo acima (sem esta linha): ${state.certificate.hash}`,
        ],
        { type: "text/plain;charset=utf-8" },
      ),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${state.certificate.id}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="page-content dock-clearance" data-lina-tip="validation">
      <PageHeading
        eyebrow="PROTOCOLO NOTARIAL / FLUXO SUCESSÓRIO"
        title="Validação & Reivindicação"
        description="Da prova de identidade ao certificado digital, com cada etapa registrada."
        action={
          state.dossier && allowed ? (
            <span className="flex flex-wrap gap-2">
              <span className="technical-pill">
                <FileCheck2 size={12} />
                DOSSIÊ · {state.selected.initials}
              </span>
              {state.feeWaived && (
                <span className="technical-pill verified whitespace-normal">
                  <BadgeCheck size={12} className="shrink-0" />
                  {WAIVER_BADGE}
                </span>
              )}
            </span>
          ) : undefined
        }
      />
      <DistributionBlock />
      {restricted ? (
        <RestrictedNotice
          title="Dossiê restrito a outro perfil"
          text="Por proteção de dados (LGPD), este perfil só acompanha a reivindicação da própria linhagem documental."
        />
      ) : state.dossier ? (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-y border-border py-4">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded bg-accent text-xs text-primary">
                {state.selected.initials}
              </span>
              <div>
                <p className="text-sm font-medium">{state.selected.name}</p>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {state.selected.document} · {String(state.selected.age)} anos
                </p>
              </div>
            </div>
            <label className="flex items-center gap-3 text-xs text-muted-foreground">
              Jurisdição do ativo
              <select
                className="field w-60 max-w-full py-2"
                aria-label="Jurisdição do dossiê"
                value={state.rule.id}
                onChange={(event) => {
                  state.setCountry(event.target.value);
                }}
              >
                {state.rules.map((rule) => (
                  <option key={rule.id} value={rule.id}>
                    {rule.flag} {rule.country}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mb-7 grid gap-5 xl:grid-cols-2">
            <EventCard />
            <MilestoneCard
              facts={facts}
              mediator={mediator}
              onContest={contest}
              onClose={closeWindow}
            />
          </div>
          <div className="mb-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              "Identidade & testemunhas",
              "Contestação & conflitos",
              "Parecer de jurisdição",
              "Destino & certificado",
            ].map((label, index) => (
              <Button
                key={label}
                variant="ghost"
                className={`step-item h-auto justify-start whitespace-normal px-0 ${step === index ? "current" : ""}`}
                onClick={() => {
                  setStep(index);
                }}
              >
                <span className="step-number">{String(index + 1).padStart(2, "0")}</span>
                <span className="text-left text-xs">{label}</span>
              </Button>
            ))}
          </div>
          <section className="panel p-5 md:p-7">
            {step === 0 && (
              <>
                <h2 className="flex items-center gap-2 text-base font-medium">
                  <Fingerprint size={19} className="text-primary" />
                  Prova de identidade
                </h2>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <GovButton />
                  <span className="text-xs text-muted-foreground">
                    {state.govVerified
                      ? "Identidade gov.br Ouro verificada (simulação)."
                      : "Entre com gov.br para preencher sua identidade em 1 clique."}
                  </span>
                </div>
                {apostille !== null && (
                  <p className="technical-pill verified mt-3 whitespace-normal">
                    APOSTILA DE HAIA EXPRESS VINCULADA · {apostille.seal}
                  </p>
                )}
                <div className="my-5 grid gap-3 md:grid-cols-3">
                  {[
                    {
                      label: "Atestado de óbito validado (simulação)",
                      value: state.deathCertified,
                      setter: state.setDeathCertified,
                    },
                    {
                      label: "Documento oficial validado (simulação)",
                      value: state.identity,
                      setter: state.setIdentity,
                    },
                    {
                      label: "Selfie biométrica validada (simulação)",
                      value: state.biometric,
                      setter: state.setBiometric,
                    },
                  ].map((item) => (
                    <label
                      key={item.label}
                      className="flex items-center gap-3 rounded-md border border-border p-4 text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={item.value}
                        onChange={(event) => {
                          item.setter(event.target.checked);
                          void state.log(`${item.label}: ${String(event.target.checked)}`);
                        }}
                        className="size-4 accent-primary"
                      />
                      <ShieldCheck size={17} className="text-primary" />
                      {item.label}
                    </label>
                  ))}
                </div>
                <h3 className="mb-4 mt-7 text-sm font-medium">
                  Pessoas de confiança · {String(TRUSTED_REQUIRED)} de {String(TRUSTED_TOTAL)}{" "}
                  precisam confirmar
                </h3>
                {!validator && (
                  <p className="mb-4 border-l-2 border-gold bg-gold/5 p-3 text-xs leading-5 text-gold">
                    Você indica as pessoas; a confirmação é feita pelo Tabelião / Auditor Oficial.
                    Use “Trocar Perfil / Criar Conta” no topo para entrar como Tabelião em 1 clique.
                  </p>
                )}
                <div className="space-y-3">
                  {witnessNames.map((_, index) => (
                    <div
                      key={index}
                      className="grid items-end gap-3 border-b border-border pb-4 md:grid-cols-[1fr_1fr_auto]"
                    >
                      <label className="text-xs text-muted-foreground">
                        Nome da testemunha {index + 1}
                        <input
                          className="field mt-2"
                          value={witnessNames[index] ?? ""}
                          onChange={(event) => {
                            setWitnessNames(
                              witnessNames.map((name, position) =>
                                position === index ? event.target.value : name,
                              ),
                            );
                            state.setWitnesses(
                              state.witnesses.map((value, position) =>
                                position === index ? false : value,
                              ),
                            );
                          }}
                        />
                      </label>
                      <label className="text-xs text-muted-foreground">
                        Documento fictício
                        <input
                          className="field mt-2 font-mono"
                          value={witnessDocs[index] ?? ""}
                          onChange={(event) => {
                            setWitnessDocs(
                              witnessDocs.map((doc, position) =>
                                position === index ? event.target.value : doc,
                              ),
                            );
                            state.setWitnesses(
                              state.witnesses.map((value, position) =>
                                position === index ? false : value,
                              ),
                            );
                          }}
                        />
                      </label>
                      <Button
                        variant={state.witnesses[index] === true ? "success" : "outline"}
                        disabled={
                          !validator ||
                          (witnessNames[index] ?? "").trim() === "" ||
                          (witnessDocs[index] ?? "").trim() === "" ||
                          witnessDocs.indexOf(witnessDocs[index] ?? "") !== index ||
                          witnessNames.indexOf(witnessNames[index] ?? "") !== index
                        }
                        onClick={() => {
                          state.setWitnesses(
                            state.witnesses.map((value, position) =>
                              position === index ? true : value,
                            ),
                          );
                          void state.log(
                            `Testemunha confirmada: ${witnessNames[index] ?? ""} · ${witnessDocs[index] ?? ""}`,
                          );
                        }}
                      >
                        <UserCheck />
                        {state.witnesses[index] === true ? "CONFIRMED" : "Confirmar testemunha"}
                      </Button>
                    </div>
                  ))}
                </div>
                {mediator && (
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-xs text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={state.living}
                        onChange={(event) => {
                          state.setLiving(event.target.checked);
                          void state.log(
                            `Titular vivo/ativo simulado: ${String(event.target.checked)}`,
                          );
                        }}
                      />
                      Simular titular vivo / ativo
                    </label>
                    <Button
                      variant="destructive"
                      disabled={!state.living || state.revoked}
                      onClick={() => {
                        state.setRevoked(true);
                        state.setCertificate(null);
                        void state.log("Revogação pelo titular vivo");
                      }}
                    >
                      Revogação pelo titular
                    </Button>
                  </div>
                )}
                {state.revoked && (
                  <p role="alert" className="mt-4 text-xs text-destructive">
                    Autorização revogada. Inicie uma nova varredura para reiniciar o caso.
                  </p>
                )}
                <Button
                  className="mt-7"
                  disabled={!proofReady}
                  onClick={() => {
                    setStep(1);
                  }}
                >
                  Avançar para contestação
                  <ArrowRight />
                </Button>
              </>
            )}
            {step === 1 && (
              <>
                <h2 className="flex items-center gap-2 text-base font-medium">
                  <Scale size={19} className="text-primary" />
                  Janela de contestação
                </h2>
                <div className="my-5 flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-background p-5">
                  <div>
                    <p className="font-mono text-xl text-gold">
                      {state.windowClosed ? "00" : "15"} <span className="text-xs">DIAS</span>
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {state.windowClosed
                        ? "Prazo encerrado na simulação"
                        : "Janela legal em curso · relógio simulado"}
                    </p>
                  </div>
                  <Button variant="outline" disabled={state.windowClosed} onClick={closeWindow}>
                    Simular encerramento do prazo
                  </Button>
                </div>
                {state.conflict && (
                  <div
                    data-lina-tip="alert"
                    className="mb-5 border-l-2 border-destructive bg-destructive/5 p-4"
                  >
                    <span className="technical-pill danger">LIBERAÇÃO AUTOMÁTICA BLOQUEADA</span>
                    <p className="mt-3 text-sm">
                      {state.selected.id === "lucas"
                        ? "Rafael Almeida — Contestação de Grau Sucessório"
                        : "Contestante fictício — Impugnação sucessória"}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      A liberação depende de termo de partilha ou decisão arbitral.
                    </p>
                    {!mediator && (
                      <p className="mt-2 text-xs text-gold">
                        A mediação é conduzida pelo Tabelião / Auditor Oficial.
                      </p>
                    )}
                    <Button
                      variant="outline"
                      className="mt-4"
                      disabled={!mediator}
                      onClick={() => {
                        state.setConflict(false);
                        void state.log(
                          "Conflito resolvido por termo de partilha / decisão arbitral simulada",
                        );
                      }}
                    >
                      <Gavel />
                      Simular mediação concluída
                    </Button>
                  </div>
                )}
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    disabled={state.conflict || !mediator}
                    onClick={contest}
                  >
                    + Simular nova contestação / impugnação
                  </Button>
                  <Button
                    onClick={() => {
                      setStep(2);
                    }}
                  >
                    Ver parecer jurídico
                    <ArrowRight />
                  </Button>
                </div>
              </>
            )}
            {step === 2 && (
              <>
                <h2 className="flex items-center gap-2 text-base font-medium">
                  <Gavel size={19} className="text-primary" />
                  Parecer da máquina de jurisdição
                </h2>
                <p className="mt-3 font-mono text-xs text-muted-foreground">
                  {state.rule.country.toUpperCase()} · {String(state.selected.age)} ANOS · REGRA{" "}
                  {state.rule.id.toUpperCase()}
                </p>
                <p className="mt-2 text-xs leading-6 text-gold">{LAB_BANNER}</p>
                <div
                  className={`my-6 border-l-2 p-5 ${opinion.blocked ? "border-destructive bg-destructive/5" : "border-success bg-success/5"}`}
                >
                  <h3
                    className={`text-base font-medium ${opinion.blocked ? "text-destructive" : "text-success"}`}
                  >
                    {opinion.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">
                    {opinion.explanation}
                  </p>
                </div>
                <dl className="grid gap-4 text-xs md:grid-cols-3">
                  <div>
                    <dt className="text-muted-foreground">Maioridade local</dt>
                    <dd className="mt-2">{String(state.rule.minimumAge)} anos</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Penalidade no resgate</dt>
                    <dd className="mt-2">{String(state.rule.tax)}%</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Apostila de Haia</dt>
                    <dd className="mt-2">{state.rule.apostille ? "Exigida" : "Não exigida"}</dd>
                  </div>
                </dl>
                <p className="mt-5 border-t border-border pt-4 text-xs leading-6 text-muted-foreground">
                  {state.rule.note}
                </p>
                {state.rule.prepayment && (
                  <div className="mt-5">
                    <p className="mb-3 text-xs">
                      Encargo fictício a quitar: {money(financial.tax)} · equivalente estimado em
                      BRL.
                    </p>
                    <Button
                      variant="outline"
                      disabled={state.taxPaid}
                      onClick={() => {
                        state.setTaxPaid(true);
                        void state.log(
                          `Encargo fictício de ${String(state.rule.tax)}% quitado na simulação`,
                        );
                      }}
                    >
                      {state.taxPaid
                        ? "Quitação simulada confirmada"
                        : "Simular quitação do encargo local"}
                    </Button>
                  </div>
                )}
                <div className="mt-6 border border-border p-4" data-testid="execution-gate">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-sm font-medium">
                      Execução pela regra da {state.rule.country}
                    </h3>
                    <span
                      className={`technical-pill whitespace-normal ${gateOpen ? "verified" : ""}`}
                      role="status"
                    >
                      {gateLabel}
                    </span>
                  </div>
                  <ul className="mt-4 space-y-2 text-xs leading-6">
                    {gate.map((item) => (
                      <li key={item.id} className="flex items-start gap-2">
                        {item.met ? (
                          <Check size={15} className="mt-1 shrink-0 text-success" />
                        ) : (
                          <LockKeyhole size={15} className="mt-1 shrink-0 text-destructive" />
                        )}
                        <span className={item.met ? "text-muted-foreground" : "text-destructive"}>
                          {item.label} · {item.met ? "cumprido" : "impede a execução"}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {state.rule.humanReview && (
                    <div className="mt-4">
                      <Button
                        variant="outline"
                        className="h-auto whitespace-normal"
                        disabled={!analyst || state.reviewed}
                        onClick={() => {
                          state.setReviewed(true);
                          void state.log(
                            `Revisão Humana do Analista registrada · ${state.rule.country}`,
                            REVIEW_RULE,
                          );
                        }}
                      >
                        <UserCheck />
                        {state.reviewed
                          ? "Revisão Humana do Analista registrada"
                          : "Registrar Revisão Humana do Analista"}
                      </Button>
                      {!analyst && !state.reviewed && (
                        <p className="mt-2 text-xs leading-6 text-muted-foreground">
                          Somente o perfil Tabelião / Auditor Oficial registra a revisão humana.
                        </p>
                      )}
                    </div>
                  )}
                </div>
                <Button
                  className="mt-7"
                  onClick={() => {
                    setStep(3);
                  }}
                >
                  Escolher destino do ativo
                  <ArrowRight />
                </Button>
              </>
            )}
            {step === 3 && (
              <>
                <h2 className="flex items-center gap-2 text-base font-medium">
                  <FileCheck2 size={19} className="text-primary" />
                  Destino do ativo & certificado
                </h2>
                {!eligible && (
                  <p
                    role="alert"
                    className="my-5 border-l-2 border-gold bg-gold/5 p-4 text-xs leading-6 text-gold"
                  >
                    {opinion.blocked ? opinion.explanation : pendingStep}
                  </p>
                )}
                {opinion.minor && (
                  <div className="my-5">
                    <label className="text-xs text-muted-foreground">
                      Tutor legal
                      <input
                        className="field mt-2 max-w-md"
                        value={tutor}
                        onChange={(event) => {
                          setTutor(event.target.value);
                          setTutorConfirmed(false);
                        }}
                      />
                    </label>
                    <label className="mt-3 flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={tutorConfirmed}
                        onChange={(event) => {
                          setTutorConfirmed(event.target.checked);
                          void state.log(
                            `Custódia de tutor legal ${tutor}: ${String(event.target.checked)}`,
                          );
                        }}
                      />
                      Confirmar tutela legal simulada até os {String(state.rule.minimumAge)} anos
                    </label>
                  </div>
                )}
                <div className="grid gap-5 lg:grid-cols-2">
                  <div className="border-r-0 border-border lg:border-r lg:pr-5">
                    <BadgeCheck size={25} className="text-primary" />
                    <h3 className="my-3 font-mono text-sm">ASSUME POSITION</h3>
                    <p className="min-h-14 text-xs leading-6 text-muted-foreground">
                      Assumir a titularidade do ativo sem venda.
                      {opinion.minor
                        ? " Posição mantida exclusivamente sob custódia do tutor legal."
                        : " Transferência simulada para a carteira do herdeiro."}
                    </p>
                    <div className="data-row mt-4">
                      <span className="text-muted-foreground">Posição de origem</span>
                      <span>{money(state.selected.value, state.selected.currency)}</span>
                    </div>
                    <div className="data-row">
                      <span className="text-muted-foreground">Taxa de portabilidade</span>
                      <span>
                        {String(state.rule.portabilityFee)}% · {money(portability.tax)}
                      </span>
                    </div>
                    <Button
                      variant="success"
                      className="mt-5 w-full"
                      disabled={!eligible || generating || state.certificate !== null}
                      onClick={() => {
                        void certify("ASSUME POSITION");
                      }}
                    >
                      <BadgeCheck />
                      Confirmar titularidade
                    </Button>
                  </div>
                  <div>
                    <LockKeyhole
                      size={25}
                      className={opinion.cashAllowed ? "text-gold" : "text-destructive"}
                    />
                    <h3 className="my-3 font-mono text-sm">REDEEM IN CASH</h3>
                    <p className="min-h-14 text-xs leading-6 text-muted-foreground">
                      {opinion.cashAllowed
                        ? "Resgate com conversão em reais e deduções transparentes. Câmbio e valores apenas demonstrativos."
                        : "Resgate em dinheiro bloqueado pela regra de menoridade ou pela jurisdição."}
                    </p>
                    <div className="data-row mt-4">
                      <span className="text-muted-foreground">
                        Bruto convertido · câmbio {String(state.selected.exchange)}
                      </span>
                      <span>{money(financial.gross)}</span>
                    </div>
                    <div className="data-row">
                      <span className="text-muted-foreground">
                        Penalidade no resgate · {String(state.rule.tax)}%{" "}
                        {state.taxPaid ? "(já quitada)" : ""}
                      </span>
                      <span>− {money(financial.tax)}</span>
                    </div>
                    <div className="data-row">
                      <span className="text-muted-foreground">
                        Taxa de Sucesso Sucessória · {successRateLabel}
                      </span>
                      <span>− {money(financial.fee)}</span>
                    </div>
                    <div className="data-row text-success">
                      <span>Líquido após todos os custos</span>
                      <span className="font-mono">{money(financial.net)}</span>
                    </div>
                    <Button
                      variant="outline"
                      className="mt-5 w-full"
                      disabled={
                        !eligible ||
                        !canTransition("PARECER_EMITIDO", "RESGATADO", facts) ||
                        generating ||
                        state.certificate !== null
                      }
                      onClick={() => {
                        void certify("REDEEM IN CASH");
                      }}
                    >
                      <ArrowRight />
                      Confirmar resgate em dinheiro
                    </Button>
                  </div>
                </div>
                {feedback !== "" && (
                  <p role="alert" className="mt-4 text-xs text-destructive">
                    {feedback}
                  </p>
                )}
                {generating && (
                  <p className="mt-4 text-xs text-primary">
                    Calculando SHA-256 e registrando certificado…
                  </p>
                )}
                {state.certificate !== null && (
                  <div className="mt-7 border-t border-success/30 pt-6">
                    <h3 className="flex items-center gap-2 text-success">
                      <Check size={18} />
                      Certificado notarial digital simulado gerado
                    </h3>
                    <p className="mt-3 break-all font-mono text-xs text-muted-foreground">
                      {state.certificate.id}
                    </p>
                    <p className="mt-3 break-all font-mono text-xs text-success">
                      SHA-256: {state.certificate.hash}
                    </p>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <Button variant="success" onClick={download}>
                        <Download />
                        Baixar certificado (.txt)
                      </Button>
                      <Button variant="outline" asChild>
                        <Link to="/auditoria">
                          <Fingerprint />
                          Ver trilha de auditoria
                        </Link>
                      </Button>
                    </div>
                    <ul
                      aria-label="Recibo simulado"
                      className="mt-5 space-y-1 rounded-md border border-border bg-background p-4 font-mono text-xs leading-5 text-muted-foreground"
                    >
                      {state.certificate.text
                        .slice(state.certificate.text.indexOf(RECEIPT_TITLE))
                        .split("\n")
                        .map((line) => (
                          <li key={line} className="break-words">
                            {line}
                          </li>
                        ))}
                    </ul>
                    {state.certificate.receipt !== null && (
                      <Button
                        variant="success"
                        data-lina-tip="express"
                        className="mt-4 min-h-11 w-full font-semibold sm:w-auto"
                        onClick={() => {
                          const record = state.certificate?.receipt;
                          if (record !== null && record !== undefined) {
                            state.downloadReceipt(record);
                          }
                        }}
                      >
                        <Download />
                        {RECEIPT_BUTTON}
                      </Button>
                    )}
                    <p className="mt-4 text-xs text-muted-foreground">
                      Sem validade jurídica. Nenhuma transferência real foi efetuada.
                    </p>
                  </div>
                )}
              </>
            )}
          </section>
        </>
      ) : (
        <EmptyDossier />
      )}
    </main>
  );
}
