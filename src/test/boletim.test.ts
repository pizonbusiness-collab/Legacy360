import { describe, expect, it } from "vitest";
import {
  CARD_COUNT,
  EDITION_LIMIT,
  PER_SOURCE,
  assignPhotos,
  composeEdition,
  curatedNews,
  editionFrom,
  feedSources,
  isRelevant,
  isWorldRelevant,
  linaQuestion,
  minutesToNextSync,
  parseFeed,
  themeOf,
} from "@/lib/boletim";
import type { FeedSource, NewsItem, NewsTheme } from "@/lib/boletim";

function themeOfName(name: string): NewsTheme {
  return themeOf(
    name === "imoveis"
      ? "imóvel"
      : name === "financas"
        ? "imposto"
        : name === "notarial"
          ? "testamento"
          : "julgamento",
  );
}

const general: FeedSource = { tag: "CONJUR", url: "https://example.com/rss", always: false };

function story(title: string, publishedAt: string, source: string): NewsItem {
  return {
    source,
    title,
    summary: "",
    url: `https://example.org/${encodeURIComponent(title)}`,
    publishedAt,
    timed: true,
    theme: "justica",
    curated: false,
  };
}

function fresh(source: string, index: number): NewsItem {
  return {
    source,
    title: `Notícia ${source} ${String(index)}`,
    summary: "Resumo.",
    url: `https://example.com/${source}/${String(index)}`,
    publishedAt: new Date(Date.UTC(2026, 11, 2, 10, index)).toISOString(),
    timed: true,
    theme: "justica",
    curated: false,
  };
}

describe("Boletim Oficial & Gazeta Cartorial", () => {
  it("lê do feed só as notícias sobre cartórios e sucessões", () => {
    const xml = `<rss><channel>
      <item><title><![CDATA[Novo provimento muda invent&aacute;rio em cart&#243;rio]]></title>
        <link>https://example.com/a?utm_source=rss&#038;id=7</link>
        <pubDate>Tue, 01 Dec 2026 21:18:46 +0000</pubDate>
        <description><![CDATA[<p>Herdeiros ganham prazo. &#8230; <a href="#">Continue reading</a></p>]]></description></item>
      <item><title>Campeonato de futebol começa hoje</title><link>https://example.com/b</link>
        <pubDate>Tue, 01 Dec 2026 20:00:00 +0000</pubDate><description>Esporte.</description></item>
    </channel></rss>`;
    expect(parseFeed(xml, general)).toEqual([
      {
        source: "CONJUR",
        title: "Novo provimento muda inventário em cartório",
        summary: "Herdeiros ganham prazo.",
        url: "https://example.com/a?id=7",
        publishedAt: "2026-12-01T21:18:46.000Z",
        timed: true,
        theme: "notarial",
        curated: false,
      },
    ]);
  });

  it("ignora notícia que só cita o tema de passagem no texto", () => {
    expect(isRelevant("CCJ aprova regras para engenheiros", "O registro civil foi citado.")).toBe(
      false,
    );
    expect(isRelevant("Senado debate herança digital", "")).toBe(true);
    expect(
      isRelevant("Novo provimento", "O cartório fará o inventário e a partilha dos bens."),
    ).toBe(true);
  });

  it("reconhece notícias de imposto sobre herança, espólio e meação", () => {
    expect(isRelevant("Estados discutem novas faixas do ITCMD", "")).toBe(true);
    expect(isRelevant("Tribunal decide sobre dívida do espólio", "")).toBe(true);
    expect(isRelevant("Viúva tem direito à meação, decide turma", "")).toBe(true);
    expect(isRelevant("Câmara aprova crédito para o esporte", "Texto vai ao Senado.")).toBe(false);
  });

  it("abre o carrossel com as notícias de herança, mesmo que sejam mais antigas", () => {
    const edition = composeEdition([
      story("Cartórios ganham novo sistema digital", "2026-12-04T10:00:00.000Z", "A"),
      story("STJ decide sobre habilitação de herdeiros", "2026-12-01T10:00:00.000Z", "B"),
      story("Inventário em cartório fica mais rápido", "2026-12-02T10:00:00.000Z", "C"),
    ]);
    expect(edition.slice(0, 3).map((entry) => entry.source)).toEqual(["C", "B", "A"]);
  });

  it("nas fontes de fora do Brasil, aceita só herança e cartório em inglês ou espanhol", () => {
    expect(isWorldRelevant("New rules on cross-border succession and wills", "")).toBe(true);
    expect(isWorldRelevant("Apostille: 14th International Forum on the e-APP", "")).toBe(true);
    expect(isWorldRelevant("Nueva ley de herencia y testamento digital", "")).toBe(true);
    expect(isWorldRelevant("Working Group on Insurer Insolvency meets", "Second session.")).toBe(
      false,
    );
  });

  it("toda fonte de fora do Brasil em outra língua avisa a língua na etiqueta", () => {
    const outside = feedSources.filter((source) => source.foreign === true);
    expect(outside.length).toBeGreaterThan(0);
    expect(outside.every((source) => /EM (?:INGLÊS|ESPANHOL)$/u.test(source.tag))).toBe(true);
  });

  it("cada fonte aparece uma só vez e usa endereço seguro", () => {
    const urls = feedSources.map((source) => source.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.every((url) => url.startsWith("https://"))).toBe(true);
  });

  it("usa a base curada quando os feeds estão indisponíveis", () => {
    const edition = composeEdition([]);
    expect(edition).toHaveLength(curatedNews.length);
    expect(edition.length).toBeGreaterThanOrEqual(CARD_COUNT);
    expect(edition.every((item) => item.curated)).toBe(true);
    expect(edition[0]?.url).toBe(curatedNews[0]?.url);
  });

  it("completa o carrossel com a base curada quando chegam poucas notícias", () => {
    const edition = composeEdition([fresh("CONJUR", 1)]);
    expect(edition[0]?.curated).toBe(false);
    expect(edition.filter((item) => item.curated)).toHaveLength(curatedNews.length);
  });

  it("o carrossel nunca passa do limite de cartões", () => {
    const many = ["A", "B", "C", "D"].flatMap((source) =>
      [1, 2, 3, 4, 5, 6, 7].map((index) => fresh(source, index)),
    );
    expect(composeEdition(many)).toHaveLength(EDITION_LIMIT);
  });

  it("nunca repete a ilustração entre os cartões", () => {
    const pool = ["notarial", "justica", "imoveis", "financas"].flatMap((theme) =>
      [1, 2, 3, 4].map((index) => ({
        theme: themeOfName(theme),
        url: `/${theme}-${String(index)}.jpg`,
        alt: "",
      })),
    );
    const items = Array.from({ length: EDITION_LIMIT }, (_, index) => fresh("CONJUR", index));
    const photos = assignPhotos(items, pool).map((photo) => photo?.url);
    expect(photos).not.toContain(undefined);
    expect(new Set(photos).size).toBe(EDITION_LIMIT);
    expect(photos[0]).toBe("/justica-1.jpg");
  });

  it("limita as notícias por fonte, da mais nova para a mais antiga", () => {
    const edition = composeEdition([1, 2, 3, 4, 5, 6, 7, 8].map((index) => fresh("CONJUR", index)));
    const live = edition.filter((item) => !item.curated).map((item) => item.title);
    expect(live).toHaveLength(PER_SOURCE);
    expect(live[0]).toBe("Notícia CONJUR 8");
    expect(live[1]).toBe("Notícia CONJUR 7");
  });

  it("mostra a base curada enquanto não há leitura automática guardada", () => {
    expect(editionFrom(null).syncedAt).toBeNull();
    expect(editionFrom(null).items).toHaveLength(curatedNews.length);
    const stored = editionFrom({
      synced_at: "2026-12-02T17:00:04.000Z",
      items: composeEdition([fresh("CONJUR", 1)]),
      feeds_ok: 4,
      feeds_total: feedSources.length,
    });
    expect(stored.syncedAt).toBe("2026-12-02T17:00:04.000Z");
    expect(stored.feedsOk).toBe(4);
  });

  it("conta 60 minutos para a próxima sincronização logo após a hora cheia", () => {
    expect(minutesToNextSync(new Date("2026-12-02T17:00:10Z"))).toBe(60);
    expect(minutesToNextSync(new Date("2026-12-02T17:45:00Z"))).toBe(15);
  });

  it("monta a pergunta para a Lina dentro do limite do chat", () => {
    for (const item of curatedNews) {
      const question = linaQuestion(item);
      expect(question).toContain(item.title);
      expect(question.length).toBeLessThanOrEqual(600);
    }
  });
});
