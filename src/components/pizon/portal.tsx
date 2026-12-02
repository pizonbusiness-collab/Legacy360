import { useState } from "react";
import type { ReactElement } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Landmark, LoaderCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { askPortal } from "@/lib/portal.functions";
import { PORTAL_NOTE, notaryOffices, portalBlocks, portalTopics } from "@/lib/portal";
import { PageHeading } from "./shell";

export function PortalPage(): ReactElement {
  const [draft, setDraft] = useState("");
  const [asked, setAsked] = useState("");
  const ask = useServerFn(askPortal);
  const search = useMutation({ mutationFn: (query: string) => ask({ data: { query } }) });
  const reply = search.data;
  const ready = draft.trim().length >= 3 && !search.isPending;

  function run(query: string, title: string): void {
    if (search.isPending) {
      return;
    }
    setAsked(title);
    search.mutate(query);
  }

  return (
    <main className="page-content dock-clearance">
      <PageHeading
        eyebrow="INFORMAÇÃO AO CIDADÃO"
        title="Portal do Cartório"
        description="Busque tudo sobre cartórios e tabelionatos: notícias, mudanças na lei, documentos e serviços. As respostas vêm de buscas na internet feitas na hora."
      />
      <section className="panel p-5">
        <form
          className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            if (ready) {
              run(draft.trim(), draft.trim());
            }
          }}
        >
          <label className="relative block min-w-0">
            <span className="sr-only">O que você quer saber?</span>
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              className="field h-12 pl-11! text-sm!"
              value={draft}
              maxLength={300}
              placeholder="Ex.: como fazer inventário em cartório"
              onChange={(event) => {
                setDraft(event.target.value);
              }}
            />
          </label>
          <Button type="submit" className="h-12 px-6 text-sm" disabled={!ready}>
            <Search />
            Buscar
          </Button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {portalTopics.map((topic) => (
            <Button
              key={topic.id}
              type="button"
              variant="outline"
              className="h-10 text-sm"
              disabled={search.isPending}
              onClick={() => {
                run(topic.query, topic.label);
              }}
            >
              {topic.label}
            </Button>
          ))}
        </div>
      </section>

      {(search.isPending || reply !== undefined || search.isError) && (
        <section className="panel mt-5 p-5" aria-live="polite">
          <h2 className="text-lg font-medium">{asked}</h2>
          {search.isPending && (
            <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle size={18} className="animate-spin text-primary" />
              Buscando na internet… isso pode levar alguns segundos.
            </p>
          )}
          {!search.isPending && (search.isError || reply?.answer === null) && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {reply?.error ?? "Não consegui buscar agora. Tente de novo em instantes."}
            </p>
          )}
          {!search.isPending && reply !== undefined && reply.answer !== null && (
            <>
              <div className="mt-4 space-y-4">
                {portalBlocks(reply.answer).map((block) => (
                  <article
                    key={block.heading}
                    className="rounded-md border border-border bg-background p-4"
                  >
                    <h3 className="text-base font-medium leading-6">{block.heading}</h3>
                    {block.body !== "" && (
                      <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                        {block.body}
                      </p>
                    )}
                  </article>
                ))}
              </div>
              <p className="mt-4 text-xs leading-5 text-muted-foreground">{PORTAL_NOTE}</p>
            </>
          )}
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-lg font-medium">O que cada cartório faz</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          Toque em um tipo de cartório para buscar como funciona, documentos e custos.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {notaryOffices.map((office) => (
            <button
              key={office.name}
              type="button"
              className="panel flex flex-col items-start justify-start p-5 text-left transition-colors hover:border-primary disabled:opacity-60"
              disabled={search.isPending}
              onClick={() => {
                run(
                  `Explique o que faz o ${office.name}, quais documentos levar, como pedir pela internet e o que mudou recentemente.`,
                  office.name,
                );
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <Landmark size={20} className="text-gold" />
              <h3 className="mt-3 text-base font-medium">{office.name}</h3>
              <p className="mt-2 text-sm leading-6">{office.summary}</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{office.examples}</p>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
