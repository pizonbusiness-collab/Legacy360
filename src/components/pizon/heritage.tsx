import type { ReactElement } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, LockKeyhole, MessageCircleQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { demoHeir } from "@/lib/access";
import { familyCases } from "@/lib/pizon";
import {
  SHOWCASE_INTRO,
  SHOWCASE_NOTE,
  SHOWCASE_QUESTION,
  publicNotices,
} from "@/lib/showcase";
import { usePizon } from "./store";

// Public window: only the PublicNotice fields are rendered; full details open in the heir's journey.
export function HeritageNotices(): ReactElement {
  const { askLinaAbout, switchProfile } = usePizon();
  const navigate = useNavigate();

  function consult(caseId: string): void {
    const person = familyCases.find((item) => item.id === caseId);
    if (person !== undefined) {
      switchProfile(demoHeir(person));
    }
    void navigate({ to: "/jornada" });
  }

  return (
    <div className="mt-4" data-testid="heritage-notices">
      <div className="panel p-5">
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

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {publicNotices().map((notice) => (
          <article
            key={notice.code}
            data-testid="heritage-card"
            className="panel flex min-w-0 flex-col rounded-xl p-5"
          >
            <p className="font-mono text-xs tracking-wide text-primary">{notice.code}</p>
            <h3 className="mt-1 text-base font-medium leading-6">{notice.holder}</h3>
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
                consult(notice.caseId);
              }}
            >
              Sou este Herdeiro / Consultar
              <ArrowRight />
            </Button>
          </article>
        ))}
      </div>
      <p className="mt-4 text-xs leading-5 text-muted-foreground">{SHOWCASE_NOTE}</p>
    </div>
  );
}
