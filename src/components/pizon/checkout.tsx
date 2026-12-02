import { useState } from "react";
import type { ReactElement } from "react";
import { BadgeCheck, CreditCard, HandHeart, Loader2, ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BILLING_SEAL,
  PAID_BADGE,
  PAY_LABEL,
  SAMPLE_PROOF,
  WAIVER_BADGE,
  WAIVER_DECLARATION,
  WAIVER_LABEL,
  WAIVER_TOTAL,
  feeLines,
  waiverReady,
} from "@/lib/billing";
import { sha256, sha256Bytes } from "@/lib/pizon";
import { usePizon } from "./store";
import { SavedDocumentList, useSavedDocuments } from "./saved-documents";

const MAX_BYTES = 15 * 1024 * 1024;
const wrapButton = "h-auto min-h-10 w-full gap-2 whitespace-normal py-2 text-xs";

interface Proof {
  name: string;
  hash: string;
}

export function Checkout({
  scope,
  subject,
  total,
}: {
  scope: string;
  subject: string;
  total: string;
}): ReactElement {
  const state = usePizon();
  const status = state.settlement(scope);
  const [paying, setPaying] = useState(false);
  const [open, setOpen] = useState(false);
  const [declared, setDeclared] = useState(false);
  const [proof, setProof] = useState<Proof | null>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState("");
  const saved = useSavedDocuments();

  async function pay(): Promise<void> {
    setPaying(true);
    setProblem("");
    try {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 1000);
      });
      await state.payScope(scope, `${subject} · ${total}`);
    } catch {
      setProblem("Não foi possível registrar o pagamento simulado. Tente novamente.");
    } finally {
      setPaying(false);
    }
  }

  async function attach(file: File): Promise<void> {
    const bytes = await file.arrayBuffer();
    if (bytes.byteLength > MAX_BYTES) {
      setProblem("Arquivo grande demais para a demonstração. Use um arquivo de até 15 MB.");
      return;
    }
    setProblem("");
    const hash = await sha256Bytes(bytes);
    setProof({ name: file.name, hash });
    saved.keep(file, hash);
  }

  async function attachSample(): Promise<void> {
    const hash = await sha256(`${SAMPLE_PROOF} · ${state.profile.name}`);
    setProof({ name: SAMPLE_PROOF, hash });
  }

  async function confirm(): Promise<void> {
    if (proof === null || !waiverReady(declared, proof.name)) {
      return;
    }
    setSaving(true);
    setProblem("");
    try {
      await state.grantWaiver(proof.name, proof.hash);
      setOpen(false);
    } catch {
      setProblem("Não foi possível registrar a isenção. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-label="Checkout simulado"
      data-lina-tip="fees"
      className="rounded-md border border-border bg-background p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-medium">
          <ReceiptText size={16} className="shrink-0 text-primary" />
          Emolumentos simulados
        </h3>
        {status !== "pending" && (
          <span className="technical-pill verified whitespace-normal">
            <BadgeCheck size={12} className="shrink-0" />
            {status === "exempt" ? WAIVER_BADGE : PAID_BADGE}
          </span>
        )}
      </div>
      <dl className="mt-3">
        {feeLines.map((line) => (
          <div
            key={line.label}
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-border py-2.5 text-xs"
          >
            <dt className="min-w-0">
              {line.label}
              <span className="mt-1 block leading-5 text-muted-foreground">{line.note}</span>
            </dt>
            <dd className="font-mono">{line.value}</dd>
          </div>
        ))}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-3 text-xs">
          <dt className="font-medium">Total</dt>
          <dd
            className={`min-w-0 text-right font-mono ${status === "exempt" ? "text-success" : ""}`}
          >
            {status === "exempt" ? WAIVER_TOTAL : total}
          </dd>
        </div>
      </dl>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button
          className={wrapButton}
          disabled={paying || status !== "pending"}
          onClick={() => {
            void pay();
          }}
        >
          {paying ? <Loader2 className="animate-spin" /> : <CreditCard />}
          {paying ? "Aprovando pagamento simulado…" : PAY_LABEL}
        </Button>
        <Button
          variant="outline"
          className={`${wrapButton} border-success/50 text-success`}
          disabled={paying || status === "exempt"}
          onClick={() => {
            setOpen(true);
          }}
        >
          <HandHeart />
          {WAIVER_LABEL}
        </Button>
      </div>
      {status === "pending" && (
        <p className="mt-3 text-xs text-muted-foreground">
          Simule o pagamento ou solicite a isenção para liberar {subject}.
        </p>
      )}
      {problem !== "" && !open && (
        <p role="alert" className="mt-3 text-xs text-destructive">
          {problem}
        </p>
      )}
      <p className="mt-3 border-t border-border pt-3 text-xs leading-5 text-muted-foreground">
        {BILLING_SEAL}
      </p>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto border-border bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <HandHeart size={18} className="shrink-0 text-success" />
              Isenção por hipossuficiência
            </DialogTitle>
            <DialogDescription className="text-xs leading-5">
              Gratuidade nos moldes do art. 98 do CPC. Pedido simulado: use apenas dados e arquivos
              fictícios.
            </DialogDescription>
          </DialogHeader>
          <label className="flex items-start gap-3 rounded-md border border-border p-3 text-xs leading-5">
            <input
              type="checkbox"
              checked={declared}
              className="mt-1 size-4 shrink-0 accent-primary"
              onChange={(event) => {
                setDeclared(event.target.checked);
              }}
            />
            {WAIVER_DECLARATION}
          </label>
          <label className="text-xs text-muted-foreground">
            Anexar comprovante simulado
            <input
              type="file"
              accept="application/pdf,image/*"
              className="field mt-2 text-xs"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file !== undefined) {
                  void attach(file);
                }
              }}
            />
          </label>
          <Button
            variant="outline"
            className={wrapButton}
            onClick={() => {
              setProblem("");
              void attachSample();
            }}
          >
            Usar Comprovante CadÚnico Fictício
          </Button>
          <SavedDocumentList
            saved={saved}
            disabled={saving}
            onFile={(file) => {
              void attach(file);
            }}
          />
          {proof !== null && (
            <p role="status" className="break-words text-xs text-success">
              Comprovante anexado: {proof.name}
            </p>
          )}
          {problem !== "" && (
            <p role="alert" className="text-xs text-destructive">
              {problem}
            </p>
          )}
          <Button
            variant="success"
            className={wrapButton}
            disabled={saving || proof === null || !waiverReady(declared, proof.name)}
            onClick={() => {
              void confirm();
            }}
          >
            <BadgeCheck />
            Confirmar isenção
          </Button>
        </DialogContent>
      </Dialog>
    </section>
  );
}
