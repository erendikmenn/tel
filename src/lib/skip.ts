import type { Feed } from "./feeds";
import { normalizeText } from "./text";

/**
 * Gazeteye girmeyen kalemler. Sayfa okunmak için basılıyor ve her başlık
 * kaynağın yazısına çıkıyor; şunların yazısı yok:
 * - video sayfaları (3 ayda 240'ı Al Jazeera'dan gündem baskısına girdi),
 * - Investing.com'un otomatik ürettiği "yönetici hissesini sattı" kayıtları
 *   (aynı sürede ekonomi baskısına 335 kez girdi; ekonominin en sık kaynağıydı).
 */
/**
 * Ne açıklandığını söylemeyen başlık ("Cumhurbaşkanı Erdoğan'dan açıklamalar"): 23 Aralık 2026'da gündemin manşetiydi.
 * Konusu yazılı olan kalır ("TÜRK-İŞ'ten asgari ücrete ilişkin ilk açıklama").
 */
const EMPTY_TITLE = /^[^:|]{1,60}['’][dt][ae]n (?:(?:önemli|yeni|flaş|kritik|son dakika) )*açıklama(?:lar)?$/iu;

/** Sahibinin istemediği yayıncılar: Google News sorgusu gibi toplayıcı beslemelerden de girmesin (başlık sonunda yayıncı adı yazar). */
const BLOCKED_LINK = /^https?:\/\/(?:[^/]+\.)?(?:webrazzi|donanimhaber)\.com(?:[/:?#]|$)/i;
const BLOCKED_PUBLISHER = / [-–—|] ?(?:webrazzi|donan[ıi]m ?haber)(?:\.com)?$/iu;

const SKIP_PATH = /\/(?:videos?|newsfeed|insider-trading-news)\//;

/** Başlığında bunlardan biri geçen yazı yapay zekâ haberidir (bkz. Feed.aiOnly). Nvidia yok: teknoloji sitelerinde çoğu ekran kartı haberi. */
const AI_TITLE =
  /(^| )(ai|yz|yapay zeka\w*|gpt \d\S*|gpt|chatgpt\w*|openai\w*|anthropic\w*|claude\w*|gemini\w*|copilot\w*|deepmind\w*|llm|grok\w*|deepseek\w*|mistral\w*)( |$)/;

export function isSkipped(feed: Pick<Feed, "aiOnly">, link: string, title: string) {
  if (SKIP_PATH.test(link) || BLOCKED_LINK.test(link)) return true;
  if (BLOCKED_PUBLISHER.test(title.trim()) || EMPTY_TITLE.test(title.trim())) return true;
  return Boolean(feed.aiOnly) && !AI_TITLE.test(normalizeText(title));
}
