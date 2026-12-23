import Parser from "rss-parser";
import { FEEDS } from "../../src/lib/feeds";
import { isSkipped } from "../../src/lib/skip";
import { MAX_AGE_HOURS, MAX_ITEMS, feedDate } from "../../src/lib/config";
import { decodeEntities, normalizeText } from "../../src/lib/text";
import { classify } from "../../src/lib/topics";
import { dropCopies } from "../../src/lib/dedupe";
import { getFeedXml } from "../../src/lib/http";
import type { DigestItem } from "../../src/lib/digest";
import { itemImage, type ImageSource } from "../../src/lib/media";

type RawItem = {
  title?: string;
  link?: string;
  guid?: string;
  isoDate?: string;
  pubDate?: string;
  contentSnippet?: string;
  categories?: unknown[];
};

/** RSS <category>: düz metin ya da { _: "Business", $: {...} }. */
function itemCategories(raw: RawItem): string[] {
  if (!Array.isArray(raw.categories)) return [];
  return raw.categories
    .map((entry) => (typeof entry === "string" ? entry : ((entry as { _?: string })?._ ?? "")))
    .map((value) => value.trim())
    .filter(Boolean);
}

function stripHtml(value: string) {
  return decodeEntities(value.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

/** Canlı 5 RSS'ten gerçek kalemleri çeker (uygulamayla aynı: yaş sınırı yok, tekilleştirme + MAX_ITEMS). */
export async function fetchRealItems(): Promise<DigestItem[]> {
  const parser = new Parser();
  const items: DigestItem[] = [];
  const results = await Promise.allSettled(
    FEEDS.map((feed) =>
      getFeedXml(feed.url)
        .then((xml) => parser.parseString(xml))
        .then((parsed) => ({ feed, parsed })),
    ),
  );

  for (const result of results) {
    if (result.status !== "fulfilled") continue;
    const { feed, parsed } = result.value;
    let taken = 0;
    for (const raw of parsed.items as RawItem[]) {
      if (!raw.title || !raw.link || isSkipped(feed, raw.link, raw.title)) continue;
      const iso = feedDate(raw.isoDate, raw.pubDate);
      if (iso && Date.now() - Date.parse(iso) > MAX_AGE_HOURS * 3600_000) continue;
      if (taken >= (feed.limit ?? Number.POSITIVE_INFINITY)) continue;
      taken += 1;
      const title = stripHtml(raw.title);
      const key = normalizeText(title);
      if (!key) continue;
      const rawSummary = raw.contentSnippet ? stripHtml(raw.contentSnippet) : undefined;
      const summary = rawSummary && normalizeText(rawSummary) !== key ? rawSummary : undefined;
      items.push({
        id: raw.guid ?? raw.link,
        title,
        link: raw.link,
        source: feed.name,
        isoDate: iso,
        summary,
        // Görsel kuralı da test edilebilsin: fixture'da gerçek görsel URL'leri olsun.
        image: itemImage(raw as ImageSource),
        topics: classify({
          title,
          summary,
          source: feed.name,
          feedCategories: itemCategories(raw),
          feedTopics: feed.topic ? [feed.topic] : undefined,
        }),
      });
    }
  }

  const unique = dropCopies(items);
  unique.sort((a, b) => Date.parse(b.isoDate ?? "") - Date.parse(a.isoDate ?? ""));
  return unique.slice(0, MAX_ITEMS);
}
