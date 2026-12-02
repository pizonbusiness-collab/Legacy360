import type { ReactElement } from "react";
import { BadgeCheck, Loader2, ScanFace, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { maskDocument, roleLabels } from "@/lib/access";
import { usePizon } from "./store";

export const GOV_BADGE = "IDENTIDADE GOV.BR OURO VERIFICADA";
const GOV_LOGIN = "Entrar com gov.br (Nível Ouro · Simulado)";

export function GovButton({ compact = false }: { compact?: boolean }): ReactElement {
  const state = usePizon();
  const label = state.govVerified ? "gov.br Ouro verificado (simulado)" : GOV_LOGIN;
  return (
    <Button
      variant={state.govVerified ? "outline" : "success"}
      size="sm"
      aria-label={label}
      data-lina-tip="identity"
      className={`h-9 gap-2 text-xs ${compact ? "px-2.5 sm:px-3" : ""} ${state.govVerified ? "border-success/40 text-success" : ""} ${compact ? "" : "h-auto min-h-9 whitespace-normal py-2"}`}
      onClick={state.startGov}
    >
      {state.govVerified ? <BadgeCheck /> : <ScanFace />}
      {compact ? (
        <>
          <span className="xl:hidden">gov.br</span>
          <span className="hidden xl:inline">{label}</span>
        </>
      ) : (
        label
      )}
    </Button>
  );
}

export function GovDialog(): ReactElement {
  const state = usePizon();
  const verifying = state.govPhase === "verifying";
  return (
    <Dialog open={state.govOpen} onOpenChange={state.setGovOpen}>
      <DialogContent className="border-border bg-card sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <ScanFace size={18} className="text-primary" />
            Entrar com gov.br · Nível Ouro
          </DialogTitle>
          <DialogDescription className="text-xs leading-5">
            Autenticação simulada, sem senha e sem conexão real com o gov.br. Use apenas dados
            fictícios.
          </DialogDescription>
        </DialogHeader>
        <div
          role="status"
          className={`rounded-md border p-5 text-center ${verifying ? "border-primary/40" : "border-success/40"}`}
        >
          {verifying ? (
            <>
              <Loader2 size={34} className="mx-auto animate-spin text-primary" />
              <p className="mt-4 font-mono text-xs text-primary">
                VERIFICAÇÃO BIOMÉTRICA SIMULADA…
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Conferindo o rosto com o cadastro fictício de {state.profile.name}.
              </p>
            </>
          ) : (
            <>
              <BadgeCheck size={34} className="mx-auto text-success" />
              <p className="mt-4 font-mono text-xs text-success">{GOV_BADGE}</p>
              <p className="mt-3 text-sm">{state.profile.name}</p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                {maskDocument(state.profile.document)} · {roleLabels[state.profile.role]}
              </p>
              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                Identidade preenchida. O scanner do seu próprio documento e a assinatura no Balcão
                Express estão liberados.
              </p>
            </>
          )}
        </div>
        <Button
          variant="outline"
          disabled={verifying}
          className="h-auto min-h-10 w-full gap-2 whitespace-normal py-2 text-xs"
          onClick={() => {
            state.setGovOpen(false);
            state.setIdentityOpen(true);
          }}
        >
          <UsersRound />
          Trocar Perfil (Herdeiro / Titular / Tabelião)
        </Button>
        {!verifying && (
          <Button
            className="w-full"
            onClick={() => {
              state.setGovOpen(false);
            }}
          >
            Continuar
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
}
