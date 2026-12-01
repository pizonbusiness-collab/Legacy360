import { useState } from "react";
import type { ReactElement } from "react";
import { BadgeCheck, KeyRound, ShieldX, UserRound, UsersRound, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { demoProfiles, roleLabels, roles } from "@/lib/access";
import type { Profile, Role } from "@/lib/access";
import { usePizon } from "./store";

const roleNotes: Record<Role, string> = {
  heir: "Rastreia somente o próprio CPF ou passaporte.",
  holder: "Cadastra ativos fictícios, nomeia beneficiários e revoga a disposição em vida.",
  notary: "Media conflitos, valida as duas pessoas de confiança e audita todos os registros.",
};

export function IdentityDialog(): ReactElement {
  const state = usePizon();
  const [name, setName] = useState("");
  const [document, setDocument] = useState("");
  const [role, setRole] = useState<Role>("heir");
  const ready = name.trim().length >= 2 && document.trim().length >= 3;

  function enter(next: Profile): void {
    state.switchProfile(next);
    state.setIdentityOpen(false);
  }

  return (
    <Dialog open={state.identityOpen} onOpenChange={state.setIdentityOpen}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border bg-card sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <KeyRound size={18} className="text-primary" />
            Identidade & Acesso
          </DialogTitle>
          <DialogDescription className="text-xs leading-5">
            Perfil atual: <span className="text-foreground">{state.profile.name}</span> ·{" "}
            {roleLabels[state.profile.role]}. Troca simulada, sem senha e sem conexão real com o
            Gov.br. Use apenas dados fictícios.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 md:grid-cols-2">
          <form
            className="rounded-md border border-border bg-background p-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (!ready || state.scanning) {
                return;
              }
              state.createProfile({ name, document, role });
              setName("");
              setDocument("");
              state.setIdentityOpen(false);
            }}
          >
            <h3 className="flex items-center gap-2 text-sm font-medium">
              <UserRound size={16} className="text-primary" />
              Criar Meu Perfil Personalizado
            </h3>
            <label className="mt-4 block text-[10px] text-muted-foreground">
              Nome
              <input
                className="field mt-2"
                value={name}
                maxLength={80}
                placeholder="Nome fictício"
                onChange={(event) => {
                  setName(event.target.value);
                }}
              />
            </label>
            <label className="mt-3 block text-[10px] text-muted-foreground">
              CPF / Passaporte
              <input
                className="field mt-2 font-mono"
                value={document}
                maxLength={30}
                placeholder="Documento fictício"
                onChange={(event) => {
                  setDocument(event.target.value);
                }}
              />
            </label>
            <label className="mt-3 block text-[10px] text-muted-foreground">
              Escolha de perfil
              <select
                className="field mt-2"
                value={role}
                onChange={(event) => {
                  const chosen = roles.find((item) => item === event.target.value);
                  if (chosen !== undefined) {
                    setRole(chosen);
                  }
                }}
              >
                {roles.map((item) => (
                  <option key={item} value={item}>
                    {roleLabels[item]}
                  </option>
                ))}
              </select>
            </label>
            <p className="mt-2 text-[10px] leading-4 text-muted-foreground">{roleNotes[role]}</p>
            <Button
              type="submit"
              variant="success"
              className="mt-4 h-auto min-h-10 w-full whitespace-normal py-2 text-[11px]"
              disabled={!ready || state.scanning}
            >
              <BadgeCheck />
              Autenticar com Gov.br (Simulação Ouro)
            </Button>
          </form>
          <div className="rounded-md border border-border bg-background p-4">
            <h3 className="flex items-center gap-2 text-sm font-medium">
              <Zap size={16} className="text-gold" />
              Acesso Rápido de Demonstração (1-Clique)
            </h3>
            <div className="mt-4 space-y-2">
              {[...demoProfiles, ...state.customProfiles].map((item) => (
                <Button
                  key={item.id}
                  variant="outline"
                  disabled={state.scanning}
                  aria-pressed={state.profile.id === item.id}
                  className={`h-auto w-full justify-start gap-3 whitespace-normal px-3 py-2.5 text-left ${state.profile.id === item.id ? "border-primary" : ""}`}
                  onClick={() => {
                    enter(item);
                  }}
                >
                  <UsersRound className="shrink-0 text-primary" />
                  <span className="min-w-0">
                    <span className="block text-xs">{item.quickLabel}</span>
                    <span className="mt-1 block text-[10px] text-muted-foreground">
                      {roleNotes[item.role]}
                    </span>
                  </span>
                </Button>
              ))}
            </div>
          </div>
        </div>
        <p className="text-[10px] leading-4 text-muted-foreground">
          Cada troca de perfil, criação de usuário e acesso bloqueado gera um registro com hash
          SHA-256 na Trilha de Auditoria. Perfis valem apenas nesta sessão.
        </p>
      </DialogContent>
    </Dialog>
  );
}

export function RestrictedNotice({ title, text }: { title: string; text: string }): ReactElement {
  const { setIdentityOpen } = usePizon();
  return (
    <div className="panel px-5 py-14 text-center">
      <ShieldX size={34} className="mx-auto text-destructive" />
      <h2 className="mt-5 text-lg font-medium">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-xs leading-5 text-muted-foreground">{text}</p>
      <Button
        variant="outline"
        className="mt-6"
        onClick={() => {
          setIdentityOpen(true);
        }}
      >
        <KeyRound />
        Trocar Perfil / Criar Conta
      </Button>
    </div>
  );
}
