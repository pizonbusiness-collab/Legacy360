import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactElement } from "react";
import { useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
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
  assignPhotos,
  linaQuestion,
  minutesToNextSync,
  newsDate,
  syncTime,
} from "@/lib/boletim";
import type { Edition, ThemedPhoto } from "@/lib/boletim";
import { loadEdition } from "@/lib/boletim-store";
import { SHOWCASE_LABEL } from "@/lib/showcase";
import notarial1 from "@/assets/gazeta-notarial-1.jpg.asset.json";
import notarial2 from "@/assets/gazeta-notarial-2.jpg.asset.json";
import notarial3 from "@/assets/gazeta-notarial-3.jpg.asset.json";
import notarial4 from "@/assets/gazeta-notarial-4.jpg.asset.json";
import justica1 from "@/assets/gazeta-justica-1.jpg.asset.json";
import justica2 from "@/assets/gazeta-justica-2.jpg.asset.json";
import justica3 from "@/assets/gazeta-justica-3.jpg.asset.json";
import justica4 from "@/assets/gazeta-justica-4.jpg.asset.json";
import imoveis1 from "@/assets/gazeta-imoveis-1.jpg.asset.json";
import imoveis2 from "@/assets/gazeta-imoveis-2.jpg.asset.json";
import imoveis3 from "@/assets/gazeta-imoveis-3.jpg.asset.json";
import imoveis4 from "@/assets/gazeta-imoveis-4.jpg.asset.json";
import financas1 from "@/assets/gazeta-financas-1.jpg.asset.json";
import financas2 from "@/assets/gazeta-financas-2.jpg.asset.json";
import financas3 from "@/assets/gazeta-financas-3.jpg.asset.json";
import financas4 from "@/assets/gazeta-financas-4.jpg.asset.json";
import { HeritageNotices } from "./heritage";
import { usePizon } from "./store";

// Sixteen illustrations for at most sixteen cards, so none repeats; add photos before raising EDITION_LIMIT.
const photoPool: Array<ThemedPhoto> = [
  { theme: "notarial", url: notarial1.url, alt: "Caneta-tinteiro assinando uma escritura com selo de cera" },
  { theme: "notarial", url: notarial2.url, alt: "Carimbo notarial marcando um selo em relevo no papel" },
  { theme: "notarial", url: notarial3.url, alt: "Estantes com livros antigos de registro em um arquivo" },
  { theme: "notarial", url: notarial4.url, alt: "Aperto de mãos sobre um acordo de família assinado" },
  { theme: "justica", url: justica1.url, alt: "Colunas de um tribunal vistas de baixo ao anoitecer" },
  { theme: "justica", url: justica2.url, alt: "Balança da justiça de bronze sobre a mesa" },
  { theme: "justica", url: justica3.url, alt: "Plenário legislativo vazio com fileiras de assentos" },
  { theme: "justica", url: justica4.url, alt: "Código de leis aberto com óculos de leitura" },
  { theme: "imoveis", url: imoveis1.url, alt: "Entrega das chaves de uma casa diante da porta" },
  { theme: "imoveis", url: imoveis2.url, alt: "Vista aérea de um bairro de casas em morro ao anoitecer" },
  { theme: "imoveis", url: imoveis3.url, alt: "Plantas de arquitetura com a maquete de uma casa" },
  { theme: "imoveis", url: imoveis4.url, alt: "Fachada de prédios residenciais à noite" },
  { theme: "financas", url: financas1.url, alt: "Pilhas de moedas e caneta ao lado de um livro-caixa" },
  { theme: "financas", url: financas2.url, alt: "Computador com gráficos de barras ao lado de um café" },
  { theme: "financas", url: financas3.url, alt: "Porta de cofre de banco entreaberta" },
  { theme: "financas", url: financas4.url, alt: "Mãos organizando recibos e pastas em uma caixa de arquivo" },
];

const gazetteTabs = [
  { id: "news", label: "Notícias do cartório" },
  { id: "heritage", label: SHOWCASE_LABEL },
] as const;
type GazetteTab = (typeof gazetteTabs)[number]["id"];

const SLIDE_MS = 6000;
const CARD_GAP = 20;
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

export function BoletimSection(): ReactElement {
  const edition = useEdition();
  const minutes = useMinutesToSync();
  const { askLinaAbout } = usePizon();
  const data = edition.data;
  const items = data?.items ?? [];
  const pictures = assignPhotos(items, photoPool);
  const track = useRef<HTMLDivElement>(null);
  // Starts on its own at the user's request; the pause button stays for whoever wants it still.
  const [playing, setPlaying] = useState(true);
  const [tab, setTab] = useState<GazetteTab>("news");
  const news = tab === "news";
  const count = items.length;

  function slide(direction: number): void {
    const box = track.current;
    if (box === null) {
      return;
    }
    const card = box.firstElementChild?.getBoundingClientRect().width ?? box.clientWidth;
    const atEnd = box.scrollLeft + box.clientWidth >= box.scrollWidth - 4;
    const atStart = box.scrollLeft <= 4;
    if (direction > 0 && atEnd) {
      box.scrollTo({ left: 0, behavior: "smooth" });
    } else if (direction < 0 && atStart) {
      box.scrollTo({ left: box.scrollWidth, behavior: "smooth" });
    } else {
      box.scrollBy({ left: direction * (card + CARD_GAP), behavior: "smooth" });
    }
  }

  useEffect(() => {
    const timer =
      playing && news && count > 0
        ? window.setInterval(() => {
            const box = track.current;
            if (box === null || box.matches(":hover") || box.contains(document.activeElement)) {
              return;
            }
            const card = box.firstElementChild?.getBoundingClientRect().width ?? box.clientWidth;
            const atEnd = box.scrollLeft + box.clientWidth >= box.scrollWidth - 4;
            box.scrollTo({
              left: atEnd ? 0 : box.scrollLeft + card + CARD_GAP,
              behavior: "smooth",
            });
          }, SLIDE_MS)
        : null;
    return (): void => {
      if (timer !== null) {
        window.clearInterval(timer);
      }
    };
  }, [playing, news, count]);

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

      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Seções da Gazeta" data-lina-clear="">
        {gazetteTabs.map((item) => (
          <Button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            variant={tab === item.id ? "default" : "outline"}
            className="h-11 text-sm"
            onClick={() => {
              setTab(item.id);
            }}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {!news && <HeritageNotices />}
      {news && count > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <p className="mr-auto text-sm text-muted-foreground">
            {String(count)} notícias em carrossel automático
          </p>
          <Button
            type="button"
            variant="outline"
            className="h-11 text-sm"
            onClick={() => {
              setPlaying(!playing);
            }}
          >
            {playing ? <Pause /> : <Play />}
            {playing ? "Pausar carrossel" : "Rodar carrossel"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11"
            aria-label="Notícias anteriores"
            onClick={() => {
              slide(-1);
            }}
          >
            <ChevronLeft />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11"
            aria-label="Próximas notícias"
            onClick={() => {
              slide(1);
            }}
          >
            <ChevronRight />
          </Button>
        </div>
      )}
      {news && count > 0 && (
        <div ref={track} className="gazette-carousel mt-4" data-testid="gazette-carousel">
          {items.map((item, index) => (
            <article key={item.url} className="panel flex min-w-0 flex-col overflow-hidden rounded-xl">
              <figure className="relative">
                <img
                  src={pictures[index]?.url}
                  alt={pictures[index]?.alt ?? ""}
                  width={960}
                  height={540}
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
      {news && (
        <p className="mt-4 text-xs leading-5 text-muted-foreground">
          Manchetes e resumos vêm das próprias fontes; as fotos são ilustrativas. Confirme sempre na
          fonte oficial.
        </p>
      )}
    </section>
  );
}

export function BoletimTicker(): ReactElement | null {
  const edition = useEdition();
  const [choice, setChoice] = useState<boolean | null>(null);
  // Starts on its own at the user's request; the pause button stays for whoever wants it still.
  const playing = choice ?? true;
  const items = edition.data?.items ?? [];
  if (items.length === 0) {
    return null;
  }
  const copies = playing ? [false, true] : [false];

  return (
    <aside
      className="gazette-ticker"
      aria-label="Manchetes da Gazeta Cartorial"
      data-lina-tip="portal"
    >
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
      <Button
        type="button"
        variant="outline"
        className="gazette-toggle"
        aria-label={playing ? "Pausar manchetes" : "Rodar manchetes"}
        aria-pressed={!playing}
        title={playing ? "Pausar manchetes" : "Rodar manchetes"}
        onClick={() => {
          setChoice(!playing);
        }}
      >
        {playing ? <Pause size={13} /> : <Play size={13} />}
        <span className="gazette-toggle-label">{playing ? "Pausar manchetes" : "Rodar manchetes"}</span>
      </Button>
    </aside>
  );
}
