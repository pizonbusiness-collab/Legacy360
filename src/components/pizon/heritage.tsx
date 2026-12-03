import { useState } from "react";
import type { ReactElement } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, LockKeyhole, MessageCircleQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { demoHeir, maskDocument } from "@/lib/access";
import { familyCases } from "@/lib/pizon";
import {
  CONFIRM_DENIED,
  CONFIRM_INTRO,
  CONFIRM_TITLE,
  SHOWCASE_BADGE,
  SHOWCASE_CARD_NOTE,
  SHOWCASE_HEADING,
  SHOWCASE_INTRO,
  SHOWCASE_NOTE,
  SHOWCASE_QUESTION,
  confirmHeir,
  demoDocument,
  publicNotices,
} from "@/lib/showcase";
import { usePizon } from "./store";

// Public window: only the PublicNotice fields are rendered; full details open after the simulated proof.
export function HeritageNotices(): ReactElement {
  const { askLinaAbout, log, switchProfile } = usePizon();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [document, setDocument] = useState("");
  const [denied, setDenied] = useState(false);

  function ask(noticeCode: string): void {
    setCode(noticeCode);
    setDocument("");
    setDenied(false);
    setOpen(true);
  }

  function confirm(): void {
    const person = familyCases.find((item) => item.id === confirmHeir(code, document));
    if (person === undefined) {
      setDenied(true);
      void log(
        `CONFIRMAÇÃO DE HERDEIRO RECUSADA (simulação) · documento ${maskDocument(document)}`,
        "Vitrine pública protegida",
      );
      return;
    }
    setOpen(false);
    switchProfile(demoHeir(person));
    void navigate({ to: "/jornada" });
  }

  return (
    <div className="mt-4" data-testid="heritage-notices">
      <div className="panel p-5" data-lina-clear="">
        <p className="flex gap-2 text-sm leading-6 text-muted-foreground">
          <LockKeyhole size={18} className="mt-0.5 shrink-0 text-primary" />
          <span>{SHOWCASE_INTRO}</span>
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-4 h-11 text-sm"
          onClick={() => {
            askLinaAbout(SHOWCASE_QUESTION);
          }}
        >
          <MessageCircleQuestion />
          Perguntar à Lina
        </Button>
      </div>

      <h3 className="eyebrow mt-5 text-gold">{SHOWCASE_HEADING}</h3>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        {publicNotices().map((notice) => (
          <article
            key={notice.code}
            data-testid="heritage-card"
            className="panel flex min-w-0 flex-col rounded-xl border-primary/60 p-5"
          >
            <p className="boletim-seal self-start">{SHOWCASE_BADGE}</p>
            <h4 className="mt-3 text-base font-semibold leading-6">{notice.title}</h4>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{SHOWCASE_CARD_NOTE}</p>
            <p className="mt-3 font-mono text-xs tracking-wide text-primary">{notice.code}</p>
            <p className="mt-1 text-sm font-medium leading-6">{notice.holder}</p>
            <dl className="mt-3 mb-auto grid gap-3 text-sm leading-6">
              <div>
                <dt className="text-xs text-muted-foreground">Regra e prazo</dt>
                <dd>{notice.rule}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Situação</dt>
                <dd>{notice.status}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">Hash SHA-256</dt>
                <dd className="break-all font-mono text-xs leading-5">{notice.hash}</dd>
              </div>
            </dl>
            <Button
              type="button"
              className="mt-4 h-11 text-sm"
              onClick={() => {
                ask(notice.code);
              }}
            >
              Sou este Herdeiro / Consultar
              <ArrowRight />
            </Button>
          </article>
        ))}
      </div>
      <p className="mt-4 text-xs leading-5 text-muted-foreground">{SHOWCASE_NOTE}</p>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="border-border bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{CONFIRM_TITLE}</DialogTitle>
            <DialogDescription className="text-sm leading-6">{CONFIRM_INTRO}</DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              confirm();
            }}
          >
            <div className="grid gap-2">
              <Label htmlFor="heir-code">Código do caso</Label>
              <Input
                id="heir-code"
                className="h-11 font-mono"
                placeholder="CASO-ALPHA-01"
                autoComplete="off"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                  setDenied(false);
                }}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="heir-document">Documento fictício</Label>
              <Input
                id="heir-document"
                className="h-11 font-mono"
                placeholder="Só documento de demonstração"
                autoComplete="off"
                value={document}
                onChange={(event) => {
                  setDocument(event.target.value);
                  setDenied(false);
                }}
              />
              {demoDocument(code) !== "" && (
                <Button
                  type="button"
                  variant="link"
                  className="h-auto justify-start p-0 text-sm"
                  onClick={() => {
                    setDocument(demoDocument(code));
                    setDenied(false);
                  }}
                >
                  Usar o documento de demonstração
                </Button>
              )}
            </div>
            {denied && (
              <p role="alert" className="text-sm leading-6 text-destructive">
                {CONFIRM_DENIED}
              </p>
            )}
            <Button type="submit" className="h-11 text-sm">
              Confirmar e ver os detalhes
              <ArrowRight />
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
