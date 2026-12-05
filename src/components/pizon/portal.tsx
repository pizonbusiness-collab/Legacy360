import { useState } from "react";
import type { ReactElement } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { History, KeyRound, Landmark, LoaderCircle, RefreshCw, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { askPortal } from "@/lib/portal.functions";
import {
  PORTAL_NOTE,
  PORTAL_SIGN_IN,
  notaryOffices,
  portalBlocks,
  portalTopics,
} from "@/lib/portal";
import { mayUseAi } from "@/lib/session";
import { deletePortalSearch, listPortalSearches, savePortalSearch, savedAt } from "@/lib/history";
import type { PortalRow } from "@/lib/history";
import { PageHeading } from "./shell";
import { usePizon } from "./store";

export function PortalPage(): ReactElement {
  const [draft, setDraft] = useState("");
  const [asked, setAsked] = useState("");
  const ask = useServerFn(askPortal);
  const { googleAccount, setIdentityOpen } = usePizon();
  const client = useQueryClient();
  const userId = googleAccount?.id ?? null;
  const canSearch = mayUseAi(userId);
  const historyKey = ["portal-history", userId];
  const history = useQuery({
    queryKey: historyKey,
    queryFn: listPortalSearches,
    enabled: userId !== null,
  });
  const stored = userId === null ? [] : (history.data ?? []);
  const [picked, setPicked] = useState<PortalRow | null>(null);
  const [saveProblem, setSaveProblem] = useState("");
  const search = useMutation({
    mutationFn: (input: { query: string; title: string }) => ask({ data: { query: input.query } }),
    onSuccess: async (result, input) => {
      if (userId === null || result.answer === null) {
        return;
      }
      try {
        await savePortalSearch(input.title, input.query, result.answer);
        await client.invalidateQueries({ queryKey: historyKey });
      } catch {
        setSaveProblem("A pesquisa apareceu, mas não consegui guardá-la na sua conta.");
      }
    },
  });
  const reply = search.data;
  const answer = picked === null ? (reply?.answer ?? null) : picked.answer;
  const failed = picked === null && (search.isError || reply?.answer === null);

  async function forget(row: PortalRow): Promise<void> {
    try {
      await deletePortalSearch(row.id);
      if (picked?.id === row.id) {
        setPicked(null);
      }
      await client.invalidateQueries({ queryKey: historyKey });
    } catch {
      setSaveProblem("Não consegui apagar essa pesquisa.");
    }
  }
  const ready = canSearch && draft.trim().length >= 3 && !search.isPending;

  function run(query: string, title: string): void {
    if (search.isPending || !canSearch) {
      return;
    }
    setAsked(title);
    setPicked(null);
    setSaveProblem("");
    search.mutate({ query, title });
  }

  return (
    <main className="page-content dock-clearance" data-lina-tip="portal">
      <PageHeading
        eyebrow="INFORMAÇÃO AO CIDADÃO"
        title="Portal do Cartório"
        description="Busque tudo sobre cartórios e tabelionatos: notícias, mudanças na lei, documentos e serviços. As respostas vêm de buscas na internet feitas na hora."
      />
      <section className="panel p-5">
        {canSearch ? null : (
          <div
            className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-primary/60 bg-primary/5 p-4"
            data-testid="portal-sign-in"
          >
            <p className="min-w-0 shrink grow basis-40 text-sm leading-6">{PORTAL_SIGN_IN}</p>
            <Button
              variant="outline"
              className="h-10"
              onClick={() => {
                setIdentityOpen(true);
              }}
            >
              <KeyRound />
              Entrar com Google
            </Button>
          </div>
        )}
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
              disabled={!canSearch}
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
              disabled={search.isPending || !canSearch}
              onClick={() => {
                run(topic.query, topic.label);
              }}
            >
              {topic.label}
            </Button>
          ))}
        </div>
      </section>

      {(picked !== null || search.isPending || reply !== undefined || search.isError) && (
        <section className="panel mt-5 p-5" aria-live="polite">
          <h2 className="text-lg font-medium">{asked}</h2>
          {search.isPending && (
            <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle size={18} className="animate-spin text-primary" />
              Buscando na internet… isso pode levar alguns segundos.
            </p>
          )}
          {picked !== null && !search.isPending && (
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span>Pesquisa guardada em {savedAt(picked.created_at)}.</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  run(picked.query, picked.title);
                }}
              >
                <RefreshCw />
                Buscar de novo
              </Button>
            </div>
          )}
          {!search.isPending && failed && (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {reply?.error ?? "Não consegui buscar agora. Tente de novo em instantes."}
            </p>
          )}
          {!search.isPending && answer !== null && (
            <>
              <div className="mt-4 space-y-4">
                {portalBlocks(answer).map((block) => (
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

      <section className="panel mt-5 p-5">
        <h2 className="flex items-center gap-2 text-lg font-medium">
          <History size={18} className="text-primary" />
          Pesquisas guardadas
        </h2>
        {userId === null ? (
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Entre com sua conta Google (botão do perfil, no topo) para guardar cada pesquisa e
            reabrir depois sem digitar de novo.
          </p>
        ) : stored.length === 0 ? (
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Cada pesquisa que você fizer fica guardada aqui, na sua conta Google.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {stored.map((row) => (
              <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <button
                  type="button"
                  className="min-w-0 rounded-md border border-border bg-background p-3 text-left transition-colors hover:border-primary"
                  onClick={() => {
                    setPicked(row);
                    setAsked(row.title);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <span className="block truncate text-sm">{row.title}</span>
                  <span className="block text-xs text-muted-foreground">
                    {savedAt(row.created_at)}
                  </span>
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Apagar pesquisa ${row.title}`}
                  onClick={() => {
                    void forget(row);
                  }}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
        {saveProblem !== "" && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {saveProblem}
          </p>
        )}
      </section>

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
