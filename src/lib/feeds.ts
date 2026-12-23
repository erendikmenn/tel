export type FeedGroup = "dunya" | "ai" | "ekonomi";

export type Feed = {
  id: string;
  name: string;
  url: string;
  /** Panelde toplu seçim için grup (bkz. FEED_GROUPS). */
  group: FeedGroup;
  /** Bu feed'den en fazla kaç kalem alınsın (toplayıcı/sorgu feed'leri için). */
  limit?: number;
  /** Feed'in tamamı bu konuya aitse: her kaleme bu etiket eklenir. */
  topic?: string;
};

/** Kaynak panelindeki toplu seçim grupları. */
export const FEED_GROUPS: { id: FeedGroup; label: string }[] = [
  { id: "dunya", label: "Dünya" },
  { id: "ekonomi", label: "Finans" },
  { id: "ai", label: "Yapay zekâ" },
];

// Sıra önemli: aynı başlık iki kaynakta geçerse İLK görülen kalır (dedupe),
// bu yüzden toplayıcı feed'ler (Google News) en sonda durur.
export const FEEDS: Feed[] = [
  // Dünya haberleri
  { id: "bbc-tr", name: "BBC Türkçe", url: "https://feeds.bbci.co.uk/turkce/rss.xml", group: "dunya" },
  { id: "bbc-world", name: "BBC World", url: "https://feeds.bbci.co.uk/news/world/rss.xml", group: "dunya" },
  { id: "guardian-world", name: "The Guardian", url: "https://www.theguardian.com/world/rss", group: "dunya" },
  { id: "aljazeera", name: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml", group: "dunya" },
  { id: "npr", name: "NPR", url: "https://feeds.npr.org/1001/rss.xml", group: "dunya" },
  // Finans & ekonomi: "ekonomi" konusuna doğrudan işaretlenir (topic),
  // böylece /gazete/ekonomi baskısının havuzu dolar.
  {
    id: "bbc-business",
    name: "BBC Business",
    url: "https://feeds.bbci.co.uk/news/business/rss.xml",
    group: "ekonomi",
    topic: "ekonomi",
  },
  {
    id: "marketwatch",
    name: "MarketWatch",
    url: "https://feeds.content.dowjones.io/public/rss/mw_topstories",
    group: "ekonomi",
    topic: "ekonomi",
  },
  {
    id: "wsj-markets",
    name: "WSJ Markets",
    url: "https://feeds.content.dowjones.io/public/rss/RSSMarketsMain",
    group: "ekonomi",
    topic: "ekonomi",
  },
  {
    id: "cnbc",
    name: "CNBC",
    url: "https://www.cnbc.com/id/100003114/device/rss/rss.html",
    group: "ekonomi",
    topic: "ekonomi",
  },
  // Türkiye finansı: ekonomi baskısının manşeti buradan çıkar (ölçüldü:
  // yalnızca ABD/Fed kaynaklarıyla sayfa Türkiye gündemini hiç göstermiyordu).
  { id: "bloomberght", name: "Bloomberg HT", url: "https://www.bloomberght.com/rss", group: "ekonomi", topic: "ekonomi" },
  { id: "dunya-gazete", name: "Dünya", url: "https://www.dunya.com/rss", group: "ekonomi", topic: "ekonomi" },
  { id: "ekonomim", name: "Ekonomim", url: "https://www.ekonomim.com/rss", group: "ekonomi", topic: "ekonomi" },
  { id: "investing-tr", name: "Investing.com TR", url: "https://tr.investing.com/rss/news.rss", group: "ekonomi", topic: "ekonomi" },
  // Hürriyet Ekonomi'nin yerine (beslemesi günlerce güncellenmiyor; 23 Aralık 2026'da en yeni kalemi 60 saatlikti).
  { id: "trt-ekonomi", name: "TRT Ekonomi", url: "https://www.trthaber.com/ekonomi_articles.rss", group: "ekonomi", topic: "ekonomi", limit: 30 },
  { id: "aa-ekonomi", name: "AA Ekonomi", url: "https://www.aa.com.tr/tr/rss/default?cat=ekonomi", group: "ekonomi", topic: "ekonomi" },
  { id: "ntv-para", name: "NTV Para", url: "https://www.ntv.com.tr/ntvpara.rss", group: "ekonomi", topic: "ekonomi" },

  // Yapay zekâ: laboratuvarların kendi blogları
  { id: "openai", name: "OpenAI", url: "https://openai.com/news/rss.xml", group: "ai", topic: "teknoloji" },
  { id: "deepmind", name: "Google DeepMind", url: "https://deepmind.google/blog/rss.xml", group: "ai", topic: "teknoloji" },
  { id: "google-research", name: "Google Research", url: "https://research.google/blog/rss/", group: "ai", topic: "teknoloji" },
  { id: "huggingface", name: "Hugging Face", url: "https://huggingface.co/blog/feed.xml", group: "ai", topic: "teknoloji" },
  { id: "nvidia", name: "NVIDIA", url: "https://blogs.nvidia.com/feed/", group: "ai", topic: "teknoloji" },

  // Yapay zekâ medyası
  { id: "techcrunch-ai", name: "TechCrunch AI", url: "https://techcrunch.com/category/artificial-intelligence/feed/", group: "ai", topic: "teknoloji" },
  { id: "verge-ai", name: "The Verge AI", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", group: "ai", topic: "teknoloji" },
  { id: "wired-ai", name: "Wired AI", url: "https://www.wired.com/feed/tag/ai/latest/rss", group: "ai", topic: "teknoloji" },
  { id: "decoder", name: "The Decoder", url: "https://the-decoder.com/feed/", group: "ai", topic: "teknoloji" },

  // Anthropic'in resmî RSS'i yok (hepsi 404); haberleri Google News sorgusuyla gelir.
  { id: "gnews-anthropic", name: "Anthropic (Google News)", url: "https://news.google.com/rss/search?q=Anthropic&hl=en-US&gl=US&ceid=US:en", group: "ai", limit: 12, topic: "teknoloji" },
];
