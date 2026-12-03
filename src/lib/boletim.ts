import { z } from "zod";

// Boletim Oficial & Gazeta Cartorial: feeds, relevance, themes and the curated reserve are
// data here, so a new source or reserve item is one entry.

export const BOLETIM_TITLE = "Gazeta Cartorial & Boletim Jurídico";
export const BOLETIM_BADGE = "ATUALIZAÇÃO HORÁRIA · FONTES OFICIAIS";
export const CARD_COUNT = 4;
export const EDITION_LIMIT = 16;
export const PER_SOURCE = 6;
const SUMMARY_LIMIT = 220;
const QUESTION_LIMIT = 600;

const themeSchema = z.enum(["notarial", "justica", "imoveis", "financas"]);
export type NewsTheme = z.infer<typeof themeSchema>;

export const newsItemSchema = z.object({
  source: z.string().min(1),
  title: z.string().min(1),
  summary: z.string(),
  url: z.string().startsWith("https://"),
  publishedAt: z.string().min(1),
  timed: z.boolean(),
  theme: themeSchema,
  curated: z.boolean(),
});
export type NewsItem = z.infer<typeof newsItemSchema>;

export interface FeedSource {
  tag: string;
  url: string;
  // Sources that only publish notary news skip the keyword filter.
  always: boolean;
}

// Public bodies and official notary entities only, each feed checked live before it was added.
// Cards carry headline, short excerpt, credit and link: never the full text.
export const feedSources: Array<FeedSource> = [
  { tag: "ANOREG/BR · CARTÓRIOS", url: "https://www.anoreg.org.br/site/feed/", always: true },
  { tag: "CONJUR", url: "https://www.conjur.com.br/rss.xml", always: false },
  {
    tag: "CONGRESSO NACIONAL · SENADO",
    url: "https://www12.senado.leg.br/noticias/feed/todasnoticias/RSS",
    always: false,
  },
  {
    tag: "CONGRESSO NACIONAL · CÂMARA",
    url: "https://www.camara.leg.br/noticias/rss/ultimas-noticias",
    always: false,
  },
  {
    tag: "AGÊNCIA BRASIL · JUSTIÇA",
    url: "https://agenciabrasil.ebc.com.br/rss/justica/feed.xml",
    always: false,
  },  { tag: "ARPEN BRASIL · REGISTRO CIVIL", url: "https://arpenbrasil.org.br/feed/", always: true },
  { tag: "STF · SUPREMO TRIBUNAL FEDERAL", url: "https://noticias.stf.jus.br/feed/", always: false },
  {
    tag: "TJPR · TRIBUNAL DE JUSTIÇA",
    url: "https://www.tjpr.jus.br/noticias/-/asset_publisher/9jZB/rss",
    always: false,
  },
  {
    tag: "CÂMARA · DIREITO E JUSTIÇA",
    url: "https://www.camara.leg.br/noticias/rss/dinamico/DIREITO-E-JUSTICA",
    always: false,
  },
  {
    tag: "CÂMARA · CIDADES",
    url: "https://www.camara.leg.br/noticias/rss/dinamico/CIDADES",
    always: false,
  },
  {
    tag: "AGÊNCIA BRASIL · GERAL",
    url: "https://agenciabrasil.ebc.com.br/rss/geral/feed.xml",
    always: false,
  },
  {
    tag: "AGÊNCIA BRASIL · ECONOMIA",
    url: "https://agenciabrasil.ebc.com.br/rss/economia/feed.xml",
    always: false,
  },
  {
    tag: "AGÊNCIA BRASIL · DIREITOS HUMANOS",
    url: "https://agenciabrasil.ebc.com.br/rss/direitos-humanos/feed.xml",
    always: false,
  },
];

// Reserve that completes the carousel after the feed items. Every entry was checked against
// its official page; untimed entries carry noon (Brasília) so the day never shifts.
export const curatedNews: Array<NewsItem> = [
  {
    source: "CONGRESSO NACIONAL · SENADO",
    title: "Comissão define próximos passos para análise da reforma do Código Civil",
    summary:
      "O PL 4/2025, que atualiza regras de família e sucessões, deve ter o relatório final votado no primeiro semestre de 2027, após novas audiências públicas.",
    url: "https://www12.senado.leg.br/noticias/materias/2026/11/18/comissao-define-proximos-passos-para-analise-da-reforma-do-codigo-civil",
    publishedAt: "2026-11-18T21:24:00.000Z",
    timed: true,
    theme: "justica",
    curated: true,
  },
  {
    source: "CNJ · REGISTRO DE IMÓVEIS",
    title:
      "Tribunal piauiense entrega registros de imóveis durante a Semana Solo Seguro — Favela e Comunidades",
    summary:
      "O mutirão nacional do CNJ, de 25 a 29 de maio, regularizou 1.050 moradias em Novo Santo Antônio (PI) e entregou mais de 200 registros de imóveis em Teresina.",
    url: "https://www.cnj.jus.br/tribunal-piauiense-entrega-registros-de-imoveis-durante-a-semana-solo-seguro-favela-e-comunidades/",
    publishedAt: "2026-06-03T15:00:00.000Z",
    timed: false,
    theme: "imoveis",
    curated: true,
  },
  {
    source: "GOV.BR · RECEITA FEDERAL",
    title: "Receita Federal lança Manual de Orientações Tributárias para Cartórios",
    summary:
      "A publicação reúne as obrigações tributárias de notários e registradores, como carnê-leão, Livro Caixa e repasses legais, em parceria com a Corregedoria Nacional de Justiça.",
    url: "https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/abril/receita-federal-lanca-manual-de-orientacoes-tributarias-para-cartorios",
    publishedAt: "2026-04-30T11:08:00.000Z",
    timed: true,
    theme: "financas",
    curated: true,
  },
  {
    source: "CNN BRASIL",
    title: "Número de testamentos bateu recorde no Brasil em 2025",
    summary:
      "Os Cartórios de Notas registraram 38.740 testamentos em 2025, alta de 21% desde 2020; o ato já pode ser feito online pela plataforma e-Notariado.",
    url: "https://www.cnnbrasil.com.br/nacional/brasil/numero-de-testamentos-bateu-recorde-no-brasil-em-2025/",
    publishedAt: "2026-02-06T15:37:00.000Z",
    timed: true,
    theme: "notarial",
    curated: true,
  },
  {
    source: "CNJ",
    title: "Resolução CNJ nº 670/2025 altera as regras de transparência dos cartórios",
    summary:
      "Os cartórios divulgam todo mês as receitas e despesas públicas no campo “Transparência”; o acesso à parcela privada exige pedido fundamentado à corregedoria, respeitando a LGPD.",
    url: "https://atos.cnj.jus.br/files/original14485320260108695fc3d5a4efc.pdf",
    publishedAt: "2025-12-23T15:00:00.000Z",
    timed: false,
    theme: "notarial",
    curated: true,
  },
];

const topics =
  /cart[oó]rio|tabeli|notari|registro civil|registro de im[oó]ve|registrador|sucess[aã]o|sucess[oõ]es|sucess[oó]ri|heran[cç]a|herdeir|testament|invent[aá]rio|partilha|usucapi|escritura|emolument|extrajudicial|apostila|certid[aãoõ]|c[oó]digo civil|uni[aã]o est[aá]vel|regulariza[cç][aã]o fundi[aá]ria|lgpd/giu;

// A headline on the subject is enough; a long text must touch it at least twice, so a
// passing mention in an unrelated story does not count.
export function isRelevant(title: string, text: string): boolean {
  const inTitle = title.match(topics) !== null;
  const inText = new Set((text.match(topics) ?? []).map((term) => term.toLowerCase()));
  return inTitle || inText.size >= 2;
}

const themeRules: Array<{ theme: NewsTheme; pattern: RegExp }> = [
  { theme: "imoveis", pattern: /im[oó]ve|imobili|fundi[aá]ri|usucapi|matr[ií]cula|moradia/iu },
  {
    theme: "financas",
    pattern: /tribut|imposto|receita federal|emolument|itcmd|\btaxas?\b|or[cç]ament/iu,
  },
  {
    theme: "notarial",
    pattern:
      /testament|escritura|tabeli|notari|cart[oó]rio|invent[aá]rio|heran[cç]a|certid|apostila|registro civil/iu,
  },
];

export function themeOf(text: string): NewsTheme {
  return themeRules.find((rule) => rule.pattern.test(text))?.theme ?? "justica";
}

const namedEntities = new Map([
  ["amp", "&"],
  ["lt", "<"],
  ["gt", ">"],
  ["quot", '"'],
  ["apos", "'"],
  ["nbsp", " "],
  ["hellip", "…"],
  ["ndash", "–"],
  ["mdash", "—"],
  ["ordm", "º"],
  ["ordf", "ª"],
]);
const accents = new Map([
  ["acute", "\u0301"],
  ["grave", "\u0300"],
  ["circ", "\u0302"],
  ["tilde", "\u0303"],
  ["cedil", "\u0327"],
  ["uml", "\u0308"],
]);
const LAST_CODE_POINT = 1_114_111;

function decodeEntities(text: string): string {
  return text.replaceAll(/&(#x?[0-9a-f]+|[a-z]+);/giu, (whole: string, code: string) => {
    if (code.startsWith("#")) {
      const hex = code.charAt(1).toLowerCase() === "x";
      const point = hex ? Number.parseInt(code.slice(2), 16) : Math.trunc(Number(code.slice(1)));
      return Number.isInteger(point) && point > 0 && point <= LAST_CODE_POINT
        ? String.fromCodePoint(point)
        : whole;
    }
    const accented = /^([a-z])(acute|grave|circ|tilde|cedil|uml)$/iu.exec(code);
    const mark = accents.get(accented?.[2]?.toLowerCase() ?? "");
    if (accented?.[1] !== undefined && mark !== undefined) {
      return `${accented[1]}${mark}`.normalize("NFC");
    }
    return namedEntities.get(code.toLowerCase()) ?? whole;
  });
}

function withoutCdata(raw: string): string {
  return raw.replaceAll("<![CDATA[", "").replaceAll("]]>", "");
}

export function plainText(raw: string): string {
  const unescaped = decodeEntities(withoutCdata(raw)).replaceAll(/<[^>]*>/gu, " ");
  return decodeEntities(unescaped).replaceAll(/\s+/gu, " ").trim();
}

function shorten(text: string): string {
  const [body = ""] = text.split(/\s*(?:…|\.\.\.)?\s*(?:Continue reading|O post )/u);
  const clean = body.trim();
  if (clean.length <= SUMMARY_LIMIT) {
    return clean;
  }
  const cut = clean.slice(0, SUMMARY_LIMIT);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : SUMMARY_LIMIT).replace(/[\s,;:.]+$/u, "")}…`;
}

function tagValue(block: string, name: string): string {
  return new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "u").exec(block)?.[1] ?? "";
}

function cleanLink(raw: string): string | null {
  try {
    const link = new URL(decodeEntities(withoutCdata(raw)).trim());
    for (const key of Array.from(link.searchParams.keys())) {
      if (key.startsWith("utm_")) {
        link.searchParams.delete(key);
      }
    }
    return link.protocol === "https:" ? link.toString() : null;
  } catch {
    return null;
  }
}

// Reads an RSS 2.0 document without a DOM (the server runtime has none) and keeps only the
// items about notary offices, registries and succession.
export function parseFeed(xml: string, source: FeedSource): Array<NewsItem> {
  const found: Array<NewsItem> = [];
  for (const match of xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gu)) {
    const block = match[0];
    const title = plainText(tagValue(block, "title"));
    const text = plainText(tagValue(block, "description"));
    const url = cleanLink(tagValue(block, "link"));
    const published = Date.parse(plainText(tagValue(block, "pubDate")));
    const about = `${title} ${text}`;
    if (
      title !== "" &&
      url !== null &&
      !Number.isNaN(published) &&
      (source.always || isRelevant(title, text))
    ) {
      found.push({
        source: source.tag,
        title,
        summary: shorten(text),
        url,
        publishedAt: new Date(published).toISOString(),
        timed: true,
        theme: themeOf(about),
        curated: false,
      });
    }
  }
  return found;
}

function newestFirst(items: Array<NewsItem>): Array<NewsItem> {
  return items.toSorted((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

// Newest feed items first, with a cap per source; the curated reserve then completes the
// carousel, so it stays full when the feeds are down or bring too little.
export function composeEdition(found: Array<NewsItem>): Array<NewsItem> {
  const edition: Array<NewsItem> = [];
  const perSource = new Map<string, number>();
  for (const item of newestFirst(found)) {
    const used = perSource.get(item.source) ?? 0;
    const repeated = edition.some((other) => other.url === item.url || other.title === item.title);
    if (edition.length < EDITION_LIMIT && used < PER_SOURCE && !repeated) {
      edition.push(item);
      perSource.set(item.source, used + 1);
    }
  }
  for (const item of newestFirst(curatedNews)) {
    if (edition.length < EDITION_LIMIT && !edition.some((other) => other.url === item.url)) {
      edition.push(item);
    }
  }
  return edition;
}

export interface Edition {
  // Null until the first automatic reading is stored.
  syncedAt: string | null;
  items: Array<NewsItem>;
  feedsOk: number;
  feedsTotal: number;
}

export interface EditionRow {
  synced_at: string;
  items: unknown;
  feeds_ok: number;
  feeds_total: number;
}

export function editionFrom(row: EditionRow | null): Edition {
  const stored = z.array(newsItemSchema).safeParse(row?.items);
  if (row === null || !stored.success || stored.data.length < CARD_COUNT) {
    return { syncedAt: null, items: composeEdition([]), feedsOk: 0, feedsTotal: 0 };
  }
  return {
    syncedAt: row.synced_at,
    items: stored.data,
    feedsOk: row.feeds_ok,
    feedsTotal: row.feeds_total,
  };
}

// The reading runs at minute zero of every hour, so the wait depends only on the clock.
export function minutesToNextSync(now: Date): number {
  return 60 - now.getUTCMinutes();
}

const ZONE = "America/Sao_Paulo";

export function newsDate(item: NewsItem): string {
  const date = new Date(item.publishedAt);
  const day = date.toLocaleDateString("pt-BR", { timeZone: ZONE });
  if (!item.timed) {
    return day;
  }
  const hour = date.toLocaleTimeString("pt-BR", {
    timeZone: ZONE,
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${day} · ${hour}`;
}

export function syncTime(iso: string): string {
  const date = new Date(iso);
  return `${date.toLocaleDateString("pt-BR", { timeZone: ZONE })} às ${date.toLocaleTimeString("pt-BR", { timeZone: ZONE })}`;
}

export function linaQuestion(item: NewsItem): string {
  const question = `Explique em linguagem simples como esta notícia afeta o cidadão: "${item.title}" (${item.source}, ${newsDate(item)}). Resumo da fonte: ${item.summary}`;
  return question.slice(0, QUESTION_LIMIT);
}

export interface ThemedPhoto {
  theme: NewsTheme;
  url: string;
  alt: string;
}

// One illustration per card and never the same one twice: the first unused photo of the
// item's theme, then any unused photo; null only when the pool is smaller than the edition.
export function assignPhotos(
  items: Array<NewsItem>,
  pool: Array<ThemedPhoto>,
): Array<ThemedPhoto | null> {
  const used = new Set<string>();
  return items.map((item) => {
    const free = pool.filter((photo) => !used.has(photo.url));
    const chosen = free.find((photo) => photo.theme === item.theme) ?? free[0] ?? null;
    if (chosen !== null) {
      used.add(chosen.url);
    }
    return chosen;
  });
}
