// Çevrim dışı kullanım: uygulama kabuğu önceden, PDF ve videolar açıldıkça önbelleğe alınır.
const SURUM = "masa-v64";
const DOSYALAR = "masa-dosyalar"; // PDF ve videolar: sürüm değişince silinmez
const KABUK = ["./", "index.html", "css/masa.css", "css/tema.css", "js/arayuz.js", "js/plan-data.js", "js/takvim.js", "js/ozgun-etkinlikler.js", "js/hazirlik.js", "js/gunler.js", "js/kodlama.js", "js/devre.js", "js/kodlar.js", "js/hexler.js", "js/yukleyici.js", "js/projeler.js", "js/etwinning-plan.js", "js/teknofest-plan.js", "js/canva.js", "js/kulup.js", "js/kulup-satranc.js", "js/kulup-etkinlik.js", "js/kulup-banka.js", "js/kulup-banka-satranc.js", "js/kulup-hafta.js", "js/tazof-kurallar.js", "js/proje-formlari.js", "js/masa.js", "js/kagit-kalem-veri.js",
  "manifest.webmanifest", "img/ikon-192.png", "img/ikon-512.png", "img/arayuz/robot.png", "img/arayuz/calisma-masasi.png"];
const dosyaMi = (url) => url.includes("/pdf/") || url.includes("/video/");

self.addEventListener("install", (e) => { e.waitUntil(caches.open(SURUM).then((c) => c.addAll(KABUK))); self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(eskileriTemizle());
  self.clients.claim();
});

// Eski sürümlerin kabuğu silinir; içlerindeki sağlam PDF'ler kalıcı önbelleğe taşınır.
async function eskileriTemizle() {
  const kalici = await caches.open(DOSYALAR);
  for (const ad of await caches.keys()) {
    if (ad === SURUM || ad === DOSYALAR) continue;
    const eski = await caches.open(ad);
    for (const istek of await eski.keys()) {
      if (!dosyaMi(istek.url)) continue;
      const y = await eski.match(istek);
      if (y && y.status === 200) await kalici.put(istek.url, y).catch(() => {});
    }
    await caches.delete(ad);
  }
}

// Yalnız tam ve başarılı yanıt saklanır: 404 gibi hatalar ve parçalı (206) yanıtlar önbelleğe girmez.
async function sakla(ad, anahtar, yanit) {
  if (yanit.status === 200) await (await caches.open(ad)).put(anahtar, yanit);
}

const inenler = new Map(); // aynı dosya aynı anda iki kez indirilmesin
function indir(url) {
  if (!inenler.has(url)) inenler.set(url, fetch(url, { cache: "no-cache" }).then((y) => sakla(DOSYALAR, url, y)).catch(() => {}).finally(() => inenler.delete(url)));
  return inenler.get(url);
}

// Önbellekteki dosya sunucuda değişmişse arka planda yenilenir; değişmemişse yalnız başlık bilgisi sorulur.
async function tazele(url, eldeki) {
  const y = await fetch(url, { method: "HEAD", cache: "no-cache" }).catch(() => null);
  if (y && y.ok && y.headers.get("ETag") !== eldeki) await indir(url);
}

// Video oynatıcı dosyayı parça parça ister (Range); önbellekteki tam dosyadan o parça verilir.
async function parca(yanit, aralik) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(aralik);
  if (!m || (!m[1] && !m[2])) return yanit;
  const b = await yanit.blob(), n = b.size;
  const bas = m[1] ? +m[1] : Math.max(0, n - m[2]), son = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (bas > son) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${n}` } });
  return new Response(b.slice(bas, son + 1), { status: 206, headers: {
    "Content-Type": yanit.headers.get("Content-Type") || "", "Content-Range": `bytes ${bas}-${son}/${n}`, "Content-Length": String(son - bas + 1), "Accept-Ranges": "bytes" } });
}

// PDF ve video: önce önbellek.
async function dosyaVer(e) {
  const url = e.request.url.split("#")[0], aralik = e.request.headers.get("Range");
  const r = await (await caches.open(DOSYALAR)).match(url);
  if (r) {
    e.waitUntil(tazele(url, r.headers.get("ETag")));
    return aralik ? parca(r, aralik) : r;
  }
  const y = await fetch(e.request);
  if (aralik) { // parça hemen oynar, tam dosya arkadan iner
    if (y.ok) e.waitUntil(indir(url));
    // Chrome aynı videoda ağ yanıtıyla önbellekten üretilen parçayı karıştırmaz; bu yüzden ağ parçası da yeniden sarılır.
    return new Response(y.body, { status: y.status, statusText: y.statusText, headers: y.headers });
  }
  e.waitUntil(sakla(DOSYALAR, url, y.clone()).catch(() => {}));
  return y;
}

// Kabuk: önce ağ (güncel kalsın), olmazsa önbellek.
async function kabukVer(e) {
  try {
    const y = await fetch(e.request, { cache: "no-cache" });
    e.waitUntil(sakla(SURUM, e.request, y.clone()).catch(() => {}));
    return y;
  } catch (hata) {
    return (await caches.match(e.request, { ignoreSearch: true })) || Response.error();
  }
}

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(dosyaMi(e.request.url) ? dosyaVer(e) : kabukVer(e));
});
