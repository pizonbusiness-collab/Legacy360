import { useState } from "react";
import type { ReactElement } from "react";
import { useNavigate } from "@tanstack/react-router";
import { BadgeCheck, KeyRound, LogOut, Save, ShieldX, UserRound, UsersRound, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  draftReady,
  isFullName,
  isValidEmail,
  quickAccess,
  quickProfiles,
  roleChoice,
  roleNames,
  roleSummaries,
  mayActivate,
  openRoles,
} from "@/lib/access";
import type { Profile, Role } from "@/lib/access";
import { lovable } from "@/integrations/lovable";
import { PhotoField, ProfilePhoto } from "./photo-field";
import logoBrand from "@/assets/logo-legacy360-transparent.png.asset.json";
import { usePizon } from "./store";

function GoogleLogo(): ReactElement {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-[18px] shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function GoogleAccess(): ReactElement {
  const state = usePizon();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const account = state.googleAccount;
  const active = state.customProfiles.find((item) => item.id === `google-${account?.id ?? ""}`);

  async function signIn(): Promise<void> {
    setBusy(true);
    setFailed(false);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    setBusy(false);
    if (result.error !== undefined) {
      setFailed(true);
    }
  }

  return (
    <section className="rounded-md border border-border bg-background p-4">
      <h3 className="text-sm font-medium">Conta com Google</h3>
      {account === null ? (
        <>
          <p className="mt-2 text-xs leading-4 text-muted-foreground">
            Ao entrar, seu perfil é criado automaticamente com o nome, e-mail e foto da conta
            Google. Esses dados identificam você nesta sessão; casos, documentos e resultados
            continuam fictícios.
          </p>
          <Button
            type="button"
            className="google-button mt-4 h-10 w-full gap-2.5 px-3"
            disabled={busy}
            onClick={() => {
              void signIn();
            }}
          >
            <GoogleLogo />
            Continuar com Google
          </Button>
          {failed && (
            <p role="alert" className="mt-2 text-xs leading-4 text-destructive">
              Não foi possível entrar com o Google. Tente novamente.
            </p>
          )}
        </>
      ) : (
        <>
          <p className="mt-2 text-xs leading-4 text-muted-foreground">
            Cadastro automático concluído com os dados da sua conta Google.
          </p>
          <div className="mt-3 flex min-w-0 items-center gap-3 text-xs">
            {account.photo === undefined ? (
              <GoogleLogo />
            ) : (
              <ProfilePhoto src={account.photo} className="size-10" />
            )}
            <span className="min-w-0 break-words">
              {account.name}
              <span className="block text-xs text-muted-foreground">{account.email}</span>
            </span>
          </div>
          <label className="mt-3 block text-xs text-muted-foreground">
            Perfil desta conta
            <select
              className="field mt-2"
              value={active?.role ?? "heir"}
              onChange={(event) => {
                const chosen = openRoles(state.staff).find((item) => item === event.target.value);
                if (chosen !== undefined) {
                  state.setGoogleRole(chosen);
                }
              }}
            >
              {openRoles(state.staff).map((item) => (
                <option key={item} value={item}>
                  {roleChoice(item)}
                </option>
              ))}
            </select>
          </label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3 h-9 text-xs"
            onClick={state.signOutGoogle}
          >
            <LogOut />
            Sair da conta Google
          </Button>
        </>
      )}
    </section>
  );
}

export function IdentityDialog(): ReactElement {
  const state = usePizon();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [document, setDocument] = useState("");
  const [role, setRole] = useState<Role>("heir");
  const [email, setEmail] = useState("");
  const [photo, setPhoto] = useState("");
  const [formRound, setFormRound] = useState(0);
  const draft = { name, email, document, role, photo };
  const ready = draftReady(draft);

  function enter(next: Profile): void {
    state.switchProfile(next);
    state.setIdentityOpen(false);
  }

  return (
    <Dialog open={state.identityOpen} onOpenChange={state.setIdentityOpen}>
      <DialogContent data-lina-tip="identity" className="max-h-[92vh] overflow-y-auto border-border bg-card sm:max-w-3xl">
        <DialogHeader>
          <img
            className="brand-dimmed mb-1 h-16 w-auto self-center object-contain sm:self-start"
            src={logoBrand.url}
            alt="Legacy360 — Three Generation Scan"
          />
          <DialogTitle className="flex items-center gap-2 text-base">
            <KeyRound size={18} className="text-primary" />
            Identidade & Acesso
          </DialogTitle>
          <DialogDescription className="text-xs leading-5">
            Perfil atual: <span className="text-foreground">{state.profile.name}</span> ·{" "}
            {roleNames[state.profile.role]}. Troca simulada, sem senha e sem conexão real com o
            Gov.br. Use apenas dados fictícios.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md border border-border bg-background px-4 py-3">
          <p className="min-w-0 text-sm">
            <span className="block truncate font-medium">{state.profile.name}</span>
            <span className="block text-xs text-muted-foreground">
              {roleNames[state.profile.role]}
            </span>
          </p>
          <Button
            type="button"
            variant="outline"
            className="shrink-0 border-destructive/60 text-destructive hover:bg-destructive/10 hover:text-destructive"
            disabled={state.scanning}
            onClick={() => {
              state.leaveProfile();
              void navigate({ to: "/" });
            }}
          >
            <LogOut />
            Sair
          </Button>
        </div>
        <GoogleAccess />
        <div className="grid gap-5 md:grid-cols-2">
          <form
            className="rounded-md border border-border bg-background p-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (!ready || state.scanning) {
                return;
              }
              state.createProfile(draft);
              setName("");
              setEmail("");
              setPhoto("");
              setFormRound(formRound + 1);
              setDocument("");
              state.setIdentityOpen(false);
            }}
          >
            <h3 className="flex items-center gap-2 text-sm font-medium">
              <UserRound size={16} className="text-primary" />
              Criar Meu Perfil Personalizado
            </h3>
            <PhotoField key={formRound} value={photo} onChange={setPhoto} />
            <label className="mt-4 block text-xs text-muted-foreground">
              Nome completo
              <input
                className="field mt-2"
                value={name}
                maxLength={80}
                autoComplete="name"
                placeholder="Nome e sobrenome"
                onChange={(event) => {
                  setName(event.target.value);
                }}
              />
            </label>
            {name !== "" && !isFullName(name) && (
              <p className="mt-1 text-xs text-muted-foreground">Informe nome e sobrenome.</p>
            )}
            <label className="mt-3 block text-xs text-muted-foreground">
              Endereço de e-mail
              <input
                className="field mt-2"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                maxLength={120}
                placeholder="voce@exemplo.com"
                onChange={(event) => {
                  setEmail(event.target.value);
                }}
              />
            </label>
            {email !== "" && !isValidEmail(email) && (
              <p className="mt-1 text-xs text-destructive">Digite um e-mail válido.</p>
            )}
            <label className="mt-3 block text-xs text-muted-foreground">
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
            <label className="mt-4 block text-sm font-medium text-primary">
              Escolha de perfil
              <select
                className="field profile-choice mt-2"
                value={role}
                onChange={(event) => {
                  const chosen = openRoles(state.staff).find((item) => item === event.target.value);
                  if (chosen !== undefined) {
                    setRole(chosen);
                  }
                }}
              >
                {openRoles(state.staff).map((item) => (
                  <option key={item} value={item}>
                    {roleChoice(item)}
                  </option>
                ))}
              </select>
            </label>
            <p className="mt-2 text-xs leading-5 text-foreground" data-testid="role-summary">
              {roleSummaries[role]}.
            </p>
            <Button
              type="submit"
              className="mt-4 h-auto min-h-10 w-full whitespace-normal py-2 text-sm"
              disabled={!ready || state.scanning}
            >
              <Save />
              Salvar
            </Button>
            <Button
              type="submit"
              variant="success"
              className="mt-2 h-auto min-h-10 w-full whitespace-normal py-2 text-xs"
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
              {quickAccess.map((card) => {
                const people = quickProfiles(card.profiles);
                const only = people.length === 1 ? people[0] : undefined;
                const active = people.some((item) => item.id === state.profile.id);
                const body = (
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{card.title}</span>
                    <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                      {card.text}
                    </span>
                  </span>
                );
                if (only !== undefined) {
                  const locked = !mayActivate(only, state.staff);
                  return (
                    <Button
                      key={card.id}
                      variant="outline"
                      disabled={state.scanning || locked}
                      aria-pressed={active}
                      data-testid={`quick-${card.id}`}
                      className={`h-auto w-full justify-start gap-3 whitespace-normal px-3 py-2.5 text-left ${active ? "border-primary" : ""}`}
                      onClick={() => {
                        enter(only);
                      }}
                    >
                      <UsersRound className="shrink-0 text-primary" />
                      <span className="min-w-0">
                        {body}
                        {locked && (
                          <span className="mt-1 block text-xs leading-5 text-gold">
                            Só para conta Google autorizada: entre com Google e escolha este perfil
                            em “Perfil desta conta”.
                          </span>
                        )}
                      </span>
                    </Button>
                  );
                }
                return (
                  <div
                    key={card.id}
                    data-testid={`quick-${card.id}`}
                    className={`rounded-md border bg-background px-3 py-2.5 ${active ? "border-primary" : "border-input"}`}
                  >
                    <div className="flex gap-3">
                      <UsersRound size={16} className="mt-0.5 shrink-0 text-primary" />
                      {body}
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {people.map((item) => (
                        <Button
                          key={item.id}
                          variant="outline"
                          size="sm"
                          disabled={state.scanning}
                          aria-pressed={state.profile.id === item.id}
                          className={`h-auto min-h-9 whitespace-normal py-1.5 text-xs ${state.profile.id === item.id ? "border-primary" : ""}`}
                          onClick={() => {
                            enter(item);
                          }}
                        >
                          Entrar como {item.name.split(" ")[0] ?? item.name}
                        </Button>
                      ))}
                    </div>
                  </div>
                );
              })}
              {state.customProfiles.map((item) => (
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
                  {item.photo === undefined ? (
                    <UsersRound className="shrink-0 text-primary" />
                  ) : (
                    <ProfilePhoto src={item.photo} className="size-8" />
                  )}
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{item.quickLabel}</span>
                    {item.email !== undefined && (
                      <span className="mt-0.5 block break-all text-xs text-muted-foreground">
                        {item.email}
                      </span>
                    )}
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {roleSummaries[item.role]}
                    </span>
                  </span>
                </Button>
              ))}
            </div>
          </div>
        </div>
        <p className="text-xs leading-4 text-muted-foreground">
          Cada troca de perfil, criação de usuário e acesso bloqueado gera um registro com hash
          SHA-256 na Trilha de Auditoria. Perfis de demonstração valem apenas nesta sessão; a conta
          Google continua conectada até você sair.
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
