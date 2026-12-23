import http from "node:http";
import type { AddressInfo } from "node:net";
import { gzipSync } from "node:zlib";
import { decodeFeedBody, getText } from "../../src/lib/http";
import { pageImage } from "../../src/lib/image";

export type HttpAssert = (name: string, ok: boolean, detail?: string) => void;

/** Feed gövdesinin metne çevrilmesi (ağsız). */
export function checkFeedDecode(assert: HttpAssert) {
  const xml = '<?xml version="1.0" encoding="UTF-8"?><rss><channel><title>Google DeepMind – Ağ</title></channel></rss>';
  const plain = Buffer.from(xml, "utf8");

  assert("feed: düz gövde olduğu gibi", decodeFeedBody(plain, { "content-type": "text/xml" }) === xml);
  // 13 Ekim 2026: DeepMind kabaca her beş istekten birinde gzip'li gövdeyi Content-Encoding yazmadan gönderdi.
  assert(
    "feed: başlıksız gzip gövde açılır",
    decodeFeedBody(gzipSync(plain), { "content-type": "text/xml" }) === xml,
  );
  assert(
    "feed: ISO-8859-1 bildiren gövde Latin-1 okunur",
    decodeFeedBody(Buffer.from("café", "latin1"), { "content-type": "text/xml; charset=ISO-8859-1" }) === "café",
  );
  const page = gzipSync(Buffer.from('<html><head><meta property="og:image" content="/a.jpg">' + "<p>".repeat(50_000)));
  assert(
    "sayfa: yarıda kesilen gzip gövdenin gelen kadarı açılır",
    decodeFeedBody(page.subarray(0, page.length >> 1), { "content-encoding": "gzip" }, true).includes("og:image"),
  );
}

/**
 * Süre sınırı ve og:image okuma, yerel sunucuyla (dış ağ yok). Next derlemede
 * fetch'in önbellekteki bayat kaydını yenilerken sinyali düşürdüğü yolda
 * (13 Ekim 2026 denemesi) yanıt vermeyen sayfa isteği 181 sn açık tuttu,
 * derleme "after 3 attempts" ile düştü; getText kendi soketini kendisi kapatır.
 */
export async function checkPageFetch(assert: HttpAssert) {
  const closed: Record<string, number> = {};
  const hits: Record<string, number> = {};
  let open = 0;
  let peak = 0;
  const server = http.createServer((req, res) => {
    const opened = Date.now();
    hits[req.url ?? ""] = (hits[req.url ?? ""] ?? 0) + 1;
    if (req.url?.startsWith("/sira/")) {
      peak = Math.max(peak, ++open);
      setTimeout(() => {
        open -= 1;
        res.end('<html><head><meta property="og:image" content="/img/s.jpg"></head></html>');
      }, 20);
      return;
    }
    req.socket.on("close", () => (closed[req.url ?? ""] = Date.now() - opened));
    if (req.url === "/makale") {
      res.setHeader("content-type", "text/html; charset=utf-8");
      res.end('<html><head><meta property="og:image" content="/img/a.jpg?w=1200&amp;h=630"></head></html>');
    } else if (req.url === "/damla") {
      res.writeHead(200, { "content-type": "text/html" });
      res.write("<html><head>");
      const drip = setInterval(() => res.write(" "), 50);
      res.on("close", () => clearInterval(drip));
    } else if (req.url === "/yok") {
      res.writeHead(404).end();
    } else if (req.url === "/uzun" || req.url === "/basliksiz") {
      // Gövde bitmez: okuma </head>'de ya da 120 KB'ta durmazsa istek süre dolana kadar asılır.
      res.writeHead(200, { "content-type": "text/html" });
      res.write('<html><head><meta property="og:image" content="/img/b.jpg">');
      res.write(req.url === "/uzun" ? "</head><body>" : "<script>" + "x".repeat(300_000));
    }
    // /sessiz: hiç yanıt yok.
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + (server.address() as AddressInfo).port;

  const timed = async (path: string) => {
    const start = Date.now();
    // Sınır işlemezse test asılı kalmasın: 2 sn sonra "hata yok" sayılır.
    const error = await Promise.race([
      getText(base + path, {}, 300).then(() => undefined, (failure: Error) => failure),
      new Promise<undefined>((resolve) => setTimeout(resolve, 2000)),
    ]);
    await new Promise((resolve) => setTimeout(resolve, 50));
    return { ms: Date.now() - start, error, closed: closed[path] };
  };
  const silent = await timed("/sessiz");
  assert(
    "ağ: yanıt vermeyen sunucuda istek süre dolunca düşer, soket kapanır",
    Boolean(silent.error) && silent.ms < 1000 && silent.closed !== undefined,
    JSON.stringify({ ms: silent.ms, closed: silent.closed }),
  );
  const drip = await timed("/damla");
  assert(
    "ağ: gövdesi bitmeyen yanıtta da süre gövdeyi kapsar",
    Boolean(drip.error) && drip.ms < 1000 && drip.closed !== undefined,
    JSON.stringify({ ms: drip.ms, closed: drip.closed }),
  );
  const twice = await Promise.all([pageImage(base + "/makale"), pageImage(base + "/makale")]);
  assert(
    "görsel: og:image yerel sayfadan okunur, göreli adres ve &amp; çözülür",
    twice.every((image) => image === base + "/img/a.jpg?w=1200&h=630"),
    twice.join(" | "),
  );
  await pageImage(base + "/makale");
  await pageImage(base + "/yok");
  await pageImage(base + "/yok");
  assert(
    "görsel: aynı yazı bir kez indirilir, başarısız istek saklanmaz",
    hits["/makale"] === 1 && hits["/yok"] === 2,
    JSON.stringify(hits),
  );

  const start = Date.now();
  const heads = await Promise.all([pageImage(base + "/uzun"), pageImage(base + "/basliksiz")]);
  const headMs = Date.now() - start;
  assert(
    "görsel: sayfa </head>'de ya da 120 KB'ta bırakılır, gerisi beklenmez",
    heads.every((image) => image === base + "/img/b.jpg") && headMs < 2000,
    JSON.stringify({ heads, headMs }),
  );

  const queued = await Promise.all(Array.from({ length: 50 }, (_, i) => pageImage(base + "/sira/" + i)));
  assert(
    "görsel: aynı anda en fazla 16 sayfa istenir, hepsi sırayla tamamlanır",
    peak === 16 && queued.every((image) => image === base + "/img/s.jpg"),
    "en çok " + peak + " eşzamanlı, " + queued.filter(Boolean).length + "/50 görsel",
  );

  // Süre dolunca sıradakiler aranmaz ama hepsi biter; sonraki sayfa üretimi aynı yazıyı yeniden arayabilir.
  const late = Array.from({ length: 40 }, (_, i) => base + "/sira/gec-" + i);
  const partly = await Promise.all(late.map((url) => pageImage(url, Date.now() + 10)));
  const asked = late.filter((url) => hits[url.slice(base.length)]).length;
  assert(
    "görsel: süre dolunca yeni istek başlamaz, başlamış olan biter",
    asked === 16 && partly.filter(Boolean).length === 16 && (await pageImage(late[39])) === base + "/img/s.jpg",
    asked + " istek, " + partly.filter(Boolean).length + " görsel",
  );

  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
}
