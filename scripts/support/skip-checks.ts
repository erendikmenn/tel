import { isSkipped } from "../../src/lib/skip";
import type { PaperAssert } from "./paper-checks";

const ALL = {};
const AI_ONLY = { aiOnly: true };
const PAGE = "https://shiftdelete.net/yazi";

/** Gazeteye girmeyen kalemler (gerçek adresler, 23 Aralık 2026). */
export function checkSkipRules(assert: PaperAssert) {
  assert("süzgeç: Al Jazeera videosu girmez", isSkipped(ALL, "https://www.aljazeera.com/video/newsfeed/2026/12/22/clint-eastwood-dead-at-96", "Başlık"));
  assert("süzgeç: BBC videosu girmez", isSkipped(ALL, "https://www.bbc.co.uk/news/videos/c4g7nxxvl3yo?at_medium=RSS", "Başlık"));
  assert("süzgeç: yönetici hisse satışı girmez", isSkipped(ALL, "https://tr.investing.com/news/insider-trading-news/navan-baskani-hisse-satti-93CH-3921", "Başlık"));
  assert("süzgeç: öteki Investing.com haberi kalır", !isSkipped(ALL, "https://tr.investing.com/news/economy-news/cin-nadir-toprak-3920", "Başlık"));
  assert("süzgeç: adında 'video' geçen yazı kalır", !isSkipped(ALL, "https://huggingface.co/blog/video-trainium3", "Başlık"));

  assert("süzgeç: ne açıklandığını söylemeyen başlık girmez", isSkipped(ALL, PAGE, "Cumhurbaşkanı Erdoğan'dan açıklamalar") && isSkipped(ALL, PAGE, "Bakan Şimşek’ten son dakika açıklama"));
  assert(
    "süzgeç: konusu yazılı açıklama kalır",
    ["TÜRK-İŞ'ten asgari ücrete ilişkin ilk açıklama", "Bakan Gürlek'ten Tayfun Kahraman açıklaması", "Hastaneye kaldırılmıştı: Kojo Peprah Oppong'dan ilk açıklama"]
      .every((title) => !isSkipped(ALL, PAGE, title)),
  );
  const google = "https://news.google.com/rss/articles/CBMi?oc=5";
  assert(
    "süzgeç: Webrazzi ve DonanımHaber hiçbir yoldan girmez",
    isSkipped(ALL, "https://webrazzi.com/2026/12/23/anthropic/", "Başlık") && isSkipped(ALL, "https://www.donanimhaber.com/yapay-zeka", "Başlık") &&
      isSkipped(ALL, google, "Anthropic yeni modelini tanıttı - Webrazzi") && isSkipped(ALL, google, "Claude güncellendi - DonanımHaber"),
  );
  assert("süzgeç: başka yayıncı kalır", !isSkipped(ALL, google, "Anthropic raises funds - Reuters") && !isSkipped(ALL, PAGE, "Webrazzi satıldı"));

  assert("yalnız YZ: telefon haberi girmez", isSkipped(AI_ONLY, PAGE, "Galaxy S27 Ultra kamerasıyla şaşırtacak"));
  assert("yalnız YZ: 'ai' başka kelimenin içindeyse sayılmaz", isSkipped(AI_ONLY, PAGE, "Xiaomi Mix Flip 3 Dubai'de tanıtıldı"));
  assert("yalnız YZ: ekran kartı haberi girmez", isSkipped(AI_ONLY, PAGE, "Nvidia RTX 3070 Ti, MSI ile geri döndü"));
  assert("yalnız YZ: ekli yazım tanınır", !isSkipped(AI_ONLY, PAGE, "ChatGPT'ye yeni özellik geldi"));
  assert("yalnız YZ: yapay zekâ haberi girer", !isSkipped(AI_ONLY, PAGE, "Yapay zekâda yeni dönem"));
  assert("yalnız YZ: bayrak yoksa başlığa bakılmaz", !isSkipped(ALL, PAGE, "Galaxy S27 Ultra kamerasıyla şaşırtacak"));
}
