import { useState, useSyncExternalStore } from "react";
import type { ReactElement } from "react";
import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import {
  ArrowUpRight,
  MessageCircleQuestion,
  Newspaper,
  Pause,
  Play,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  BOLETIM_BADGE,
  BOLETIM_TITLE,
  CARD_COUNT,
  linaQuestion,
  minutesToNextSync,
  newsDate,
  syncTime,
} from "@/lib/boletim";
import type { Edition, NewsTheme } from "@/lib/boletim";
import { loadEdition } from "@/lib/boletim-store";
import photoNotarial from "@/assets/boletim-notarial.jpg.asset.json";
import photoJustica from "@/assets/boletim-justica.jpg.asset.json";
import photoImoveis from "@/assets/boletim-imoveis.jpg.asset.json";
import photoFinancas from "@/assets/boletim-financas.jpg.asset.json";
import { usePizon } from "./store";

const photos: Record<NewsTheme, { url: string; alt: string }> = {
  notarial: { url: photoNotarial.url, alt: "Documentos notariais com caneta e selo sobre a mesa" },
  justica: { url: photoJustica.url, alt: "Martelo de juiz e balança da justiça" },
  imoveis: { url: photoImoveis.url, alt: "Chaves e planta de um imóvel diante de prédios" },
  financas: { url: photoFinancas.url, alt: "Calculadora e planilhas financeiras" },
};

const FIVE_MINUTES = 5 * 60 * 1000;

function useEdition(): UseQueryResult<Edition> {
  return useQuery({
    queryKey: ["boletim"],
    queryFn: loadEdition,
    staleTime: FIVE_MINUTES,
    refetchInterval: FIVE_MINUTES,
  });
}

function everyHalfMinute(notify: () => void): () => void {
  const timer = window.setInterval(notify, 30_000);
  return () => {
    window.clearInterval(timer);
  };
}

// Null on the server: the countdown depends on the visitor's clock.
function useMinutesToSync(): number | null {
  return useSyncExternalStore(
    everyHalfMinute,
    () => minutesToNextSync(new Date()),
    () => null,
  );
}

const reducedMotion = "(prefers-reduced-motion: reduce)";

function watchMotion(notify: () => void): () => void {
  const media = window.matchMedia(reducedMotion);
  media.addEventListener("change", notify);
  return () => {
    media.removeEventListener("change", notify);
  };
}

function usePrefersStill(): boolean {
  return useSyncExternalStore(
    watchMotion,
    () => window.matchMedia(reducedMotion).matches,
    () => true,
  );
}

export function BoletimSection(): ReactElement {
  const edition = useEdition();
  const minutes = useMinutesToSync();
  const { askLinaAbout } = usePizon();
  const data = edition.data;

  return (
    <section className="gazette-section" aria-labelledby="boletim-title" data-lina-tip="portal">
      <div className="panel p-5">
        <p className="eyebrow flex items-center gap-2 text-gold">
          <Newspaper size={14} />
          JORNAL DIGITAL DO CARTÓRIO
        </p>
        <h2 id="boletim-title" className="mt-2 text-xl font-medium leading-7">
          {BOLETIM_TITLE}
        </h2>
        <p className="boletim-seal mt-4" role="status">
          <RefreshCw size={13} className="shrink-0" />
          <span>{BOLETIM_BADGE}</span>
        </p>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          {data === undefined
            ? "Carregando o boletim…"
            : data.syncedAt === null
              ? "Aguardando a primeira leitura automática. Por enquanto, estas são notícias oficiais da base de reserva."
              : `Última leitura: ${syncTime(data.syncedAt)} (horário de Brasília) · ${String(data.feedsOk)} de ${String(data.feedsTotal)} fontes responderam.`}
          {minutes === null ? "" : ` Próxima sincronização em ${String(minutes)} min.`}
        </p>
      </div>

      {data !== undefined && (
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {data.items.slice(0, CARD_COUNT).map((item) => (
            <article key={item.url} className="panel flex min-w-0 flex-col overflow-hidden rounded-xl">
              <figure className="relative">
                <img
                  src={photos[item.theme].url}
                  alt={photos[item.theme].alt}
                  width={1280}
                  height={720}
                  loading="lazy"
                  className="h-40 w-full rounded-t-xl object-cover"
                />
                <figcaption className="boletim-caption">Imagem ilustrativa</figcaption>
              </figure>
              <div className="flex min-w-0 flex-1 flex-col p-5">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <span className="boletim-tag">{item.source}</span>
                  <time dateTime={item.publishedAt} className="text-muted-foreground">
                    {newsDate(item)}
                  </time>
                  {item.curated && <span className="text-muted-foreground">Base de reserva</span>}
                </p>
                <h3 className="mt-3 line-clamp-2 text-base font-medium leading-6">{item.title}</h3>
                <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">
                  {item.summary}
                </p>
                <div className="mt-auto flex flex-col gap-2 pt-4">
                  <Button asChild className="h-11 text-sm">
                    <a href={item.url} target="_blank" rel="noopener noreferrer">
                      Ler na fonte
                      <ArrowUpRight />
                    </a>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 text-sm"
                    onClick={() => {
                      askLinaAbout(linaQuestion(item));
                    }}
                  >
                    <MessageCircleQuestion />
                    Perguntar à Lina
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
      <p className="mt-4 text-xs leading-5 text-muted-foreground">
        Manchetes e resumos vêm das próprias fontes; as fotos são ilustrativas. Confirme sempre na
        fonte oficial.
      </p>
    </section>
  );
}

export function BoletimTicker(): ReactElement | null {
  const edition = useEdition();
  const still = usePrefersStill();
  const [choice, setChoice] = useState<boolean | null>(null);
  const playing = choice ?? !still;
  const items = edition.data?.items ?? [];
  if (items.length === 0) {
    return null;
  }
  const copies = playing ? [false, true] : [false];

  return (
    <aside className="gazette-ticker" aria-label="Manchetes da Gazeta Cartorial">
      <span className="flex items-center gap-1.5 font-semibold text-gold">
        <Newspaper size={13} />
        GAZETA
      </span>
      <div className="gazette-window" data-playing={playing}>
        <ul className="gazette-track">
          {copies.map((copy) =>
            items.map((item) => (
              <li key={`${String(copy)}-${item.url}`} aria-hidden={copy ? true : undefined}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={copy ? -1 : undefined}
                >
                  <span className="text-primary">{item.source}</span> · {item.title}
                </a>
              </li>
            )),
          )}
        </ul>
      </div>
      <button
        type="button"
        className="gazette-toggle"
        onClick={() => {
          setChoice(!playing);
        }}
      >
        {playing ? <Pause size={13} /> : <Play size={13} />}
        {playing ? "Pausar manchetes" : "Rodar manchetes"}
      </button>
    </aside>
  );
}
