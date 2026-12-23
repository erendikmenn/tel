import { isSkipped } from "../../src/lib/skip";
import type { PaperAssert } from "./paper-checks";

/** Gazeteye girmeyen kalemler (gerçek adresler, 23 Aralık 2026). */
export function checkSkipRules(assert: PaperAssert) {
  assert("süzgeç: Al Jazeera videosu girmez", isSkipped("https://www.aljazeera.com/video/newsfeed/2026/12/22/clint-eastwood-dead-at-96"));
  assert("süzgeç: BBC videosu girmez", isSkipped("https://www.bbc.co.uk/news/videos/c4g7nxxvl3yo?at_medium=RSS"));
  assert("süzgeç: yönetici hisse satışı girmez", isSkipped("https://tr.investing.com/news/insider-trading-news/navan-baskani-hisse-satti-93CH-3921"));
  assert("süzgeç: öteki Investing.com haberi kalır", !isSkipped("https://tr.investing.com/news/economy-news/cin-nadir-toprak-3920"));
  assert("süzgeç: adında 'video' geçen yazı kalır", !isSkipped("https://huggingface.co/blog/video-trainium3"));
}
