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
  /** Türkiye'den ya da Türkiye için yayın: gündem ve ekonomi baskılarında öne alınır (bkz. isHomeItem). */
  home?: boolean;
  /**
   * Yayın kuruluşu (yoksa kaynağın adı). "Bu haberi kaç yayın vermiş?" sayımında ve sayfadaki kaynak sınırında
   * aynı kuruluşun feed'leri tek sayılır: TRT Haber ile TRT Ekonomi iki ayrı onay değildir.
   */
  publisher?: string;
  /** Genel teknoloji yayını: yalnızca başlığında yapay zekâ geçen yazıları alınır (bkz. skip.ts). */
  aiOnly?: boolean;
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
  { id: "bbc-tr", name: "BBC Türkçe", publisher: "BBC", url: "https://feeds.bbci.co.uk/turkce/rss.xml", group: "dunya", home: true },
  { id: "bbc-world", name: "BBC World", publisher: "BBC", url: "https://feeds.bbci.co.uk/news/world/rss.xml", group: "dunya" },
  { id: "guardian-world", name: "The Guardian", url: "https://www.theguardian.com/world/rss", group: "dunya" },
  { id: "aljazeera", name: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml", group: "dunya" },
  { id: "npr", name: "NPR", url: "https://feeds.npr.org/1001/rss.xml", group: "dunya" },
  // Finans & ekonomi: "ekonomi" konusuna doğrudan işaretlenir (topic),
  // böylece /gazete/ekonomi baskısının havuzu dolar.
  {
    id: "bbc-business",
    name: "BBC Business",
    publisher: "BBC",
    url: "https://feeds.bbci.co.uk/news/business/rss.xml",
    group: "ekonomi",
    topic: "ekonomi",
  },
  {
    id: "marketwatch",
    name: "MarketWatch",
    publisher: "Dow Jones",
    url: "https://feeds.content.dowjones.io/public/rss/mw_topstories",
    group: "ekonomi",
    topic: "ekonomi",
  },
  {
    id: "wsj-markets",
    name: "WSJ Markets",
    publisher: "Dow Jones",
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
  { id: "bloomberght", name: "Bloomberg HT", url: "https://www.bloomberght.com/rss", group: "ekonomi", topic: "ekonomi", home: true },
  { id: "dunya-gazete", name: "Dünya", url: "https://www.dunya.com/rss", group: "ekonomi", topic: "ekonomi", home: true },
  { id: "ekonomim", name: "Ekonomim", url: "https://www.ekonomim.com/rss", group: "ekonomi", topic: "ekonomi", home: true },
  { id: "investing-tr", name: "Investing.com TR", url: "https://tr.investing.com/rss/news.rss", group: "ekonomi", topic: "ekonomi", home: true },
  // Hürriyet Ekonomi'nin yerine (beslemesi günlerce güncellenmiyor; 23 Aralık 2026'da en yeni kalemi 60 saatlikti).
  { id: "trt-ekonomi", name: "TRT Ekonomi", publisher: "TRT", url: "https://www.trthaber.com/ekonomi_articles.rss", group: "ekonomi", topic: "ekonomi", limit: 30, home: true },
  { id: "aa-ekonomi", name: "AA Ekonomi", publisher: "AA", url: "https://www.aa.com.tr/tr/rss/default?cat=ekonomi", group: "ekonomi", topic: "ekonomi", home: true },
  { id: "ntv-para", name: "NTV Para", publisher: "NTV", url: "https://www.ntv.com.tr/ntvpara.rss", group: "ekonomi", topic: "ekonomi", home: true },

  // Türkiye gündemi. Tek Türkçe kaynak BBC Türkçe'yken 30 manşetin 27'si ondan çıkıyordu (Kasım-Aralık 2026).
  // Finans feed'lerinden SONRA durur: aynı haber TRT Ekonomi'de de varsa ekonomi baskısının kopyası kalır.
  // Habertürk'te editörün seçtiği manşet feed'i kullanılır; bütün haberleri üçüncü sayfa ağırlıklı.
  { id: "trt", name: "TRT Haber", publisher: "TRT", url: "https://www.trthaber.com/sondakika.rss", group: "dunya", home: true },
  { id: "aa", name: "AA", url: "https://www.aa.com.tr/tr/rss/default?cat=guncel", group: "dunya", home: true },
  { id: "ntv", name: "NTV", url: "https://www.ntv.com.tr/gundem.rss", group: "dunya", home: true },
  { id: "dw-tr", name: "DW Türkçe", url: "https://rss.dw.com/rdf/rss-tur-all", group: "dunya", home: true },
  { id: "euronews-tr", name: "Euronews Türkçe", url: "https://tr.euronews.com/rss", group: "dunya", home: true },
  { id: "haberturk", name: "Habertürk", url: "https://www.haberturk.com/rss/manset.xml", group: "dunya", home: true },
  { id: "cumhuriyet", name: "Cumhuriyet", url: "https://www.cumhuriyet.com.tr/rss/son_dakika.xml", group: "dunya", home: true, limit: 60 },
  { id: "bianet", name: "Bianet", url: "https://bianet.org/rss/bianet", group: "dunya", home: true, limit: 30 },

  // Yapay zekâ: laboratuvarların kendi blogları
  { id: "openai", name: "OpenAI", url: "https://openai.com/news/rss.xml", group: "ai", topic: "teknoloji" },
  { id: "deepmind", name: "Google DeepMind", url: "https://deepmind.google/blog/rss.xml", group: "ai", topic: "teknoloji" },
  { id: "google-research", name: "Google Research", url: "https://research.google/blog/rss/", group: "ai", topic: "teknoloji" },
  { id: "huggingface", name: "Hugging Face", url: "https://huggingface.co/blog/feed.xml", group: "ai", topic: "teknoloji" },
  { id: "nvidia", name: "NVIDIA", url: "https://blogs.nvidia.com/feed/", group: "ai", topic: "teknoloji" },

  // Yapay zekâ medyası
  // Türkçe yapay zekâ haberi. Yazılarının çoğu telefon ve donanım, o yüzden aiOnly.
  { id: "shiftdelete", name: "ShiftDelete", url: "https://shiftdelete.net/feed", group: "ai", topic: "teknoloji", aiOnly: true },
  { id: "techcrunch-ai", name: "TechCrunch AI", url: "https://techcrunch.com/category/artificial-intelligence/feed/", group: "ai", topic: "teknoloji" },
  { id: "verge-ai", name: "The Verge AI", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", group: "ai", topic: "teknoloji" },
  { id: "wired-ai", name: "Wired AI", url: "https://www.wired.com/feed/tag/ai/latest/rss", group: "ai", topic: "teknoloji" },
  { id: "decoder", name: "The Decoder", url: "https://the-decoder.com/feed/", group: "ai", topic: "teknoloji" },

  // Anthropic'in resmî RSS'i yok (hepsi 404); haberleri Google News sorgusuyla gelir.
  { id: "gnews-anthropic", name: "Anthropic (Google News)", url: "https://news.google.com/rss/search?q=Anthropic&hl=en-US&gl=US&ceid=US:en", group: "ai", limit: 12, topic: "teknoloji" },
];

const PUBLISHERS = new Map(FEEDS.map((feed) => [feed.name, feed.publisher ?? feed.name]));
/** Haberin yayıncısı: "BBC World" ile "BBC Türkçe" aynı yayındır. */
export const publisherOf = (item: { source: string }) => PUBLISHERS.get(item.source) ?? item.source;
