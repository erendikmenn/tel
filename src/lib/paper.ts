import { SAME_AGENDA_MIN, dropRepeats, storyMatcher, titlePhrases } from "./dedupe";
import type { DigestItem } from "./digest";
import { FEEDS } from "./feeds";
import { normalizeText } from "./text";

/**
 * Gazete baskısı: saf kural motoru. Model yok, rastgelelik yok — aynı veri
 * her zaman aynı sayfayı üretir.
 *
 * Havuz: yapay zekâ kaynakları (Feed.group === "ai") + başlığında AI geçen
 * diğer haberler. Sıralama: tazelik + görsel + başlığın sığması.
 */
export const AI_SOURCES = new Set(
  FEEDS.filter((feed) => feed.group === "ai").map((feed) => feed.name),
);

/** Dünya haberleri kaynakları — "gündem" baskısının havuzu. */
export const WORLD_SOURCES = new Set(
  FEEDS.filter((feed) => feed.group === "dunya").map((feed) => feed.name),
);

/**
 * Ekonomi bölümü için GÜÇLÜ sinyaller. Konu sınıflandırıcısı tek başına
 * yetmiyor: "bank cards" → "bank", "gambling advertising" → "advertising"
 * eşleşip bölüme kumar/kart haberleri düşüyordu (ölçüldü). Bu yüzden ekonomi
 * havuzu = konusu ekonomi OLAN ve başlığında bu kelimelerden birini taşıyanlar.
 */
const EKONOMI_STEMS = [
  "fed", "faiz", "enflas", "infla", "reses", "recess", "borsa", "piyasa", "tarif",
  "petrol", "oil", "dolar", "dollar", "euro", "butce", "budget", "issiz", "unemploy",
  "finan", "ekonom", "hisse", "stock", "borc", "debt", "vergi", "gdp", "ihracat",
  "export", "ithalat", "import", "sanayi", "industr", "ticaret", "trade",
  "asgari", "emekli", "maas", "yatirim", "kredi", "konut", "iflas", "konkordat", "tcmb", "imf",
];
/** "hisse" kökü depremi de tutuyordu: "İzmir'de de hissedildi" ekonomi sayfasına giriyordu (23 Aralık 2026). */
const EKONOMI_NOT = "hissed";

/**
 * Başlıkta güçlü bir ekonomi sinyali var mı? Kök eşleşmesi kullanılır
 * ("finan" → finance/financial/finans, "ekonom" → economy/economic/ekonomi).
 * Böylece "bank cards" gibi yanlış eşleşmeler bölüme haber taşımıyor.
 */
function hasEconomySignal(title: string) {
  const words = normalizeText(title).split(" ");
  return words.some((word) => !word.startsWith(EKONOMI_NOT) && EKONOMI_STEMS.some((stem) => word.startsWith(stem)));
}

type SameStory = ReturnType<typeof storyMatcher>;

export type PaperSectionId = "ai" | "ekonomi" | "gundem";

/**
 * Türkiye sinyali: kaynak Türkçe yayın yapıyorsa ya da başlıkta ülke/market
 * geçiyorsa bu haber ön sayfada öne alınır. Ekonomi baskısı yalnızca Fed
 * haberleriyle doluyordu; "Borsa düştü, tutuklamalar" gibi manşetlik haberler
 * sayfaya hiç girmiyordu (ölçüldü).
 */
export const HOME_SOURCES = new Set(FEEDS.filter((feed) => feed.home).map((feed) => feed.name));

const HOME_STEMS = ["turkiye", "istanbul", "borsa", "lira", "tcmb", "merkez", "bayrakli"];

export function isHomeItem(item: DigestItem) {
  if (HOME_SOURCES.has(item.source)) return true;
  const words = normalizeText(item.title).split(" ");
  return HOME_STEMS.some((stem) => words.some((word) => word.startsWith(stem)));
}

export type PaperSection = {
  id: PaperSectionId;
  /** Künyede görünen ad: "Yapay zekâ baskısı" gibi. */
  label: string;
  /** Kısa etiket (bölüm seçici). */
  short: string;
  /** Kalem bu bölüme giriyor mu? */
  match: (item: DigestItem) => boolean;
  /** Türkiye sinyalli haberler öne alınsın mı? (yerel gündem baskıları) */
  homeFirst?: boolean;
};

/** Bölümler: her biri kendi havuzundan, aynı kurallarla dizilir. */
export const PAPER_SECTIONS: PaperSection[] = [
  {
    id: "ai",
    label: "Yapay zekâ baskısı",
    short: "Yapay zekâ",
    match: (item) => isAiItem(item),
  },
  {
    id: "ekonomi",
    label: "Finans & Ekonomi baskısı",
    short: "Finans & Ekonomi",
    homeFirst: true,
    match: (item) => (item.topics ?? []).includes("ekonomi") && hasEconomySignal(item.title),
  },
  {
    id: "gundem",
    label: "Gündem baskısı",
    short: "Gündem",
    homeFirst: true,
    match: (item) => WORLD_SOURCES.has(item.source),
  },
];

export function findSection(id: string | undefined): PaperSection {
  return PAPER_SECTIONS.find((section) => section.id === id) ?? PAPER_SECTIONS[0];
}

// "agent" / "ajan" yok: AI kaynağı olmayan başlıkta çoğu zaman yapay zekâ değil
// ("killed by ICE agent" AI sayfasına giriyordu, 1 Ekim 2026). Yapay zekâ
// ajanı haberi başlığında zaten "AI" ya da "yapay zekâ" taşıyor.
const AI_WORDS = [
  "ai", "gpt", "chatgpt", "claude", "gemini", "llm", "openai", "anthropic", "deepmind",
  "chatbot", "copilot", "midjourney", "nvidia", "yapay", "zeka", "zekasi", "zekaya",
  "zekanin", "makine", "ogrenmesi", "neural", "algoritma", "robot",
  "model", "modelleri", "veri",
];

// Sayfadaki yerler (A4 tek sayfa)
export const PAPER_STRIP = 3; // üst bant teaser'ları
export const PAPER_FLANKERS = 2; // manşet fotoğrafının soluna/sağına konan haberler
export const PAPER_STORIES = 3; // fotoğraflı ikincil haberler
export const PAPER_SIDEBAR = 5; // çerçeveli yan sütun
// Kısa kısa: 3 kolona tam 3'er öğe (9). 8 olsaydı son kolonun ortası boş kalıyordu.
export const PAPER_BRIEFS = 9;

export const PAPER_LEAD_SUMMARY = 420;
export const PAPER_STORY_SUMMARY = 240;
/** Üst bant için kısa başlık sınırı. */
const STRIP_TITLE_MAX = 64;

export type Paper = {
  section: PaperSection;
  lead?: DigestItem;
  strip: DigestItem[];
  /** Manşet fotoğrafının soluna ve sağına yerleşen iki haber. */
  flankers: DigestItem[];
  stories: DigestItem[];
  sidebar: DigestItem[];
  briefs: DigestItem[];
  /** Kaç aday arasından seçildi (teşhis için). */
  pool: number;
  /** Yılın kaçıncı günü — "Sayı 259" gibi. */
  edition: number;
  sources: string[];
};

export function isAiItem(item: DigestItem, aiSources: Set<string> = AI_SOURCES) {
  if (aiSources.has(item.source)) return true;
  const words = new Set(normalizeText(item.title).split(" ").filter(Boolean));
  return AI_WORDS.some((word) => words.has(word));
}

/**
 * Haberin kendi puanı: tazelik (2) + görsel (1) + başlığın sığması (1), en fazla 4.
 *
 * Gazete sabah 06:15'te kurulur. Eskiden "son 3 saat" en yüksek puandı: gece
 * düşen önemsiz haber, önceki günün asıl gündemini geçiyordu (18 Aralık 2026
 * manşeti: "Tarih öncesindeki dev eklembacaklılar"). Son 24 saat bu yüzden
 * neredeyse eşit; ayrımı önem (coverage) yapar. 24 saatten eskisi dünkü
 * baskının havuzundaydı: geriye düşer ki aynı haber iki gün üst üste çıkmasın.
 */
export function paperScore(item: DigestItem, now = Date.now()) {
  const hours = item.isoDate ? (now - Date.parse(item.isoDate)) / 3_600_000 : 999;
  const fresh = hours <= 12 ? 2 : hours <= 24 ? 1 : -3;
  const image = item.image ? 1 : 0;
  const fit = item.title.length <= 100 ? 1 : 0;
  return fresh + image + fit;
}

const PUBLISHERS = new Map(FEEDS.map((feed) => [feed.name, feed.publisher ?? feed.name]));
const publisherOf = (item: DigestItem) => PUBLISHERS.get(item.source) ?? item.source;

/** Önem sayımına giren haberlerin yaşı: iki günlük gündem. */
const COVERAGE_HOURS = 36;
const COVERAGE_MAX = 7;

/**
 * Önem: aynı gündemi kaç AYRI yayın kuruluşu vermiş? Model yok; birbirinden
 * bağımsız editörlerin aynı haberi seçmesi önemin en sade ölçüsü. İlk kuruluştan
 * sonraki her biri 1 puan, aynı OLAYI (yalnızca konuyu değil) veren her biri
 * yarım puan daha; en fazla COVERAGE_MAX.
 */
export function coverage(item: DigestItem, items: DigestItem[], sameStory: SameStory, now = Date.now()) {
  const agenda = new Set<string>();
  const story = new Set<string>();
  for (const other of items) {
    if (other.isoDate && (now - Date.parse(other.isoDate)) / 3_600_000 > COVERAGE_HOURS) continue;
    const publisher = publisherOf(other);
    if (story.has(publisher) || !sameStory(item, other, SAME_AGENDA_MIN)) continue;
    agenda.add(publisher);
    if (sameStory(item, other)) story.add(publisher);
  }
  const extra = (set: Set<string>) => new Set([...set, publisherOf(item)]).size - 1;
  return Math.min(COVERAGE_MAX, extra(agenda) + extra(story) / 2);
}

/** Hafif konular: gündem sayfasında yer bulur ama asıl haberi geçmez. */
const SOFT_TOPICS = new Set(["spor", "kultur"]);
const isSoft = (item: DigestItem) => SOFT_TOPICS.has(item.topics?.[0] ?? "");

/**
 * Hizmet haberi: tarife, hesaplama, "saat kaçta" yazıları. Aynı gün her yayında
 * çıktıkları için önem sayımında yükseliyorlardı ("2027 tanıklık ücret
 * tarifeleri" ekonomi manşeti oluyordu, 23 Aralık 2026). Listede kalır, öne geçmez.
 */
const SERVICE =
  /ne kadar (oldu|olacak)|kac (tl|lira|dolar|para)|saat kacta|ne zaman (acikla|yatacak|basli)|hangi kanalda|hesaplama|ucret(leri|i)? tarife|gider tarife|noter|yediemin|burc|cekilis|hava durumu|canli (izle|anlatim)|taziye/;
const isService = (item: DigestItem) => SERVICE.test(normalizeText(item.title));

/** İstanbul saatiyle yılın kaçıncı günü. */
export function editionNumber(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
  const year = Number(parts.slice(0, 4));
  const month = Number(parts.slice(5, 7));
  const day = Number(parts.slice(8, 10));
  const start = Date.UTC(year, 0, 1);
  return Math.round((Date.UTC(year, month - 1, day) - start) / 86_400_000) + 1;
}

/** Uzun özetleri kelime sınırında keser (baskıda taşmasın). */
export function clipSummary(text: string | undefined, max: number) {
  if (!text) return undefined;
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  const head = lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut;
  return head.trimEnd() + "…";
}

/** Manşet altı (deck): özetin ilk cümlesi — gazete kuralı, model değil. */
export function firstSentence(text: string | undefined, max = 160) {
  if (!text) return undefined;
  // 20 karakterden kısa "cümleler" kısaltma sayılır (ör. "ABD."), bölünmez.
  const match = text.match(/^(.{20,}?[.!?])\s/);
  return clipSummary(match ? match[1] : text, max);
}

/** Sayfada bir yayın kuruluşundan en fazla bu kadar haber (23 yerde). */
export const PAPER_PER_PUBLISHER = 5;
/**
 * Aynı gündemin sayfadaki en fazla haberi. Sınırsızken "asgari ücret" ekonomi
 * sayfasındaki 23 yerin 11'ini tutuyordu (23 Aralık 2026).
 */
export const PAPER_PER_AGENDA = 3;

/**
 * Sıralı listede sınırı aşanları sona alır (atmaz): havuz darsa sayfa yine
 * dolar, genişse tek kaynak ya da tek konu sayfayı kaplamaz.
 */
function spread(ranked: DigestItem[], sameStory: SameStory) {
  const kept: DigestItem[] = [];
  const held: DigestItem[] = [];
  const perPublisher = new Map<string, number>();
  const phrases = new Map(ranked.map((item) => [item, titlePhrases(item.title)]));
  const sameAgenda = (a: DigestItem, b: DigestItem) =>
    sameStory(a, b, SAME_AGENDA_MIN) || phrases.get(a)!.some((phrase) => phrases.get(b)!.includes(phrase));
  for (const item of ranked) {
    const publisher = publisherOf(item);
    const count = perPublisher.get(publisher) ?? 0;
    const agenda = kept.filter((other) => sameAgenda(other, item)).length;
    if (count >= PAPER_PER_PUBLISHER || agenda >= PAPER_PER_AGENDA) {
      held.push(item);
      continue;
    }
    perPublisher.set(publisher, count + 1);
    kept.push(item);
  }
  return [...kept, ...held];
}

export function buildPaper(
  items: DigestItem[],
  now = Date.now(),
  section: PaperSection = PAPER_SECTIONS[0],
): Paper {
  const sameStory = storyMatcher(items);
  const ranked = items
    .filter((item) => section.match(item))
    .map((item) => ({
      item,
      score:
        paperScore(item, now) +
        coverage(item, items, sameStory, now) +
        // Baskının kendi alanı öne geçer: gündem ve ekonomide Türkiye, yapay zekâda alanın kendi yayınları.
        // Pay küçük; çok yayının verdiği haber yine de üstte kalır.
        ((section.homeFirst ? isHomeItem(item) : AI_SOURCES.has(item.source)) ? 1 : 0) -
        (section.id !== "ai" && isSoft(item) ? 3 : 0) -
        (isService(item) ? 4 : 0),
    }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        Date.parse(b.item.isoDate ?? "") - Date.parse(a.item.isoDate ?? "") ||
        a.item.title.localeCompare(b.item.title, "tr"),
    )
    .map((row) => row.item);
  // Aynı olay birkaç kaynaktan geliyorsa sayfaya en yüksek puanlısı girer
  // (1 Ekim 2026: Lagarde'ın uyarısı üç ayrı haber olarak basılmıştı).
  const unique = spread(dropRepeats(ranked, sameStory), sameStory);

  // ÖNCE fotoğraflı yerler doldurulur (manşet + 3 haber): bant ve yanlar
  // görselli haberleri tüketirse alt sıra fotoğrafsız kalıyordu (ölçüldü).
  const photoSlots = 1 + PAPER_STORIES;
  const photos = unique.filter((item) => item.image).slice(0, photoSlots);
  const lead = photos[0] ?? unique[0];
  const stories = photos.slice(1);
  const rest = unique.filter((item) => item !== lead && !stories.includes(item));

  // Üst bant: kısa başlıklar (dar kolonlara sığsın).
  const strip = rest.filter((item) => item.title.length <= STRIP_TITLE_MAX).slice(0, PAPER_STRIP);
  const afterStrip = rest.filter((item) => !strip.includes(item));

  // Fotoğrafın iki yanı: manşetten sonraki iki haber (kısa başlıklılar önce).
  const flankers = afterStrip
    .filter((item) => item.title.length <= 100)
    .slice(0, PAPER_FLANKERS);
  const afterStories = afterStrip.filter((item) => !flankers.includes(item));

  const sidebar = afterStories.slice(0, PAPER_SIDEBAR);
  const briefs = afterStories.slice(PAPER_SIDEBAR, PAPER_SIDEBAR + PAPER_BRIEFS);

  const used = [lead, ...strip, ...flankers, ...stories, ...sidebar, ...briefs].filter(
    (item): item is DigestItem => Boolean(item),
  );

  return {
    section,
    lead,
    strip,
    flankers,
    stories,
    sidebar,
    briefs,
    pool: ranked.length,
    edition: editionNumber(new Date(now)),
    sources: [...new Set(used.map((item) => item.source))].sort((a, b) => a.localeCompare(b, "tr")),
  };
}
