import { useState } from "react";
import type { ReactElement } from "react";
import { Check, Copy, Fingerprint, ShieldCheck, ShieldX, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { can, visibleEvents } from "@/lib/access";
import { hashPayload } from "@/lib/pizon";
import type { LedgerEvent } from "@/lib/pizon";
import { usePizon } from "./store";
import { Metrics, PageHeading } from "./shell";

export function AuditPage(): ReactElement {
  const { ledger, log, profile } = usePizon();
  const events = visibleEvents(profile, ledger);
  const global = can(profile, "globalAudit");
  const [results, setResults] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState("");
  const [tampered, setTampered] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState("");
  async function verify(event: LedgerEvent, simulate: boolean): Promise<void> {
    try {
      const displayedHash = simulate
        ? `${event.hash[0] === "a" ? "b" : "a"}${event.hash.slice(1)}`
        : (tampered[event.payload.id] ?? event.hash);
      if (simulate) {
        setTampered((current) => ({ ...current, [event.payload.id]: displayedHash }));
      }
      const recalculated = await hashPayload(event.payload);
      const index = ledger.findIndex((item) => item.payload.id === event.payload.id);
      const previous = index > 0 ? ledger[index - 1]?.hash : "0".repeat(64);
      const valid = recalculated === displayedHash && previous === event.payload.previousHash;
      setResults((current) => ({
        ...current,
        [event.payload.id]: valid ? "verified" : "mismatch",
      }));
      await log(
        simulate
          ? `Tentativa de adulteração simulada em ${event.payload.id} · original preservado`
          : `Integridade verificada em ${event.payload.id}: ${valid ? "HASH VERIFIED" : "HASH MISMATCH"}`,
      );
    } catch {
      setFeedback("Não foi possível verificar o registro.");
    }
  }
  async function copy(event: LedgerEvent): Promise<void> {
    try {
      await navigator.clipboard.writeText(event.hash);
      setCopied(event.payload.id);
    } catch {
      setFeedback("Cópia indisponível. Selecione o hash para copiá-lo manualmente.");
    }
  }
  return (
    <main className="page-content dock-clearance" data-lina-tip="audit">
      <PageHeading
        eyebrow="CRYPTOGRAPHIC AUDIT / SHA-256 LEDGER"
        title="Trilha de Auditoria"
        description="Cada ação deixa uma prova. Cada prova pode ser verificada."
        action={
          <span className="technical-pill verified">
            <ShieldCheck size={12} />
            SHA-256 · NAVEGADOR
          </span>
        }
      />
      <Metrics />
      <div className="mb-5 flex items-start gap-3 border-y border-border py-4 text-xs leading-6 text-muted-foreground">
        <Fingerprint size={19} className="mt-1 shrink-0 text-primary" />
        <p>
          Registros encadeados e preservados nesta sessão. A tentativa de adulteração modifica
          apenas uma cópia de teste do hash, nunca o registro original. Verificação criptográfica
          não equivale a autenticação cartorial.
        </p>
      </div>
      {!global && (
        <p className="mb-5 border-l-2 border-gold bg-gold/5 p-3 text-xs leading-5 text-gold">
          Você vê apenas os seus próprios registros (LGPD). A auditoria global de todos os registros
          é exclusiva do Tabelião / Auditor Oficial.
        </p>
      )}
      {feedback !== "" && (
        <p role="alert" className="mb-3 text-xs text-destructive">
          {feedback}
        </p>
      )}
      <div className="panel overflow-hidden">
        <div className="flex items-center justify-between p-5">
          <h2 className="text-sm font-medium">Registro de eventos</h2>
          <span className="font-mono text-xs text-muted-foreground">
            {String(events.length)} EVENTOS
          </span>
        </div>
        {events.length === 0 ? (
          <div className="border-t border-border py-16 text-center">
            <Fingerprint size={32} className="mx-auto text-primary" />
            <p className="mt-4 text-sm">Nenhum registro disponível para este perfil</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Os registros demonstrativos iniciais estão na auditoria global do Tabelião. Suas
              novas ações serão registradas nesta sessão.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table min-w-[1100px]">
              <thead>
                <tr>
                  <th>Timestamp / ID</th>
                  <th>Ator & ação executada</th>
                  <th>Regra aplicada</th>
                  <th>Hash SHA-256 / integridade</th>
                  <th>Verificação</th>
                </tr>
              </thead>
              <tbody>
                {events.toReversed().map((event) => (
                  <tr key={event.payload.id}>
                    <td className="font-mono text-[11px]">
                      <p className="text-primary">{event.payload.id}</p>
                      <p className="mt-2 text-muted-foreground">{event.payload.timestamp}</p>
                    </td>
                    <td className="max-w-72">
                      <p className="text-xs">{event.payload.actor}</p>
                      <p className="mt-2 break-words text-xs leading-5 text-muted-foreground">
                        {event.payload.action}
                      </p>
                    </td>
                    <td className="max-w-36 break-words text-xs leading-5 text-muted-foreground">
                      {event.payload.rule}
                    </td>
                    <td className="min-w-64 max-w-80">
                      <div className="flex items-start gap-2">
                        <code className="break-all font-mono text-[11px] leading-5 text-primary">
                          {tampered[event.payload.id] ?? event.hash}
                        </code>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Copiar hash ${event.payload.id}`}
                          title="Copiar hash original"
                          onClick={() => {
                            void copy(event);
                          }}
                        >
                          {copied === event.payload.id ? (
                            <Check className="text-success" />
                          ) : (
                            <Copy />
                          )}
                        </Button>
                      </div>
                      {results[event.payload.id] === "verified" && (
                        <span className="technical-pill verified mt-3">
                          HASH VERIFIED — INTEGRITY 100%
                        </span>
                      )}
                      {results[event.payload.id] === "mismatch" && (
                        <span className="technical-pill danger mt-3">
                          TAMPERING DETECTED — HASH MISMATCH
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="flex flex-col items-start gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            void verify(event, false);
                          }}
                        >
                          <ShieldCheck />
                          Verificar integridade
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive"
                          onClick={() => {
                            void verify(event, true);
                          }}
                        >
                          <ShieldX />
                          Simular tentativa de adulteração
                        </Button>
                        {tampered[event.payload.id] !== undefined && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setTampered((current) => {
                                return Object.fromEntries(
                                  Object.entries(current).filter(([id]) => id !== event.payload.id),
                                );
                              });
                              setResults((current) => ({ ...current, [event.payload.id]: "" }));
                            }}
                          >
                            Restaurar cópia de teste
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="mt-5 flex items-center gap-2 text-xs text-muted-foreground">
        <TriangleAlert size={12} className="text-gold" />
        Auditoria de demonstração em memória: recarregar a página encerra a sessão.
      </p>
    </main>
  );
}
