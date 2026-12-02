import { useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Download, FileCheck2, FileSignature, Globe2, PenLine, SearchCheck, Stamp } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  EXPRESS_RULE,
  apostilleCases,
  documentTemplates,
  expressServices,
  fillTemplate,
  findSeal,
  forceLabels,
  forceNotes,
  forces,
  sealPayload,
  visibleRecords,
  witnessTerm,
} from "@/lib/express";
import type { ExpressDraft, ExpressRecord, ServiceId } from "@/lib/express";
import { EXPRESS_SCOPE, SIMPLE_FEE, chargeLabel } from "@/lib/billing";
import { RECEIPT_BUTTON } from "@/lib/receipt";
import { familyCases, money, sha256, sha256Bytes } from "@/lib/pizon";
import { usePizon } from "./store";
import { PageHeading } from "./shell";
import { GovButton } from "./govbr";
import { Checkout } from "./checkout";
import { SavedDocumentList, useSavedDocuments } from "./saved-documents";

const icons: Record<ServiceId, LucideIcon> = {
  signature: FileSignature,
  copy: FileCheck2,
  firma: PenLine,
  apostille: Globe2,
};
const SAMPLE_NAME = "documento-ficticio-de-teste.pdf";
const SAMPLE_TEXT = "PizoN T-Scan · arquivo fictício de teste · certidão simulada sem dados reais";
const MAX_BYTES = 15 * 1024 * 1024;

function ServiceCard({ id, children }: { id: ServiceId; children: ReactNode }): ReactElement {
  const { feeWaived } = usePizon();
  const service = expressServices.find((item) => item.id === id);
  const Icon = icons[id];
  return (
    <section className="panel flex flex-col p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={`technical-pill ${service?.force === "govbr" ? "" : "verified"}`}>
          {service === undefined ? "" : forceLabels[service.force]}
        </span>
        {service !== undefined && (
          <span className={`font-mono text-xs ${feeWaived ? "text-success" : "text-gold"}`}>
            {chargeLabel(service.price, feeWaived)}
          </span>
        )}
      </div>
      <h2 className="mt-3 flex items-center gap-2 text-sm font-medium">
        <Icon size={17} className="shrink-0 text-primary" />
        {service?.title}
      </h2>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">{service?.summary}</p>
      <p className="mt-1 font-mono text-[11px] text-muted-foreground">{service?.basis}</p>
      <div className="mt-4 flex flex-1 flex-col justify-end gap-3">{children}</div>
    </section>
  );
}

export function ExpressPage(): ReactElement {
  const state = usePizon();
  const { profile } = state;
  const [templateId, setTemplateId] = useState(documentTemplates[0]?.id ?? "");
  const [first, setFirst] = useState("Ana Costa");
  const [second, setSecond] = useState("Pedro Santos");
  const cases = apostilleCases(profile, familyCases, state.rules);
  const [caseId, setCaseId] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [check, setCheck] = useState("");
  const saved = useSavedDocuments();
  const template = documentTemplates.find((item) => item.id === templateId);
  const target = cases.find((item) => item.id === caseId) ?? cases[0];
  const targetRule = state.rules.find((rule) => rule.id === target?.country);
  const records = visibleRecords(profile, state.expressRecords);
  const locked = state.settlement(EXPRESS_SCOPE) === "pending";
  const witnessesReady = first.trim().length >= 2 && second.trim().length >= 2;

  async function issue(draft: ExpressDraft): Promise<void> {
    setBusy(true);
    setNotice("");
    try {
      const record = await state.issueExpress(draft);
      setNotice(`Concluído: ${record.title}. Selo ${record.seal} registrado na auditoria.`);
    } catch {
      setNotice("Não foi possível concluir o serviço. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  async function issueText(
    service: ServiceId,
    title: string,
    text: string,
    link: { rule: string; caseId: string },
  ): Promise<void> {
    const stamped = `${text}\nEmitido para ${profile.name} em ${new Date().toISOString()}`;
    await issue({ service, title, hash: await sha256(stamped), ...link });
  }

  async function authenticate(name: string, source: Blob, keep: File | null): Promise<void> {
    const bytes = await source.arrayBuffer();
    if (bytes.byteLength > MAX_BYTES) {
      setNotice("Arquivo grande demais para a demonstração. Use um arquivo de até 15 MB.");
      return;
    }
    const hash = await sha256Bytes(bytes);
    await issue({
      service: "copy",
      title: `Cópia fiel · ${name}`,
      hash,
      rule: EXPRESS_RULE,
      caseId: "",
    });
    if (keep !== null) {
      saved.keep(keep, hash);
    }
  }

  async function verify(file: File): Promise<void> {
    const found = findSeal(records, await sha256Bytes(await file.arrayBuffer()));
    setCheck(
      found === null
        ? `${file.name}: não confere com nenhum selo emitido nesta sessão.`
        : `${file.name}: confere com o selo ${found.seal} (${found.id}).`,
    );
  }

  return (
    <main className="page-content dock-clearance" data-lina-tip="express">
      <PageHeading
        eyebrow="SERVIÇOS CARTORIAIS SIMPLES / SEM BUROCRACIA"
        title="Balcão Express"
        description="Quatro serviços rápidos em 1 clique. Tudo simulado, sem validade cartorial."
        action={<GovButton />}
      />
      <div className="mb-5 grid gap-3 md:grid-cols-2">
        {forces.map((force) => (
          <div key={force} className="panel p-4">
            <span className={`technical-pill ${force === "govbr" ? "" : "verified"}`}>
              {forceLabels[force]}
            </span>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">{forceNotes[force]}</p>
          </div>
        ))}
      </div>
      <div className="mb-5">
        <Checkout
          scope={EXPRESS_SCOPE}
          subject="os serviços do Balcão Express"
          total={`A partir de ${money(SIMPLE_FEE)} por serviço`}
        />
      </div>
      {notice !== "" && (
        <p role="status" className="mb-5 border-l-2 border-success bg-success/5 p-3 text-xs">
          {notice}
        </p>
      )}
      <div className="grid gap-5 xl:grid-cols-2">
        <ServiceCard id="signature">
          <label className="text-xs text-muted-foreground">
            Modelo pronto
            <select
              className="field mt-2"
              value={templateId}
              onChange={(event) => {
                setTemplateId(event.target.value);
              }}
            >
              {documentTemplates.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
          {template !== undefined && (
            <p
              className={`border-l-2 p-3 text-xs leading-5 ${template.enough === "govbr" ? "border-primary text-muted-foreground" : "border-gold bg-gold/5 text-gold"}`}
            >
              {template.note}
            </p>
          )}
          {state.govVerified ? (
            <Button
              disabled={busy || locked || template === undefined}
              onClick={() => {
                if (template !== undefined) {
                  void issueText(
                    "signature",
                    `Assinatura gov.br · ${template.title}`,
                    fillTemplate(template, profile.name, profile.document),
                    { rule: EXPRESS_RULE, caseId: "" },
                  );
                }
              }}
            >
              <FileSignature />
              Assinar agora
            </Button>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">
                Para assinar, entre primeiro com gov.br.
              </p>
              <GovButton />
            </>
          )}
        </ServiceCard>
        <ServiceCard id="copy">
          <label className="text-xs text-muted-foreground">
            Enviar PDF ou imagem
            <input
              type="file"
              accept="application/pdf,image/*"
              disabled={busy || locked}
              className="field mt-2 text-xs"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file !== undefined) {
                  void authenticate(file.name, file, file);
                }
              }}
            />
          </label>
          <Button
            variant="outline"
            disabled={busy || locked}
            className="h-auto min-h-9 whitespace-normal py-2"
            onClick={() => {
              void authenticate(SAMPLE_NAME, new Blob([SAMPLE_TEXT]), null);
            }}
          >
            <Stamp />
            Usar arquivo fictício de teste
          </Button>
          <SavedDocumentList
            saved={saved}
            disabled={busy || locked}
            onFile={(file) => {
              void authenticate(file.name, file, file);
            }}
          />
        </ServiceCard>
        <ServiceCard id="firma">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-muted-foreground">
              Pessoa de confiança 1
              <input
                className="field mt-2"
                value={first}
                maxLength={80}
                onChange={(event) => {
                  setFirst(event.target.value);
                }}
              />
            </label>
            <label className="text-xs text-muted-foreground">
              Pessoa de confiança 2
              <input
                className="field mt-2"
                value={second}
                maxLength={80}
                onChange={(event) => {
                  setSecond(event.target.value);
                }}
              />
            </label>
          </div>
          <Button
            disabled={busy || locked || !witnessesReady}
            className="h-auto min-h-9 whitespace-normal py-2"
            onClick={() => {
              void issueText(
                "firma",
                `Reconhecimento de firma · ${first.trim()} e ${second.trim()}`,
                witnessTerm(first, second, profile.name),
                { rule: EXPRESS_RULE, caseId: "" },
              );
            }}
          >
            <PenLine />
            Gerar termo das 2 testemunhas
          </Button>
        </ServiceCard>
        <ServiceCard id="apostille">
          {target === undefined || targetRule === undefined ? (
            <p className="border-l-2 border-gold bg-gold/5 p-3 text-xs leading-5 text-gold">
              Este perfil não tem dossiê transfronteiriço. Entre como herdeiro ou Tabelião em
              “Trocar Perfil / Criar Conta”.
            </p>
          ) : (
            <>
              <label className="text-xs text-muted-foreground">
                Dossiê do PizoN T-Scan
                <select
                  className="field mt-2"
                  value={target.id}
                  onChange={(event) => {
                    setCaseId(event.target.value);
                  }}
                >
                  {cases.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} · {item.description}
                    </option>
                  ))}
                </select>
              </label>
              <Button
                disabled={busy || locked}
                className="h-auto min-h-9 whitespace-normal py-2"
                onClick={() => {
                  void issueText(
                    "apostille",
                    `Apostila de Haia · dossiê ${target.name} · ${targetRule.country}`,
                    `Apostila de Haia simulada do dossiê ${target.id}: ${target.asset}, ${target.institution}.`,
                    { rule: targetRule.country, caseId: target.id },
                  );
                }}
              >
                <Globe2 />
                Emitir Apostila para {targetRule.country}
              </Button>
            </>
          )}
        </ServiceCard>
      </div>
      <section className="panel mt-5 p-5">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <Stamp size={17} className="text-primary" />
          Documentos emitidos nesta sessão
        </h2>
        {records.length === 0 ? (
          <p className="mt-4 text-xs text-muted-foreground">
            Nenhum documento emitido ainda. Escolha um dos quatro serviços acima.
          </p>
        ) : (
          <>
            <ul className="mt-4 space-y-3">
              {records.map((record) => (
                <SealRow key={record.id} record={record} />
              ))}
            </ul>
            <label className="mt-5 block text-xs text-muted-foreground">
              <span className="flex items-center gap-2">
                <SearchCheck size={13} className="text-primary" />
                Conferir um arquivo com os selos emitidos
              </span>
              <input
                type="file"
                className="field mt-2 text-xs"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file !== undefined) {
                    void verify(file);
                  }
                }}
              />
            </label>
            {check !== "" && (
              <p role="status" className="mt-3 text-xs">
                {check}
              </p>
            )}
          </>
        )}
      </section>
    </main>
  );
}

function ReceiptButton({ record }: { record: ExpressRecord }): ReactElement {
  const { downloadReceipt } = usePizon();
  return (
    <Button
      variant="success"
      data-lina-tip="express"
      className="min-h-11 w-full font-semibold sm:w-auto"
      onClick={() => {
        downloadReceipt(record);
      }}
    >
      <Download />
      {RECEIPT_BUTTON}
    </Button>
  );
}

function SealRow({ record }: { record: ExpressRecord }): ReactElement {
  const service = expressServices.find((item) => item.id === record.service);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-md border border-border p-4">
      <div className="min-w-0">
        <span className={`technical-pill ${service?.force === "govbr" ? "" : "verified"}`}>
          {service === undefined ? "" : forceLabels[service.force]} · SIMULADO
        </span>
        <p className="mt-2 break-words text-xs">{record.title}</p>
        <p className="mt-1 font-mono text-xs text-primary">{record.seal}</p>
        <p className="mt-1 font-mono text-xs text-gold">Emolumento simulado: {record.charge}</p>
        <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">
          SHA-256 {record.hash}
        </p>
        <p className="mt-1 font-mono text-[11px] text-muted-foreground">
          {record.id} · {new Date(record.issuedAt).toLocaleString("pt-BR")}
        </p>
        <details className="mt-3 rounded-md border border-border bg-background">
          <summary className="cursor-pointer px-3 py-2 text-xs font-semibold text-foreground">
            Recibo simulado
          </summary>
          <ul className="space-y-1 px-3 pb-3 font-mono text-xs leading-5 text-muted-foreground">
            {record.receipt.map((line) => (
              <li key={line} className="break-words">
                {line}
              </li>
            ))}
          </ul>
          <div className="px-3 pb-3">
            <ReceiptButton record={record} />
          </div>
        </details>
      </div>
      <div className="shrink-0 self-start rounded bg-foreground p-1.5">
        <QRCodeSVG
          value={sealPayload(record)}
          size={84}
          bgColor="transparent"
          fgColor="var(--background)"
          title={`QR Code do selo ${record.seal}`}
        />
      </div>
      <div className="col-span-2">
        <ReceiptButton record={record} />
      </div>
    </li>
  );
}
