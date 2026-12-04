import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { composeEdition, editionFrom, feedSources, parseFeed } from "./boletim";
import type { Edition, FeedSource, NewsItem } from "./boletim";

export interface RefreshResult {
  items: number;
  feedsOk: number;
  feedsTotal: number;
}

const FEED_TIMEOUT_MS = 5000;
// The server runtime keeps at most six outbound requests waiting at once; a seventh would
// queue with its timeout already running, so the feeds are read in batches of this size.
const BATCH = 6;

// A feed that is down, slow or malformed counts as unavailable; the curated reserve covers it.
async function readFeed(source: FeedSource): Promise<Array<NewsItem> | null> {
  try {
    const response = await fetch(source.url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; PizoN-T-Scan-Boletim/1.0)",
        Accept: "application/rss+xml, application/xml, text/xml",
      },
      signal: AbortSignal.timeout(FEED_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }
    const xml = await response.text();
    return xml.includes("<item") ? parseFeed(xml, source) : null;
  } catch {
    return null;
  }
}

type Reading = Array<NewsItem> | null;

async function readInBatches(
  sources: Array<FeedSource>,
  done: Array<Reading>,
): Promise<Array<Reading>> {
  if (sources.length === 0) {
    return done;
  }
  const batch = await Promise.all(sources.slice(0, BATCH).map((source) => readFeed(source)));
  return readInBatches(sources.slice(BATCH), [...done, ...batch]);
}

export async function refreshBoletim(): Promise<RefreshResult> {
  const readings = await readInBatches(feedSources, []);
  const available = readings.filter((reading) => reading !== null);
  const items = composeEdition(available.flat());
  const { error } = await supabaseAdmin.from("boletim_edicoes").upsert({
    id: 1,
    synced_at: new Date().toISOString(),
    items,
    feeds_ok: available.length,
    feeds_total: feedSources.length,
  });
  if (error !== null) {
    throw new Error(`Boletim não gravado: ${error.message}`);
  }
  return { items: items.length, feedsOk: available.length, feedsTotal: feedSources.length };
}

// The table has no public access; only this server-side read returns the stored edition.
export async function readEdition(): Promise<Edition> {
  const { data, error } = await supabaseAdmin
    .from("boletim_edicoes")
    .select("synced_at, items, feeds_ok, feeds_total")
    .maybeSingle();
  return editionFrom(error === null ? data : null);
}
