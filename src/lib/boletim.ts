import { z } from "zod";

// Boletim Oficial & Gazeta Cartorial: feeds, relevance, themes and the curated reserve are
// data here, so a new source or reserve item is one entry.

export const BOLETIM_TITLE = "Gazeta Cartorial & Boletim Jurídico";
export const BOLETIM_BADGE = "ATUALIZAÇÃO HORÁRIA · FONTES OFICIAIS";
export const CARD_COUNT = 4;
export const EDITION_LIMIT = 16;
// Low cap so the carousel spans many sources instead of a few busy ones.
export const PER_SOURCE = 3;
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
  // Sources outside Brazil that publish in English or Spanish: filtered by `worldTopics`, and
  // the tag says the language, because the headline stays as the source wrote it.
  foreign?: true;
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
  },
  { tag: "ARPEN BRASIL · REGISTRO CIVIL", url: "https://arpenbrasil.org.br/feed/", always: true },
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
  // State notary and registry entities: they also publish events, so the topic filter applies.
  { tag: "CNB/RJ · TABELIONATO DE NOTAS", url: "https://www.cnbrj.org.br/feed/", always: false },
  { tag: "SINOREG/SP · CARTÓRIOS", url: "https://www.sinoregsp.org.br/feed/", always: false },
  { tag: "RIB/MG · REGISTRO DE IMÓVEIS", url: "https://www.corimg.org/feed/", always: false },
  { tag: "ANOREG/PR · CARTÓRIOS", url: "https://www.anoregpr.org.br/feed/", always: false },
  { tag: "ANOREG/RS · CARTÓRIOS", url: "https://www.anoregrs.org.br/feed/", always: false },
  { tag: "ANOREG/BA · CARTÓRIOS", url: "https://www.anoregba.org.br/feed/", always: false },
  { tag: "ANOREG/MT · CARTÓRIOS", url: "https://www.anoregmt.org.br/novo/feed/", always: false },
  { tag: "ANOREG/CE · CARTÓRIOS", url: "https://www.anoregce.org.br/feed/", always: false },
  { tag: "ANOREG/PB · CARTÓRIOS", url: "https://www.anoregpb.org.br/feed/", always: false },
  { tag: "ANOREG/MA · CARTÓRIOS", url: "https://www.anoregma.org.br/feed/", always: false },
  { tag: "ANOREG/AM · CARTÓRIOS", url: "https://www.anoregam.org.br/feed/", always: false },
  { tag: "ANOREG/MS · CARTÓRIOS", url: "https://www.anoregms.org.br/feed/", always: false },
  { tag: "TJBA · TRIBUNAL DE JUSTIÇA", url: "https://www.tjba.jus.br/portal/feed/", always: false },
  {
    tag: "CÂMARA · ADMINISTRAÇÃO PÚBLICA",
    url: "https://www.camara.leg.br/noticias/rss/dinamico/ADMINISTRACAO-PUBLICA",
    always: false,
  },
  {
    tag: "CÂMARA · DIREITOS HUMANOS",
    url: "https://www.camara.leg.br/noticias/rss/dinamico/DIREITOS-HUMANOS",
    always: false,
  },
  { tag: "ANOREG/DF · CARTÓRIOS", url: "https://anoregdf.org.br/feed/", always: false },
  { tag: "CNB/ES · TABELIONATO DE NOTAS", url: "https://cnbes.org.br/feed/", always: false },
  { tag: "CNB/AM · TABELIONATO DE NOTAS", url: "https://www.cnbam.org.br/feed/", always: false },
  // Outside Brazil: international bodies and official notary councils.
  {
    tag: "ONU NEWS · DIREITO",
    url: "https://news.un.org/feed/subscribe/pt/news/topic/law-and-crime-prevention/feed/rss.xml",
    always: false,
  },
  { tag: "PORTUGAL · CONSELHO DA MAGISTRATURA", url: "https://www.csm.org.pt/feed/", always: false },
  {
    tag: "PARLAMENTO EUROPEU · EM INGLÊS",
    url: "https://www.europarl.europa.eu/rss/committee/juri/pt.xml",
    always: false,
    foreign: true,
  },
  {
    tag: "HAIA · CONFERÊNCIA HCCH · EM INGLÊS",
    url: "https://www.hcch.net/en/news-archive/rss",
    always: false,
    foreign: true,
  },
  {
    tag: "NOTÁRIOS DA EUROPA · EM INGLÊS",
    url: "https://www.notariesofeurope.eu/en/feed/",
    always: false,
    foreign: true,
  },
  {
    tag: "REGISTROS DE IMÓVEIS DA EUROPA · EM INGLÊS",
    url: "https://www.elra.eu/feed/",
    always: false,
    foreign: true,
  },
  {
    tag: "NOTARIADO INTERNACIONAL · EM ESPANHOL",
    url: "https://www.onpi.org.ar/feed/",
    always: false,
    foreign: true,
  },
  {
    tag: "NOTARIADO ARGENTINO · EM ESPANHOL",
    url: "https://www.cfna.org.ar/feed/",
    always: false,
    foreign: true,
  },
  {
    tag: "NOTÁRIOS DO CHILE · EM ESPANHOL",
    url: "https://www.notariosyconservadores.cl/feed/",
    always: false,
    foreign: true,
  },
];

// Reserve that completes the carousel after the feed items. Every entry was checked against
// its official page; untimed entries carry noon (Brasília) so the day never shifts. Keep the
// list newest first.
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
    source: "STJ · SUPERIOR TRIBUNAL DE JUSTIÇA",
    title: "STJ afasta usucapião extraordinária de imóvel ocupado por descendente",
    summary:
      "Morar por muitos anos em um imóvel da herança ainda não partilhada não basta para virar dono: é preciso provar a posse como proprietário, decidiu a Quarta Turma.",
    url: "https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias/2026/30092026-Ocupacao-prolongada-de-imovel-por-herdeiro-nao-basta-para-usucapiao.aspx",
    publishedAt: "2026-09-30T15:00:00.000Z",
    timed: false,
    theme: "imoveis",
    curated: true,
  },
  {
    source: "STJ · SUPERIOR TRIBUNAL DE JUSTIÇA",
    title: "STJ valida partilha amigável com divisão desigual dos quinhões",
    summary:
      "Herdeiros maiores e capazes podem combinar partes diferentes da herança, desde que haja cessão de direitos; o juiz confere apenas a regularidade e a vontade livre de cada um.",
    url: "https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias/2026/06072026-E-possivel-partilha-amigavel-com-divisao-desigual-dos-quinhoes-hereditarios--decide-Terceira-Turma.aspx",
    publishedAt: "2026-07-06T15:00:00.000Z",
    timed: false,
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
  {
    source: "CONGRESSO NACIONAL · SENADO",
    title: "Aprovada na Câmara, regulamentação da reforma tributária vai a sanção",
    summary:
      "O PLP 108/2024 também uniformiza o limite do ITCMD, o imposto sobre heranças e doações, e prevê a cobrança por faixas em vez da alíquota máxima automática.",
    url: "https://www12.senado.leg.br/noticias/materias/2025/12/18/aprovada-na-camara-regulamentacao-da-reforma-tributaria-vai-a-sancao",
    publishedAt: "2025-12-18T19:39:00.000Z",
    timed: true,
    theme: "financas",
    curated: true,
  },
  {
    source: "CNJ",
    title: "CNJ autoriza inventário e partilha extrajudicial mesmo com menores de idade",
    summary:
      "Inventário, partilha e divórcio consensuais podem ser feitos em cartório mesmo com herdeiros menores ou incapazes, se houver consenso; a escritura segue para o Ministério Público.",
    url: "https://www.cnj.jus.br/cnj-autoriza-divorcio-inventario-e-partilha-extrajudicial-mesmo-com-menores-de-idade/",
    publishedAt: "2024-08-20T15:00:00.000Z",
    timed: false,
    theme: "notarial",
    curated: true,
  },
];

const topics =
  /cart[oó]rio|tabeli|notari|registro civil|registro de im[oó]ve|registrador|sucess[aã]o|sucess[oõ]es|sucess[oó]ri|heran[cç]a|herdeir|testament|invent[aá]rio|partilha|usucapi|escritura|emolument|extrajudicial|apostila|certid[aãoõ]|c[oó]digo civil|uni[aã]o est[aá]vel|regulariza[cç][aã]o fundi[aá]ria|lgpd|itcmd|esp[oó]lio|mea[cç][aã]o|arrolamento|quinh[aãoõ]|heredit[aá]ri|cola[cç][aã]o de bens|regime de bens|pacto antenupcial|censec|e-notariado|alvar[aá] judicial/giu;

// A headline on the subject is enough; a long text must touch it at least twice, so a
// passing mention in an unrelated story does not count.
export function isRelevant(title: string, text: string): boolean {
  const inTitle = title.match(topics) !== null;
  const inText = new Set((text.match(topics) ?? []).map((term) => term.toLowerCase()));
  return inTitle || inText.size >= 2;
}

// The same subjects in English and Spanish, for the sources outside Brazil.
const worldTopics =
  /inherit|probate|\bheirs?\b|\bwills?\b|succession|\bestates?\b|notar|apostille|e-app|land regist|herencia|hereder|testament|sucesi[oó]n|sucesor|escritura|registro civil|registro de la propiedad/giu;

export function isWorldRelevant(title: string, text: string): boolean {
  const inTitle = title.match(worldTopics) !== null;
  const inText = new Set((text.match(worldTopics) ?? []).map((term) => term.toLowerCase()));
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
      (source.always ||
        (source.foreign === true ? isWorldRelevant(title, text) : isRelevant(title, text)))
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

const succession =
  /heran[cç]a|herdeir|invent[aá]ri|testament|partilha|sucess[aã]o|sucess[oõ]es|sucess[oó]ri|itcmd|esp[oó]lio|mea[cç][aã]o|quinh[aãoõ]|heredit[aá]ri|usucapi|inherit|probate|\bheirs?\b|\bwills?\b|succession|herencia|hereder|sucesi[oó]n/iu;

// The carousel is about inheritance first: news on heirs, inventories and wills opens it.
export function aboutSuccession(item: NewsItem): boolean {
  return succession.test(`${item.title} ${item.summary}`);
}

function successionFirst(items: Array<NewsItem>): Array<NewsItem> {
  const ordered = newestFirst(items);
  return [
    ...ordered.filter((item) => aboutSuccession(item)),
    ...ordered.filter((item) => !aboutSuccession(item)),
  ];
}

// Inheritance news first, then the rest, each newest first, with a cap per source; the curated reserve then completes the
// carousel, so it stays full when the feeds are down or bring too little.
export function composeEdition(found: Array<NewsItem>): Array<NewsItem> {
  const edition: Array<NewsItem> = [];
  const perSource = new Map<string, number>();
  for (const item of successionFirst(found)) {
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
