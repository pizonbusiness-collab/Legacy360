import { describe, expect, it } from "vitest";
import {
  CARD_COUNT,
  composeEdition,
  curatedNews,
  editionFrom,
  feedSources,
  isRelevant,
  linaQuestion,
  minutesToNextSync,
  parseFeed,
} from "@/lib/boletim";
import type { FeedSource, NewsItem } from "@/lib/boletim";

const general: FeedSource = { tag: "CONJUR", url: "https://example.com/rss", always: false };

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

  it("usa a base curada quando os feeds estão indisponíveis", () => {
    const edition = composeEdition([]);
    expect(edition).toHaveLength(CARD_COUNT);
    expect(edition.every((item) => item.curated)).toBe(true);
    expect(edition[0]?.url).toBe(curatedNews[0]?.url);
  });

  it("completa os quatro cards com a base curada quando chegam poucas notícias", () => {
    const edition = composeEdition([fresh("CONJUR", 1)]);
    expect(edition).toHaveLength(CARD_COUNT);
    expect(edition[0]?.curated).toBe(false);
    expect(edition.filter((item) => item.curated)).toHaveLength(CARD_COUNT - 1);
  });

  it("mostra no máximo duas notícias por fonte, da mais nova para a mais antiga", () => {
    const edition = composeEdition([1, 2, 3, 4].map((index) => fresh("CONJUR", index)));
    expect(edition.filter((item) => !item.curated).map((item) => item.title)).toEqual([
      "Notícia CONJUR 4",
      "Notícia CONJUR 3",
    ]);
  });

  it("mostra a base curada enquanto não há leitura automática guardada", () => {
    expect(editionFrom(null).syncedAt).toBeNull();
    expect(editionFrom(null).items).toHaveLength(CARD_COUNT);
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
