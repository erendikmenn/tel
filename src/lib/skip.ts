import type { Feed } from "./feeds";
import { normalizeText } from "./text";

/**
 * Gazeteye girmeyen kalemler. Sayfa okunmak için basılıyor ve her başlık
 * kaynağın yazısına çıkıyor; şunların yazısı yok:
 * - video sayfaları (3 ayda 240'ı Al Jazeera'dan gündem baskısına girdi),
 * - Investing.com'un otomatik ürettiği "yönetici hissesini sattı" kayıtları
 *   (aynı sürede ekonomi baskısına 335 kez girdi; ekonominin en sık kaynağıydı).
 */
const SKIP_PATH = /\/(?:videos?|newsfeed|insider-trading-news)\//;

/** Başlığında bunlardan biri geçen yazı yapay zekâ haberidir (bkz. Feed.aiOnly). Nvidia yok: teknoloji sitelerinde çoğu ekran kartı haberi. */
const AI_TITLE =
  /(^| )(ai|yz|yapay zeka\w*|gpt \d\S*|gpt|chatgpt\w*|openai\w*|anthropic\w*|claude\w*|gemini\w*|copilot\w*|deepmind\w*|llm|grok\w*|deepseek\w*|mistral\w*)( |$)/;

export function isSkipped(feed: Pick<Feed, "aiOnly">, link: string, title: string) {
  if (SKIP_PATH.test(link)) return true;
  return Boolean(feed.aiOnly) && !AI_TITLE.test(normalizeText(title));
}
