/**
 * Gazeteye girmeyen kalemler. Sayfa okunmak için basılıyor ve her başlık
 * kaynağın yazısına çıkıyor; şunların yazısı yok:
 * - video sayfaları (3 ayda 240'ı Al Jazeera'dan gündem baskısına girdi),
 * - Investing.com'un otomatik ürettiği "yönetici hissesini sattı" kayıtları
 *   (aynı sürede ekonomi baskısına 335 kez girdi; ekonominin en sık kaynağıydı).
 */
const SKIP_PATH = /\/(?:videos?|newsfeed|insider-trading-news)\//;

export function isSkipped(link: string) {
  return SKIP_PATH.test(link);
}
