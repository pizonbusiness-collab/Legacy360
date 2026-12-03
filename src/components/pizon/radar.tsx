import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Crosshair,
  FileCheck2,
  Fingerprint,
  Globe2,
  Info,
  LockKeyhole,
  Radar,
  Search,
  ShieldCheck,
  ShieldX,
  UserRound,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { canViewCase } from "@/lib/access";
import { NOTARIAL_FEE, dossierScope } from "@/lib/billing";
import { familyCases, money } from "@/lib/pizon";
import { familyOfCase } from "@/lib/families";
import { detectKind, documentType, documentTypes, findKey, keyTag } from "@/lib/documents";
import type { DocumentKind } from "@/lib/documents";
import { usePizon } from "./store";
import { Metrics, PageHeading } from "./shell";
import { LineageDetails } from "./lineage-details";
import { RestrictedNotice } from "./identity";
import { Checkout } from "./checkout";

// The two featured fictitious families come first; complementary cases follow.
const demoCards = [
  ...familyCases.filter((person) => familyOfCase(person.id) !== undefined),
  ...familyCases.filter((person) => familyOfCase(person.id) === undefined),
];

function Lineage({
  generation,
  onSelect,
}: {
  generation: number | null;
  onSelect: (generation: number) => void;
}): ReactElement {
  const { selected, scanning, scanned } = usePizon();
  const nodes = [
    { name: selected.name, detail: "REQUERENTE", kind: "requester", icon: UserRound },
    { name: selected.parent, detail: "1ª GERAÇÃO · ASCENDENTE", kind: "parent", icon: Users },
    {
      name: selected.grandparent,
      detail: "2ª GERAÇÃO · ASCENDENTE",
      kind: "grandparent",
      icon: Users,
    },
    {
      name: selected.ancestor,
      detail: selected.death.toUpperCase(),
      kind: "greatgrandparent",
      icon: Crosshair,
    },
  ];
  return (
    <div className="radar-surface border-t border-border">
      <span className="radar-corner left-4 top-4 border-l border-t" />
      <span className="radar-corner right-4 top-4 border-r border-t" />
      <span className="radar-corner bottom-4 left-4 border-b border-l" />
      <span className="radar-corner bottom-4 right-4 border-b border-r" />
      {scanning && <div className="scan-line" />}
      <div className="flex items-center justify-between px-6 pt-5">
        <span className="font-mono text-[11px] text-primary">
          {scanning
            ? "SCANNING LINEAGE..."
            : scanned
              ? "LINEAGE MAPPED · 3 GENERATIONS"
              : "PRÉVIA DO CASO · 3 GERAÇÕES"}
        </span>
        <Crosshair size={14} className="text-primary" />
      </div>
      <div className="lineage">
        <svg
          className="lineage-lines"
          viewBox="0 0 600 330"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M300 65 V280 M90 45 H205 M90 125 H205 M90 204 H205 M90 282 H205"
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        </svg>
        <span className="generation-label g0">REQUERENTE</span>
        <span className="generation-label g1">GERAÇÃO 01</span>
        <span className="generation-label g2">GERAÇÃO 02</span>
        <span className="generation-label g3">GERAÇÃO 03</span>
        {nodes.map((node, index) => (
          <Button
            key={node.kind}
            variant="ghost"
            className={`ancestor ${node.kind} justify-start text-left ${generation === index ? "ring-1 ring-primary" : ""}`}
            aria-label={`Ver informações de ${node.name}`}
            aria-pressed={generation === index}
            aria-controls="lineage-person-details"
            onClick={() => {
              onSelect(index);
            }}
          >
            <span className="ancestor-icon">
              <node.icon size={15} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium">{node.name}</p>
              <p className="mt-1 font-mono text-[7px] text-muted-foreground">{node.detail}</p>
            </div>
            {node.kind === "requester" && (
              <Check size={11} className="ml-auto shrink-0 text-primary" />
            )}
          </Button>
        ))}
      </div>
      <div className="flex items-center justify-center gap-5 pb-5 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-primary" /> Vínculo rastreado
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-destructive" /> Ativo localizado
        </span>
      </div>
    </div>
  );
}

interface PersonSelection {
  caseId: string;
  generation: number;
}

const DETAILS_OPEN_MS = 5000;

export function RadarPage(): ReactElement {
  const state = usePizon();
  const [document, setDocument] = useState("");
  const [kind, setKind] = useState<DocumentKind>("cpf");
  const activeType = documentType(kind);
  const dossierReady =
    state.scanned &&
    !state.scanning &&
    state.settlement(dossierScope(state.selected.id)) !== "pending";
  const [personSelection, setPersonSelection] = useState<PersonSelection | null>(null);
  const generation =
    personSelection !== null && personSelection.caseId === state.selected.id
      ? personSelection.generation
      : null;
  useEffect(() => {
    const timer =
      personSelection === null
        ? null
        : window.setTimeout(() => {
            setPersonSelection(null);
          }, DETAILS_OPEN_MS);
    return (): void => {
      if (timer !== null) {
        window.clearTimeout(timer);
      }
    };
  }, [personSelection]);
  return (
    <main className="page-content dock-clearance" data-lina-tip="scan">
      <PageHeading
        eyebrow="INTELIGÊNCIA SUCESSÓRIA & RASTREAMENTO PATRIMONIAL"
        title="Radar 3 Gerações"
        description="Um documento. Três gerações. Uma nova conexão com o seu patrimônio."
        action={
          <span className="technical-pill mt-2">
            <ShieldCheck size={12} /> PROTOCOLO SEGURO · v1.0
          </span>
        }
      />
      <Metrics />
      <section className="mb-6">
        <div className="mb-3 flex items-center gap-2">
          <Search size={16} className="text-primary" />
          <h2 className="text-sm font-medium">Iniciar rastreamento patrimonial</h2>
          <span className="ml-auto hidden font-mono text-[11px] text-muted-foreground sm:inline">
            BUSCA POR DOCUMENTO OFICIAL
          </span>
        </div>
        <form
          className="flex flex-col gap-3 lg:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            const match = findKey(document);
            if (match !== null) {
              setKind(match.key.kind);
            }
            void state.scan(document);
          }}
        >
          <div className="doc-search flex-1">
            <div className="doc-kinds" role="radiogroup" aria-label="Tipo de documento oficial">
              {documentTypes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={kind === item.id}
                  title={`${item.hint} — ex.: ${item.example}`}
                  className="doc-kind"
                  onClick={() => {
                    setKind(item.id);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="relative min-w-0 flex-1">
              <Fingerprint size={18} className="absolute left-4 top-3.5 text-muted-foreground" />
              <input
                aria-label={`Número do documento · ${activeType.label}`}
                className="doc-input scanner-input h-12 font-mono"
                placeholder={`Ex.: ${activeType.example}`}
                value={document}
                onChange={(event) => {
                  setDocument(event.target.value);
                }}
              />
            </div>
          </div>
          <span className="grid" data-lina-tip="scan">
            <Button
              variant="scanner"
              type="submit"
              disabled={state.scanning || document.trim() === ""}
              className="h-12 px-6 text-xs"
            >
              <Radar size={17} />
              {state.scanning ? "SCANNING LINEAGE..." : "INITIATE T-SCAN"}
              <ArrowRight size={15} />
            </Button>
          </span>
        </form>
        {state.error !== "" && (
          <p
            role="alert"
            data-lina-tip={state.accessDenied ? "alert" : undefined}
            className={state.accessDenied ? "access-denied" : "mt-2 text-xs text-destructive"}
          >
            {state.accessDenied && <ShieldX size={18} className="shrink-0" />}
            {state.error}
          </p>
        )}
        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <LockKeyhole size={11} className="shrink-0" /> {activeType.label}: {activeType.hint}.
          Consulta simulada. Nenhum dado pessoal real é acessado.
        </div>
      </section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="eyebrow">CASOS DE DEMONSTRAÇÃO</h2>
        <span className="text-xs text-muted-foreground">
          Selecione para rastrear <ChevronRight size={10} className="inline" />
        </span>
      </div>
      <div className="mb-7 grid gap-3 md:grid-cols-3" data-lina-tip="cases">
        {demoCards.map((person, index) => (
          <Button
            key={person.id}
            variant="outline"
            disabled={state.scanning}
            className={`case-button ${state.selected.id === person.id ? "selected" : ""}`}
            onClick={() => {
              setDocument(person.document);
              setKind(detectKind(person.document));
              void state.openDemoCase(person);
            }}
          >
            <span className="w-full break-words text-xs font-medium text-primary">
              {familyOfCase(person.id)?.title ?? "Caso complementar (Jurisdição A)"}
            </span>
            <div className="flex w-full items-center gap-2">
              <span className="grid size-6 shrink-0 place-items-center rounded bg-secondary font-mono text-[11px] text-primary">
                0{index + 1}
              </span>
              <span className="text-xs font-medium">{person.name}</span>
              <ArrowUpRight size={13} className="ml-auto text-muted-foreground" />
            </div>
            <span className="font-mono text-xs text-muted-foreground">{person.document}</span>
            <span className="flex w-full items-center justify-between gap-1 text-[11px] text-muted-foreground">
              {person.description}
              <span className={person.id === "lucas" ? "text-destructive" : "text-gold"}>
                {person.id === "lucas" ? "DISPUTA" : person.id === "sofia" ? "MENOR" : "REVISÃO"}
              </span>
            </span>
          </Button>
        ))}
      </div>
      {canViewCase(state.profile, state.selected) ? (
        <div className="grid items-stretch gap-5 xl:grid-cols-[1.35fr_1fr]">
          <section className="panel overflow-hidden" data-lina-tip="lineage">
            <div className="flex items-center justify-between px-5 py-4">
              <h2 className="flex items-center gap-2 text-xs font-medium">
                <Users size={16} className="text-primary" />
                Árvore genealógica rastreada
              </h2>
              <span className="font-mono text-[11px] text-muted-foreground">T-SCAN / 03</span>
            </div>
            <p className="px-5 pb-4">
              <span className="technical-pill max-w-full break-all" data-testid="scan-key">
                <Fingerprint size={12} className="shrink-0" />
                {keyTag(state.scanKey)}
              </span>
            </p>
            <Lineage
              generation={generation}
              onSelect={(nextGeneration) => {
                setPersonSelection({ caseId: state.selected.id, generation: nextGeneration });
              }}
            />
          </section>
          <section className="panel asset-panel flex flex-col p-5" data-lina-tip="alert">
            {generation !== null && (
              <LineageDetails person={state.selected} generation={generation} />
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs font-medium">
                <Crosshair size={16} className="text-destructive" />
                Ativo sinalizado
              </span>
              <span className="technical-pill danger">
                <span className="size-1 rounded-full bg-destructive" />
                TARGET LOCKED · ASSET FLAGGED
              </span>
            </div>
            <div className="mb-3 mt-5 flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-md border border-border bg-background text-lg">
                {state.rule.flag}
              </span>
              <div>
                <p className="text-sm font-medium">{state.selected.institution.split(" · ")[0]}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {state.rule.country} · Jurisdição do ativo
                </p>
              </div>
              <Globe2 size={20} className="ml-auto text-muted-foreground" />
            </div>
            <div className="data-row">
              <span className="text-muted-foreground">Tipo de ativo</span>
              <span className="text-right">{state.selected.asset}</span>
            </div>
            <div className="data-row">
              <span className="text-muted-foreground">Vínculo sucessório</span>
              <span>Bisavô(ó) · 3ª geração</span>
            </div>
            <div className="data-row">
              <span className="text-muted-foreground">Titular de origem</span>
              <span>{state.selected.ancestor}</span>
            </div>
            <div className="mt-4 flex items-end justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground">Valor estimado simulado</p>
                <p className="mt-1 font-mono text-xl font-medium">
                  {money(state.selected.value, state.selected.currency)}
                </p>
              </div>
              <span className="eyebrow pb-1">NÃO DISPONÍVEL</span>
            </div>
            <div className="my-4 flex gap-2 rounded-md border border-border bg-background p-3 text-xs leading-5 text-muted-foreground">
              <LockKeyhole size={13} className="mt-1 shrink-0 text-gold" />
              <span>
                Ativo bloqueado por sigilo legal — pronto para reivindicação judicial/cartorial.
              </span>
            </div>
            {state.scanned && !state.scanning && (
              <div className="mb-4">
                <Checkout
                  scope={dossierScope(state.selected.id)}
                  subject="o dossiê jurídico e o certificado"
                  total={money(NOTARIAL_FEE)}
                />
              </div>
            )}
            <Button
              variant="success"
              disabled={!dossierReady}
              asChild={dossierReady}
              className="mt-auto h-11 w-full font-mono text-xs"
            >
              {dossierReady ? (
                <Link
                  to="/validacao"
                  onClick={() => {
                    state.setDossier(true);
                    void state.log("Dossiê legal gerado");
                  }}
                >
                  <FileCheck2 />
                  GENERATE LEGAL DOSSIER
                  <ArrowRight />
                </Link>
              ) : (
                <span className="flex items-center gap-2">
                  <FileCheck2 />
                  GENERATE LEGAL DOSSIER
                  <ArrowRight />
                </span>
              )}
            </Button>
          </section>
        </div>
      ) : (
        <RestrictedNotice
          title="Nenhuma linhagem liberada para este perfil"
          text="Por proteção de dados (LGPD), este perfil só visualiza a própria linhagem documental. Digite o seu próprio documento ou troque de perfil."
        />
      )}
      <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
        <Info size={12} className="text-primary" />O rastreamento identifica vínculos e sinaliza
        ativos. A liberação depende da validação legal.
      </div>
    </main>
  );
}
