import type { ReactElement } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, LoaderCircle, MessageCircleQuestion, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { askPortal } from "@/lib/portal.functions";
import { HERITAGE_INTRO, PORTAL_NOTE, heritageQuestion, heritageTopic, portalBlocks } from "@/lib/portal";
import { useGoal } from "./goals";
import { usePizon } from "./store";

const ONE_HOUR = 60 * 60 * 1000;

// Live web search only, run when the tab opens: no notice or estate is ever written into the app.
export function HeritageNotices(): ReactElement {
  const ask = useServerFn(askPortal);
  const go = useGoal();
  const { askLinaAbout } = usePizon();
  const search = useQuery({
    queryKey: ["heritage-notices"],
    queryFn: () => ask({ data: { query: heritageTopic.query } }),
    staleTime: ONE_HOUR,
    retry: false,
  });
  const answer = search.data?.answer ?? null;
  const busy = search.isFetching;

  return (
    <div className="mt-4" data-testid="heritage-notices" aria-live="polite">
      <div className="panel p-5">
        <p className="text-sm leading-6 text-muted-foreground">{HERITAGE_INTRO}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            type="button"
            className="h-11 text-sm"
            onClick={() => {
              go("heir");
            }}
          >
            Sou Herdeiro: conferir o meu caso
            <ArrowRight />
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 text-sm"
            disabled={busy}
            onClick={() => {
              void search.refetch();
            }}
          >
            <RefreshCw />
            Buscar de novo
          </Button>
        </div>
      </div>

      {busy && (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle size={18} className="animate-spin text-primary" />
          Buscando editais e notícias na internet… isso pode levar alguns segundos.
        </p>
      )}
      {!busy && answer === null && (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {search.data?.error ?? "Não consegui buscar agora. Tente de novo em instantes."}
        </p>
      )}
      {!busy && answer !== null && (
        <>
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {portalBlocks(answer).map((block) => (
              <article key={block.heading} className="panel flex min-w-0 flex-col rounded-xl p-5">
                <h3 className="text-base font-medium leading-6">{block.heading}</h3>
                {block.body !== "" && (
                  <p className="mt-2 mb-auto whitespace-pre-line text-sm leading-6 text-muted-foreground">
                    {block.body}
                  </p>
                )}
                <Button
                  type="button"
                  variant="outline"
                  className="mt-4 h-11 text-sm"
                  onClick={() => {
                    askLinaAbout(heritageQuestion(block.heading));
                  }}
                >
                  <MessageCircleQuestion />
                  Perguntar à Lina
                </Button>
              </article>
            ))}
          </div>
          <p className="mt-4 text-xs leading-5 text-muted-foreground">{PORTAL_NOTE}</p>
        </>
      )}
    </div>
  );
}
