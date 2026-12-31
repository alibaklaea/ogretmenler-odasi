/* Öğretmenler Odası — yıllık plan, haftalık etkinlik, günlük plan, öğrenci sunumu, çalışma kâğıdı ve tahta araçları */
(function () {
  "use strict";

  const PD = window.PLAN_DATA, TK = window.TAKVIM, OZ = window.OZGUN, GN = window.GUNLER;
  const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
  const GUN_AD = ["Pzt", "Sal", "Çar", "Per", "Cum"];
  const GUN_TAM = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
  const $ = (s, k = document) => k.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- durum ----------
  const ayar = JSON.parse(localStorage.getItem("masa.ayar") || "{}");
  const GRUP_PLAN = ["D1", "D3", "KOD"];
  if (!ayar.gruplar) {
    ayar.gruplar = { D1: { ad: ayar.grup || "", ogrenciler: ayar.ogrenciler || "" }, D3: { ad: "", ogrenciler: "" }, KOD: { ad: "", ogrenciler: "" } };
    delete ayar.grup; delete ayar.ogrenciler;
    localStorage.setItem("masa.ayar", JSON.stringify(ayar));
  }
  let plan = localStorage.getItem("masa.plan") || "D1";
  const bugun = sorguTarihi() || new Date();
  bugun.setHours(12, 0, 0, 0);

  function sorguTarihi() { // ?tarih=2026-11-03 ile test edilebilir
    const m = location.search.match(/tarih=(\d{4}-\d{2}-\d{2})/);
    return m ? iso(m[1]) : null;
  }

  // ---------- tarih yardımcıları ----------
  function iso(s) { const [y, a, g] = s.split("-").map(Number); return new Date(y, a - 1, g, 12); }
  function isoYaz(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
  function gunEkle(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function tarihYaz(d) { return `${d.getDate()} ${AYLAR[d.getMonth()]} ${d.getFullYear()}`; }
  function kisaTarih(a, b) {
    if (isoYaz(a) === isoYaz(b)) return `${a.getDate()} ${AYLAR[a.getMonth()]}`;
    return a.getMonth() === b.getMonth() ? `${a.getDate()}-${b.getDate()} ${AYLAR[a.getMonth()]}` : `${a.getDate()} ${AYLAR[a.getMonth()]} - ${b.getDate()} ${AYLAR[b.getMonth()]}`;
  }

  // "28 Eylül-2 Ekim 2026", "5-9 Ekim 2026", "28 Aralık 2026-1 Ocak 2027"
  function haftaAraligi(metin) {
    const t = metin.replace(/\s+/g, " ").trim();
    const m = t.match(/^(\d+)(?: ([A-Za-zÇĞİÖŞÜçğıöşü]+))?(?: (\d{4}))?-(\d+) ([A-Za-zÇĞİÖŞÜçğıöşü]+) (\d{4})$/);
    if (!m) return null;
    const ayNo = (ad) => AYLAR.findIndex((x) => x.toLocaleLowerCase("tr") === ad.toLocaleLowerCase("tr"));
    const bitAy = ayNo(m[5]), bitYil = +m[6];
    const basAy = m[2] ? ayNo(m[2]) : bitAy, basYil = m[3] ? +m[3] : (m[2] && basAy > bitAy ? bitYil - 1 : bitYil);
    return { bas: new Date(basYil, basAy, +m[1], 12), bit: new Date(bitYil, bitAy, +m[4], 12) };
  }

  // Çarşamba kodlama atölyesi, Destek planlarıyla aynı hafta numaralarına oturtulur
  const KD = window.KODLAMA;
  const HZ = window.HAZIRLIK || {};
  PD.planlar.KOD = { ad: KD.ad, aralar: PD.planlar.D1.aralar, haftalar: KD.haftalar.map((k) => {
    const d = PD.planlar.D1.haftalar.find((w) => w.no === k.no);
    const temaNo = k.yok ? 0 : k.no <= 7 ? 1 : k.no <= 24 ? 2 : k.no <= 28 ? 3 : 4;
    const tema = ["TATİL", "SERVO MOTOR", "SENSÖRLER", "ROBOTİK", "PROJE VE PAYLAŞIM"][temaNo];
    return { no: k.no, tarih: d.tarih, ay: d.ay, saat: k.yok ? "0" : String(KD.saat), temaNo, tema, icerik: k.kavram || "", temaHam: `${temaNo}. Tema: ${tema}`,
      etkinlik: k.ad, kazanimlar: k.yok ? [] : [`${k.proje} tasarlar ve çalıştırır.`, `Kavramlar: ${k.kavram}.`, "Kâğıt → Tinkercad → gerçek devre aşamalarını sırayla uygular.", "Yapay zekâya açık, ayrıntılı ve kişisel bilgi içermeyen prompt yazar."],
      yontem: "Kâğıt üzerinde tasarım, Tinkercad simülasyonu, gerçek devre kurma, yapay zekâ destekli kodlama, akran öğretimi",
      olcme: "Test tablosu, çalışan prototip, prompt değerlendirmesi, çıkış bileti", disiplin: "Bilişim Teknolojileri, Fen Bilimleri, Matematik, Teknoloji ve Tasarım",
      materyal: (k.malzeme || []).join(", "), gunler: d.gunler, meb: [], kod: k };
  }) };

  for (const k of Object.keys(PD.planlar)) for (const w of PD.planlar[k].haftalar) {
    const r = haftaAraligi(w.tarih); w.bas = r.bas; w.bit = r.bit;
  }

  function tatilBul(d) {
    const s = isoYaz(d);
    return TK.tatiller.find((t) => !t.bilgi && s >= t.bas && s <= t.bit);
  }
  function haftaGunleri(w) { // Pazartesi-Cuma, tatil durumuyla
    return GUN_AD.map((ad, i) => { const d = gunEkle(w.bas, i), t = tatilBul(d); return { ad, d, t, kapali: t && !t.yarim, yarim: t && t.yarim }; });
  }
  function isGunuSay(w) { return haftaGunleri(w).reduce((s, g) => s + (g.kapali ? 0 : g.yarim ? 0.5 : 1), 0); }

  function haftalar() { return PD.planlar[plan].haftalar; }
  function simdikiHafta() {
    const hs = haftalar();
    const icinde = hs.find((w) => bugun >= w.bas && bugun <= gunEkle(w.bit, 2));
    if (icinde) return icinde;
    return hs.find((w) => w.bas > bugun) || hs[hs.length - 1];
  }

  // ---------- haftanın etkinlik parçaları (kitap / MEB / özgün) ----------
  function parcalar(w) {
    if (plan === "KOD") {
      const k = w.kod;
      if (k.yok) return [{ kaynak: "Ders programı", ad: k.ad, soru: "", giris: k.not, dersler: [], ekler: [] }];
      if (k.tamam) return [{ kaynak: "Kodlama Atölyesi (tamamlandı)", kod: k, ad: k.ad, soru: "", giris: `Tamamlandı: ${k.proje}. Kavramlar: ${k.kavram}. Pinler: ${k.pinler.map((x) => x.join(" → ")).join(", ")}.${k.not ? " " + k.not : ""} Materyaller: ${KD.klasor}`, dersler: [], ekler: [] }];
      const DV = window.DEVRE && DEVRE.ders(k);
      return [{ kaynak: "Kodlama Atölyesi planı (kâğıt → Tinkercad → gerçek Arduino)", ad: k.ad, saat: String(KD.saat), soru: k.soru,
        giris: `Proje: ${k.proje}. Kavramlar: ${k.kavram}.${k.ozel ? " Bu hafta: " + k.ozel + "." : ""}`,
        dersler: DV || [{ baslik: "1. ders · Kâğıt aşaması", metin: k.kagit }, { baslik: "1. ders · Tinkercad", metin: k.tinker },
          { baslik: "2. ders · Yapay zekâ ile kod", metin: k.prompt === "—" ? "Bu hafta prompt yazımı yok; sunum ve paylaşım yapılır." : "Örnek prompt: “" + k.prompt + "” Öğrenciler kendi prompt'unu yazar, üretilen kodu okuyup satır satır açıklar." },
          { baslik: "2. ders · Gerçek Arduino ve test", metin: k.gercek }],
        olcme: "Test tablosu, çalışan devre, prompt değerlendirmesi ve çıkış bileti.", zengin: k.gelistir,
        destek: "Hazır devre fotoğrafı ve pin tablosu verilir; prompt cümle başlatıcılarla yazılır; eşli çalışma yapılır.",
        ozgun: true, urun: k.proje, kod: k, ekler: kodKagitlari(k) }];
    }
    if (plan === "D3") {
      const k = w.kitap;
      return [{ kaynak: "Destek 3 Etkinlik Kitabı", ad: w.etkinlik, soru: k.buyukSoru, giris: k.giris, dersler: k.dersler, olcme: k.olcme,
        zengin: k.zengin, destek: k.destek, ekler: k.ekler.map((e) => ({ ...e, pdf: w.pdfEk })), pdf: w.pdf, pdfEk: w.pdfEk, sayfalar: k.sayfalar }];
    }
    const adlar = w.etkinlik.split(/\s*\/\s*/);
    return adlar.map((hamAd, i) => {
      const ad = hamAd.replace(/\(.*?\)/g, "").trim();
      const saat = (hamAd.match(/\((\d) saat\)/) || [])[1];
      const norm = (s) => s.toLocaleUpperCase("tr").replace(/[^A-ZÇĞİÖŞÜ0-9]/g, "");
      const meb = w.meb.find((m) => norm(m.ad).startsWith(norm(ad).slice(0, 10)) || norm(ad).startsWith(norm(m.ad).slice(0, 10)));
      if (meb) {
        const p = meb.paragraflar;
        return { kaynak: "MEB Destek Eğitim Programı yardımcı materyali", ad, saat, soru: meb.sorular[0] || "", sorular: meb.sorular,
          giris: p[0] || "", dersler: p.slice(1).map((m, j) => ({ baslik: `Adım ${j + 1}`, metin: m })), olcme: "Etkinliğe ait dereceli puanlama anahtarı / öz değerlendirme formu (MEB materyalindeki karekod).",
          ekler: meb.ekler.map((e) => ({ ...e, pdf: meb.pdf })), pdf: meb.pdf, sure: meb.sure, sayfalar: meb.sayfalar };
      }
      const oz = OZ[w.no + "ab"[i]] || OZ[String(w.no)];
      if (oz) return { kaynak: "Öğretmen Masası özgün etkinliği (plana göre hazırlandı)", ozgun: true, ad, saat, soru: oz.soru, giris: oz.giris,
        dersler: oz.dersler, olcme: w.olcme + " • Ürün: " + oz.urun, zengin: oz.zengin, destek: oz.destek, ekler: oz.ekler, urun: oz.urun };
      return { kaynak: "—", ad, saat, soru: "", giris: "", dersler: [], ekler: [] };
    });
  }

  function haftaninGunleri(w) {
    const bas = isoYaz(w.bas), bit = isoYaz(gunEkle(w.bit, 2));
    return GN.filter((g) => (g.bas <= bit && g.bit >= bas) || (g.anahtar && w.gunler.includes(g.anahtar)));
  }

  // ---------- üst çubuk / şerit ----------
  function planSec(p) {
    plan = p; localStorage.setItem("masa.plan", p);
    document.body.dataset.plan = p;
    document.querySelectorAll(".plan-sec button").forEach((b) => b.setAttribute("aria-selected", b.dataset.plan === p));
    seritCiz(); yonlendir();
  }
  document.querySelectorAll(".plan-sec button").forEach((b) => b.onclick = () => planSec(b.dataset.plan));

  function seritCiz() {
    const w = simdikiHafta(), t = tatilBul(bugun), dersVar = bugun >= iso(TK.baslangic) && bugun <= iso(TK.bitis);
    const gl = GN.filter((g) => isoYaz(bugun) >= g.bas && isoYaz(bugun) <= g.bit);
    zilCiz(); kisiCiz();
    if (!$("#bugun")) return; // şerit yalnız Yıllık Plan sayfasında
    const hs = haftalar(), sira = hs.filter((x) => x.bas <= bugun).length, yuzde = Math.round(sira / hs.length * 100), dersler = bugunDersleri();
    $("#bugun").innerHTML = `<span class="bs-ikon">${ikon("takvim", 26)}</span><span class="bs-yazi"><span>Bugün: ${tarihYaz(bugun)}</span>` +
      (t ? `<span class="rozet tatil">Tatil: ${esc(t.ad)}</span>` : "") +
      (dersVar ? `<a href="#hafta/${w.no}"><b>${w.no}. Hafta:</b> ${esc(haftaAdi(w))} (${gunYaz(isGunuSay(w))} iş günü)</a>` : "<span>Ders yılı dışında</span>") +
      gl.map((g) => `<span class="rozet ${g.tur}">${esc(g.ad)}</span>`).join("") +
      (dersler.length ? `<span>Bugünkü derslerim: ${dersler.map((d) => `<a href="#" data-git="${d.k}/${d.no}">${esc(d.ad)}</a>`).join(", ")}</span>` : "") + projeSerit() + `</span>
      <span class="bs-ilerleme"><span>Yıllık Plan İlerlemesi</span><span class="bs-cubuk"><i style="width:${yuzde}%"></i></span><span>${sira} / ${hs.length} Hafta</span><b>%${yuzde}</b></span>`;
  }

  function bugunDersleri() { // [{ k: program, no: hafta, ad }]
    if (tatilBul(bugun)) return [];
    const g = bugun.getDay();
    return Object.entries(TK.program).filter(([, p]) => p[g]).map(([k, p]) => { const w = PD.planlar[k].haftalar.find((x) => bugun >= x.bas && bugun <= x.bit);
      return w && { k, no: w.no, ad: `${PD.planlar[k].ad} (${p[g]} saat)` }; }).filter(Boolean);
  }
  document.addEventListener("click", (e) => { const a = e.target.closest("[data-git]"); if (!a) return; e.preventDefault();
    const [k, n, sekme] = a.dataset.git.split("/"); if (k !== plan) planSec(k); location.hash = `hafta/${n}/${sekme || "gunluk"}`; });

  // ---------- sayfa üstü: ad, bildirim zili, öğretmen düğmesi, arama ----------
  const { ikon, resim } = ARAYUZ;
  const haftaAdi = (w) => ARAYUZ.baslikYap(w.etkinlik.replace(/\s*\(2 saat\)/g, ""));
  const temaAdi = (w) => `${w.temaNo}. Tema: ${ARAYUZ.baslikYap(w.tema.replace(/\s*\(2 saat\)/g, ""))}`;
  const gunYaz = (n) => String(n).replace(".", ",");
  // Sayfaların pastel başlık bandı: renkli resim, başlık, açıklama, düğmeler; sağ resim yalnız geniş ekranda görünür.
  const hero = (r, baslik, aciklama, dugmeler = "", sag = "") => `<div class="ust-baslik hero"><span class="hero-resim">${resim(r, 76)}</span><div class="hero-yazi"><h1>${baslik}</h1><p>${aciklama}</p></div>${sag ? `<span class="hero-sag">${resim(sag, 84)}</span>` : ""}${dugmeler ? `<div class="dugmeler">${dugmeler}</div>` : ""}</div>`;

  function cubukCiz(yol, no) {
    const P = PD.planlar[plan];
    if (yol === "plan") $("#cubukBas").innerHTML = `<div class="cubuk-baslik"><h1>${esc(P.ad)} Yıllık Planı</h1><span class="yil-rozet">${ikon("ay", 20)}2026–2027 Eğitim Öğretim Yılı</span></div><p>Haftaya dokunun: kazanım, etkinlik, günlük plan, sunum ve çalışma kâğıtları açılır.</p>`;
    else { const m = ARAYUZ.MENU.find((x) => x && x[0] === yol); $("#cubukBas").innerHTML = `<div class="cubuk-ad">${esc(yol === "hafta" ? `${no}. Hafta` : m ? m[1] : "")}</div>${yol === "hafta" || yol === "bu-hafta" ? `<p>${esc(P.ad)}</p>` : ""}`; }
    ARAYUZ.aktif(yol === "hafta" ? "plan" : yol);
  }

  function bildirimler() {
    const L = [], t = tatilBul(bugun), bs = isoYaz(bugun), b7 = isoYaz(gunEkle(bugun, 7));
    if (t) L.push({ r: "tatil", ad: `Bugün tatil: ${t.ad}`, alt: tarihYaz(bugun), git: "href=\"#plan\"" });
    bugunDersleri().forEach((d) => L.push({ r: "takvim", ad: d.ad, alt: `Bugünkü ders · ${d.no}. hafta günlük planı`, git: `href="#" data-git="${d.k}/${d.no}"` }));
    projeler.filter((p) => p.durum !== "tamam" && p.sonTarih && kalanGun(p.sonTarih) >= 0 && kalanGun(p.sonTarih) <= 30)
      .forEach((p) => L.push({ r: "roket", ad: p.ad, alt: `${PROJE_TUR[p.tur].ad} · son tarihe ${kalanGun(p.sonTarih)} gün`, git: `href="#projeler/${p.tur}"` }));
    GN.filter((g) => g.bit >= bs && g.bas <= b7).forEach((g) => L.push({ r: "ozelgun", ad: g.ad, alt: kisaTarih(iso(g.bas), iso(g.bit)), git: `href="#gunler/hepsi/${g.id}"` }));
    return L;
  }
  const zilImza = (L) => isoYaz(bugun) + L.map((x) => x.ad).join("|");
  function zilCiz() {
    const L = bildirimler();
    $("#btnZil").classList.toggle("yeni", L.length > 0 && localStorage.getItem("masa.zil") !== zilImza(L));
    $("#zilPanel").innerHTML = `<b class="zp-baslik">Bugün ve yaklaşanlar</b>` + (L.length ? L.map((x) => `<a ${x.git}>${resim(x.r, 34)}<span><b>${esc(x.ad)}</b><small>${esc(x.alt)}</small></span></a>`).join("") : `<p class="not">Bugün ders, önümüzdeki 7 günde özel gün ve 30 gün içinde proje son tarihi yok.</p>`);
  }
  function kisiCiz() {
    const A = (ayar.ogretmen || "").trim().split(/\s+/).filter(Boolean), b = $("#btnKisi");
    b.innerHTML = A.length ? esc((A[0][0] + (A.length > 1 ? A[A.length - 1][0] : "")).toLocaleUpperCase("tr")) : ikon("kisi", 24);
    b.title = A.length ? `${ayar.ogretmen} · Ayarlar` : "Ayarlar";
  }
  function panelAc(ac) { $("#zilPanel").hidden = !ac; $("#btnZil").setAttribute("aria-expanded", ac); if (ac) { localStorage.setItem("masa.zil", zilImza(bildirimler())); $("#btnZil").classList.remove("yeni"); } }

  const sade = (s) => String(s || "").toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, (c) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" }[c]));
  let dizin = [];
  function dizinKur() { // aranabilir her şey: { r: resim, ad, alt, git, ek: görünmeyen aranan metin }
    const D = [];
    [plan, ...GRUP_PLAN.filter((k) => k !== plan)].forEach((k) => PD.planlar[k].haftalar.forEach((w) => D.push({ r: ARAYUZ.konuResmi(w.etkinlik), ad: `${w.no}. Hafta: ${haftaAdi(w)}`, alt: `${PD.planlar[k].ad} · ${temaAdi(w)}`, git: `href="#" data-git="${k}/${w.no}/etkinlik"`, ek: `${w.kazanimlar.join(" ")} ${w.icerik} ${w.materyal}` })));
    ARAYUZ.MENU.filter(Boolean).forEach(([y, ad]) => D.push({ r: "kitap", ad, alt: "Sayfa", git: `href="${y.endsWith(".html") ? y : "#" + y}"` }));
    GN.forEach((g) => D.push({ r: "ozelgun", ad: g.ad, alt: `Belirli gün · ${kisaTarih(iso(g.bas), iso(g.bit))}`, git: `href="#gunler/hepsi/${g.id}"`, ek: g.amac }));
    projeler.forEach((p) => D.push({ r: "roket", ad: p.ad, alt: `${PROJE_TUR[p.tur].ad} projesi`, git: `href="#projeler/${p.tur}"`, ek: `${p.aciklama || ""} ${p.kategori || ""}` }));
    window.CANVA.etkinlikler.forEach((c, i) => D.push({ r: "palet", ad: c.ad, alt: `Canva · ${AYLAR[c.ay]}`, git: `href="#canva/${i}"`, ek: `${c.beceri} ${c.amac}` }));
    Object.entries(KL.programlar).forEach(([k, p]) => p.haftalar.forEach((w, i) => D.push({ r: "zar", ad: w.ad, alt: `Çocuk Kulübü · ${p.ad} · ${i + 1}. hafta`, git: `href="#kulup/${k}/${i}"`, ek: `${w.amac} ${(w.oyunlar || []).join(" ")}` })));
    Object.keys(DKO()).forEach((o) => D.push({ r: "dokun", ad: o, alt: "Dokunarak Etkinlik", git: `href="#dokun/${encodeURIComponent(o)}"` }));
    return D.map((d) => ({ ...d, a: sade(d.ad), t: sade(`${d.ad} ${d.alt} ${d.ek || ""}`) }));
  }
  function araYap() {
    const s = sade($("#ara").value).trim(), K = s.split(/\s+/), S = $("#araSonuc");
    S.hidden = !s; $("#ara").setAttribute("aria-expanded", !!s); if (!s) return;
    const B = dizin.filter((d) => K.every((k) => d.t.includes(k)));
    const L = [...B.filter((d) => K.every((k) => d.a.includes(k))), ...B.filter((d) => !K.every((k) => d.a.includes(k)))].slice(0, 12);
    S.innerHTML = L.length ? L.map((d) => `<a ${d.git}>${resim(d.r, 34)}<span><b>${esc(d.ad)}</b><small>${esc(d.alt)}</small></span></a>`).join("") : `<p class="not">“${esc($("#ara").value)}” için sonuç yok.</p>`;
  }
  $("#ara").addEventListener("focus", () => { dizin = dizinKur(); araYap(); });
  $("#ara").addEventListener("input", araYap);
  $(".cubuk-ara").addEventListener("keydown", (e) => {
    const L = [...$("#araSonuc").querySelectorAll("a")], i = L.indexOf(document.activeElement);
    if (e.key === "Enter" && i < 0 && L[0]) { e.preventDefault(); L[0].click(); }
    if (e.key === "ArrowDown" && L.length) { e.preventDefault(); L[Math.min(i + 1, L.length - 1)].focus(); }
    if (e.key === "ArrowUp" && L.length) { e.preventDefault(); (i > 0 ? L[i - 1] : $("#ara")).focus(); }
  });
  $("#btnZil").onclick = () => panelAc($("#zilPanel").hidden);
  $("#btnTema").onclick = () => ARAYUZ.temaDegis();
  document.addEventListener("click", (e) => { // seçim yapılınca ya da dışarı tıklanınca kapanır
    if (!e.target.closest(".cubuk-ara") || e.target.closest("#araSonuc a")) $("#araSonuc").hidden = true;
    if (!e.target.closest(".zil-kutu") || e.target.closest("#zilPanel a")) $("#zilPanel").hidden || panelAc(false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { $("#araSonuc").hidden = true; if (!$("#zilPanel").hidden) { panelAc(false); $("#btnZil").focus(); } } });

  // ---------- projeler: TEKNOFEST ve eTwinning ----------
  const PROJE_TUR = {
    teknofest: { ad: "TEKNOFEST", renk: "milli",
      bilgi: "İlkokul ve ortaokul için en uygun yarışma: İnsanlık Yararına Teknolojiler (TÜBİTAK). 2026 takvimi: başvuru 20 Şubat, Ön Değerlendirme Raporu 25 Mart 17.00, sunum teslimi 30 Haziran, çevrim içi sunum 8-20 Temmuz, final Ağustos-Eylül. Takım en fazla 6 öğrenci ve tek danışmandan oluşur. Rapor ve yarı final ön eleme içindir; nihai puanın tamamı prototip ve final sunumundan gelir. Danışman yol gösterir, işi öğrenciler yapar. 2027 tarihleri şartnamede ilan edilince güncelleyin.",
      linkler: [["TEKNOFEST yarışmaları", "https://www.teknofest.org/tr/yarismalar/"], ["İnsanlık Yararına Teknoloji", "https://teknofest.org/tr/yarismalar/insanlik-yararina-teknoloji-yarismasi/"], ["T3 KYS başvuru", "https://www.t3kys.com"]],
      adimlar: ["Problem avı ve alt tema seçimi", "Takımı (en fazla 6) ve danışmanı belirle", "Veri topla, benzer çözümleri araştır", "T3 KYS'den başvuruyu yap", "Ön Değerlendirme Raporunu yaz ve yükle", "Prototipi üret ve test et", "Proje sunumunu hazırla ve yükle", "Çevrim içi sunum (yarı final)", "Final: prototip, poster ve sunum"] },
    etwinning: { ad: "eTwinning", renk: "ab",
      bilgi: "2026-2028 Avrupa teması “Geleceğe Hazır Okullar” (Future-ready schools): temel beceriler, kapsayıcılık ve iyi oluş, dijital beceriler ve yapay zekâ, aktif vatandaşlık, sürdürülebilirlik, uyum ve dayanıklılık. Kalite Etiketi yalnız Avrupa projelerine (kurucular iki ülkeden) verilir. 2026'da son başvuru 1 Temmuz'du; projede Türkiye'den en fazla 10 öğretmen, öğretmen başına en fazla 4 başvuru, boş TwinSpace'li başvurular reddedildi. Türkiye Özel Ödülleri aynı formun Açıklama kısmına yazılan ibareyle istenir ve yalnız Kalite Etiketi alan projeler arasından verilir.",
      linkler: [["Avrupa Okul Eğitimi Platformu", "https://school-education.ec.europa.eu/tr"], ["eTwinning Türkiye", "https://etwinning.meb.gov.tr"], ["2026 Kalite Etiketi rehberi", "https://etwinning.meb.gov.tr/wp-content/uploads/2026/02/2026_Kalite_Etiketi_Basvuru_Sureci_TR_Ozel_Odulleri.pdf"]],
      adimlar: ["ESEP'te proje ortağı bul", "Proje planını ortak okulla yaz", "Projeyi kaydet ve onay al", "Veli izinlerini al, öğrencileri TwinSpace'e ekle", "Ortak etkinlikleri yürüt (aylık plan)", "Yaygınlaştır (okul sitesi, pano, veli)", "Değerlendirme anketi ve proje ürünü", "Ulusal / Avrupa Kalite Etiketi başvurusu"] }
  };
  const DURUM = { fikir: "Fikir", basvuru: "Başvuru aşaması", devam: "Devam ediyor", tamam: "Tamamlandı" };
  let projeler = JSON.parse(localStorage.getItem("masa.projeler") || "null") || JSON.parse(JSON.stringify(window.PROJELER || []));
  const projeKaydet = () => { localStorage.setItem("masa.projeler", JSON.stringify(projeler)); seritCiz(); };
  // eTwinning plan kartları: yeni plan geldiğinde her cihazda kendiliğinden güncellenir; işaretlenen adımlar ve Kalite Etiketi taslağı korunur.
  const planHepsi = () => (window.ETWINNING_PLAN || []).concat(window.TEKNOFEST_PLAN || []);
  const planBirlestir = () => { const P = JSON.parse(JSON.stringify(planHepsi())), var_ = new Set(projeler.map((p) => p.id)); projeler = projeler.map((p) => { const y = P.find((x) => x.id === p.id); if (!y) return p; const bitti = new Set((p.adimlar || []).filter((a) => a.tamam).map((a) => a.ad)); return { ...p, ad: y.ad, kategori: y.kategori, aciklama: y.aciklama, baglanti: y.baglanti ?? p.baglanti, ortaklar: y.ortaklar, baslangic: y.baslangic, sonTarih: y.sonTarih, adimlar: y.adimlar.map((a) => ({ ...a, tamam: bitti.has(a.ad) })) }; }).concat(P.filter((p) => !var_.has(p.id))); localStorage.setItem("masa.projeler", JSON.stringify(projeler)); localStorage.setItem("masa.planImza", JSON.stringify(planHepsi())); };
  if (planHepsi().length && localStorage.getItem("masa.planImza") !== JSON.stringify(planHepsi())) planBirlestir();

  function kalanGun(t) { return t ? Math.round((iso(t) - bugun) / 864e5) : null; }

  function projelerSayfa(tur) {
    const T = PROJE_TUR[tur] ? tur : "teknofest", B = PROJE_TUR[T];
    const liste = projeler.filter((p) => p.tur === T).sort((a, b) => (a.durum === "tamam") - (b.durum === "tamam") || (a.sonTarih || "9").localeCompare(b.sonTarih || "9"));
    $("#sahne").innerHTML = `${hero("roket", "Projeler", "TEKNOFEST ve eTwinning projelerinizi buradan yönetin. Yaklaşan son tarihler zil simgesinde ve Yıllık Plan'da görünür.", `${T === "etwinning" ? '<button class="dugme ana" id="pPlan">2026-27 projelerimi ekle</button><button class="dugme" id="pOdul">2027 ödül odaklı proje taslağı</button>' : ""}<button class="dugme ana" id="pYeni">+ Yeni ${B.ad} projesi</button>`)}
      <div class="sekmeler" role="tablist">${Object.entries(PROJE_TUR).map(([k, v]) => `<button role="tab" aria-selected="${k === T}" data-t="${k}">${v.ad} (${projeler.filter((p) => p.tur === k).length})</button>`).join("")}</div>
      <div class="iki-sutun"><div>${liste.length ? liste.map(projeKart).join("") : `<div class="kart"><p>Henüz ${B.ad} projesi yok.</p><button class="dugme ana" id="pYeni2">+ İlk projeyi ekle</button></div>`}</div>
        <div><div class="kart" style="margin-bottom:16px"><h3>${B.ad} hakkında</h3><p class="not" style="font-size:.92rem">${esc(B.bilgi)}</p>
          <ol class="akis" style="margin-top:8px">${B.adimlar.map((a) => `<li style="padding:8px 0 8px 48px"><span>${esc(a)}</span></li>`).join("")}</ol>
          <div class="dugmeler" style="margin-top:10px">${B.linkler.map(([ad, u]) => `<a class="dugme kucuk" href="${u}" target="_blank" rel="noopener">${ad} ↗</a>`).join("")}</div></div>
        <div class="kart"><h3>Yedek ve paylaşım</h3><p class="not">Projeler bu cihazda saklanır. Telefon ile bilgisayar arasında taşımak için yedeği indirip öbür cihazda yükleyin. Sitede herkese görünmesi için “yayın dosyası”nı indirip <code>js/projeler.js</code> dosyasının yerine koyun.</p>
          <div class="dugmeler" style="margin-top:10px"><button class="dugme kucuk" id="pYedek">Yedeği indir</button><label class="dugme kucuk" style="cursor:pointer">Yedeği yükle<input type="file" id="pYukle" accept=".json" hidden></label><button class="dugme kucuk" id="pYayin">Yayın dosyasını indir</button></div></div></div></div>`;
    document.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => location.hash = "projeler/" + b.dataset.t);
    [$("#pYeni"), $("#pYeni2")].forEach((b) => b && (b.onclick = () => projeFormu({ tur: T })));
    if ($("#pPlan")) $("#pPlan").onclick = () => { planBirlestir(); projeKaydet(); projelerSayfa("etwinning"); };
    if ($("#pOdul")) $("#pOdul").onclick = () => { projeler = projeler.concat(odulProjesi()); projeKaydet(); projelerSayfa("etwinning"); };
    $("#sahne").querySelectorAll("[data-pd]").forEach((b) => b.onclick = () => projeFormu(projeler.find((p) => p.id === b.dataset.pd)));
    $("#sahne").querySelectorAll("[data-psil]").forEach((b) => b.onclick = () => {
      if (b.dataset.onay !== "1") { b.dataset.onay = "1"; b.textContent = "Emin misin? Tekrar dokun"; return; }
      projeler = projeler.filter((p) => p.id !== b.dataset.psil); projeKaydet(); projelerSayfa(T); });
    $("#sahne").querySelectorAll("[data-padim]").forEach((c) => c.onchange = () => {
      const [id, i] = c.dataset.padim.split(":"), p = projeler.find((x) => x.id === id); p.adimlar[+i].tamam = c.checked; projeKaydet(); projelerSayfa(T); });
    $("#sahne").querySelectorAll("[data-pbas]").forEach((b) => b.onclick = () => bas(projeSayfasi(projeler.find((p) => p.id === b.dataset.pbas))));
    $("#pYedek").onclick = () => indir(`projeler-yedek-${isoYaz(bugun)}.json`, JSON.stringify(projeler, null, 2), "application/json");
    $("#pYayin").onclick = () => indir("projeler.js", "// Sitede herkese görünen projeler (Öğretmenler Odası).\nwindow.PROJELER = " + JSON.stringify(projeler.map(({ odr, ql, ...acik }) => acik), null, 2) + ";\n", "text/javascript");
    $("#pYukle").onchange = async (e) => { try { const v = JSON.parse(await e.target.files[0].text()); if (Array.isArray(v)) { const yeni = new Map(v.map((p) => [p.id, p])); projeler = projeler.map((p) => yeni.has(p.id) ? { ...p, ...yeni.get(p.id) } : p).concat(v.filter((p) => !projeler.some((x) => x.id === p.id))); projeKaydet(); projelerSayfa(T); } } catch (x) { alert("Dosya okunamadı."); } };
  }

  function projeKart(p) {
    const k = kalanGun(p.sonTarih), biten = (p.adimlar || []).filter((a) => a.tamam).length, top = (p.adimlar || []).length;
    return `<div class="kart gun-kart ${PROJE_TUR[p.tur].renk}" style="margin-bottom:14px">
      <div class="gun-tarih"><span class="rozet ${p.durum === "tamam" ? "dunya" : PROJE_TUR[p.tur].renk}">${DURUM[p.durum] || "Fikir"}</span>${p.kategori ? `<b>${esc(p.kategori)}</b>` : ""}
        ${p.sonTarih ? `<span class="rozet ${k !== null && k <= 14 && k >= 0 ? "tatil" : ""}">Son tarih: ${tarihYaz(iso(p.sonTarih))}${k >= 0 ? ` · ${k} gün kaldı` : " · geçti"}</span>` : ""}</div>
      <h2 style="margin:8px 0 4px">${esc(p.ad)}</h2>
      ${p.aciklama ? `<p style="margin:4px 0 8px">${esc(p.aciklama)}</p>` : ""}
      <table class="bilgi-tablo">${p.ogrenciler ? `<tr><th>Öğrenciler</th><td>${esc(p.ogrenciler)}</td></tr>` : ""}${p.ortaklar ? `<tr><th>${p.tur === "etwinning" ? "Ortak okullar / ülkeler" : "Danışman / ekip"}</th><td>${esc(p.ortaklar)}</td></tr>` : ""}${p.baslangic ? `<tr><th>Başlangıç</th><td>${tarihYaz(iso(p.baslangic))}</td></tr>` : ""}${p.baglanti ? `<tr><th>Bağlantı</th><td><a href="${esc(p.baglanti)}" target="_blank" rel="noopener">${esc(p.baglanti.replace(/^https?:\/\//, "").slice(0, 50))}</a></td></tr>` : ""}</table>
      ${top ? `<div style="margin-top:10px"><div class="not">İlerleme: ${biten}/${top}</div><div class="ilerleme" style="margin:6px 0 8px"><i style="width:${top ? biten / top * 100 : 0}%"></i></div>
        ${p.adimlar.map((a, i) => `<label style="display:flex;gap:8px;align-items:center;padding:3px 0;font-size:.93rem"><input type="checkbox" style="width:auto" data-padim="${p.id}:${i}" ${a.tamam ? "checked" : ""}>${a.tamam ? `<s>${esc(a.ad)}</s>` : esc(a.ad)}</label>`).join("")}</div>` : ""}
      <div class="dugmeler" style="margin-top:12px">${p.tur === "teknofest" ? `<a class="dugme kucuk ana" href="#odr/${p.id}">Ön Değerlendirme Raporu${p.odr ? ` · %${Math.round(odrKontrol(p.odr).filter((k) => k.ok).length / odrKontrol(p.odr).length * 100)}` : ""}</a>` : `<a class="dugme kucuk ana" href="#ql/${p.id}">Kalite Etiketi başvurusu${p.ql && p.ql.puan ? ` · ${qlPuan(p.ql).toplam.toFixed(1)}/25` : ""}</a>`}<button class="dugme kucuk" data-pd="${p.id}">Düzenle</button><button class="dugme kucuk" data-pbas="${p.id}">Proje kartını yazdır</button><button class="dugme kucuk" data-psil="${p.id}">Sil</button></div></div>`;
  }

  function projeFormu(p) {
    const yeni = !p.id, T = PROJE_TUR[p.tur];
    const d = $("#projeDlg"), f = d.querySelector("form");
    f.innerHTML = `<h2>${yeni ? "Yeni" : "Düzenle:"} ${T.ad} projesi</h2>
      <label>Proje adı <input name="ad" required value="${esc(p.ad || "")}"></label>
      <label>${p.tur === "teknofest" ? "Yarışma kategorisi" : "Proje konusu / yaş grubu"} <input name="kategori" value="${esc(p.kategori || "")}"></label>
      <label>Durum <select name="durum">${Object.entries(DURUM).map(([k, v]) => `<option value="${k}" ${p.durum === k ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label>Başlangıç <input type="date" name="baslangic" value="${p.baslangic || ""}"></label><label>Son tarih <input type="date" name="sonTarih" value="${p.sonTarih || ""}"></label></div>
      <label>Öğrenciler <input name="ogrenciler" value="${esc(p.ogrenciler || "")}" placeholder="Takım adı ya da öğrenci adları"></label>
      <label>${p.tur === "etwinning" ? "Ortak okullar / ülkeler" : "Danışman / ekip"} <input name="ortaklar" value="${esc(p.ortaklar || "")}"></label>
      <label>Kısa açıklama <textarea name="aciklama" rows="3">${esc(p.aciklama || "")}</textarea></label>
      <label>Bağlantı (TwinSpace, başvuru sayfası, video…) <input name="baglanti" value="${esc(p.baglanti || "")}"></label>
      <label>Adımlar (her satıra bir adım) <textarea name="adimlar" rows="6">${esc((p.adimlar || T.adimlar.map((a) => ({ ad: a }))).map((a) => a.ad).join("\n"))}</textarea></label>
      <menu><button value="iptal" formnovalidate>Vazgeç</button><button value="kaydet" class="ana">Kaydet</button></menu>`;
    d.onclose = () => {
      if (d.returnValue !== "kaydet") return;
      const v = Object.fromEntries(new FormData(f));
      const eski = Object.fromEntries((p.adimlar || []).map((a) => [a.ad, a.tamam]));
      const kayit = { ...p, ...v, id: p.id || "p" + Date.now().toString(36), adimlar: v.adimlar.split("\n").map((s) => s.trim()).filter(Boolean).map((ad) => ({ ad, tamam: !!eski[ad] })) };
      projeler = yeni ? projeler.concat(kayit) : projeler.map((x) => x.id === p.id ? kayit : x);
      projeKaydet(); projelerSayfa(p.tur);
    };
    d.showModal();
  }

  function projeSayfasi(p) {
    const T = PROJE_TUR[p.tur];
    return `<div class="sayfa"><div class="s-ust"><span>${esc(ayar.okul || "BİLSEM")} · ${T.ad}</span><span>Proje Kartı</span></div>
      <h1>${esc(p.ad)}</h1>
      <table><tr><th>Kategori / konu</th><td>${esc(p.kategori || "")}</td><th>Durum</th><td>${DURUM[p.durum] || ""}</td></tr>
        <tr><th>Başlangıç</th><td>${p.baslangic ? tarihYaz(iso(p.baslangic)) : ""}</td><th>Son tarih</th><td>${p.sonTarih ? tarihYaz(iso(p.sonTarih)) : ""}</td></tr>
        <tr><th>Öğrenciler</th><td colspan="3">${esc(p.ogrenciler || "")}</td></tr>
        <tr><th>${p.tur === "etwinning" ? "Ortaklar" : "Danışman / ekip"}</th><td colspan="3">${esc(p.ortaklar || "")}</td></tr>
        <tr><th>Açıklama</th><td colspan="3" style="height:30mm">${esc(p.aciklama || "")}</td></tr>
        <tr><th>Danışman öğretmen</th><td colspan="3">${esc(ayar.ogretmen || "")}</td></tr></table>
      <table><tr><th style="width:12mm">✓</th><th>Adım</th><th style="width:40mm">Tarih / not</th></tr>${(p.adimlar || []).map((a) => `<tr><td>${a.tamam ? "✓" : ""}</td><td>${esc(a.ad)}</td><td></td></tr>`).join("")}</table>
      <div class="s-alt"><span>${T.ad} proje takibi</span><span>Öğretmenler Odası · 2026-2027</span></div></div>`;
  }

  function indir(ad, icerik, tip) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([icerik], { type: tip + ";charset=utf-8" })); a.download = ad; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ---------- TEKNOFEST Ön Değerlendirme Raporu (ÖDR) sihirbazı ----------
  // Bölüm sırası geçmiş yıl şablonlarındaki ortak akışa göre kuruldu; resmî şablon başvurudan sonra
  // takımlara gönderilir, bu taslak oraya aktarılır. Takvim 2026 İYT-İlkokul şartnamesine göre tahminidir.
  const TF_TAHMINI = { tBasvuru: "2027-02-19", tOdr: "2027-03-24", tSunum: "2027-06-30", tCevrim: "2027-07-08", tFinal: "2027-08-30" };
  const TF_YARISMA = ["İnsanlık Yararına Teknolojiler (İlkokul)", "İnsanlık Yararına Teknolojiler (Ortaokul)", "İnsanlık Yararına Teknolojiler (Lise)",
    "Eğitim Teknolojileri", "Akıllı Ulaşım", "Engelsiz Yaşam Teknolojileri", "Deneyap Kart Robolig", "Diğer"];
  const TF_TEMA = ["Doğa, Çevre ve Sürdürülebilirlik › Atık Yönetimi ve Geri Dönüşüm Teknolojileri", "Doğa, Çevre ve Sürdürülebilirlik › Yeşil Teknolojiler ve Yenilenebilir Enerji",
    "Doğa, Çevre ve Sürdürülebilirlik › Akıllı Şehirler ve Sürdürülebilir Yaşam", "Doğa, Çevre ve Sürdürülebilirlik › Doğal Yaşam, Ekosistem ve Biyoçeşitlilik",
    "Doğa, Çevre ve Sürdürülebilirlik › Afet Teknolojileri ve Güvenli Alanlar", "Astronomi, Uzay Bilimleri ve Havacılık › Gezegenimiz ve Evren",
    "Astronomi, Uzay Bilimleri ve Havacılık › Astronomide Gözlemler ve Teleskoplar", "Astronomi, Uzay Bilimleri ve Havacılık › Uzay Teknolojileri, Uydular ve Roketler",
    "Astronomi, Uzay Bilimleri ve Havacılık › Uzayda Yaşam ve Kolonileşme", "Sağlıklı Yaşam › Fiziksel ve Zihinsel Sağlık", "Sağlıklı Yaşam › Besin (Gıda) Teknolojileri",
    "Sağlıklı Yaşam › Sürdürülebilir Tarım ve Biyoteknoloji", "Diğer (şartnamedeki temayı yazın)"];

  const ODR_BOLUM = [
    { id: "takvim0", ad: "0. Yarışma takvimi", not: "2027 şartnamesi yayımlanınca bu tarihleri güncelleyin. Varsayılanlar 2026 İnsanlık Yararına Teknolojiler takvimine göre tahminidir (2026: başvuru 20 Şubat, ÖDR 25 Mart 17.00, sunum 30 Haziran, çevrim içi sunum 8-20 Temmuz).",
      alanlar: [{ k: "tBasvuru", l: "Son başvuru tarihi", tip: "tarih" }, { k: "tOdr", l: "ÖDR son teslim tarihi", tip: "tarih" }, { k: "tSunum", l: "Proje sunumu son teslim", tip: "tarih" },
        { k: "tCevrim", l: "Çevrim içi sunum (yarı final)", tip: "tarih" }, { k: "tFinal", l: "Final (yaklaşık)", tip: "tarih" }] },
    { id: "bilgi", ad: "1. Takım ve proje bilgileri", alanlar: [
      { k: "projeAdi", l: "Proje adı", ip: "Kısa, akılda kalan ve ne yaptığını söyleyen bir ad. Ör. “Dokunmadan Açılan Akıllı Çöp Kutusu”." },
      { k: "yarisma", l: "Yarışma", tip: "secim", se: TF_YARISMA },
      { k: "tema", l: "Ana tema › alt tema", tip: "secim", se: TF_TEMA, ip: "Proje tek bir alt temaya net biçimde oturmalı. Aynı proje birden fazla kategoriye başvurursa başvurular geçersiz sayılır." },
      { k: "takimAdi", l: "Takım adı" }, { k: "okul", l: "Okul / kurum" }, { k: "danisman", l: "Danışman öğretmen (yalnız bir kişi)" },
      { k: "onceki", l: "Bu proje daha önce bir yarışmaya katıldı mı?", ip: "Şartname gereği: katıldıysa yarışmanın adı, yeri, tarihi, düzenleyeni ve sonucu yazılır; eski proje mutlaka geliştirilmiş olmalı. Katılmadıysa “Hayır”." }],
      tablolar: [{ k: "uyeler", l: "Takım üyeleri (en fazla 6 öğrenci; danışman bu sayıya dâhil değil)", cols: ["Ad Soyad", "Sınıf", "Projedeki görevi"], min: 2 }] },
    { id: "ozet", ad: "2. Proje özeti", alanlar: [{ k: "ozet", l: "Projenizi 3-5 cümleyle anlatın", tip: "uzun", hedef: [40, 130],
      ip: "Sırasıyla: Hangi sorunu fark ettik? Ne tasarladık? Nasıl çalışıyor? Kime ne fayda sağlıyor? Okuyan biri 30 saniyede anlamalı. Bu bölümü en son yazın." }] },
    { id: "problem", ad: "3. Problem (sorun) tanımı", alanlar: [
      { k: "problem", l: "Sorun nedir? Nerede, kimde görülüyor?", tip: "uzun", hedef: [40, 200], ip: "Sorunu önce tek cümleyle yazın, sonra nerede ve kimde ortaya çıktığını anlatın. Genel (“dünyada çevre kirliliği var”) değil, yerel ve somut olsun." },
      { k: "farkettik", l: "Sorunu nasıl fark ettiniz?", tip: "uzun", ip: "Kendi gözleminiz, yaşadığınız bir olay, yaptığınız anket ya da görüşme. Hakemler öğrencinin kendi gözlemini görmek ister." },
      { k: "veri", l: "Sorunu gösteren veri (sayı + kaynak)", tip: "uzun", ip: "En az bir sayı ve kaynağı: TÜİK, bakanlık, belediye, WHO/UNICEF raporu ya da kendi anketiniz (“Okulumuzda 80 öğrenciyle yaptığımız ankette %62'si …”). Kaynağı 11. bölüme ekleyin." }] },
    { id: "hedef", ad: "4. Hedef kitle", alanlar: [{ k: "hedef", l: "Projeden kimler, kaç kişi faydalanacak? Onlara nasıl ulaşılacak?", tip: "uzun",
      ip: "“Herkes” yazmayın. Birincil kullanıcı (ör. okulumuzdaki 450 öğrenci), ikincil kullanıcı (temizlik görevlileri), yaklaşık sayı ve ulaşma yolu." }] },
    { id: "cozum", ad: "5. Çözüm önerisi ve çalışma prensibi", alanlar: [
      { k: "cozum", l: "Çözümünüz nedir?", tip: "uzun", ip: "Ne tasarladığınızı tek paragrafta anlatın: bir cihaz mı, uygulama mı, model mi, oyun mu?" },
      { k: "calisma", l: "Nasıl çalışıyor? (adım adım, her satıra bir adım)", tip: "uzun", ip: "Girdi → işlem → çıktı: “1. Ultrasonik sensör yaklaşan eli algılar. 2. Arduino mesafeyi ölçer. 3. 20 cm'den yakınsa servo motor kapağı açar.” Raporda akış şeması ya da çizim kullanacaksanız not düşün." },
      { k: "teknoloji", l: "Malzemeler ve teknolojiler; neden bunları seçtiniz?", tip: "uzun", ip: "Arduino, sensörler, Tinkercad, Scratch, 3B yazıcı, karton maket… Seçim gerekçesi: ucuz, kolay bulunur, güvenli, okulda var." }] },
    { id: "ozgun", ad: "6. Özgünlük ve yenilikçi yön", alanlar: [{ k: "fark", l: "Çözümünüzü benzerlerinden farklı kılan nedir?", tip: "uzun",
      ip: "En az bir somut fark: daha ucuz, daha kolay kullanılır, yerel bir soruna özel, iki fikrin yeni bir birleşimi. Benzerini hiç bulamadık demek yerine en yakın örnekleri yazın." }],
      tablolar: [{ k: "benzer", l: "Benzer çözümler (en az 2)", cols: ["Benzer ürün / proje", "Ne yapıyor?", "Eksiği", "Bizim farkımız"], min: 2 }] },
    { id: "yontem", ad: "7. Bilimsel yöntem", alanlar: [
      { k: "soru", l: "Araştırma sorusu", ip: "Soru işaretiyle bitsin. Ör. “Kapağın kendiliğinden açılması öğrencilerin atığı kutuya atma oranını artırır mı?”" },
      { k: "hipotez", l: "Hipotez (tahmininiz)", ip: "“Bence … çünkü …”" },
      { k: "test", l: "Nasıl test edeceksiniz?", tip: "uzun", ip: "Neyi ölçeceksiniz, kaç kez, nerede? Önce-sonra karşılaştırması, ölçüm tablosu, kontrol durumu. Ör. “Kapak takılmadan önce ve sonra birer hafta kutu çevresine düşen atık sayılacak.”" },
      { k: "etik", l: "Etik ve güvenlik", tip: "uzun", ip: "Anket/görüşme varsa veli ve okul izni; kişisel veri toplanmaması; elektrik ve kesici alet güvenliği; canlılara zarar verilmemesi; kullanılan görsel ve kodlara kaynak gösterilmesi." }] },
    { id: "uygulama", ad: "8. Uygulanabilirlik: malzeme, bütçe ve riskler",
      tablolar: [{ k: "butce", l: "Malzeme ve tahmini maliyet", cols: ["Malzeme", "Adet", "Birim fiyat (TL)", "Nereden?"], min: 3, toplam: true },
        { k: "riskler", l: "Riskler ve B planı", cols: ["Risk", "Olasılık (az/orta/çok)", "B planımız"], min: 2 }] },
    { id: "etki", ad: "9. Toplumsal fayda ve beklenen etki", alanlar: [{ k: "etki", l: "Proje gerçekleşirse ne değişir? Başkaları nasıl kullanabilir?", tip: "uzun",
      ip: "Çevresel, sosyal ve ekonomik fayda. Ölçülebilir yazın: “Okulumuzda kutu dışına düşen atığı yarıya indirmeyi hedefliyoruz.” Yaygınlaştırma: başka okullar, belediye, açık kaynak paylaşım." }] },
    { id: "plan", ad: "10. Proje takvimi (iş-zaman çizelgesi)", not: "“Hazırlık planından doldur” düğmesi bugünden itibaren önerilen takvimi buraya aktarır; sonra düzenleyebilirsiniz.",
      tablolar: [{ k: "takvim", l: "İş-zaman çizelgesi", cols: ["Aşama", "Tarih aralığı", "Çıktı"], min: 4 }] },
    { id: "kaynak", ad: "11. Kaynakça", alanlar: [{ k: "kaynakca", l: "Kaynaklar (her satıra bir kaynak)", tip: "uzun",
      ip: "Yazar/kurum (yıl). Başlık. Bağlantı (Erişim tarihi). Ör. “TÜİK (2024). Atık İstatistikleri. https://data.tuik.gov.tr (Erişim: 12.12.2026)”. Kullandığınız görseller, kodlar ve geçmiş TEKNOFEST raporları da kaynak gösterilmeli." }] }
  ];

  const HAZIRLIK_ONCE = [
    ["Problem avı", "Okulda, evde ve çevrede gözlem yapılır; 10 sorun listelenir, en önemli 3'ü seçilir.", "Sorun listesi"],
    ["Tema ve sorun seçimi", "Sorun şartnamedeki alt temayla eşleştirilir; sorundan etkilenen kişilerle konuşulur.", "Seçilen sorun + alt tema"],
    ["Veri toplama", "Anket ya da gözlem planı yapılır (veli ve okul izni alınır); resmî istatistik aranır.", "Veri tablosu"],
    ["Benzer çözüm araştırması", "En az 2-3 benzer ürün ya da proje bulunur; eksikleri tabloya yazılır.", "Karşılaştırma tablosu"],
    ["Fikir üretme", "Beyin fırtınası ve SCAMPER ile 5 fikir üretilir, ölçütlerle biri seçilir.", "Seçilen çözüm"],
    ["Çözüm tasarımı", "Eskiz çizilir; çalışma prensibi adım adım ve akış şemasıyla yazılır.", "Eskiz + akış şeması"],
    ["Simülasyon", "Tinkercad, Scratch ya da kâğıt modelle ilk deneme yapılır.", "Çalışan simülasyon"],
    ["Malzeme ve bütçe", "Malzeme listesi çıkarılır, fiyatlar araştırılır; okulda olanlar işaretlenir.", "Bütçe tablosu"],
    ["Test planı ve riskler", "Araştırma sorusu, hipotez ve ölçüm planı yazılır; riskler ve B planı belirlenir.", "Test planı"],
    ["ÖDR yazımı 1", "Öğrenciler problem, hedef kitle ve çözüm bölümlerini kendi cümleleriyle yazar.", "Taslak 1"],
    ["ÖDR yazımı 2", "Özgünlük, yöntem, bütçe, takvim ve kaynakça tamamlanır; görseller eklenir.", "Taslak 2"],
    ["Hakem gözüyle kontrol", "Kontrol listesi uygulanır; metin resmî şablona aktarılır, sayfa sınırı kontrol edilir.", "Son taslak"],
    ["ÖDR teslimi", "Son tarihten en az 3 gün önce KYS'ye yüklenir.", "Teslim edilen rapor"]];
  const HAZIRLIK_SONRA = [
    ["İlk maket", "Karton ya da atık malzemeyle ölçekli maket yapılır.", "Maket"],
    ["Çalışan prototip", "Devre, yazılım ve gövde birleştirilir; temel çalışma prensibi gösterilir.", "Çalışan prototip"],
    ["Test", "Ölçüm tablosuyla en az üç deneme yapılır, sonuçlar kaydedilir.", "Test verisi"],
    ["İyileştirme", "Test sonuçlarına göre prototip geliştirilir.", "Prototip 2"],
    ["Proje sunumu hazırlığı", "Sunum şablonu doldurulur; fotoğraf ve video çekilir.", "Sunum dosyası"],
    ["Sunum teslimi", "Proje sunumu KYS'ye yüklenir.", "Teslim edilen sunum"]];

  function pazartesi(d) { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); x.setHours(12, 0, 0, 0); return x; }
  function tatilHaftasi(m) { return [0, 1, 2, 3, 4].every((i) => { const t = tatilBul(gunEkle(m, i)); return t && t.ara; }); }
  function haftalarArasi(bas, bit) { const L = []; for (let m = pazartesi(bas); m <= bit; m = gunEkle(m, 7)) L.push({ m, tatil: tatilHaftasi(m) }); return L; }
  function dagitHaftalara(gorevler, haftalarL) {
    const okul = haftalarL.filter((h) => !h.tatil), n = Math.max(okul.length, 1), T = gorevler.length;
    okul.forEach((h, i) => { h.gorevler = []; });
    gorevler.forEach((g, i) => { const h = okul[Math.min(n - 1, Math.floor(i * n / T))]; if (h) h.gorevler.push(g); });
    let son = null; okul.forEach((h) => { if (h.gorevler.length) son = h.gorevler[h.gorevler.length - 1]; else if (son) h.gorevler.push([son[0] + " (devam)", son[1], son[2]]); });
    return haftalarL;
  }
  function hazirlikPlani(O) {
    const t = (k) => iso(O[k] || TF_TAHMINI[k]);
    const odr = t("tOdr"), bas = bugun > odr ? gunEkle(odr, -21) : bugun;
    const once = dagitHaftalara(HAZIRLIK_ONCE, haftalarArasi(bas, gunEkle(odr, -1)));
    const basv = t("tBasvuru"), hb = once.filter((h) => !h.tatil && h.m <= gunEkle(basv, -7)).pop() || once.find((h) => !h.tatil);
    if (hb) hb.gorevler.unshift(["Başvuru", `Danışman T3 KYS'de takımı oluşturur ve başvuruyu yapar (son gün ${tarihYaz(basv)}).`, "Başvuru tamam"]);
    const sonra = dagitHaftalara(HAZIRLIK_SONRA, haftalarArasi(gunEkle(odr, 1), gunEkle(t("tSunum"), -1)));
    sonra.push({ m: pazartesi(t("tCevrim")), gorevler: [["Çevrim içi sunum (yarı final)", "Sunumu öğrenciler yapar; danışman jüriye sunum yapamaz.", "Yarı final"]] });
    sonra.push({ m: pazartesi(t("tFinal")), gorevler: [["Final", "Prototip, poster ve final sunumu (nihai puanın tamamı bu aşamadan gelir).", "Final"]] });
    return once.concat(sonra);
  }
  function planOzeti(P) { // ardışık aynı görevleri tek satırda birleştirir
    const R = [];
    P.forEach((h) => (h.gorevler || []).forEach((g) => {
      const ad = g[0].replace(" (devam)", ""), son = R[R.length - 1];
      if (son && son.ad === ad) son.bit = gunEkle(h.m, 4); else R.push({ ad, bas: h.m, bit: gunEkle(h.m, 4), cikti: g[2] });
    }));
    return R.map((r) => [r.ad, kisaTarih(r.bas, r.bit), r.cikti]);
  }

  const kelime = (s) => (String(s || "").trim().match(/\S+/g) || []).length;
  const doluSatir = (T) => (T || []).filter((r) => r.some((c) => String(c || "").trim()));
  function butceToplam(O) { return doluSatir(O.butce).reduce((s, r) => s + (parseFloat(String(r[1]).replace(",", ".")) || 0) * (parseFloat(String(r[2]).replace(",", ".")) || 0), 0); }

  function odrKontrol(O) {
    const ilk = String(O.yarisma || "").includes("İlkokul");
    const kaynaklar = String(O.kaynakca || "").split("\n").filter((s) => s.trim()).length;
    const uyeler = doluSatir(O.uyeler).length, oz = kelime(O.ozet), adim = String(O.calisma || "").split("\n").filter((s) => s.trim()).length;
    return [
      ["Proje adı, yarışma ve alt tema seçildi", O.projeAdi && O.yarisma && O.tema],
      ["Takımda 1-6 öğrenci var, danışman yazıldı", uyeler >= 1 && uyeler <= 6 && O.danisman],
      ["Önceki yarışma bilgisi yazıldı (yoksa “Hayır”)", String(O.onceki || "").trim()],
      [`Özet 40-130 kelime (şu an ${oz})`, oz >= 40 && oz <= 130],
      ["Problem somut ve yerel anlatıldı", kelime(O.problem) >= 25],
      ["Sorunu gösteren en az bir sayı var", /\d/.test(O.veri || "")],
      [`Veri için kaynak gösterildi (kaynak sayısı ${kaynaklar}, öneri ${ilk ? "2+" : "3+"})`, kaynaklar >= (ilk ? 2 : 3)],
      ["Hedef kitle “herkes” değil, sayı içeriyor", O.hedef && !/herkes/i.test(O.hedef) && /\d/.test(O.hedef)],
      [`Çalışma prensibi en az 3 adım (şu an ${adim})`, adim >= 3],
      ["Malzeme/teknoloji seçimi gerekçeli", kelime(O.teknoloji) >= 12],
      [`En az 2 benzer çözümle karşılaştırma (şu an ${doluSatir(O.benzer).length})`, doluSatir(O.benzer).length >= 2],
      ["Araştırma sorusu soru işaretiyle bitiyor", /\?\s*$/.test(O.soru || "")],
      ["Hipotez ve test planı yazıldı", O.hipotez && kelime(O.test) >= 15],
      ["Etik/güvenlik ele alındı (anket varsa izin)", O.etik && (!/anket|görüşme/i.test((O.veri || "") + (O.test || "")) || /izin/i.test(O.etik))],
      [`Bütçe en az 3 kalem (toplam ${butceToplam(O).toLocaleString("tr-TR")} TL)`, doluSatir(O.butce).length >= 3],
      ["En az 2 risk ve B planı", doluSatir(O.riskler).length >= 2],
      ["Toplumsal fayda ölçülebilir yazıldı", /\d|%/.test(O.etki || "") && kelime(O.etki) >= 20],
      ["İş-zaman çizelgesi en az 4 aşama", doluSatir(O.takvim).length >= 4]
    ].map(([m, ok]) => ({ m, ok: !!ok }));
  }

  function odrSayfa(id) {
    const p = projeler.find((x) => x.id === id);
    if (!p) { location.hash = "projeler/teknofest"; return; }
    const O = p.odr = p.odr || {};
    O.projeAdi ??= p.ad; O.danisman ??= ayar.ogretmen || ""; O.okul ??= ayar.okul || "";
    for (const k in TF_TAHMINI) O[k] ??= TF_TAHMINI[k];
    const alanHTML = (a) => {
      const v = O[a.k] ?? "";
      const inp = a.tip === "uzun" ? `<textarea data-k="${a.k}" rows="${a.k === "calisma" || a.k === "kaynakca" ? 5 : 4}">${esc(v)}</textarea>`
        : a.tip === "secim" ? `<select data-k="${a.k}"><option value=""></option>${a.se.map((o) => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`
        : `<input data-k="${a.k}" ${a.tip === "tarih" ? 'type="date"' : ""} value="${esc(v)}">`;
      return `<label class="odr-alan"><b>${esc(a.l)}</b>${a.ip ? `<span class="not">${esc(a.ip)}</span>` : ""}${inp}${a.hedef ? `<span class="not" data-kelime="${a.k}"></span>` : ""}</label>`;
    };
    const tabloHTML = (t) => {
      O[t.k] = O[t.k] || []; while (O[t.k].length < t.min) O[t.k].push(t.cols.map(() => ""));
      return `<div class="odr-alan"><b>${esc(t.l)}</b><div style="overflow-x:auto"><table class="odr-tablo"><tr>${t.cols.map((c) => `<th>${esc(c)}</th>`).join("")}<th></th></tr>
        ${O[t.k].map((r, ri) => `<tr>${t.cols.map((_, ci) => `<td><input data-t="${t.k}" data-r="${ri}" data-c="${ci}" value="${esc(r[ci] || "")}"></td>`).join("")}<td><button class="kopya" data-satirsil="${t.k}:${ri}" title="Satırı sil">×</button></td></tr>`).join("")}</table></div>
        <div class="dugmeler" style="margin-top:6px"><button class="dugme kucuk" data-satirekle="${t.k}">+ Satır</button>${t.k === "takvim" ? '<button class="dugme kucuk" id="takvimDoldur">Hazırlık planından doldur</button>' : ""}${t.toplam ? `<span class="not" id="butceT"></span>` : ""}</div></div>`;
    };
    const bolumDolu = (b) => { const A = (b.alanlar || []).map((a) => String(O[a.k] || "").trim()).concat((b.tablolar || []).map((t) => doluSatir(O[t.k]).length ? "x" : ""));
      return [A.filter(Boolean).length, A.length]; };
    $("#sahne").innerHTML = `<div class="ust-baslik hero"><span class="hero-resim">${resim("form", 76)}</span><div class="hero-yazi"><a href="#projeler/teknofest">‹ Projeler</a><h1 style="margin-top:6px">Ön Değerlendirme Raporu</h1>
        <p>${esc(p.ad)} · Öğrenciler soruları kendi cümleleriyle cevaplar; sistem cevapları rapor taslağına, prototip planına ve hazırlık takvimine dönüştürür.</p></div>
        <div class="dugmeler"><button class="dugme" id="odrOrnek">Örnek proje ile doldur</button></div></div>
      <div class="uyari">Şartname gereği proje fikri, tasarım, yazılım ve rapor öğrencilerin emeğiyle üretilmelidir; danışman yalnızca soru sorarak yol gösterir. Jüri, metinle öğrencinin yaşı arasında tutarsızlık görürse ayrıntılı teknik sorular sorabilir. Bu yüzden cevapları öğrencilerin ağzından, onların kelimeleriyle yazın.</div>
      <div class="iki-sutun"><div id="odrForm">${ODR_BOLUM.map((b) => { const [d, t] = bolumDolu(b);
        return `<details class="kart odr-bolum" ${d < t ? "open" : ""}><summary><b>${esc(b.ad)}</b><span class="rozet ${d === t ? "dunya" : ""}" data-bolum="${b.id}">${d}/${t}</span></summary>
          ${b.not ? `<p class="not">${esc(b.not)}</p>` : ""}${(b.alanlar || []).map(alanHTML).join("")}${(b.tablolar || []).map(tabloHTML).join("")}</details>`; }).join("")}</div>
        <div><div class="kart odr-yan"><h3>Hakem gözüyle kontrol</h3><div id="odrKontrol"></div>
          <div class="dugmeler" style="margin-top:14px;flex-direction:column;align-items:stretch">
            <button class="dugme ana" id="odrBas">Rapor taslağını yazdır / PDF</button>
            <button class="dugme" id="odrWord">Word olarak indir (.doc)</button>
            <button class="dugme" id="odrProto">Prototip planını yazdır</button>
            <button class="dugme" id="odrTakvim">Haftalık hazırlık takvimini yazdır</button></div>
          <p class="not" style="margin-top:12px">Resmî ÖDR şablonu başvurudan sonra takımlara gönderilir. Taslağı Word'e indirip başlıkları şablondaki sıraya göre aktarın; sayfa sınırına uyun ve son tarihten en az 3 gün önce yükleyin.</p></div></div></div>`;
    const kontrolCiz = () => {
      const K = odrKontrol(O), ok = K.filter((k) => k.ok).length;
      $("#odrKontrol").innerHTML = `<div class="sayac" style="font-size:3rem;margin:4px 0">${Math.round(ok / K.length * 100)}%</div><div class="ilerleme"><i style="width:${ok / K.length * 100}%"></i></div>
        <ul class="odr-kontrol">${K.map((k) => `<li class="${k.ok ? "ok" : ""}">${k.ok ? "✓" : "○"} ${esc(k.m)}</li>`).join("")}</ul>`;
      document.querySelectorAll("[data-kelime]").forEach((s) => s.textContent = `${kelime(O[s.dataset.kelime])} kelime`);
      const bt = $("#butceT"); if (bt) bt.textContent = `Toplam: ${butceToplam(O).toLocaleString("tr-TR")} TL`;
      ODR_BOLUM.forEach((b) => { const [d, t] = bolumDolu(b), r = document.querySelector(`[data-bolum="${b.id}"]`); if (r) { r.textContent = `${d}/${t}`; r.classList.toggle("dunya", d === t); } });
    };
    let zaman = null;
    const kaydet = () => { clearTimeout(zaman); zaman = setTimeout(() => { p.ad = O.projeAdi || p.ad; if (!p.sonTarih && O.tOdr) p.sonTarih = O.tOdr; projeKaydet(); }, 400); kontrolCiz(); };
    $("#odrForm").addEventListener("input", (e) => {
      const el = e.target;
      if (el.dataset.k) O[el.dataset.k] = el.value;
      if (el.dataset.t) O[el.dataset.t][+el.dataset.r][+el.dataset.c] = el.value;
      kaydet();
    });
    $("#odrForm").addEventListener("change", (e) => { if (e.target.dataset.k) { O[e.target.dataset.k] = e.target.value; kaydet(); } });
    $("#odrForm").addEventListener("click", (e) => {
      const ek = e.target.closest("[data-satirekle]"), sil = e.target.closest("[data-satirsil]");
      if (ek) { const t = ODR_BOLUM.flatMap((b) => b.tablolar || []).find((x) => x.k === ek.dataset.satirekle); O[t.k].push(t.cols.map(() => "")); projeKaydet(); odrSayfa(id); }
      if (sil) { const [k, r] = sil.dataset.satirsil.split(":"); O[k].splice(+r, 1); projeKaydet(); odrSayfa(id); }
      if (e.target.id === "takvimDoldur") { O.takvim = planOzeti(hazirlikPlani(O)); projeKaydet(); odrSayfa(id); }
    });
    $("#odrOrnek").onclick = () => {
      if ($("#odrOrnek").dataset.onay !== "1") { $("#odrOrnek").dataset.onay = "1"; $("#odrOrnek").textContent = "Mevcut cevaplar silinecek. Emin misin?"; return; }
      p.odr = Object.assign({}, TF_TAHMINI, odrOrnek(), { takvim: null }); p.odr.takvim = planOzeti(hazirlikPlani(p.odr)); projeKaydet(); odrSayfa(id);
    };
    $("#odrBas").onclick = () => bas(odrRaporHTML(p));
    $("#odrWord").onclick = () => indir(`ODR-${(O.projeAdi || "proje").replace(/[^\wçğıöşüÇĞİÖŞÜ]+/g, "-")}.doc`,
      `<html><head><meta charset="utf-8"><style>body{font-family:Calibri,Arial;font-size:11pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #444;padding:4px;vertical-align:top;text-align:left}th{background:#eee}h1{font-size:16pt}h2{font-size:13pt;margin-top:14pt}</style></head><body>${odrGovde(p)}</body></html>`, "application/msword");
    $("#odrProto").onclick = () => bas(prototipHTML(p));
    $("#odrTakvim").onclick = () => bas(hazirlikHTML(p));
    kontrolCiz();
  }

  function odrGovde(p) {
    const O = p.odr || {}, P = (s) => esc(s || "—").replace(/\n/g, "<br>");
    const tablo = (cols, rows) => `<table><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr>${doluSatir(rows).map((r) => `<tr>${cols.map((_, i) => `<td>${esc(r[i] || "")}</td>`).join("")}</tr>`).join("")}</table>`;
    const adimlar = String(O.calisma || "").split("\n").filter((s) => s.trim());
    return `<h1>${esc(O.projeAdi || p.ad)}</h1>
      <table><tr><th>Yarışma</th><td>${esc(O.yarisma || "")}</td></tr><tr><th>Ana tema › alt tema</th><td>${esc(O.tema || "")}</td></tr>
        <tr><th>Takım adı</th><td>${esc(O.takimAdi || "")}</td></tr><tr><th>Okul / kurum</th><td>${esc(O.okul || "")}</td></tr>
        <tr><th>Danışman</th><td>${esc(O.danisman || "")}</td></tr><tr><th>Daha önce katıldığı yarışma</th><td>${esc(O.onceki || "")}</td></tr></table>
      <h2>Takım üyeleri</h2>${tablo(["Ad Soyad", "Sınıf", "Projedeki görevi"], O.uyeler)}
      <h2>1. Proje Özeti</h2><p>${P(O.ozet)}</p>
      <h2>2. Problem (Sorun) Tanımı</h2><p>${P(O.problem)}</p><p><b>Sorunu nasıl fark ettik?</b> ${P(O.farkettik)}</p><p><b>Sorunu gösteren veriler:</b> ${P(O.veri)}</p>
      <h2>3. Hedef Kitle</h2><p>${P(O.hedef)}</p>
      <h2>4. Çözüm Önerisi ve Çalışma Prensibi</h2><p>${P(O.cozum)}</p>
      ${adimlar.length ? `<p><b>Çalışma adımları:</b></p><ol>${adimlar.map((a) => `<li>${esc(a.replace(/^\d+[.)-]\s*/, ""))}</li>`).join("")}</ol>` : ""}
      <p><b>Kullanılan malzeme ve teknolojiler:</b> ${P(O.teknoloji)}</p>
      <h2>5. Özgünlük ve Yenilikçi Yön</h2><p>${P(O.fark)}</p>${tablo(["Benzer ürün / proje", "Ne yapıyor?", "Eksiği", "Bizim farkımız"], O.benzer)}
      <h2>6. Bilimsel Yöntem</h2><p><b>Araştırma sorusu:</b> ${P(O.soru)}</p><p><b>Hipotez:</b> ${P(O.hipotez)}</p><p><b>Test planı:</b> ${P(O.test)}</p><p><b>Etik ve güvenlik:</b> ${P(O.etik)}</p>
      <h2>7. Uygulanabilirlik</h2>${tablo(["Malzeme", "Adet", "Birim fiyat (TL)", "Nereden?"], O.butce)}<p><b>Tahmini toplam maliyet:</b> ${butceToplam(O).toLocaleString("tr-TR")} TL</p>
      <p><b>Riskler ve B planı</b></p>${tablo(["Risk", "Olasılık", "B planımız"], O.riskler)}
      <h2>8. Toplumsal Fayda ve Beklenen Etki</h2><p>${P(O.etki)}</p>
      <h2>9. Proje Takvimi</h2>${tablo(["Aşama", "Tarih aralığı", "Çıktı"], O.takvim)}
      <h2>10. Kaynakça</h2><ol>${String(O.kaynakca || "").split("\n").filter((s) => s.trim()).map((k) => `<li>${esc(k)}</li>`).join("")}</ol>`;
  }
  function odrRaporHTML(p) {
    return `<div class="sayfa odr-sayfa"><div class="s-ust"><span>TEKNOFEST · ${esc((p.odr || {}).yarisma || "")}</span><span>Proje Ön Değerlendirme Raporu · TASLAK</span></div>${odrGovde(p)}
      <p class="not" style="margin-top:6mm">Bu taslak resmî ÖDR şablonuna aktarılmak üzere hazırlanmıştır.</p></div>`;
  }

  function prototipHTML(p) {
    const O = p.odr || {}, plan = hazirlikPlani(O), ilk = (ad) => { const h = plan.find((x) => (x.gorevler || []).some((g) => g[0] === ad)); return h ? tarihYaz(h.m) : ""; };
    const asamalar = [
      ["1. Eskiz", "Kâğıtta çizim; ölçüler, parçalar ve hareket yönleri. Çalışma adımları oklarla gösterilir.", "Çözüm tasarımı"],
      ["2. Simülasyon", "Tinkercad / Scratch / kâğıt model ile çalışma mantığı denenir.", "Simülasyon"],
      ["3. İlk maket", "Karton, ahşap ya da yapı bloklarıyla ölçekli model (gerçek boyut şart değil).", "İlk maket"],
      ["4. Çalışan prototip", "Devre, yazılım ve gövde birleşir; temel çalışma prensibi gösterilir.", "Çalışan prototip"],
      ["5. Test", O.test || "Ölçüm tablosuyla en az üç deneme.", "Test"],
      ["6. İyileştirme", "Test sonuçlarına göre değişiklik; önce-sonra fotoğrafı çekilir.", "İyileştirme"],
      ["7. Sunum ve poster", "Prototip görselleri ve açıklamalarla sunum; finalde poster (öğrenciler sunar).", "Proje sunumu hazırlığı"]];
    return `<div class="sayfa"><div class="s-ust"><span>TEKNOFEST · ${esc(O.yarisma || "")}</span><span>Prototip Planı</span></div>
      <h1>${esc(O.projeAdi || p.ad)} · Prototip Planı</h1>
      <div class="s-yonerge">Prototip; fikrin uygulanabilir olduğunu gösteren işlevsel bir modeldir. Görsel estetikten çok, düzeneğin problemi nasıl çözdüğünün gösterilmesi önemlidir. Büyük yapılarda küçültülmüş maket kabul edilir. Danışman yalnızca güvenlik gereken işlerde (kesici alet, sıcak silikon, yüksek voltaj) yardım eder; tasarımı değiştirmez.</div>
      <table><tr><th>Aşama</th><th>Ne yapılacak?</th><th>Başlangıç</th><th>Sorumlu</th><th>✓</th></tr>${asamalar.map((a) => `<tr><td><b>${a[0]}</b></td><td>${esc(a[1])}</td><td>${ilk(a[2])}</td><td></td><td></td></tr>`).join("")}</table>
      <h1 style="font-size:12pt">Çalışma prensibi</h1><ol>${String(O.calisma || "").split("\n").filter((s) => s.trim()).map((a) => `<li>${esc(a.replace(/^\d+[.)-]\s*/, ""))}</li>`).join("") || "<li></li><li></li><li></li>"}</ol>
      <h1 style="font-size:12pt">Malzeme listesi</h1><table><tr><th>Malzeme</th><th>Adet</th><th>Birim fiyat</th><th>Nereden?</th><th>Hazır ✓</th></tr>${doluSatir(O.butce).map((r) => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td><td></td></tr>`).join("") || "<tr><td></td><td></td><td></td><td></td><td></td></tr>".repeat(4)}</table>
      <h1 style="font-size:12pt">Test tablosu</h1><p class="not">${esc(O.soru || "")}</p><table><tr><th>Deneme</th><th>Koşul</th><th>Beklenen</th><th>Ölçülen</th><th>Not</th></tr>${[1, 2, 3, 4, 5].map((i) => `<tr><td>${i}</td><td></td><td></td><td></td><td></td></tr>`).join("")}</table>
      <h1 style="font-size:12pt">Görev dağılımı</h1><table><tr><th>Öğrenci</th><th>Görevi</th></tr>${doluSatir(O.uyeler).map((r) => `<tr><td>${esc(r[0])}</td><td>${esc(r[2])}</td></tr>`).join("") || "<tr><td></td><td></td></tr>".repeat(3)}</table>
      <div class="s-alt"><span>${esc(O.projeAdi || "")}</span><span>Öğretmenler Odası · TEKNOFEST</span></div></div>`;
  }

  function hazirlikHTML(p) {
    const O = p.odr || {}, P = hazirlikPlani(O);
    return `<div class="sayfa"><div class="s-ust"><span>TEKNOFEST · ${esc(O.yarisma || "")}</span><span>Haftalık Hazırlık Takvimi</span></div>
      <h1>${esc(O.projeAdi || p.ad)} · Haftalık Hazırlık Takvimi</h1>
      <div class="s-yonerge">Başvuru: ${tarihYaz(iso(O.tBasvuru))} · ÖDR teslimi: ${tarihYaz(iso(O.tOdr))} · Sunum teslimi: ${tarihYaz(iso(O.tSunum))} · Final: ${tarihYaz(iso(O.tFinal))}. Tarihler 2027 şartnamesi yayımlanınca güncellenmelidir.</div>
      <table style="font-size:9pt"><tr><th style="width:26mm">Hafta</th><th>Görev</th><th>Ne yapılacak?</th><th style="width:28mm">Çıktı</th><th style="width:8mm">✓</th></tr>
      ${P.map((h) => h.tatil ? `<tr><td>${kisaTarih(h.m, gunEkle(h.m, 4))}</td><td colspan="4"><i>Tatil haftası: evde gözlem ve okuma</i></td></tr>`
        : (h.gorevler || []).map((g, i) => `<tr><td>${i ? "" : kisaTarih(h.m, gunEkle(h.m, 4))}</td><td><b>${esc(g[0])}</b></td><td>${esc(g[1])}</td><td>${esc(g[2])}</td><td></td></tr>`).join("")).join("")}</table>
      <div class="s-alt"><span>${esc(O.projeAdi || "")}</span><span>Öğretmenler Odası · TEKNOFEST</span></div></div>`;
  }

  function odrOrnek() { // ilkokul düzeyinde, kodlama atölyesindeki “Akıllı Kapak” projesinden örnek
    return {
      projeAdi: "Dokunmadan Açılan Akıllı Çöp Kutusu", yarisma: "İnsanlık Yararına Teknolojiler (İlkokul)", tema: TF_TEMA[0], takimAdi: "Temiz Adımlar", okul: ayar.okul || "Bilim ve Sanat Merkezi",
      danisman: ayar.ogretmen || "", onceki: "Hayır",
      uyeler: [["Öğrenci 1", "4. sınıf", "Kodlama ve devre"], ["Öğrenci 2", "4. sınıf", "Anket ve veri"], ["Öğrenci 3", "3. sınıf", "Maket ve tasarım"]],
      ozet: "Okulumuzda öğrencilerin çöp kutusunun kapağına dokunmak istemediği için atıkları kutunun yanına bıraktığını fark ettik. Elimizi yaklaştırınca kapağı kendiliğinden açan bir çöp kutusu tasarladık. Kutunun üstündeki mesafe sensörü eli algılıyor, Arduino kartı servo motora komut veriyor ve kapak açılıyor. Projemiz okulumuzu daha temiz yapmayı ve kapağa dokunarak mikrop bulaşmasını azaltmayı amaçlıyor.",
      problem: "Okulumuzun koridorlarındaki çöp kutularının kapağı elle açılıyor. Öğrenciler kapağa dokunmak istemediği için kâğıt ve ambalajları kutunun üstüne ya da yanına bırakıyor. Bu durum koridorların kirlenmesine ve temizlik görevlilerinin işinin artmasına yol açıyor.",
      farkettik: "Teneffüslerde iki hafta boyunca 3. kat koridorundaki çöp kutusunu gözlemledik ve kutunun yanına bırakılan atıkları saydık. Ayrıca temizlik görevlimizle görüştük.",
      veri: "Gözlemimizde iki haftada kutunun yanına 74 atık bırakıldığını saydık. Okulumuzda 80 öğrenciyle yaptığımız ankette öğrencilerin %61'i kapağa dokunmak istemediğini söyledi.",
      hedef: "Birincil kullanıcı okulumuzdaki yaklaşık 450 öğrenci ve 35 öğretmen. İkincil kullanıcı 4 temizlik görevlisi. Projeyi önce bir koridorda deneyip okul idaresine ve diğer okullara tanıtacağız.",
      cozum: "Ultrasonik mesafe sensörü ve servo motorla çalışan, el yaklaşınca kapağı kendiliğinden açıp birkaç saniye sonra kapatan bir çöp kutusu kapağı tasarladık. Kapak, okuldaki mevcut kutuların üstüne takılabiliyor.",
      calisma: "1. Ultrasonik sensör kutunun önüne yaklaşan eli algılar.\n2. Arduino kartı mesafeyi ölçer.\n3. Mesafe 20 cm'den kısaysa servo motor kapağı açar.\n4. 3 saniye sonra kapak kendiliğinden kapanır.\n5. Kapağın kaç kez açıldığı sayılır ve kaydedilir.",
      teknoloji: "Arduino Uno, HC-SR04 ultrasonik sensör, SG90 servo motor, pil yuvası ve karton gövde kullandık. Bu malzemeleri seçtik çünkü ucuz, kolay bulunuyor ve BİLSEM'deki kodlama atölyesinde kullanmayı öğrendik. Devreyi önce Tinkercad'de denedik.",
      fark: "Piyasadaki sensörlü çöp kutuları pahalı ve okuldaki kutuların değiştirilmesini gerektiriyor. Bizim kapağımız var olan kutuların üstüne takılıyor ve kapağın kaç kez açıldığını sayarak hangi koridorun daha çok kullanıldığını gösteriyor.",
      benzer: [["Sensörlü ev tipi çöp kutusu", "El yaklaşınca açılıyor", "Pahalı; okuldaki kutuya takılamıyor", "Mevcut kutuya takılan ucuz kapak"], ["Pedallı çöp kutusu", "Ayakla açılıyor", "Pedal kırılabiliyor, küçük çocuklar zorlanıyor", "Dokunmadan açılıyor, kullanım sayısını ölçüyor"]],
      soru: "Kapağın kendiliğinden açılması, kutunun yanına bırakılan atık sayısını azaltır mı?",
      hipotez: "Bence azaltır, çünkü öğrenciler kapağa dokunmak zorunda kalmayınca atığı kutuya atmayı tercih eder.",
      test: "Kapağı takmadan önce bir hafta ve taktıktan sonra bir hafta, her gün okul çıkışında kutunun yanına bırakılan atıkları sayacağız. İki haftanın toplamlarını tabloda karşılaştıracağız. Kapağın günde kaç kez açıldığını da Arduino ile kaydedeceğiz.",
      etik: "Anket için okul idaresinden ve velilerden izin aldık; ankette isim sormadık. Devrede düşük gerilimli pil kullanıyoruz. Kesici alet ve sıcak silikon kullanırken danışman öğretmenimiz güvenlik için yanımızda oldu. Kullandığımız görsellere kaynak gösterdik.",
      butce: [["Arduino Uno", "1", "450", "Okulda var"], ["HC-SR04 ultrasonik sensör", "1", "60", "Elektronik malzeme mağazası"], ["SG90 servo motor", "1", "75", "Elektronik malzeme mağazası"], ["Pil yuvası ve kablolar", "1", "50", "Okulda var"]],
      riskler: [["Servo motor kapağı kaldıramaz", "orta", "Kapağı hafif kartondan yaparız ya da daha güçlü servo kullanırız"], ["Sensör koridordan geçenleri algılayıp kapağı gereksiz açar", "çok", "Mesafe eşiğini 20 cm'den 10 cm'ye indiririz"], ["Pil çabuk biter", "orta", "Adaptörle prizden besleriz"]],
      etki: "Okulumuzda kutunun yanına bırakılan atığı en az %50 azaltmayı hedefliyoruz. Kapağa dokunulmadığı için mikrop bulaşması azalacak. Kapağın planlarını ve kodunu ücretsiz paylaşarak başka okulların da yapmasını sağlayacağız.",
      kaynakca: "Arduino (2026). Servo Library Reference. https://docs.arduino.cc (Erişim: 05.12.2026)\nTinkercad (2026). Circuits. https://www.tinkercad.com (Erişim: 05.12.2026)\nOkulumuzda yapılan öğrenci anketi ve koridor gözlem tablosu (Kasım 2026)"
    };
  }

  // ---------- eTwinning Ulusal Kalite Etiketi başvuru sihirbazı ----------
  // Puan ölçütleri: eTwinning Quality Label Framework, Guidelines for evaluators (v2.2, 2022).
  // Kurallar ve Türkiye Özel Ödülleri: eTwinning Türkiye 2026 Kalite Etiketi ve Türkiye Özel Ödülleri Başvuru Rehberi.
  const QL_KRITER = [
    { id: "1", ad: "1. Ortak okullar arası iş birliği", not: "İş birliği iletişimin ötesindedir: ortak sınıflar birbirinin katkısı olmadan etkinliği tamamlayamaz. Karma uluslu öğrenci takımları en etkili uygulamadır.",
      alt: [
        { id: "1a", ad: "Öğretmenler arası koordinasyon", d: ["Koordinasyona katılım yok; yayımlanmış çalışma planı yok.", "Ara sıra öğretmen paylaşımı var ama aralarında etkileşim yok; plan yok.", "Öğretmenler arasında etkileşim var; yayımlanmış bir çalışma planı var.", "Ortak alanlarda projenin gidişi konuşuluyor, roller belli; ama görev dağılımlı ayrıntılı plan/takvim yok.", "Görev dağılımlı ayrıntılı ortak plan/takvim TwinSpace'te yayımlandı ve etkin kullanılıyor; her öğretmenin rolü izlenebiliyor."],
          s: ["Ortak çalışma planı ve takvim TwinSpace'te yayımlandı mı?", "Hangi görevler hangi öğretmende? Sizin koordinasyon göreviniz neydi?", "Öğretmen forumunda/toplantılarında hangi kararları birlikte aldınız?"] },
        { id: "1b", ad: "Öğrenciler arası çevrim içi iş birliği", esik: 3, d: ["Ortak okullarla öğrenci etkileşimi yok.", "Etkinlikler paralel yürüyor; ürünler görülebilir ama okullar arası öğrenci etkileşimi yok.", "Farklı okullardan öğrenciler arasında etkileşim (video konferans, forum, sohbet) ve geri bildirim var.", "Farklı okullardan öğrenciler ortak bir ürün üzerinde sırayla ya da bağımsız çalışıyor; içerik ve biçim üzerinde forumda anlaşıldı.", "Etkinliklerin çoğu karma uluslu takımlarla yapıldı; öğrenciler tartışıp uzlaşarak ortak hedefe çalıştı."],
          s: ["Karma uluslu takımlar kuruldu mu? Kaç takım, hangi görevlerle?", "Öğrenciler ortak okullardaki arkadaşlarıyla nerede ve nasıl iletişim kurdu (TwinSpace forumu, video konferans)?", "Öğrenciler birbirinin çalışmasına hangi geri bildirimi verdi?"] },
        { id: "1c", ad: "Ortak ürünler", d: ["Okulların ürünleri arasında bağ yok.", "Ürünler bağımsız ama biçim ve içerikçe bağlantılı; farklar planda açıklanmamış.", "Ürünler bağımsız ama bağlantılı; farklar planda açıklanmış.", "Bir okulun ürettiği bilgi diğerinin ürününde kullanılıyor; ürünler birbirini tamamlıyor.", "Ürünlerin çoğu farklı okullardan katkıların birleşimi (gezici kitap gibi); hiçbir grup tek yazar sayılamaz."],
          s: ["Hangi ortak ürünleri oluşturdunuz (ortak e-kitap, veri tablosu, video, oyun)?", "Bir okulun verisi/ürünü diğer okulun işinde nasıl kullanıldı?", "Ortak üründe sizin sınıfınızın payı neydi?"] }] },
    { id: "2", ad: "2. Dijital teknolojilerin kullanımı", not: "Araçlar pedagojik hedeflere hizmet etmeli; dijital beceri ve dijital vatandaşlık geliştirmeli. Gizlilik, güvenlik ve telif hakları gözetilmeli.",
      alt: [
        { id: "2a", ad: "Dijital araçların seçimi ve kullanımı", esik: 3, d: ["Dijital araçları çoğunlukla öğretmenler kullandı.", "Öğrenciler yaşa uygun araç kullandı ama bu proje hedeflerini desteklemiyor.", "Yaşa uygun araçlar proje hedeflerini destekliyor.", "Hedefleri destekleyen araç kullanımına ek olarak aşağıdaki koşullardan biri var.", "Öğrenciler dijital ürünü aktif olarak oluşturdu ve aşağıdaki koşullardan en az ikisi var."],
          k: ["Araçlar yaratıcı biçimde kullanıldı", "Aynı ürün için farklı araçlar kullanıldı", "Öğrenciler araçları önerdi ve seçti", "Öğrencilere araç kılavuzu/öğreticisi verildi, araçları kendi başlarına kullandılar", "Öğrenciler dijital ürünü kendileri oluşturdu"],
          s: ["Hangi araçları hangi etkinlikte, hangi hedef için kullandınız?", "Öğrenciler aracı nasıl seçti, nasıl öğrendi?"] },
        { id: "2b", ad: "TwinSpace yönetimi", d: ["TwinSpace kullanılmıyor.", "TwinSpace'e yalnız öğretmenler erişiyor.", "Öğrenciler de erişiyor ama bölümler düzensiz; proje izlenemiyor.", "Herkes erişiyor; bölümler düzenli, proje kolay izleniyor.", "Çok iyi düzenlenmiş; her etkinlik ve sonuca kolayca ulaşılıyor; öğretmen, öğrenci, aile ve uzman kullanıcıları doğru yönetiliyor."],
          s: ["TwinSpace sayfaları ay/etkinlik sırasıyla mı düzenli?", "Her paylaşımda adınız, soyadınız ve okul adınız yazıyor mu? (Rehber gereği zorunlu)", "Aileler ya da konuk uzmanlar davet edildi mi?"] },
        { id: "2c", ad: "KVKK/GDPR, telif hakkı ve e-güvenlik", esik: 3, d: ["Aşağıdakilerden yalnız biri var.", "Davranış kurallarına uyum + 1 öğe.", "Davranış kurallarına uyum + 2 öğe.", "Davranış kurallarına uyum + 3 öğe.", "Davranış kurallarına uyum + 4 öğe; ayrıca davranış kuralları ve lisanslı kaynaklar TwinSpace'te herkese açık yayımlandı."],
          k: ["Tüm davranışlar eTwinning Davranış Kuralları'na uygun (zorunlu)", "Öğrenci görselleri ve kişisel veriler kurallara uygun paylaşıldı", "Öğrenci iletişimi TwinSpace içinde yapıldı (WhatsApp vb. kullanılmadı)", "Kullanılan çalışma ortamları güvenli ve çocuğa uygun", "Görsel, müzik, video ve metinlerde lisanslara uyuldu, kaynaklar gösterildi", "Davranış kuralları ve telifsiz kaynak listesi TwinSpace'te herkese açık sayfada"],
          s: ["Veli izinleri alındı mı? Öğrenci yüzleri nasıl paylaşıldı?", "TwinSpace'te bir ‘Proje kuralları / e-güvenlik’ sayfası var mı?"] }] },
    { id: "3", ad: "3. Pedagojik yaklaşımlar", not: "Öğrenciler projenin ana gücü olmalı: yaratıcı, sorumlu ve özerk. Öğretmenin fikirlerini uygulayan konumunda kalmamalı.",
      alt: [
        { id: "3a", ad: "Eğitsel hedefler", d: ["Hedef belirlenmemiş.", "Hedefler aşağıdaki özelliklerden birini taşıyor.", "Hedefler net ve ikisini taşıyor.", "Hedefler net ve üçünü taşıyor.", "Hedefler net ve dördünü taşıyor; ayrıca açık bir değerlendirme süreci kurulmuş."],
          k: ["Belirli", "İlgili (öğrencinin ihtiyacına uygun)", "Ulaşılabilir", "Zamana bağlı", "Ölçülebilir", "Hedefler için açık bir değerlendirme süreci var"],
          s: ["Projenin 3-5 hedefini yazın; her biri ölçülebilir mi?", "Hedeflere ulaşıldığını nasıl anladınız?"] },
        { id: "3b", ad: "Pedagojik yaklaşım ve öğrenci özerkliği", d: ["Öğrenciler katılmıyor.", "Anlatım ağırlıklı; öğrenci pasif; kararları ve ürünleri öğretmen oluşturuyor.", "Öğrenci etkin ama yöntem çeşitliliği az; ara görevlerde birlikte karar veriliyor.", "Çeşitli etkinlik ve yöntemler; kararlar öğretmen ve öğrencilerce birlikte alınıyor; ürünler birlikte oluşturuluyor.", "Birbirine bağlı etkinlikler; öğrenciler tema, iş bölümü ve etkinlikler gibi yapısal kararlarda söz sahibi; ürünleri öğrenciler oluşturuyor."],
          s: ["Hangi yöntemleri kullandınız (proje tabanlı, sorgulama, oyunlaştırma, tasarım odaklı düşünme)?", "Öğrenciler hangi kararları kendileri verdi (logo, proje adı, ürün türü, iş bölümü)?"] }] },
    { id: "4", ad: "4. Müfredat entegrasyonu", not: "Proje çalışması okul programına dayanmalı ve çoğunlukla okul saatinde yapılmalı. Avrupa anahtar yetkinlikleriyle bağ kurulmalı.",
      alt: [
        { id: "4a", ad: "Bir ya da birden çok derste müfredat entegrasyonu", d: ["Müfredat bağlantısı yok.", "Hedefler anılıyor ama etkinliklerle açık bağ yok.", "Etkinlikler müfredat hedeflerini işliyor (açıkça yazılmamış olsa da).", "Müfredat hedefleri ve içerik ayrıntılı açıklanmış.", "Ayrıntılı açıklama + proje resmî okul/sınıf planının parçası; hedeflere ne ölçüde ulaşıldığı açık."],
          s: ["Proje hangi yıllık plan haftalarına ve kazanımlarına dayanıyor?", "Çalışmaların ne kadarı ders saatinde yapıldı?"] },
        { id: "4b", ad: "Disiplinler arası yaklaşım", d: ["Disiplinler arası öğe yok.", "İkinci bir dersin öğeleri var ama hedefi yok.", "Disiplinler arası öğeler var ama hedeflerle uyumsuz.", "Disiplinler arası öğeler hedeflere uygun.", "Aynı okulda farklı dersler projede; ürünler farklı alanlarla ilişkili."],
          s: ["Projede hangi dersler/branşlar birlikte çalıştı?"] },
        { id: "4c", ad: "Anahtar yetkinlikler", d: ["Anahtar yetkinlikler anılmıyor.", "Anılıyor ama projenin geri kalanıyla bağ yok.", "Bazı yetkinlikler genel hedeflerle bağlı ama içerik/etkinliklerde yetersiz anlatılmış.", "Yetkinlikler hedef, içerik ve etkinliklerde açıkça ve ayrıntılı bağlanmış.", "Ayrıntılı bağ + yetkinliklerin gelişimini ölçen değerlendirme ölçütleri var."],
          k: ["Okuryazarlık", "Çok dillilik", "Matematik, fen ve mühendislik", "Dijital yetkinlik", "Kişisel, sosyal ve öğrenmeyi öğrenme", "Vatandaşlık", "Girişimcilik", "Kültürel farkındalık ve ifade"],
          s: ["Seçtiğiniz her yetkinliği hangi etkinlik geliştirdi? Nasıl ölçtünüz?"] }] },
    { id: "5", ad: "5. Sonuçlar, değerlendirme ve yaygınlaştırma", not: "Sonuçlar ve etki belgelenmeli. Anket sonuçlarını kopyalayıp yapıştırmak değerlendirme sayılmaz; öğretmenin analizi ve yorumu gerekir.",
      alt: [
        { id: "5a", ad: "Hedeflere, etkinliklere ve çıktılara ulaşma", d: ["Çıktılar hedeflerle ilişkili değil.", "Çıktıların yarısından azı hedeflerle ilişkili.", "En az yarısı ilişkili.", "Yarısından fazlası ilişkili.", "Tüm çıktılar hedeflerle ilişkili; her hedefe ulaşma düzeyi yapılandırılmış biçimde belgelendi."],
          s: ["Her hedef için hangi çıktı ortaya çıktı? (hedef → etkinlik → ürün tablosu)"] },
        { id: "5b", ad: "Proje değerlendirmesi", d: ["Değerlendirme yapılmadı.", "Öğretmen ya da öğrenci değerlendirmesi/planı var ama sonuçlar görünmüyor.", "Sonuçlar görünüyor ama analiz edilmemiş.", "Öğretmen ve öğrenci değerlendirmesi yapıldı; sonuçlar görünür ve analiz edildi.", "Proje boyunca aşamalı değerlendirme yapıldı; sonuçların analizi ve yansıtması var."],
          s: ["Ön test-son test, ara değerlendirme, öğretmen ve öğrenci anketleri yapıldı mı?", "Sonuçlardan ne çıkardınız, neyi değiştirdiniz?"] },
        { id: "5c", ad: "Yaygınlaştırma", d: ["Projeyi yalnız katılımcılar biliyor.", "Ürünler sınıf panosunda, eTwinning projesi olduğu belirtilerek sergilendi.", "Pano + aşağıdaki okul içi öğelerden biri.", "Pano + okul içi öğelerden en az ikisi; kamuya açık materyaller projeyi doğru yansıtıyor.", "Okul içi en az iki öğe + okul dışına yaygınlaştırma (medya haberi, başka okul öğretmenlerine eğitim, başka etkinlik/ödülde sunum, yerel kurumlar)."],
          k: ["Ürünler sınıf panosunda ‘eTwinning projesi’ olarak sergilendi", "Öğretmenler kurulu / zümre toplantısında tanıtıldı", "Okulun ortak alanlarında sergilendi", "Veliler TwinSpace ya da başka yolla bilgilendirildi", "Medyada haber (gazete, TV, radyo, haber sitesi)", "Başka okulların öğretmenlerine eğitimde kullanıldı", "Başka bir etkinlikte sunuldu / başka ödüle başvuruldu", "Yerel kurumlar (belediye, il müdürlüğü vb.) bilgilendirildi"],
          s: ["Haber linklerini, okul sitesi duyurularını ve sosyal medya paylaşımlarını aşağıdaki kanıt tablosuna ekleyin; her birinde ‘eTwinning projesi’ ifadesi geçmeli."] }] }
  ];
  const TR_OZEL = [
    ["Türkiye Yüzyılı Maarif Modeli", "Sosyal-duygusal öğrenme becerileri, erdem-değer-eylem çerçevesi ve okuryazarlık becerilerinden birini ya da tamamını destekleyen projeler."],
    ["Yıllık Tema", "2026'da “Yaşam Becerileri” (okuryazarlık, matematik, bilim, dijital, vatandaşlık; en az ikisi). 2026-2028 Avrupa teması “Geleceğe Hazır Okullar” olduğu için 2027 kategorisinin buna göre ilan edilmesi beklenir."],
    ["Engelsiz eTwinning", "Özel gereksinimli öğrencilerin (3-14 yaş) katılımını ve farkındalığı hedefleyen projeler."],
    ["Mesleki ve Teknik Eğitim", "Meslek lisesi bölümleriyle ilgili; tüm öğretmenler meslek lisesinde."],
    ["Erken Çocukluk Dönemi (0-6 Yaş)", "Okul öncesi; yaşa uygun teknoloji kullanan iş birlikçi projeler."],
    ["STEM", "STEM, kodlama ve robotik temalı projeler."],
    ["Yeşil Vatan – Benim Okulum Geleceğe Çare", "İklim değişikliği, sürdürülebilirlik, çevre ve biyoçeşitlilik; MEB'in önerdiği etkinliklerle."],
    ["Eğitimde Yapay Zekâ", "Yapay zekânın yaratıcı ve etkili kullanımı; öğrencilerin etkileşimli öğrenmesi; yapay zekâya eleştirel bakış ve etik."],
    ["Çocuğun Güvenliği ve Mahremiyeti", "Fiziksel/psikososyal güvenlik, mahremiyet eğitimi, dijital güvenlik ve KVKK."]];
  const QL_GEREK = [
    "Avrupa projesi: kurucular iki farklı ülkeden (ulusal projeler başvuramaz)",
    "Proje tamamlandı ya da son aşamasında",
    "Ortak hedefler ve ortakların paylaştığı bir plan var",
    "Ortaklar birlikte ortak etkinlikler düzenledi",
    "Öğretmen ve öğrencilerim etkinliklerin tamamına katkı verdi",
    "Proje ana sayfasında Türkiye'de kayıtlı en fazla 10 öğretmen var",
    "Bu dönem en fazla 4 projeyle başvuruyorum (ilk 4 başvuru değerlendirilir)",
    "Proje kayıt tarihi başvuru döneminin kabul ettiği yıllar arasında (2026'da 2024-2026)",
    "TwinSpace sayfaları oluşturuldu ve dolu (boş sayfalı başvurular reddedilir)",
    "Paylaşımlarımda adım, soyadım ve okul adım yazıyor",
    "Değerlendirme için ayrı bir öğrenci hesabı oluşturdum",
    "Başvuru metnim bana ait; ortaklarla birebir aynı değil",
    "Veli izinleri ve KVKK/telif gözetildi"];

  function qlVarsay(Q) {
    Q.puan ||= {}; Q.kutu ||= {}; Q.metin ||= {}; Q.gerek ||= {}; Q.ozel ||= {}; Q.kanit ||= [["", "", "", "", ""], ["", "", "", "", ""]];
    Q.etkinlik ||= [["", "", "", "", ""], ["", "", "", "", ""]];
    Q.sonTarih ??= "2027-07-01";
  }
  function qlOneri(Q, a) { // kontrol listesinden önerilen puan
    const K = Q.kutu[a.id] || [], n = (ix) => ix.filter((i) => K[i]).length;
    if (a.id === "2a") { const ek = n([0, 1, 2, 3]); return K[4] && ek >= 2 ? 5 : ek >= 1 ? 4 : null; }
    if (a.id === "2c") { if (!K[0]) return n([1, 2, 3, 4]) ? 1 : null; const s = 1 + n([1, 2, 3, 4]); return s === 5 && !K[5] ? 4 : s; }
    if (a.id === "3a") { const s = n([0, 1, 2, 3, 4]); return s === 0 ? null : s >= 4 ? (K[5] ? 5 : 4) : s + 1; }
    if (a.id === "5c") { const ic = n([1, 2, 3]), dis = n([4, 5, 6, 7]) + (Q.kanit || []).filter((r) => r[0] === "Haber" && r[2]).length;
      if (!K[0]) return ic || dis ? 2 : null; return ic >= 2 && dis ? 5 : ic >= 2 ? 4 : ic === 1 ? 3 : 2; }
    return null;
  }
  function qlPuan(Q) {
    const sat = QL_KRITER.map((kr) => { const ps = kr.alt.map((a) => +(Q.puan[a.id] || qlOneri(Q, a) || 0)); return { kr, ps, ort: ps.reduce((s, x) => s + x, 0) / ps.length }; });
    const toplam = sat.reduce((s, x) => s + x.ort, 0);
    const baraj = QL_KRITER.flatMap((kr) => kr.alt).filter((a) => a.esik).map((a) => ({ a, p: +(Q.puan[a.id] || qlOneri(Q, a) || 0) }));
    return { sat, toplam, baraj, barajOk: baraj.every((b) => b.p >= b.a.esik) };
  }
  function qlAciklama(Q) {
    const oz = TR_OZEL.filter((_, i) => Q.ozel[i]).map((o) => `eTwinning Türkiye Özel Ödülü ${o[0]} kategorisine başvuru yapmak istiyorum.`);
    return [Q.brans ? `Branş: ${Q.brans}.` : "Branş: ……", `Değerlendirme için TwinSpace öğrenci hesabı — kullanıcı adı: ${Q.ogrKullanici || "……"} / şifre: ${Q.ogrSifre || "……"}`].concat(oz).join("\n");
  }

  function qlSayfa(id) {
    const p = projeler.find((x) => x.id === id);
    if (!p) { location.hash = "projeler/etwinning"; return; }
    const Q = p.ql = p.ql || {}; qlVarsay(Q); Q.projeAdi ??= p.ad; Q.ortaklar ??= p.ortaklar || ""; Q.sonTarih = Q.sonTarih || p.sonTarih;
    const altHTML = (a) => {
      const sec = Q.puan[a.id] || "", oner = qlOneri(Q, a);
      return `<div class="ql-alt"><div class="ql-alt-bas"><b>${a.id.toUpperCase()} · ${esc(a.ad)}</b>${a.esik ? `<span class="rozet milli">baraj: en az ${a.esik}</span>` : ""}<span class="rozet" data-altpuan="${a.id}"></span></div>
        <div class="ql-olcek">${a.d.map((t, i) => `<label class="${+sec === i + 1 ? "secili" : ""}"><input type="radio" name="p-${a.id}" value="${i + 1}" data-puan="${a.id}" ${+sec === i + 1 ? "checked" : ""}><b>${i + 1}</b><span>${esc(t)}</span></label>`).join("")}</div>
        ${a.k ? `<div class="ql-kutu">${a.k.map((t, i) => `<label><input type="checkbox" style="width:auto" data-kutu="${a.id}:${i}" ${(Q.kutu[a.id] || [])[i] ? "checked" : ""}> ${esc(t)}</label>`).join("")}<span class="not" data-oneri="${a.id}">${oner ? `Kontrol listesine göre önerilen puan: ${oner}` : ""}</span></div>` : ""}
        <label class="odr-alan"><span class="not">${a.s.map(esc).join(" · ")}</span><textarea rows="4" data-qm="${a.id}" placeholder="Bu alt kriterde sizin katkınız ve kanıtınız (birinci tekil şahısla, somut: tarih, etkinlik adı, TwinSpace sayfası)">${esc(Q.metin[a.id] || "")}</textarea></label></div>`;
    };
    const tablo = (k, cols, secim) => `<div style="overflow-x:auto"><table class="odr-tablo"><tr>${cols.map((c) => `<th>${c}</th>`).join("")}<th></th></tr>${Q[k].map((r, ri) => `<tr>${cols.map((_, ci) => `<td>${secim && secim[ci]
        ? `<select data-qt="${k}" data-r="${ri}" data-c="${ci}"><option></option>${secim[ci].map((o) => `<option ${r[ci] === o ? "selected" : ""}>${o}</option>`).join("")}</select>`
        : `<input data-qt="${k}" data-r="${ri}" data-c="${ci}" value="${esc(r[ci] || "")}" ${ci === 2 && k === "kanit" ? 'placeholder="https://"' : ""}>`}</td>`).join("")}<td><button class="kopya" data-qsil="${k}:${ri}">×</button></td></tr>`).join("")}</table></div>
      <button class="dugme kucuk" data-qekle="${k}" style="margin-top:6px">+ Satır</button>`;
    $("#sahne").innerHTML = `<div class="ust-baslik hero"><span class="hero-resim">${resim("dunya", 76)}</span><div class="hero-yazi"><a href="#projeler/etwinning">‹ Projeler</a><h1 style="margin-top:6px">Kalite Etiketi Başvurusu</h1>
        <p>${esc(p.ad)} · Ulusal Kalite Etiketi 5 kriter × 5 puan = 25. Etiket için baraj alt kriterleri (1b, 2a, 2c en az 3) ve yeterli toplam puan gerekir; Avrupa Kalite Etiketi'ne ortalama puanı en yüksek dörtte bir aday gösterilir.</p></div></div>
      <div class="uyari">Değerlendirici iki şeye bakar: başvuru formunda sizin yazdığınız gerekçe ve TwinSpace'te görünen kendi çalışmanız. Etiket bireyseldir; metni ortaklarla paylaşmayın, kopyalamayın (birebir aynı formlar reddedilir). Cevapları önce burada hazırlayın, sonra ESEP'teki forma kopyalayın. İngilizce önerilir, Türkçe başvuru puanı düşürmez.</div>
      <div class="iki-sutun"><div id="qlForm">
        <details class="kart odr-bolum" open><summary><b>Proje bilgileri ve Açıklama (Description) alanı</b></summary>
          <label class="odr-alan"><b>Proje adı</b><input data-q="projeAdi" value="${esc(Q.projeAdi || "")}"></label>
          <label class="odr-alan"><b>ESEP proje sayfası bağlantısı</b><input data-q="esep" value="${esc(Q.esep || "")}" placeholder="https://school-education.ec.europa.eu/..."></label>
          <label class="odr-alan"><b>TwinSpace bağlantısı</b><input data-q="twinspace" value="${esc(Q.twinspace || "")}"></label>
          <label class="odr-alan"><b>Kurucular ve ortak ülkeler</b><span class="not">Kurucular iki farklı ülkeden olmalı. Türkiye Özel Ödülü törenine yalnız Türkiye'de kayıtlı kurucular davet edilir; mümkünse kurucu siz olun.</span><input data-q="ortaklar" value="${esc(Q.ortaklar || "")}" placeholder="Kurucular: Türkiye (ben), Polonya · Ortaklar: İtalya, Portekiz"></label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="odr-alan"><b>Öğrenci sayısı / yaş</b><input data-q="ogrenci" value="${esc(Q.ogrenci || "")}" placeholder="18 öğrenci, 9-11 yaş"></label><label class="odr-alan"><b>Son başvuru (tahmini)</b><input type="date" data-q="sonTarih" value="${Q.sonTarih || ""}"></label></div>
          <label class="odr-alan"><b>Branşınız</b><span class="not">Rehber gereği Açıklama kısmına yazılmalı.</span><input data-q="brans" value="${esc(Q.brans || "")}" placeholder="Sınıf öğretmeni / BİLSEM ... öğretmeni"></label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="odr-alan"><b>Değerlendirme öğrenci hesabı: kullanıcı adı</b><input data-q="ogrKullanici" value="${esc(Q.ogrKullanici || "")}"></label><label class="odr-alan"><b>Şifre</b><input data-q="ogrSifre" value="${esc(Q.ogrSifre || "")}"></label></div>
          <p class="not">TwinSpace'te değerlendirme için ayrı bir öğrenci hesabı açın; gerçek öğrencilerin ya da kendi şifrenizi yazmayın. Bu bilgi yalnız bu cihazda saklanır, sitede yayımlanmaz.</p>
          <label class="odr-alan"><b>Açıklama (Description) alanına yapıştırılacak metin</b><textarea rows="4" readonly id="qlAcik">${esc(qlAciklama(Q))}</textarea></label>
          <button class="dugme kucuk" id="qlAcikKopya">Açıklama metnini kopyala</button></details>
        <details class="kart odr-bolum"><summary><b>Gereklilikler ve 2026 kuralları</b><span class="rozet" id="qlGerekR"></span></summary>
          <div class="ql-kutu">${QL_GEREK.map((t, i) => `<label><input type="checkbox" style="width:auto" data-gerek="${i}" ${Q.gerek[i] ? "checked" : ""}> ${esc(t)}</label>`).join("")}</div></details>
        ${QL_KRITER.map((kr) => `<details class="kart odr-bolum"><summary><b>${esc(kr.ad)}</b><span class="rozet" data-krpuan="${kr.id}"></span></summary><p class="not">${esc(kr.not)}</p>${kr.alt.map(altHTML).join("")}</details>`).join("")}
        <details class="kart odr-bolum" open><summary><b>Kanıtlar: TwinSpace sayfaları, haber ve paylaşım linkleri</b><span class="rozet" id="qlKanitR"></span></summary>
          <p class="not">Her kanıtı ilgili alt kritere bağlayın. Haber linkleri 5c yaygınlaştırma puanını yükseltir; haberde “eTwinning projesi” ifadesi geçmeli.</p>
          ${tablo("kanit", ["Tür", "Başlık", "Bağlantı", "Tarih", "Kriter"], { 0: ["TwinSpace sayfası", "Haber", "Okul sitesi", "MEB / il-ilçe sitesi", "Sosyal medya", "Video", "Ortak ürün", "Değerlendirme anketi"], 4: ["1a", "1b", "1c", "2a", "2b", "2c", "3a", "3b", "4a", "4b", "4c", "5a", "5b", "5c"] })}</details>
        <details class="kart odr-bolum"><summary><b>Etkinlik günlüğü (bireysel katkı kanıtı)</b></summary>
          <p class="not">Her ortak etkinlikte sizin ve öğrencilerinizin ne yaptığını kaydedin; başvuru metnini buradan yazmak kolaylaşır.</p>
          ${tablo("etkinlik", ["Tarih", "Etkinlik", "Ortak ülkeler", "Benim / sınıfımın katkısı", "TwinSpace sayfası"])}</details>
        <details class="kart odr-bolum"><summary><b>eTwinning Türkiye Özel Ödülleri</b><span class="rozet" id="qlOzelR"></span></summary>
          <p class="not">Başvuru Kalite Etiketi formundaki Açıklama kısmına yazılan ibareyle yapılır; birden fazla kategori seçilebilir. Ölçütler: Kalite Etiketi almış olmak ve puanı, yaratıcılık ve özgünlük, öğrencilerin aktif katılımı, öğrenci ve öğretmenlerin ürettiği özgün içerik. Kategoriye uygunluk 1-5 puanlanır; projenin yalnız bir bölümünün kategoriye uyması yetmez, projenin tamamı kategoriye uygun olmalı. Her kategoride bir proje ödül alır. Kategoriler 2026 rehberindendir; 2027 listesi yayımlanınca kontrol edin.</p>
          <div class="ql-kutu">${TR_OZEL.map((o, i) => `<label><input type="checkbox" style="width:auto" data-ozel="${i}" ${Q.ozel[i] ? "checked" : ""}> <b>${esc(o[0])}</b> — <span class="not">${esc(o[1])}</span></label>`).join("")}</div>
          <label class="odr-alan"><b>Projeniz seçtiğiniz kategoriye bütünüyle nasıl uyuyor?</b><textarea rows="3" data-q="ozelGerekce">${esc(Q.ozelGerekce || "")}</textarea></label></details>
      </div>
      <div><div class="kart odr-yan"><h3>Tahmini puan</h3><div id="qlSkor"></div>
        <div class="dugmeler" style="margin-top:14px;flex-direction:column;align-items:stretch">
          <button class="dugme ana" id="qlBas">Başvuru raporunu yazdır / PDF</button><button class="dugme" id="qlWord">Word olarak indir (.doc)</button></div>
        <p class="not" style="margin-top:12px">ESEP: Profilim → Projeler → proje sayfası → “Kalite etiketine başvur”. ‘Save draft’ ile taslak kaydedilir; taslak hâlinde kalan başvuru değerlendirilmez. Teslimden sonra düzenleme yapılamaz; reddedilen başvuru en fazla iki kez yeniden gönderilebilir.</p></div></div></div>`;
    const ciz = () => {
      const S = qlPuan(Q), ok = S.toplam >= 13 && S.barajOk;
      $("#qlSkor").innerHTML = `<div class="sayac" style="font-size:3rem;margin:4px 0">${S.toplam.toFixed(1)}<small style="font-size:1.2rem">/25</small></div>
        <div class="ilerleme"><i style="width:${S.toplam / 25 * 100}%"></i></div>
        <ul class="odr-kontrol">${S.sat.map((x) => `<li class="${x.ort >= 3 ? "ok" : ""}">${esc(x.kr.ad)}: ${x.ort.toFixed(1)}</li>`).join("")}
          ${S.baraj.map((b) => `<li class="${b.p >= b.a.esik ? "ok" : ""}">${b.p >= b.a.esik ? "✓" : "○"} Baraj ${b.a.id}: ${b.p || "—"} / en az ${b.a.esik}</li>`).join("")}
          <li class="${ok ? "ok" : ""}">${ok ? "✓ Ulusal Kalite Etiketi eşiği geçiliyor" : "○ Ulusal etiket için 13 puan ve barajlar gerekli"}</li>
          <li class="${S.toplam > 20 && ok ? "ok" : ""}">${S.toplam > 20 && ok ? "✓" : "○"} Avrupa Kalite Etiketi adaylığı için 20'nin üstü</li></ul>`;
      QL_KRITER.forEach((kr) => { const x = S.sat.find((y) => y.kr === kr); const r = document.querySelector(`[data-krpuan="${kr.id}"]`); r.textContent = x.ort.toFixed(1) + "/5"; r.classList.toggle("dunya", x.ort >= 4);
        kr.alt.forEach((a) => { const o = qlOneri(Q, a), e = document.querySelector(`[data-oneri="${a.id}"]`); if (e) e.textContent = o ? `Kontrol listesine göre önerilen puan: ${o}` : "";
          document.querySelector(`[data-altpuan="${a.id}"]`).textContent = (Q.puan[a.id] || o) ? `puan: ${Q.puan[a.id] || o}` : "puan seçilmedi"; }); });
      const g = QL_GEREK.filter((_, i) => Q.gerek[i]).length; $("#qlGerekR").textContent = `${g}/${QL_GEREK.length}`; $("#qlGerekR").classList.toggle("dunya", g === QL_GEREK.length);
      $("#qlKanitR").textContent = `${doluSatir(Q.kanit).length} kanıt · ${Q.kanit.filter((r) => r[0] === "Haber" && r[2]).length} haber`;
      $("#qlOzelR").textContent = `${Object.values(Q.ozel).filter(Boolean).length} kategori`;
      $("#qlAcik").value = qlAciklama(Q);
    };
    let zaman = null;
    const kaydet = () => { clearTimeout(zaman); zaman = setTimeout(() => { if (Q.projeAdi) p.ad = Q.projeAdi; if (!p.sonTarih) p.sonTarih = Q.sonTarih; projeKaydet(); }, 400); ciz(); };
    const F = $("#qlForm");
    F.addEventListener("input", (e) => { const el = e.target;
      if (el.dataset.q) Q[el.dataset.q] = el.value;
      if (el.dataset.qm) Q.metin[el.dataset.qm] = el.value;
      if (el.dataset.qt) Q[el.dataset.qt][+el.dataset.r][+el.dataset.c] = el.value;
      kaydet(); });
    F.addEventListener("change", (e) => { const el = e.target;
      if (el.dataset.puan) { Q.puan[el.dataset.puan] = +el.value; el.closest(".ql-olcek").querySelectorAll("label").forEach((l) => l.classList.toggle("secili", l.contains(el))); }
      if (el.dataset.kutu) { const [a, i] = el.dataset.kutu.split(":"); (Q.kutu[a] ||= [])[+i] = el.checked; }
      if (el.dataset.gerek) Q.gerek[el.dataset.gerek] = el.checked;
      if (el.dataset.ozel) Q.ozel[el.dataset.ozel] = el.checked;
      if (el.dataset.qt) Q[el.dataset.qt][+el.dataset.r][+el.dataset.c] = el.value;
      kaydet(); });
    F.addEventListener("click", (e) => { const ek = e.target.closest("[data-qekle]"), sil = e.target.closest("[data-qsil]");
      if (ek) { Q[ek.dataset.qekle].push(["", "", "", "", ""]); projeKaydet(); qlSayfa(id); }
      if (sil) { const [k, r] = sil.dataset.qsil.split(":"); Q[k].splice(+r, 1); projeKaydet(); qlSayfa(id); } });
    $("#qlAcikKopya").onclick = async () => { try { await navigator.clipboard.writeText(qlAciklama(Q)); } catch (x) { $("#qlAcik").select(); document.execCommand("copy"); } $("#qlAcikKopya").textContent = "Kopyalandı ✓"; };
    $("#qlBas").onclick = () => bas(`<div class="sayfa odr-sayfa"><div class="s-ust"><span>eTwinning · Ulusal Kalite Etiketi</span><span>Başvuru Hazırlık Raporu</span></div>${qlGovde(p)}</div>`);
    $("#qlWord").onclick = () => indir(`KaliteEtiketi-${(Q.projeAdi || "proje").replace(/[^\wçğıöşüÇĞİÖŞÜ]+/g, "-")}.doc`,
      `<html><head><meta charset="utf-8"><style>body{font-family:Calibri,Arial;font-size:11pt}table{border-collapse:collapse;width:100%}td,th{border:1px solid #444;padding:4px;vertical-align:top;text-align:left}th{background:#eee}h1{font-size:16pt}h2{font-size:13pt;margin-top:14pt}</style></head><body>${qlGovde(p, true)}</body></html>`, "application/msword");
    ciz();
  }

  function qlGovde(p, word) {
    const Q = p.ql, S = qlPuan(Q), P = (s) => esc(s || "—").replace(/\n/g, "<br>");
    const link = (u) => u ? `<a href="${esc(u)}">${esc(u)}</a>` : "";
    const kanitlar = (id) => doluSatir(Q.kanit).filter((r) => r[4] === id);
    return `<h1>${esc(Q.projeAdi || p.ad)}</h1>
      <table><tr><th>ESEP proje sayfası</th><td>${link(Q.esep)}</td></tr><tr><th>TwinSpace</th><td>${link(Q.twinspace)}</td></tr>
        <tr><th>Kurucular ve ortaklar</th><td>${esc(Q.ortaklar || "")}</td></tr><tr><th>Öğrenciler</th><td>${esc(Q.ogrenci || "")}</td></tr>
        <tr><th>Branş</th><td>${esc(Q.brans || "")}</td></tr><tr><th>Son başvuru</th><td>${Q.sonTarih ? tarihYaz(iso(Q.sonTarih)) : ""}</td></tr>
        <tr><th>Tahmini puan</th><td><b>${S.toplam.toFixed(1)} / 25</b> · ${S.sat.map((x) => `${x.kr.id}: ${x.ort.toFixed(1)}`).join(" · ")} · Barajlar: ${S.barajOk ? "geçiyor" : "eksik"}</td></tr></table>
      <h2>Açıklama (Description) alanı</h2><p>${P(qlAciklama(word ? { ...Q, ogrSifre: Q.ogrSifre } : Q))}</p>
      <h2>Gereklilikler</h2><ul>${QL_GEREK.map((t, i) => `<li>${Q.gerek[i] ? "☑" : "☐"} ${esc(t)}</li>`).join("")}</ul>
      ${QL_KRITER.map((kr) => `<h2>${esc(kr.ad)} — ${S.sat.find((x) => x.kr === kr).ort.toFixed(1)}/5</h2>${kr.alt.map((a) => {
        const pu = Q.puan[a.id] || qlOneri(Q, a), K = (Q.kutu[a.id] || []), sec = (a.k || []).filter((_, i) => K[i]);
        return `<p><b>${a.id.toUpperCase()} · ${esc(a.ad)}</b> (tahmini ${pu || "—"}/5${a.esik ? `, baraj ${a.esik}` : ""})</p>
          <p>${P(Q.metin[a.id])}</p>${sec.length ? `<p><i>${sec.map(esc).join(" · ")}</i></p>` : ""}
          ${kanitlar(a.id).length ? `<ul>${kanitlar(a.id).map((r) => `<li>${esc(r[0])}: ${esc(r[1])} ${link(r[2])} ${esc(r[3])}</li>`).join("")}</ul>` : ""}`; }).join("")}`).join("")}
      <h2>Tüm kanıtlar ve haber linkleri</h2><table><tr><th>Tür</th><th>Başlık</th><th>Bağlantı</th><th>Tarih</th><th>Kriter</th></tr>${doluSatir(Q.kanit).map((r) => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${link(r[2])}</td><td>${esc(r[3])}</td><td>${esc(r[4])}</td></tr>`).join("")}</table>
      <h2>Etkinlik günlüğü</h2><table><tr><th>Tarih</th><th>Etkinlik</th><th>Ortaklar</th><th>Katkım</th><th>Sayfa</th></tr>${doluSatir(Q.etkinlik).map((r) => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td><td>${link(r[4])}</td></tr>`).join("")}</table>
      <h2>eTwinning Türkiye Özel Ödülleri</h2><p>${TR_OZEL.filter((_, i) => Q.ozel[i]).map((o) => esc(o[0])).join(", ") || "—"}</p><p>${P(Q.ozelGerekce)}</p>`;
  }

  // 2027 ödül odaklı proje taslağı: STEM + Eğitimde Yapay Zekâ + yıllık tema (Geleceğe Hazır Okullar)
  function odulProjesi() {
    return { id: "p" + Date.now().toString(36), tur: "etwinning", durum: "fikir",
      ad: "Future-Ready Young Makers: Smart Sensors for Greener Schools",
      kategori: "STEM · Eğitimde Yapay Zekâ · Yıllık tema (Geleceğe Hazır Okullar)",
      ortaklar: "Kurucular: Türkiye (ben) + 1 Avrupa okulu · 2-3 ortak ülke, 9-12 yaş",
      baslangic: "2026-11-09", sonTarih: "2027-07-01",
      aciklama: "Karma uluslu öğrenci takımları okullarındaki enerji, su ya da atık sorununu sensörlerle ölçer, verileri ortak tabloda birleştirir, Tinkercad ve Arduino ile çözüm prototipleri tasarlar ve yapay zekâyı etik kurallarla kod yardımcısı olarak kullanır. Ortak ürün: her okulun bir bölüm yazdığı ve diğer okulların verisini kullandığı “Smart Sensor Recipe Book” e-kitabı.",
      adimlar: [
        "Kasım: ESEP'te ortak bul (2-3 ülke, 9-12 yaş); planı ve görev takvimini ortakla birlikte yaz; projeyi kurucu olarak kaydet",
        "Aralık: TwinSpace sayfalarını kur, veli izinlerini al, e-güvenlik ve davranış kuralları sayfası; karma takımlar; Hour of Code/AI ortak etkinliği (7-13 Aralık)",
        "Ocak: Ortak problem avı ve veri toplama; tüm okulların verisi tek ortak tabloda (matematik ve bilim)",
        "Şubat: Güvenli İnternet Günü (9 Şubat) ortak etkinliği; karma takımlarla Tinkercad sensör tasarımları",
        "Mart: Gerçek Arduino prototipleri; e-kitap bölümleri (her okul diğerinin verisini kullanır)",
        "Nisan: Yapay zekâ ile prompt atölyesi ve YZ etiği tartışması; öğrencilerin yürüttüğü ortak video konferans",
        "Mayıs: Avrupa Günü (9 Mayıs) ortak sergisi; veliler, yerel basın ve il/ilçe müdürlüğü; ön test-son test ve değerlendirme analizi",
        "Haziran: Sonuç raporu ve yaygınlaştırma haberleri; Kalite Etiketi başvurusu (1 Temmuz'dan önce); Açıklamaya STEM, Eğitimde Yapay Zekâ ve yıllık tema özel ödül ibareleri"
      ].map((ad) => ({ ad, tamam: false })),
      ql: { projeAdi: "Future-Ready Young Makers: Smart Sensors for Greener Schools", ozel: { 1: true, 5: true, 7: true } } };
  }

  function projeSerit() {
    return projeler.filter((p) => p.durum !== "tamam" && p.sonTarih && kalanGun(p.sonTarih) >= 0 && kalanGun(p.sonTarih) <= 30)
      .map((p) => `<a class="rozet ${PROJE_TUR[p.tur].renk}" href="#projeler/${p.tur}" style="text-decoration:none">${PROJE_TUR[p.tur].ad}: ${esc(p.ad.slice(0, 28))} · ${kalanGun(p.sonTarih)} gün</a>`).join("");
  }

  // ---------- yönlendirme ----------
  window.addEventListener("hashchange", yonlendir);
  function yonlendir() {
    const h = location.hash.slice(1) || "plan";
    const [yol, a1, a2] = h.split("/");
    if (yol === "bu-hafta") { location.replace("#hafta/" + simdikiHafta().no); return; }
    const buHafta = yol === "hafta" && (+a1 === simdikiHafta().no || !haftalar().some((w) => w.no === +a1));
    cubukCiz(buHafta ? "bu-hafta" : { hafta: "hafta", odr: "projeler", ql: "projeler", "dokun-serbest": "dokun" }[yol] || (ARAYUZ.MENU.some((m) => m && m[0] === yol) ? yol : "plan"), a1);
    if (yol === "hafta") haftaSayfa(+a1, a2 || "etkinlik");
    else if (yol === "gunler") gunlerSayfa(a1 || "hepsi", a2);
    else if (yol === "araclar") araclarSayfa();
    else if (yol === "canva") canvaSayfa(a1);
    else if (yol === "kulup") kulupSayfa(a1 || "AKIL", a2);
    else if (yol === "pano") panoSayfa(a1, a2);
    else if (yol === "formlar") formlarSayfa();
    else if (yol === "kagit") kagitSayfa(a1);
    else if (yol === "dokun") dokunSayfa(a1 && decodeURIComponent(a1), a2);
    else if (yol === "dokun-serbest") { dokunSayfa(); serbest = null; sunumAc([serbestSlayt()], 0, "Satranç tahtası"); }
    else if (yol === "projeler") projelerSayfa(a1 || "teknofest");
    else if (yol === "odr") odrSayfa(a1);
    else if (yol === "ql") qlSayfa(a1);
    else if (yol === "nasil") nasilSayfa();
    else if (yol === "kaynaklar") kaynaklarSayfa();
    else planSayfa();
    window.scrollTo(0, 0);
  }

  // ---------- yıllık plan ----------
  const GORUNUM = [["kart", "Kart Görünüm", "kart"], ["cizelge", "Zaman Çizelgesi", "cizelge"], ["liste", "Liste", "liste"]];
  let gorunum = localStorage.getItem("masa.gorunum") || "kart", yalnizYildiz = false;
  const yildizlar = JSON.parse(localStorage.getItem("masa.yildiz") || "{}"); // { D1: [hafta no…] }
  const yildizli = (w) => (yildizlar[plan] || []).includes(w.no);
  const haftaBitti = (w) => gunEkle(w.bit, 2) < bugun || !!(w.kod && w.kod.tamam);
  const yildizDugme = (w) => `<button type="button" class="hk-yildiz" data-yildiz="${w.no}" aria-pressed="${yildizli(w)}" aria-label="${w.no}. haftayı yıldızla" title="Yıldızla">${ikon("yildiz", 20)}</button>`;

  function planSayfa() {
    const P = PD.planlar[plan], simdi = simdikiHafta(), n = (yildizlar[plan] || []).length;
    if (!n) yalnizYildiz = false;
    const hs = P.haftalar.filter((w) => !yalnizYildiz || yildizli(w));
    const kutu = (ik, sayi, ad, renk) => `<div class="olcu" style="color:${renk}">${ikon(ik, 34)}<span><b>${sayi}</b><small>${ad}</small></span></div>`;
    $("#sahne").innerHTML = `<div class="plan-ust">
        <div class="hosgeldin"><img src="img/arayuz/robot.png" alt="" width="145" height="95"><div><b>Yıllık Planınıza Hoş Geldiniz!</b><p>Haftaları görüntüleyin, içeriklere hızlıca ulaşın ve planınızı kolayca yönetin.</p></div></div>
        <div class="olculer">${kutu("ay", P.haftalar.length, "Hafta", "#1D4E9E")}${kutu("hedef", gunYaz(TK.isGunu), "İş Günü", "#9A1FB0")}${kutu("katman", new Set(P.haftalar.filter((w) => w.temaNo).map((w) => w.temaNo)).size, "Tema", "#1F49E0")}${kutu("tamam", P.haftalar.filter(haftaBitti).length, "Tamamlanan", "#16A02E")}</div>
        <div class="dugmeler"><a class="dugme ana" href="#hafta/${simdi.no}">${ikon("hedef", 23)}Bu Haftaya Git</a><button class="dugme" id="yillikBas">${ikon("yazdir", 23)}Yıllık Planı Yazdır / PDF</button></div></div>
      <div class="plan-cubuk"><nav class="plan-sekme" aria-label="Sayfalar">${["plan", "bu-hafta", "gunler", "projeler", "canva", "araclar", "nasil"].map((y) => ARAYUZ.MENU.find((m) => m && m[0] === y)).map(([y, ad, ik]) => `<a href="#${y}" ${y === "plan" ? 'class="aktif" aria-current="page"' : ""}>${ikon(ik, 20)}${esc(ad)}</a>`).join("")}</nav>
        <div class="gorunum" role="group" aria-label="Görünüm">${n ? `<button type="button" id="yildizSuz" aria-pressed="${yalnizYildiz}">${ikon("yildiz", 18)}Yıldızlı (${n})</button>` : ""}${GORUNUM.map(([k, ad, ik]) => `<button type="button" data-gorunum="${k}" aria-pressed="${k === gorunum}">${ikon(ik, 18)}${ad}</button>`).join("")}</div></div>
      <div id="bugun" class="bugun-serit"></div>
      ${gorunum === "cizelge" ? planCizelge(P, hs, simdi) : gorunum === "liste" ? planListe(P, hs, simdi) : planKartlar(P, hs, simdi)}`;
    seritCiz();
    $("#yillikBas").onclick = () => bas(yillikPlanSayfalari());
    $("#sahne").querySelectorAll("[data-gorunum]").forEach((b) => b.onclick = () => { gorunum = b.dataset.gorunum; localStorage.setItem("masa.gorunum", gorunum); planSayfa(); });
    if ($("#yildizSuz")) $("#yildizSuz").onclick = () => { yalnizYildiz = !yalnizYildiz; planSayfa(); };
    $("#sahne").querySelectorAll("[data-yildiz]").forEach((b) => b.onclick = () => {
      const no = +b.dataset.yildiz, L = yildizlar[plan] || [];
      yildizlar[plan] = L.includes(no) ? L.filter((x) => x !== no) : [...L, no];
      localStorage.setItem("masa.yildiz", JSON.stringify(yildizlar)); planSayfa();
      const y = $(`[data-yildiz="${no}"]`); if (y) y.focus({ preventScroll: true });
    });
  }

  function araSerit(P, w) {
    const ara = P.aralar.find((a) => a.after === w.no); if (!ara) return "";
    const [ad, ...kalan] = ara.text.split(":");
    return `<div class="ara-serit"><span class="as-yildiz">★</span><span><b>${esc(ad)}:</b>${esc(kalan.join(":"))}</span>${ikon("ay")}</div>`;
  }

  function planKartlar(P, hs, simdi) {
    const aylar = [];
    hs.forEach((w) => { const ad = `${AYLAR[w.bas.getMonth()]} ${w.bas.getFullYear()}`, son = aylar[aylar.length - 1]; if (son && son.ad === ad) son.L.push(w); else aylar.push({ ad, ay: w.bas.getMonth(), L: [w] }); });
    return aylar.map(({ ad, ay, L }) => `<section class="ay-blok ay-${ay}"><h2>${ikon("ay", 26)}<span>${ad}</span><small>${L.length} Hafta • ${L[0].no}${L.length > 1 ? `–${L[L.length - 1].no}` : ""}. Hafta${L.length > 1 ? "lar" : ""}</small></h2>
      <div class="haftalar">${L.map((w) => {
        const gunler = haftaninGunleri(w), ig = isGunuSay(w), su = w === simdi, bitti = !su && haftaBitti(w), yok = w.kod && w.kod.yok;
        return `<article class="hafta-kart ${su ? "simdi" : bitti ? "gecti" : ""}">${su ? '<span class="simdi-etiket">BU HAFTA</span>' : ""}
          <span class="hk-resim">${resim(ARAYUZ.konuResmi(w.etkinlik))}</span>
          <div class="hk-govde"><div class="hk-ust"><b>${w.no}. Hafta</b> · ${kisaTarih(w.bas, w.bit)}${yok ? "" : ` · ${w.saat} saat`}</div>
            <a class="hk-ad" href="#hafta/${w.no}">${esc(haftaAdi(w))}</a>
            <div class="hk-rozetler">${yok ? "" : `<span class="hk-tema">${esc(temaAdi(w))}</span>`}${su ? `<span class="hk-devam">${ikon("onay", 16)}Devam Ediyor • ${gunYaz(ig)} İş Günü</span>` : ig < 5 ? `<span class="rozet tatil">${gunYaz(ig)} iş günü</span>` : ""}${gunler.slice(0, 2).map((g) => `<span class="rozet ${g.tur}">${esc(g.ad.split("(")[0].trim().replace(/^(.{27}).{3,}$/, "$1…"))}</span>`).join("")}${gunler.length > 2 ? `<a class="rozet" href="#hafta/${w.no}/gunler" title="${esc(gunler.slice(2).map((g) => g.ad).join(", "))}">+${gunler.length - 2} gün</a>` : ""}</div></div>
          <div class="hk-sag">${bitti ? `<span class="hk-bitti" title="Tamamlandı"><svg aria-label="Tamamlandı" role="img" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13l5 5L20 6"/></svg></span>` : ""}${yildizDugme(w)}</div>
          ${yok ? "" : `<div class="hk-alt"><a href="#hafta/${w.no}/etkinlik">${ikon("onay", 16)}Etkinlik</a><a href="#hafta/${w.no}/sunum">${ikon("ekran", 16)}Sunum</a><a href="#hafta/${w.no}/kagit">${ikon("belge", 16)}Çalışma Kâğıdı</a></div>`}</article>${yalnizYildiz ? "" : araSerit(P, w)}`; }).join("")}</div></section>`).join("");
  }

  function planListe(P, hs, simdi) {
    return `<div class="kart plan-tablo"><table><thead><tr><th>Hafta</th><th>Tarih</th><th>Etkinlik</th><th>Tema</th><th>İş günü</th><th><span class="gizli">Yıldız</span></th></tr></thead><tbody>${hs.map((w) => `<tr class="${w === simdi ? "simdi" : haftaBitti(w) ? "gecti" : ""}"><td><b>${w.no}</b></td><td>${kisaTarih(w.bas, w.bit)}</td><td><a href="#hafta/${w.no}">${resim(ARAYUZ.konuResmi(w.etkinlik), 28)}<span>${esc(haftaAdi(w))}</span></a>${w === simdi ? ' <span class="rozet">BU HAFTA</span>' : ""}</td><td>${w.temaNo ? esc(temaAdi(w)) : "—"}</td><td>${gunYaz(isGunuSay(w))}</td><td>${yildizDugme(w)}</td></tr>${yalnizYildiz || !P.aralar.some((a) => a.after === w.no) ? "" : `<tr class="ara"><td colspan="6">${araSerit(P, w)}</td></tr>`}`).join("")}</tbody></table></div>`;
  }

  // Satırlar tema, sütunlar hafta: her kutu o haftayı açar.
  function planCizelge(P, hs, simdi) {
    const temalar = [...new Set(hs.map((w) => w.temaNo))].filter(Boolean).map((t) => hs.find((w) => w.temaNo === t));
    const aylar = []; hs.forEach((w) => { const a = AYLAR[w.bas.getMonth()], s = aylar[aylar.length - 1]; if (s && s.a === a) s.n++; else aylar.push({ a, ay: w.bas.getMonth(), n: 1 }); });
    return `<div class="kart plan-cizelge"><table><thead><tr><th>Tema</th>${aylar.map((x) => `<th colspan="${x.n}" class="ay-${x.ay}">${x.a}</th>`).join("")}</tr></thead><tbody>${temalar.map((t, i) => `<tr style="--t:${["#1D4E9E", "#0B8A68", "#9A1FB0", "#D9620B", "#1F49E0", "#B3261E"][i % 6]}"><th>${esc(temaAdi(t))}</th>${hs.map((w) => w.temaNo === t.temaNo ? `<td class="${w === simdi ? "simdi" : haftaBitti(w) ? "gecti" : ""}"><a href="#hafta/${w.no}" title="${esc(`${w.no}. Hafta: ${haftaAdi(w)} · ${kisaTarih(w.bas, w.bit)}`)}">${w.no}</a></td>` : `<td class="${w === simdi ? "simdi-sutun" : ""}"></td>`).join("")}</tr>`).join("")}</tbody></table>
      <p class="not">Kutulardaki sayı hafta numarasıdır; soluk kutular tamamlandı, çerçeveli kutu bu haftadır. ${P.aralar.map((a) => esc(a.text.split(" - ")[0])).join(" · ")}</p></div>`;
  }

  // ---------- hafta sayfası ----------
  const SEKMELER = [["etkinlik", "Kazanım ve Etkinlik"], ["hazirlik", "Ders Öncesi Hazırlık"], ["gunluk", "Günlük Plan"], ["sunum", "Öğrenci Sunumu"], ["kagit", "Çalışma Kâğıtları"], ["gunler", "Belirli Gün & AB"]];

  function haftaSayfa(no, sekme) {
    const hs = haftalar(), w = hs.find((x) => x.no === no) || simdikiHafta();
    const P = parcalar(w), gunler = haftaninGunleri(w);
    const once = hs.find((x) => x.no === w.no - 1), sonra = hs.find((x) => x.no === w.no + 1);
    let html = `<div class="hafta-bas hero"><span class="hero-resim">${resim(ARAYUZ.konuResmi(w.etkinlik), 76)}</span><div class="hero-yazi">
        <h1>${w.no}. Hafta: ${esc(haftaAdi(w))}</h1>
        <div class="ust-satir"><span>${tarihYaz(w.bas)} – ${tarihYaz(w.bit)}</span><span>${w.saat} ders saati</span><span>${esc(ARAYUZ.baslikYap(w.temaHam.replace(w.icerik, "")))}</span></div>
        <div class="gun-satir">${haftaGunleri(w).map((g) => `<span class="gun-kutu ${g.kapali ? "kapali" : g.yarim ? "yarim" : ""}" title="${esc(g.t ? g.t.ad : "Ders günü")}">${g.ad} ${g.d.getDate()}</span>`).join("")}</div>
      </div>
      <div class="gezgin">${once ? `<a class="dugme" href="#hafta/${once.no}/${sekme}">‹ ${once.no}. hafta</a>` : ""}${sonra ? `<a class="dugme" href="#hafta/${sonra.no}/${sekme}">${sonra.no}. hafta ›</a>` : ""}</div></div>
      <div class="sekmeler" role="tablist">${(plan === "KOD" && window.KODLAR && KODLAR[w.no] ? [SEKMELER[0], ["kod", "Arduino Kodu"], ...SEKMELER.slice(1)] : SEKMELER).map(([k, ad]) => `<button role="tab" aria-selected="${k === sekme}" data-k="${k}">${ad}${k === "gunler" && gunler.length ? ` (${gunler.length})` : ""}</button>`).join("")}</div>
      <div id="sekmeIcerik"></div>`;
    $("#sahne").innerHTML = html;
    document.querySelectorAll(".sekmeler button").forEach((b) => b.onclick = () => location.hash = `hafta/${w.no}/${b.dataset.k}`);
    const ic = $("#sekmeIcerik");
    const ig = isGunuSay(w);
    const tatilUyari = ig < 5 ? `<div class="uyari">Bu hafta ${5 - ig} gün tatil: ${[...new Set(haftaGunleri(w).filter((g) => g.t).map((g) => g.t.ad))].join(", ")}. Yıllık planda bu hafta ${w.saat} ders saati olarak planlanmış.</div>` : "";
    if (sekme === "etkinlik") ic.innerHTML = tatilUyari + etkinlikSekme(w, P);
    if (sekme === "hazirlik") hazirlikSekme(ic, w, P);
    if (sekme === "kod") kodSekme(ic, w);
    if (sekme === "gunluk") gunlukSekme(ic, w, P, tatilUyari);
    if (sekme === "sunum") sunumSekme(ic, w, P, gunler);
    if (sekme === "kagit") kagitSekme(ic, w, P);
    if (sekme === "gunler") ic.innerHTML = gunler.length ? `<div class="gun-grid">${gunler.map(gunKart).join("")}</div>` : '<p class="not">Bu hafta belirli gün ya da uluslararası etkinlik yok.</p>';
    kopyaBagla(ic); gunKartBagla(ic);
  }

  function etkinlikSekme(w, P) {
    const kaz = w.kazanimlar.map((k) => { const m = k.match(/^(DEP\.\d+\.\d+)\s*(.*)$/) || [null, "", k];
      return `<div class="kazanim">${m[1] ? `<code>${m[1]}</code>` : ""}<span>${esc(m[2])}</span><button class="kopya" data-kopya="${esc(k)}">Kopyala</button></div>`; }).join("");
    let sol = "";
    P.forEach((p) => {
      sol += `<div class="parca-baslik"><h2 style="margin:0">${esc(ARAYUZ.baslikYap(p.ad))}</h2>${p.saat ? `<span class="rozet">${p.saat} ders saati</span>` : ""}</div>`;
      if (p.soru) sol += `<div class="kart soru-kart"><h3>${resim("soru", 28)}Büyük soru</h3><p class="buyuk-soru">${esc(p.soru)}</p></div>`;
      sol += `<div class="kart">`;
      if (p.giris) sol += `<h3>${resim("roket", 28)}Etkinliğe giriş</h3><p>${esc(p.giris)}</p>`;
      if (p.dersler.length) sol += `<h3 class="ara-baslik">${resim("form", 28)}Etkinlik adımları</h3><ol class="akis">${p.dersler.map((d) => `<li><b>${esc(d.baslik)}</b>${esc(d.metin)}</li>`).join("")}</ol>`;
      if (p.olcme) sol += `<p><b>Ölçme ve değerlendirme:</b> ${esc(p.olcme)}</p>`;
      if (p.zengin) sol += `<p><b>Zenginleştirme:</b> ${esc(p.zengin)}</p>`;
      if (p.destek) sol += `<p><b>Destekleme:</b> ${esc(p.destek)}</p>`;
      if (p.kod && window.DEVRE && DEVRE.var(p.kod.no)) sol += devreKarti(p.kod);
      sol += `<div class="kaynak-not">Kaynak: ${esc(p.kaynak)}${p.sayfalar ? ` · PDF s. ${p.sayfalar[0]}-${p.sayfalar[1]}` : ""}${p.pdf ? ` · <a href="${p.pdf}" target="_blank">Etkinliği PDF olarak aç</a>` : ""}</div></div>`;
    });
    const sag = `<div class="kart" style="margin-bottom:16px"><h3>${resim("deney", 28)}Öğrenme çıktıları</h3>${kaz}
        <div class="dugmeler" style="margin-top:10px"><button class="dugme kucuk" data-kopya="${esc(w.kazanimlar.join("\n"))}">Hepsini kopyala</button></div></div>
      ${w.materyal ? `<div class="kart" style="margin-bottom:16px"><h3>${resim("kutu", 28)}Materyaller</h3><ul class="malzeme">${w.materyal.split(/[,;]\s*(?![^(]*\))/).map((m) => m.trim()).filter(Boolean).map((m) => `<li>${esc(m)}</li>`).join("")}</ul></div>` : ""}
      <div class="kart"><h3>${resim("kitap", 28)}Plan bilgileri</h3><table class="bilgi-tablo">
        <tr><th>Tema içeriği</th><td>${esc(w.icerik)}</td></tr>
        <tr><th>Yöntem ve teknikler</th><td>${esc(w.yontem)}</td></tr>
        <tr><th>Ölçme-değerlendirme</th><td>${esc(w.olcme)}</td></tr>
        <tr><th>Disiplinler arası</th><td>${esc(w.disiplin)}</td></tr>
        <tr><th>Belirli gün ve haftalar</th><td>${esc(w.gunler || "—")}</td></tr>
        ${canvaAyi(w.bas) ? `<tr><th>Bu ayın Canva etkinliği</th><td><a href="#canva/${window.CANVA.etkinlikler.indexOf(canvaAyi(w.bas))}">${esc(canvaAyi(w.bas).ad)}</a></td></tr>` : ""}</table>
        <div class="dugmeler" style="margin-top:14px"><a class="dugme ana" href="#hafta/${w.no}/sunum">▶ Video sunum</a><a class="dugme" href="#hafta/${w.no}/gunluk">Günlük plan</a><a class="dugme" href="#hafta/${w.no}/kagit">Çalışma kâğıtları</a></div></div>`;
    return `<div class="iki-sutun"><div>${sol}</div><div>${sag}</div></div>`;
  }

  // ---------- kodlama: bağlantı şeması kartı (her devre için şema, kablo tablosu, kontrol listesi) ----------
  function devreKarti(k) {
    const V = DEVRE.H[k.no];
    return `<div class="dv-kart"><h3>Bağlantı şeması: hangi kablo nereye?</h3>
      <p class="not">Her kablonun iki ucunda aynı numara var. Kablolar USB çıkarken, numara sırasıyla takılır. Arduino'nun üstündeki renkli etiketler kablonun girdiği pini gösterir.</p>
      <p><button class="dugme kucuk" data-bb-ogret>🧩 Breadboard nasıl çalışır? (sesli, 7 slayt, dokunmalı)</button></p>
      ${V.map((dv, i) => `<details class="dv-ac" ${i === 0 ? "open" : ""}><summary><b>${esc(dv.ad)}</b> · ${DEVRE.yerlesim(dv).K.length} kablo</summary>
        <div class="dv-sahne">${DEVRE.svg(dv)}</div>${DEVRE.tablo(dv)}
        ${DEVRE.bbVar(dv) ? `<h4 style="margin:16px 0 4px">🔌 Breadboard'a takılış: hangi bacak hangi deliğe?</h4><p class="not">Breadboard'un kenarındaki harfler (a-j) satır, sayılar sütundur. "d4" = d satırı, 4. sütun.</p><div class="dv-sahne">${DEVRE.tahta(dv)}</div><ul class="dv-liste">${DEVRE.tahtaListe(dv).map((x) => `<li>${x}</li>`).join("")}</ul>` : ""}
        <div class="dugmeler" style="margin:10px 0"><button class="dugme kucuk ana" data-dv-video="${k.no}/${i}">▶ Kabloları tek tek göster (sesli video)</button><button class="dugme kucuk" data-dv-sun="${k.no}/${i}">Tahtada adım adım</button>${DEVRE.bbVar(dv) ? `<button class="dugme kucuk ana" data-bb-kur="${k.no}/${i}">🔌 Breadboard'da adım adım kur (sesli)</button>` : ""}<button class="dugme kucuk" data-dv-bas="${k.no}/${i}">Şemayı yazdır</button>${i === 0 && [8, 9, 12, 13, 14].includes(k.no) ? `<button class="dugme kucuk ana" data-tekrar="${k.no}">📤 Öğrenciye ders tekrarı / ödev linki</button>` : ""}${DEVRE.bbVar(dv) ? `<button class="dugme kucuk" data-dv-bb="${k.no}/${i}">🖨 Breadboard kâğıdı (A4): ne nereye?</button>` : ""}</div>
        <p><b>USB'yi takmadan önce kontrol:</b></p><ul class="dv-liste">${DEVRE.kontrol(dv).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></details>`).join("")}
      ${window.KODLAR && KODLAR[k.no] ? `<p><a class="dugme kucuk ana" href="#hafta/${k.no}/kod">💾 Bu devrenin hazır Arduino kodu</a></p>` : ""}
      <p><b>Ders öncesi kablo hazırlığı (bir grup için):</b> ${esc(DEVRE.kablolar(V[0]))}.</p></div>`;
  }
  document.addEventListener("click", (e) => { // breadboard öğretici: deliğe dokununca bağlı delikler yanar
    const d = e.target.closest(".bbo-dene .dlk"); if (!d) return;
    e.stopPropagation(); e.preventDefault();
    const svg = d.closest("svg"), g = d.dataset.g;
    svg.querySelectorAll(".bant.on").forEach((x) => x.classList.remove("on"));
    svg.querySelectorAll(".dlk.sec").forEach((x) => x.classList.remove("sec"));
    svg.querySelectorAll(`.bant[data-b="${g}"]`).forEach((x) => { void x.getBoundingClientRect(); x.classList.add("on"); });
    svg.querySelectorAll(`.dlk[data-g="${g}"]`).forEach((x) => x.classList.add("sec"));
  }, true);
  document.addEventListener("click", (e) => {
    const tk = e.target.closest("[data-tekrar]");
    if (tk) { const KISA = { 8: "https://tinyurl.com/kodlama-tekrar-8", 9: "https://tinyurl.com/kodlama-tekrar-9", 12: "https://tinyurl.com/kodlama-tekrar-12", 13: "https://tinyurl.com/kodlama-tekrar-13", 14: "https://tinyurl.com/kodlama-tekrar-14" }, url = KISA[tk.dataset.tekrar] || `https://script.google.com/macros/s/AKfycbyIOXoJ9-D9NwPi0Z_hQFNKGeIRukhelU4ANTfc0Y8SaQ1NhXwwDFSTRsq-EOltNdr5/exec?h=${tk.dataset.tekrar}`; (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => { tk.textContent = "✓ Link kopyalandı: öğrencilere gönderin"; }, () => prompt("Öğrencilere bu linki gönderin:", url)); window.open(url, "_blank"); return; }
    if (e.target.closest("[data-bb-ogret]")) { sunumAc(DEVRE.bbOgret(sl), 0, "Breadboard nasıl çalışır?", false, true); return; }
    const bk = e.target.closest("[data-bb-kur]");
    if (bk) { const [no, i] = bk.dataset.bbKur.split("/").map(Number), dv = DEVRE.H[no][i]; sunumAc(DEVRE.tahtaSlaytlar(dv, sl, DEVRE.H[no].length > 1 ? dv.ad : "Bağlantı"), 0, `${no}. hafta · ${dv.ad} · Breadboard`, true, true); return; }
    const b = e.target.closest("[data-dv-video],[data-dv-sun],[data-dv-bas],[data-dv-bb]"); if (!b) return;
    const [no, i] = (b.dataset.dvVideo || b.dataset.dvSun || b.dataset.dvBas || b.dataset.dvBb).split("/").map(Number), dv = DEVRE.H[no][i];
    if (b.dataset.dvBas) { const tk = DEVRE.tahtaKagit(no).find((x, j) => DEVRE.H[no].filter(DEVRE.bbVar)[j] === dv); bas(kagitHTML(DEVRE.kagit(no)[i], null, `${no}. hafta · ${KD.ad}`) + (tk ? kagitHTML(tk, null, `${no}. hafta · ${KD.ad}`) : "")); return; }
    if (b.dataset.dvBb) { const tk = DEVRE.tahtaKagit(no).find((x, j) => DEVRE.H[no].filter(DEVRE.bbVar)[j] === dv); if (tk) bas(kagitHTML(tk, null, `${no}. hafta · ${KD.ad}`)); return; }
    sunumAc(DEVRE.slaytlar(no, sl, "baglanti", i), 0, `${no}. hafta · ${dv.ad}`, !!b.dataset.dvVideo, !!b.dataset.dvVideo);
  });

  // ---------- kodlama: Arduino'ya yüklenecek hazır kod ----------
  function kodRenkle(t) {
    const KW = /^(void|int|long|float|bool|const|unsigned|String|if|else|for|while|return|true|false|#include)$/;
    return t.split("\n").map((satir) => {
      const i = satir.indexOf("//"), kod = i >= 0 ? satir.slice(0, i) : satir, yorum = i >= 0 ? satir.slice(i) : "";
      const k = kod.split(/("[^"]*"|#include|\b\w+\b)/).map((x) => x.startsWith('"') ? `<span class="st">${esc(x)}</span>` : KW.test(x) ? `<b class="kw">${esc(x)}</b>` : esc(x)).join("");
      return k + (yorum ? `<span class="yo">${esc(yorum)}</span>` : "");
    }).join("\n");
  }
  function kodIndir(ad, kod) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([kod + "\n"], { type: "text/plain" })); a.download = ad + ".ino";
    document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  const dosyaAdi = (t) => t.toLocaleLowerCase("tr").replace(/[çğıöşü]/g, (c) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" }[c])).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  function kodSekme(ic, w) {
    const L = KODLAR[w.no] || [], V = (window.DEVRE && DEVRE.H[w.no]) || [];
    const WS = window.ARDUINO && ARDUINO.destek();
    ic.innerHTML = `<div class="kart yk-panel"><h2 style="margin:0 0 6px">⚡ Arduino'ya uygulamadan yükle</h2>
      ${WS ? `<p>Öğrencinin Arduino'sunu USB ile bu bilgisayara tak, aşağıdaki kodun <b>Arduino'ya yükle</b> düğmesine bas, açılan listeden Arduino'yu (COM / USB-SERIAL / CH340) seç. Program kurmaya gerek yok.</p>
        <div class="dugmeler"><label class="yk-kart">Kart: <select id="ykBaud"><option value="115200">Arduino Uno (orijinal ya da klon)</option><option value="57600">Nano (eski önyükleyici / Old Bootloader)</option><option value="115200">Nano (yeni önyükleyici)</option></select></label>
        <button class="dugme kucuk" id="ykMon">📟 Seri Monitör (9600)</button></div>
        <div class="yk-durum" id="ykDurum" hidden><div class="yk-cubuk"><i id="ykYuzde"></i></div><span id="ykMetin"></span></div>
        <pre class="yk-monitor" id="ykMonitor" hidden></pre>`
      : `<div class="uyari">Bu tarayıcı Arduino'ya doğrudan yükleme yapamıyor. Sayfayı bilgisayarda <b>Google Chrome</b> ya da <b>Microsoft Edge</b> ile açın (telefon ve tablette çalışmaz). Ya da aşağıdaki Arduino IDE yolunu kullanın.</div>`}
      <details class="not"><summary>Sorun çıkarsa ne yapmalı? (Bu bir hata mesajı değil, yardım notu)</summary>Bilgisayar Arduino'yu görmüyorsa: klon kartlarda <b>CH340 sürücüsü</b> kurulmalı; kablo yalnız şarj kablosu olabilir, başka kablo deneyin. Yükleme sırasında Arduino IDE ve Seri Monitör kapalı olmalı.</details></div>
      <details class="kart kod-yol"><summary><b>Ya da Arduino IDE ile yükleme</b></summary> <ol><li>Arduino IDE'yi aç → Dosya → Yeni.</li><li>Aşağıdaki kodu <b>Kopyala</b> düğmesiyle al, IDE'deki her şeyi silip yapıştır (ya da <b>.ino indir</b> ile dosyayı aç).</li><li>Gerekiyorsa kütüphaneyi kur: Araçlar → Kütüphaneleri Yönet → adını ara → Yükle.</li><li>Araçlar → Kart: <b>Arduino Uno</b>; Araçlar → Port: Arduino'nun takılı olduğu COM portu.</li><li><b>Yükle (→)</b> düğmesine bas. Sonra Seri Monitörü aç, hızı <b>9600</b> yap.</li></ol>
      <p class="not">Kodlardaki pinler bu haftanın bağlantı şemasıyla birebir aynı. Öğrencilerin yapay zekâyla yazdığı kod çalışmazsa bu kodla karşılaştırın. Tinkercad'de: Kod → Metin → hepsini silip yapıştır.</p></details>
      ${L.map((c, i) => { const dv = V[c.v] || { ad: w.etkinlik }, ad = `hafta${w.no}_${dosyaAdi(dv.ad)}`;
        return `<div class="kart kod-kart"><div class="parca-baslik"><h2 style="margin:0">${esc(dv.ad)}</h2>${dv.tinker ? '<span class="rozet">Tinkercad</span>' : '<span class="rozet">Gerçek Arduino</span>'}</div>
        ${c.lib ? `<p><b>Kurulacak kütüphane:</b> ${c.lib.map(esc).join(", ")}</p>` : ""}${c.ayar ? `<p><b>Değiştirebileceğin sayılar:</b> ${esc(c.ayar)}</p>` : ""}
        <div class="dugmeler">${WS ? `<button class="dugme kucuk ana yk-dugme" data-yukle="${i}">⚡ Arduino'ya yükle</button>` : ""}<button class="dugme kucuk${WS ? "" : " ana"}" data-kod-kopya="${i}">📋 Kopyala</button><button class="dugme kucuk" data-kod-indir="${i}" data-ad="${ad}">⬇ ${ad}.ino indir</button><button class="dugme kucuk" data-kod-tahta="${i}">Tahtada büyük göster</button></div>
        <pre class="kod-blok"><code>${kodRenkle(c.kod)}</code></pre></div>`; }).join("")}`;
    ic.querySelectorAll("[data-kod-kopya]").forEach((b) => b.onclick = async () => {
      const t = L[+b.dataset.kodKopya].kod;
      try { await navigator.clipboard.writeText(t); } catch (e) { const x = document.createElement("textarea"); x.value = t; document.body.append(x); x.select(); document.execCommand("copy"); x.remove(); }
      b.textContent = "✓ Kopyalandı"; setTimeout(() => { b.textContent = "📋 Kopyala"; }, 1800); });
    let monDur = null, mesgul = false;
    const ykDurum = (t, y, hata) => { $("#ykDurum").hidden = false; $("#ykMetin").textContent = t; $("#ykYuzde").style.width = (y || 0) + "%"; $("#ykDurum").classList.toggle("hata", !!hata); $("#ykDurum").classList.toggle("tamam", y === 100 && !hata); };
    const monKapat = async () => { if (monDur) { const d = monDur; monDur = null; await d(); $("#ykMon").textContent = "📟 Seri Monitör (9600)"; } };
    ic.querySelectorAll("[data-yukle]").forEach((b) => b.onclick = async () => {
      if (mesgul) return; mesgul = true; ic.querySelectorAll("[data-yukle]").forEach((x) => { x.disabled = true; });
      try {
        await monKapat();
        $("#ykDurum").querySelectorAll(".yk-kayit").forEach((x) => x.remove());
        ykDurum("Kod hazırlanıyor…", 0);
        const g = (window.HEXLER || {})[`${w.no}_${b.dataset.yukle}`];
        let hex = "", veri = null;
        if (g) veri = Uint8Array.from(atob(g), (c) => c.charCodeAt(0));
        else { const r = await fetch(`hex/h${w.no}_${b.dataset.yukle}.hex`, { cache: "no-cache" }).catch(() => null); if (!r || !r.ok) throw new Error("Derlenmiş kod bulunamadı. Sayfayı internete bağlıyken bir kez yenileyin."); hex = await r.text(); }
        ykDurum("Arduino'yu listeden seçin…", 0);
        const port = await ARDUINO.portSec(), hiz = +$("#ykBaud").value;
        try { await ARDUINO.yukle(hex, { veri, port, baud: hiz, durum: (t, y) => ykDurum(t, y) }); }
        catch (e) { if (!/bağlanılamadı/.test(e.message)) throw e; // kart türü yanlış seçilmiş olabilir: öbür hızı dene
          const oteki = hiz === 115200 ? 57600 : 115200;
          await ARDUINO.yukle(hex, { veri, port, baud: oteki, kayitDevam: true, durum: (t, y) => ykDurum(`${t} (${oteki === 57600 ? "eski Nano" : "Uno"} ayarıyla)`, y) }); }
        ykDurum(`✓ Yükleme tamamlandı: ${(V[L[+b.dataset.yukle].v] || {}).ad || "program"} Arduino'da çalışıyor.`, 100);
      } catch (e) {
        const m = /No port selected|NotFoundError/.test(e.name + e.message) ? "Arduino seçilmedi. Tekrar basıp listeden seçin." : /Failed to open|InvalidStateError|NetworkError/.test(e.name + e.message) ? "Port açılamadı: Arduino IDE ya da başka bir sekme Arduino'yu kullanıyor olabilir. Kapatıp kabloyu çıkarıp takın." : e.message;
        ykDurum("✗ " + m, 0, true);
        const k = ARDUINO.kayit && ARDUINO.kayit();
        if (k) { const d = document.createElement("details"); d.className = "yk-kayit"; d.innerHTML = `<summary>Teknik kayıt (öğretmen için: bunun fotoğrafını Claude'a gönder)</summary><button class="dugme kucuk">📋 Kaydı kopyala</button><pre></pre>`;
          d.querySelector("pre").textContent = k; d.querySelector("button").onclick = () => navigator.clipboard.writeText(k).then(() => { d.querySelector("button").textContent = "✓ Kopyalandı"; });
          $("#ykDurum").append(d); }
      } finally { mesgul = false; ic.querySelectorAll("[data-yukle]").forEach((x) => { x.disabled = false; }); }
    });
    if ($("#ykMon")) $("#ykMon").onclick = async () => {
      if (monDur) return monKapat();
      const M = $("#ykMonitor"); M.hidden = false; M.textContent = "";
      try { monDur = await ARDUINO.monitor(null, (s) => { M.textContent += s + "\n"; if (M.textContent.length > 20000) M.textContent = M.textContent.slice(-15000); M.scrollTop = M.scrollHeight; }); $("#ykMon").textContent = "⏹ Seri Monitörü kapat"; }
      catch (e) { M.textContent = "Seri Monitör açılamadı: " + (/NotFound/.test(e.name) ? "Arduino seçilmedi." : e.message); }
    };
    window.addEventListener("hashchange", monKapat, { once: true });
    ic.querySelectorAll("[data-kod-indir]").forEach((b) => b.onclick = () => kodIndir(b.dataset.ad, L[+b.dataset.kodIndir].kod));
    ic.querySelectorAll("[data-kod-tahta]").forEach((b) => b.onclick = () => { const c = L[+b.dataset.kodTahta];
      sunumAc([sl("kod", `<div class="etiket">${w.no}. hafta · Arduino kodu</div><pre class="kod-blok tahta"><code>${kodRenkle(c.kod)}</code></pre>`, "")], 0, `${w.no}. hafta · Arduino kodu`); });
  }

  // ---------- ders öncesi hazırlık: ihtiyaç listesi, öğretmen evrakı, videolar ----------
  const hzVeri = (w) => HZ[plan + "-" + w.no] || { liste: [], icerik: [], video: [] };
  function hzListe(w, P) {
    const v = hzVeri(w), L = [...(v.liste || [])];
    const ekler = P.flatMap((p) => p.ekler.map((e) => `${e.ad || "Ek"}: ${e.baslik}`));
    if (ekler.length) L.push(`Çalışma kâğıtları, öğrenci sayısı kadar fotokopi (Çalışma Kâğıtları sekmesinden yazdır): ${ekler.join(" • ")}`);
    if (P.some((p) => p.pdf)) L.push("Etkinliğin PDF'ini derse girmeden aç; varsa ek sayfalarını yazdır (Kazanım ve Etkinlik sekmesindeki bağlantı).");
    P.filter((p) => p.kod && window.DEVRE && DEVRE.var(p.kod.no)).forEach((p) => { const dv = DEVRE.H[p.kod.no][0];
      L.push(`Her grup için kablo: ${DEVRE.kablolar(dv)}. Parçalar: ${DEVRE.parcaListesi(dv).join(", ")}, breadboard, Arduino Uno ve USB kablosu.`);
      L.push("Devreyi derse girmeden bir kez kendin kur ve çalıştır. Bağlantı Şeması kâğıdını grup sayısı kadar renkli yazdır (Çalışma Kâğıtları sekmesi)."); });
    const var_ = L.join(" ").toLocaleLowerCase("tr");
    [...new Set((w.materyal || "").split(/\s*[,/]\s*/).map((m) => m.trim()).filter(Boolean))]
      .filter((m) => !var_.includes(m.toLocaleLowerCase("tr").slice(0, 8)))
      .forEach((m) => L.push(m.charAt(0).toLocaleUpperCase("tr") + m.slice(1)));
    return L;
  }
  const hzAnahtar = (w) => `masa.hz.${plan}-${w.no}`;
  function hzIsaretli(w) { try { return JSON.parse(localStorage.getItem(hzAnahtar(w)) || "[]"); } catch (e) { return []; } }
  function hzGrafik(c) {
    const W = 520, H = 230, sol = 40, alt = 34, ust = 14, m = Math.max(...c.deger), us = Math.pow(10, Math.floor(Math.log10(m))), adim = us * (m / us > 5 ? 2 : 1);
    const tavan = Math.ceil(m / adim) * adim, bw = (W - sol - 10) / c.deger.length, y = (v) => ust + (H - alt - ust) * (1 - v / tavan);
    let s = `<svg class="hz-grafik" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.baslik)}">`;
    for (let v = 0; v <= tavan; v += adim) s += `<line x1="${sol}" x2="${W - 6}" y1="${y(v)}" y2="${y(v)}" stroke="#ccc" stroke-width="1"/><text x="${sol - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#555">${v}</text>`;
    c.deger.forEach((v, i) => { const x = sol + i * bw + bw * 0.18, gw = bw * 0.64;
      s += `<rect x="${x}" y="${y(v)}" width="${gw}" height="${y(0) - y(v)}" rx="3" fill="#2f6f9f"/><text x="${x + gw / 2}" y="${y(v) - 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#222">${v}</text><text x="${x + gw / 2}" y="${H - alt + 16}" text-anchor="middle" font-size="12" fill="#222">${esc(c.etiket[i])}</text>`; });
    return s + `<text x="8" y="${ust - 2}" font-size="10" fill="#555">${esc(c.birim || "")}</text></svg>`;
  }
  function hzBalik(c) {
    const K = c.kollar, ust = K.filter((_, i) => i % 2 === 0), alt_ = K.filter((_, i) => i % 2 === 1), n = Math.max(ust.length, alt_.length), ara = 500 / n;
    let s = `<svg class="hz-grafik" viewBox="0 0 700 300" role="img" aria-label="Balık kılçığı şablonu"><line x1="20" y1="150" x2="560" y2="150" stroke="#222" stroke-width="3"/><polygon points="560,150 600,112 690,150 600,188" fill="#fff" stroke="#222" stroke-width="3"/><text x="622" y="155" font-size="12" font-weight="700" text-anchor="middle">${esc(c.bas)}</text>`;
    [[ust, 1], [alt_, -1]].forEach(([L, yon]) => L.forEach((k, i) => { const x = 90 + i * ara + ara * 0.5;
      s += `<line x1="${x - 60}" y1="${150 - yon * 110}" x2="${x}" y2="150" stroke="#222" stroke-width="2"/><text x="${x - 60}" y="${yon > 0 ? 30 : 282}" font-size="13" font-weight="700" text-anchor="middle">${esc(k)}</text>`; }));
    return s + "</svg>";
  }
  function hzIcerikHTML(c) {
    let g = "";
    if (c.tur === "metin") g = c.p.map((x) => `<p>${esc(x)}</p>`).join("");
    if (c.tur === "tablo") g = `<table class="hz-tablo"><tr>${c.cols.map((x) => `<th>${esc(x)}</th>`).join("")}</tr>${c.rows.map((r) => `<tr>${c.cols.map((_, i) => `<td>${esc(r[i] || "")}</td>`).join("")}</tr>`).join("")}</table>`;
    if (c.tur === "grafik") g = hzGrafik(c);
    if (c.tur === "balik") g = hzBalik(c);
    if (c.tur === "kartlar") g = `<div class="hz-kartlar">${c.items.map((x) => `<div>${esc(x).replace(/\n/g, "<br>")}</div>`).join("")}</div>`;
    return `<div class="hz-icerik"><h3>${esc(c.baslik)}</h3>${g}${c.not ? `<p class="not">${esc(c.not)}</p>` : ""}</div>`;
  }
  const ytResim = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  function videoKart(v) {
    return `<div class="video-kart"><button class="video-oynat" data-yt="${esc(v.id)}" title="Oynat" style="background-image:url('${ytResim(v.id)}')"><span>▶</span></button>
      <div class="video-bilgi"><b>${esc(v.ad)}</b><small>${esc(v.kanal)}${v.neden ? " · " + esc(v.neden) : ""}</small></div></div>`;
  }
  // Okul (MEB) ağında youtube.com kapalı; gömülü oynatıcı youtube-nocookie.com üzerinden çalışıyor.
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-yt]"); if (!b) return; e.preventDefault(); e.stopPropagation();
    const f = document.createElement("iframe"); f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?rel=0&autoplay=1`; f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.allowFullscreen = true; f.className = "video-cerceve";
    b.replaceWith(f); if (sun.oto) { sun.oto = false; clearTimeout(sun.t); oynatDugmeleri(); } }, true);
  function hazirlikSekme(ic, w, P) {
    const v = hzVeri(w), L = hzListe(w, P), isa = new Set(hzIsaretli(w));
    const hazir = L.filter((x) => isa.has(x)).length;
    ic.innerHTML = `<div class="iki-sutun"><div>
        <div class="kart" style="margin-bottom:16px"><div class="parca-baslik"><h2 style="margin:0">Ders öncesi ihtiyaç listesi</h2><span class="rozet" id="hzSay">${hazir}/${L.length} hazır</span></div>
          <p class="not">Planda geçen ve derse girmeden hazır olması gereken her şey. Hazırladıklarını işaretle; işaretler bu cihazda saklanır.</p>
          <ul class="hz-liste">${L.map((x, i) => `<li><label><input type="checkbox" data-hz="${i}" ${isa.has(x) ? "checked" : ""}><span>${esc(x)}</span></label></li>`).join("")}</ul>
          <div class="dugmeler"><button class="dugme ana" id="hzBas">Listeyi ve öğretmen evrakını yazdır</button></div></div>
        ${(v.icerik || []).length ? `<div class="kart"><h2>Öğretmen evrakı (hazır içerik)</h2><p class="not">Planda “öykü okunur”, “tablo gösterilir”, “kartlar dağıtılır” denen malzemeler. Tahtaya yansıt ya da yazdır.</p>${v.icerik.map(hzIcerikHTML).join("")}</div>` : ""}
      </div><div>
        <div class="kart"><h2>Videolar</h2>${(v.video || []).length ? `<p class="not">Okul ağında YouTube sitesi kapalı olduğu için videolar burada, sitenin içinde oynar. Derse girmeden bir kez izle. Öğrenci sunumunda da “Birlikte izleyelim” slaytı olarak çıkar.</p><div class="video-grid">${v.video.map(videoKart).join("")}</div>` : `<p class="not">Bu hafta için seçilmiş video yok; etkinlik videosuz işlenir.</p>`}</div>
      </div></div>`;
    ic.querySelectorAll("[data-hz]").forEach((c) => c.onchange = () => {
      const s = new Set(hzIsaretli(w)), x = L[+c.dataset.hz]; if (c.checked) s.add(x); else s.delete(x);
      try { localStorage.setItem(hzAnahtar(w), JSON.stringify([...s])); } catch (e) {}
      $("#hzSay").textContent = `${L.filter((y) => s.has(y)).length}/${L.length} hazır`; });
    $("#hzBas").onclick = () => bas(hzBaski(w, P));
  }
  function hzBaski(w, P) {
    const v = hzVeri(w), L = hzListe(w, P);
    return `<div class="sayfa hz-sayfa"><div class="s-ust"><span>${esc(ayar.okul || "BİLİM VE SANAT MERKEZİ")}</span><span>${esc(PD.planlar[plan].ad)} · ${w.no}. hafta · ${kisaTarih(w.bas, w.bit)}</span></div>
      <h1>Ders öncesi hazırlık: ${esc(w.etkinlik.replace(/\s*\(2 saat\)/g, ""))}</h1>
      <ul class="hz-liste">${L.map((x) => `<li>☐ ${esc(x)}</li>`).join("")}</ul>
      ${(v.video || []).length ? `<h2 style="font-size:12pt">Videolar (Öğretmen Masası › ${w.no}. hafta › Ders Öncesi Hazırlık)</h2><ul>${v.video.map((x) => `<li>${esc(x.ad)} · ${esc(x.kanal)}</li>`).join("")}</ul>` : ""}
      ${(v.icerik || []).map(hzIcerikHTML).join("")}</div>`;
  }
  function hzOzet(w, P) {
    const L = hzListe(w, P), isa = new Set(hzIsaretli(w)), eksik = L.filter((x) => !isa.has(x)), v = hzVeri(w);
    return `<div class="${eksik.length ? "uyari" : "kart"} hz-ozet"><b>Ders öncesi hazırlık:</b> ${L.length - eksik.length}/${L.length} hazır${(v.video || []).length ? ` · ${v.video.length} video` : ""}${(v.icerik || []).length ? ` · ${v.icerik.length} hazır öğretmen evrakı` : ""}.
      ${eksik.length ? `Eksik: ${eksik.slice(0, 3).map((x) => esc(x.split(/[.:]/)[0])).join("; ")}${eksik.length > 3 ? "…" : ""}.` : ""} <a href="#hafta/${w.no}/hazirlik">Hazırlık listesini aç ›</a></div>`;
  }

  // ---------- günlük plan ----------
  function gunlukSekme(ic, w, P, tatilUyari) {
    const prog = TK.program[plan] || {};
    const dersGunleri = haftaGunleri(w).filter((g) => !g.kapali && prog[g.d.getDay()]);
    if (!dersGunleri.length || !P.some((p) => p.dersler.length)) { ic.innerHTML = tatilUyari + `<div class="uyari">Bu hafta ${esc(PD.planlar[plan].ad)} için işlenecek ders yok (ders günleri tatile denk geliyor ya da hafta tamamlandı).</div>`; return; }
    ic.innerHTML = tatilUyari + `<div class="ust-baslik"><p>MEB günlük plan düzenine göre hazırlanır. Haftanın ders akışı ders programınızdaki günlere (${Object.keys(prog).map((d) => GUN_TAM[d] + " " + prog[d] + " saat").join(", ")}) sırayla bölünür. Ders gününü seçin, bilgileri <a href="#" id="ayarAc">Ayarlar</a>'dan girin.</p>
      <div class="dugmeler"><select id="gpGun" style="width:auto">${dersGunleri.map((g) => `<option value="${isoYaz(g.d)}">${g.ad} ${tarihYaz(g.d)}${g.yarim ? " (yarım gün)" : ""}</option>`).join("")}</select>
      <button class="dugme ana" id="gpBas">Yazdır / PDF</button><button class="dugme" id="gpHepsi">Haftanın tüm günleri</button></div></div>${hzOzet(w, P)}<div class="ekran-onizleme" id="gpOn"></div>`;
    const gunP = () => gunePay(P, dersGunleri.length, dersGunleri.findIndex((g) => isoYaz(g.d) === $("#gpGun").value));
    const ciz = () => { $("#gpOn").innerHTML = gunlukPlanHTML(w, gunP(), iso($("#gpGun").value)); };
    $("#gpGun").onchange = ciz; ciz();
    $("#gpBas").onclick = () => bas(gunlukPlanHTML(w, gunP(), iso($("#gpGun").value)));
    $("#gpHepsi").onclick = () => bas(dersGunleri.map((g, i) => gunlukPlanHTML(w, gunePay(P, dersGunleri.length, i), g.d)).join(""));
    $("#ayarAc").onclick = (e) => { e.preventDefault(); ayarAc(); };
  }

  // Haftanın ders akışını ders günlerine sırayla böler (ör. Salı 1-2. adım, Perşembe 3-5. adım)
  function gunePay(P, gunSay, i) {
    if (gunSay <= 1) return P;
    const hepsi = P.flatMap((p, pi) => p.dersler.map((d, di) => ({ pi, di, d })));
    const pay = Math.ceil(hepsi.length / gunSay), dilim = hepsi.slice(i * pay, (i + 1) * pay);
    return P.map((p, pi) => {
      const benim = dilim.filter((x) => x.pi === pi);
      return { ...p, dersler: benim.map((x) => x.d), giris: benim.length && benim[0].di === 0 ? p.giris : "", soru: benim.length && benim[0].di === 0 ? p.soru : "" };
    }).filter((p) => p.dersler.length);
  }

  function gunlukPlanHTML(w, P, gun) {
    const gl = haftaninGunleri(w).map((g) => g.ad).join(", ") || w.gunler || "—";
    const sure = `${(TK.program[plan] || {})[gun.getDay()] || w.saat} × 40' (${GUN_TAM[gun.getDay()]})`;
    const surec = P.map((p) => `<tr><th>${esc(p.ad)}</th><td>${p.giris ? `<b>Giriş:</b> ${esc(p.giris)}<br>` : ""}${p.soru ? `<b>Büyük soru:</b> “${esc(p.soru)}”<br>` : ""}${p.dersler.map((d) => `<b>${esc(d.baslik)}:</b> ${esc(d.metin)}`).join("<br>")}</td></tr>`).join("");
    const fark = P.filter((p) => p.zengin || p.destek).map((p) => `${p.zengin ? `<b>Zenginleştirme:</b> ${esc(p.zengin)} ` : ""}${p.destek ? `<b>Destekleme:</b> ${esc(p.destek)}` : ""}`).join("<br>") || "Öğrenci ihtiyacına göre görev basamakları sadeleştirilir ya da derinleştirilir.";
    const ekler = P.flatMap((p) => p.ekler.map((e) => `${e.ad || "Ek"}: ${e.baslik}`)).join(" • ") || "—";
    return `<div class="sayfa gp">
      <div class="s-ust"><span>${esc(ayar.okul || "BİLİM VE SANAT MERKEZİ")}</span><span>2026-2027 Eğitim Öğretim Yılı</span></div>
      <h1 style="text-align:center">${esc(PD.planlar[plan].ad.toLocaleUpperCase("tr"))} GÜNLÜK DERS PLANI</h1>
      <table>
        <tr><th>Tarih</th><td>${tarihYaz(gun)} (${w.no}. hafta: ${kisaTarih(w.bas, w.bit)})</td><th>Grup</th><td>${esc(grupAdi())}</td></tr>
        <tr><th>Tema</th><td colspan="3">${w.temaNo}. Tema: ${esc(w.tema)} — ${esc(w.icerik)}</td></tr>
        <tr><th>Etkinlik</th><td colspan="3">${esc(w.etkinlik)}</td></tr>
        <tr><th>Süre</th><td colspan="3">${sure}</td></tr>
        <tr><th>Öğrenme çıktıları</th><td colspan="3">${w.kazanimlar.map(esc).join("<br>")}</td></tr>
        <tr><th>Yöntem ve teknikler</th><td colspan="3">${esc(w.yontem)}</td></tr>
        <tr><th>Araç-gereç</th><td colspan="3">${esc(w.materyal)}</td></tr>
        <tr><th>Disiplinler arası</th><td colspan="3">${esc(w.disiplin)}</td></tr>
        <tr><th>Belirli gün/hafta</th><td colspan="3">${esc(gl)}</td></tr>
      </table>
      <h1 style="font-size:12pt">Öğrenme-Öğretme Süreci</h1>
      <table class="gp-surec">${surec}</table>
      <table><tr><th>Ölçme ve değerlendirme</th><td>${esc(w.olcme)}</td></tr>
        <tr><th>Farklılaştırma</th><td>${fark}</td></tr>
        <tr><th>Çalışma kâğıtları</th><td>${esc(ekler)}</td></tr>
        ${(hzVeri(w).liste || []).length ? `<tr><th>Ders öncesi hazırlık</th><td>${hzVeri(w).liste.map((x) => "☐ " + esc(x)).join("<br>")}</td></tr>` : ""}
        ${(hzVeri(w).video || []).length ? `<tr><th>Video</th><td>${hzVeri(w).video.map((x) => `${esc(x.ad)} (${esc(x.kanal)})`).join("<br>")}</td></tr>` : ""}</table>
      <div class="gp-imza"><div><br><br><i></i>${ayar.ogretmen ? esc(ayar.ogretmen) + "<br>" : ""}Öğretmen</div><div>UYGUNDUR<br>${tarihYaz(gun)}<i></i>${ayar.mudur ? esc(ayar.mudur) + "<br>" : ""}Okul Müdürü</div></div>
    </div>`;
  }

  // ---------- öğrenci sunumu (video modu) ----------
  // Slayt: { tur, html, anlat }. Video modunda öğeler animasyonla gelir, isteğe göre Türkçe sesli anlatılır ve slaytlar kendiliğinden ilerler.
  const sl = (tur, html, anlat) => ({ tur, html, anlat: anlat || "" });
  const duzMetin = (h) => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent.replace(/\s+/g, " ").trim(); };

  function adimlarOlustur(p) { // öğrenciye dönük “nasıl yapacağız?” adımları
    if (p.sorular) { // MEB etkinliği: öğretmen anlatımı yerine tartış → ekler → paylaş akışı
      const A = [];
      if (p.soru) A.push({ baslik: "Tartışalım", metin: p.soru, sure: "10 dk" });
      p.ekler.forEach((e) => A.push({ baslik: `${e.ad}: ${e.baslik || "Çalışma kâğıdı"}`, metin: "Kâğıdı al ve yönergeyi sesli oku. Grubunla birlikte tamamla. Takılırsan önce grubuna, sonra öğretmenine sor.", sure: "20 dk" }));
      A.push({ baslik: "Paylaş ve değerlendir", metin: "Ürününü sınıfa kısaca sun; arkadaşlarından iki güçlü yön ve bir öneri al.", sure: "10 dk" });
      return A;
    }
    return p.dersler.map((d) => ({ baslik: d.baslik.replace(/^\d+\. ders · /, "").replace(/\s*\((\d+ dk)\)$/, ""), metin: p.ozgun ? (d.kisa || d.metin) : ogrenciCumleleri(d.metin, 2), sure: (d.baslik.match(/\((\d+ dk)\)$/) || [])[1] || "" }));
  }

  function yolHaritasi(baslik, A) {
    return sl("yol", `<div class="etiket">${esc(baslik)} · Nasıl yapacağız?</div><h2>Yol haritamız</h2><ol class="yol">${A.map((a, i) => `<li><b>${i + 1}</b><span>${esc(a.baslik)}</span></li>`).join("")}</ol>`,
      `${baslik} etkinliğini ${A.length} adımda yapacağız. ` + A.map((a, i) => `${i + 1}: ${a.baslik}.`).join(" "));
  }
  function adimSlayti(baslik, A, i) {
    const a = A[i];
    return sl("adim", `<div class="adim-ust"><span class="adim-no">${i + 1}<small>/${A.length}</small></span><div><div class="etiket">${esc(baslik)} · Adım ${i + 1}</div><h2>${esc(a.baslik)}</h2></div></div>
      <div class="gorev-kutu"><p>${esc(a.metin)}</p></div>${a.sure ? `<div class="adim-alt">⏱ ${esc(a.sure)}</div>` : ""}
      <div class="adim-cubuk">${A.map((_, j) => `<i class="${j < i ? "bitti" : j === i ? "simdi" : ""}"></i>`).join("")}</div>`, `Adım ${i + 1}. ${a.baslik}. ${a.metin}`);
  }

  function slaytlar(w, P, gunler) {
    const S = [], ad = w.etkinlik.replace(/\s*\(2 saat\)/g, "");
    S.push(sl("kapak", `<div class="etiket">${w.no}. Hafta · ${kisaTarih(w.bas, w.bit)}</div><h1>${esc(ad)}</h1><div class="kapak-alt"><span>${w.temaNo}. Tema · ${esc(w.tema)}</span><span>${esc(PD.planlar[plan].ad)}</span></div>`,
      `${w.no}. hafta. Bugünkü etkinliğimiz: ${ad.toLocaleLowerCase("tr")}.`));
    gunler.filter((g) => g.tur === "milli" && g.anahtar).slice(0, 2).forEach((g) => S.push(sl("bilgi", `<div class="etiket">Bu hafta</div><h2>${esc(g.ad)}</h2><p>${esc(g.amac)}</p>`, `Bu hafta ${g.ad}. ${g.amac}`)));
    P.forEach((p) => {
      if (p.soru) S.push(sl("soru", `<div class="etiket">Büyük soru · Önce düşün, sonra konuş</div><div class="soru-buyuk">${esc(p.soru)}</div><div class="dusun" data-sayac="60">1 dakika sessizce düşün</div>`, `Büyük sorumuz: ${p.soru} Bir dakika sessizce düşün.`));
      (p.sorular || []).slice(1, 3).forEach((q) => S.push(sl("soru", `<div class="etiket">Tartışalım</div><div class="soru-buyuk">${esc(q)}</div>`, q)));
    });
    const hedef = w.kazanimlar.map((k) => k.replace(/^DEP\.\d+\.\d+\s*/, ""));
    (hzVeri(w).video || []).forEach((v) => S.push(sl("video", `<div class="etiket">Birlikte izleyelim</div><h2>${esc(v.ad)}</h2>${videoKart(v)}`, `Şimdi birlikte bir video izleyeceğiz: ${v.ad}.`)));
    if (hedef.length) S.push(sl("liste", `<div class="etiket">Bu hafta neler öğreneceğiz?</div><ul>${hedef.map((k) => `<li>${esc(k)}</li>`).join("")}</ul>`, "Bu hafta şunları öğreneceğiz. " + hedef.join(" ")));
    P.forEach((p) => {
      const A = adimlarOlustur(p);
      if (A.length) { S.push(yolHaritasi(p.ad, A));
        A.forEach((a, i) => { S.push(adimSlayti(p.ad, A, i));
          if (p.kod && window.DEVRE && DEVRE.var(p.kod.no)) { if (i === 0) S.push(...DEVRE.slaytlar(p.kod.no, sl, "nasil")); if (/^Tinkercad/.test(a.baslik)) S.push(...DEVRE.slaytlar(p.kod.no, sl, "baglanti")); } }); }
      if (!p.sorular) p.ekler.forEach((e) => S.push(sl("kagit", `<div class="etiket">Çalışma kâğıdı</div><h2>${esc((e.ad || "Ek") + " · " + e.baslik)}</h2><div class="gorev-kutu"><p>${esc(e.yonerge || "Kâğıdı al, yönergeyi oku ve grubunla başla.")}</p></div>`,
        `Çalışma kâğıdı: ${e.baslik}. ${e.yonerge || "Kâğıdı al, yönergeyi oku ve grubunla başla."}`)));
      if (p.urun) S.push(sl("urun", `<div class="etiket">Ürünümüz</div><h1>${esc(p.urun)}</h1>`, `Bu hafta ortaya çıkaracağımız ürün: ${p.urun}.`));
    });
    const cv = canvaAyi(w.bas);
    if (cv) S.push(sl("bilgi", `<div class="etiket">Bu ayın Canva etkinliği</div><h2>${esc(cv.ad)}</h2><p>${esc(cv.amac)}</p>`, `Bu ayın Canva etkinliği: ${cv.ad}. ${cv.amac}`));
    gunler.filter((g) => g.tur !== "milli").slice(0, 2).forEach((g) => S.push(sl("bilgi", `<div class="etiket">${g.tur === "ab" ? "Avrupa'da bu hafta" : "Dünyada bu hafta"}</div><h2>${esc(g.ad)}</h2><p>${esc(g.amac)}</p>`, `${g.ad}. ${g.amac}`)));
    S.push(sl("bilet", `<div class="etiket">Çıkış bileti</div><div class="bilet"><div><b>3</b><p>Bugün öğrendiğim üç şey</p></div><div><b>2</b><p>İlginç bulduğum iki şey</p></div><div><b>1</b><p>Hâlâ merak ettiğim bir soru</p></div></div>`,
      "Çıkış bileti. Bugün öğrendiğin üç şeyi, ilginç bulduğun iki şeyi ve hâlâ merak ettiğin bir soruyu yaz."));
    return S;
  }
  // öğretmene hitap eden cümleleri (“Öğretmen … ister.”) öğrenci ekranından çıkarır
  function ogrenciCumleleri(t, n) { const c = (t.match(/[^.!?]+[.!?]+/g) || [t]).map((x) => x.trim()).filter((x) => !/^Öğretmen/.test(x)); return (c.length ? c : [t]).slice(0, n).join(" "); }
  function ilkCumleler(t, n) { const c = t.match(/[^.!?]+[.!?]+/g) || [t]; return c.slice(0, n).join(" ").trim(); }

  function sunumOnizleme(S) {
    return `<div class="haftalar">${S.map((s, i) => `<button class="hafta-kart onizleme tur-${s.tur}" data-i="${i}"><div class="hk-ust"><span class="hk-no">${i + 1}</span><span>${{ kapak: "Kapak", soru: "Soru", yol: "Yol haritası", adim: "Adım", devre: "Devre", kagit: "Kâğıt", urun: "Ürün", bilet: "Çıkış bileti", liste: "Hedefler", bilgi: "Bilgi" }[s.tur] || ""}</span></div><div class="onizleme-slayt">${s.html.replace(/<h[12]/g, "<h3").replace(/<\/h[12]>/g, "</h3>")}</div></button>`).join("")}</div>`;
  }
  function sunumSekme(ic, w, P, gunler) {
    const S = slaytlar(w, P, gunler), bas_ = `${w.no}. Hafta · ${w.etkinlik}`;
    ic.innerHTML = `<div class="ust-baslik"><p>${S.length} slayt · yaklaşık ${Math.round(S.reduce((t, s) => t + slaytSuresi(s), 0) / 60000)} dakikalık video. <b>Video olarak oynat</b> slaytları animasyonla ve Türkçe sesli anlatımla kendiliğinden ilerletir. <b>Adım adım sun</b> ise siz ilerletirsiniz.</p>
      <div class="dugmeler"><button class="dugme ana" id="sunVideo">▶ Video olarak oynat (sesli)</button><button class="dugme" id="sunBasla">Tahtada adım adım sun</button></div></div>${sunumOnizleme(S)}`;
    $("#sunVideo").onclick = () => sunumAc(S, 0, bas_, true, true);
    $("#sunBasla").onclick = () => sunumAc(S, 0, bas_);
    ic.querySelectorAll("[data-i]").forEach((b) => b.onclick = () => sunumAc(S, +b.dataset.i, bas_));
  }

  let sun = { S: [], i: 0, oto: false, ses: false, t: null, sayac: null };
  function turkceSes() {
    const V = ("speechSynthesis" in window ? speechSynthesis.getVoices() : []).filter((v) => /^tr/i.test(v.lang));
    return V.find((v) => /natural|online|neural/i.test(v.name)) || V[0] || null;
  }
  function slaytSuresi(s) { return Math.max(5000, s.anlat.split(/\s+/).length * 430 + 1800); }
  function sunumAc(S, i, baslik, oto, ses) {
    clearTimeout(sun.t);
    sun = { S: S.map((x) => typeof x === "string" ? sl("bilgi", x, duzMetin(x)) : x), i, oto: !!oto, ses: ses === undefined ? sun.ses : !!ses, t: null, sayac: null };
    $("#sunum").hidden = false; $("#sunumBaslik").textContent = baslik;
    tuvalHazirla(); oynatDugmeleri(); slaytGoster();
    if (sun.ses && !turkceSes()) sesUyari();
    if (document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
  }
  function sesUyari() { const m = $("#sunumMini"); m.hidden = false; m.innerHTML = `Türkçe ses bulunamadı<small>Edge tarayıcısında ya da Windows'a Türkçe ses paketi ekleyerek açın · dokun: kapat</small>`; m.onclick = miniDur; }
  function slaytGoster() {
    clearTimeout(sun.t); clearInterval(sun.sayac); if ("speechSynthesis" in window) speechSynthesis.cancel();
    const s = sun.S[sun.i], el = $("#slayt");
    el.className = "slayt tur-" + s.tur; el.innerHTML = s.html; void el.offsetWidth; el.classList.add("giris");
    $("#sSayac").textContent = `${sun.i + 1} / ${sun.S.length}`;
    $("#sIlerleme").style.width = ((sun.i + 1) / sun.S.length * 100) + "%";
    tuvalSil();
    const d = el.querySelector("[data-sayac]");
    if (d) { let k = +d.dataset.sayac; d.onclick = (e) => { e.stopPropagation(); if (sun.sayac) return; sun.sayac = setInterval(() => { k--; d.textContent = k > 0 ? `Düşünme süresi: ${k} sn` : "Şimdi paylaş!"; if (k <= 0) { clearInterval(sun.sayac); zil(); } }, 1000); }; d.title = "Dokun: sayacı başlat"; }
    if (sun.oto || sun.ses) anlatVeIlerle(s);
  }
  function anlatVeIlerle(s) {
    const sonraki = () => { if (!sun.oto || $("#sunum").hidden) return; if (sun.i < sun.S.length - 1) slaytGit(1); else { sun.oto = false; oynatDugmeleri(); } };
    const v = sun.ses && s.anlat && turkceSes();
    if (v) {
      const u = new SpeechSynthesisUtterance(s.anlat); u.lang = "tr-TR"; u.voice = v; u.rate = 0.95;
      u.onend = () => { sun.t = setTimeout(sonraki, 1200); }; u.onerror = () => { sun.t = setTimeout(sonraki, slaytSuresi(s)); };
      speechSynthesis.speak(u);
    } else if (sun.oto) sun.t = setTimeout(sonraki, slaytSuresi(s));
  }
  function oynatDugmeleri() {
    const o = document.querySelector('[data-s="oynat"]'), s = document.querySelector('[data-s="ses"]');
    o.textContent = sun.oto ? "⏸" : "▶"; o.classList.toggle("acik", sun.oto); o.title = sun.oto ? "Videoyu duraklat (K)" : "Video olarak oynat (K)";
    s.textContent = sun.ses ? "🔊" : "🔇"; s.classList.toggle("acik", sun.ses); s.title = sun.ses ? "Sesli anlatımı kapat" : "Türkçe sesli anlatımı aç";
    document.querySelector(".sunum").classList.toggle("video", sun.oto);
  }
  function slaytGit(d) { const n = sun.i + d; if (n >= 0 && n < sun.S.length) { sun.i = n; slaytGoster(); } }
  function sunumKapat() { clearTimeout(sun.t); clearInterval(sun.sayac); sun.oto = false; if ("speechSynthesis" in window) speechSynthesis.cancel(); $("#sunum").hidden = true; miniDur(); if (document.fullscreenElement) document.exitFullscreen(); }
  if ("speechSynthesis" in window) speechSynthesis.onvoiceschanged = () => {};
  document.addEventListener("click", (e) => { const b = e.target.closest("[data-dokun-git]"); if (!b) return; e.preventDefault(); e.stopPropagation(); const [g, n] = b.dataset.dokunGit.split("/"); sunumKapat(); location.hash = `dokun/${encodeURIComponent(g)}/${n}`; }, true);
  $("#sOnce").onclick = () => slaytGit(-1);
  $("#sSonra").onclick = () => slaytGit(1);
  $("#slayt").onclick = (e) => { if (!e.target.closest("button,a,summary,details,video,.ct")) slaytGit(1); };
  let dokunX = null; // telefonda/tahtada parmakla kaydırma
  $("#slayt").addEventListener("touchstart", (e) => dokunX = e.touches[0].clientX, { passive: true });
  $("#slayt").addEventListener("touchend", (e) => { if (dokunX === null) return; const d = e.changedTouches[0].clientX - dokunX; dokunX = null; if (Math.abs(d) > 50) slaytGit(d < 0 ? 1 : -1); });
  document.addEventListener("keydown", (e) => {
    if ($("#sunum").hidden) return;
    if (["ArrowRight", "PageDown", " "].includes(e.key)) { e.preventDefault(); slaytGit(1); }
    if (["ArrowLeft", "PageUp"].includes(e.key)) slaytGit(-1);
    if (e.key === "k" || e.key === "K") { sun.oto = !sun.oto; oynatDugmeleri(); slaytGoster(); }
    if (e.key === "Escape") sunumKapat();
  });
  document.querySelectorAll("[data-s]").forEach((b) => b.addEventListener("click", () => {
    const s = b.dataset.s;
    if (s === "oynat") { sun.oto = !sun.oto; oynatDugmeleri(); slaytGoster(); }
    if (s === "ses") { sun.ses = !sun.ses; oynatDugmeleri(); if (sun.ses && !turkceSes()) sesUyari(); slaytGoster(); }
  }));

  // ---------- adım adım yönerge kartı (her hafta) ----------
  function yonergeKarti(w, P) {
    const bl = [];
    P.forEach((p) => {
      const A = adimlarOlustur(p);
      if (p.soru) bl.push({ t: "boxes", cols: 1, h: 18, items: [`Büyük soru: ${p.soru}`] });
      if (A.length) bl.push({ t: "adim", baslik: P.length > 1 ? p.ad : "", items: A.map((a) => [a.baslik, a.metin]) });
      if (p.urun) bl.push({ t: "p", x: `Ürünümüz: ${p.urun}` });
    });
    bl.push({ t: "p", x: `Malzemeler: ${w.materyal}` });
    bl.push({ t: "boxes", cols: 3, h: 22, items: ["Takıldığımda 1: Yönergeyi tekrar okurum", "2: Grubuma sorarım", "3: Öğretmenime sorarım"] });
    bl.push({ t: "ticket" });
    return kagitHTML({ baslik: `ADIM ADIM YÖNERGE KARTI · ${w.etkinlik.replace(/\s*\(2 saat\)/g, "")}`, yonerge: "Her adımı bitirince kutusunu işaretle. Sıradaki adıma geçmeden önce grubunla kontrol edin.", bloklar: bl }, w, "Yönerge");
  }

  // ---------- Canva Atölyesi ----------
  const CANVA_PLAN = [
    [{ t: "boxes", cols: 2, h: 24, items: ["Takma adım", "İlgi alanlarım (3 tane)", "Hayalim", "Seçtiğim 2-3 renk"] }, { t: "boxes", cols: 1, h: 70, items: ["Kartımın taslak çizimi"] }],
    [{ t: "lines", label: "Sloganım (başlık):", n: 1 }, { t: "lines", label: "Kayan yazı cümlem:", n: 2 }, { t: "boxes", cols: 1, h: 62, items: ["Afiş taslağı: başlık nerede, kayan yazı nereden nereye geçecek? (okla göster)"] }],
    [{ t: "table", cols: ["Yıl", "Olay", "Simge (çiz)"], rows: 5 }, { t: "lines", label: "Kaynağım:", n: 1 }],
    [{ t: "grid", n: 6, marks: { "0,0": "🤖", "5,5": "⚑", "1,1": "■", "1,3": "■", "3,2": "■", "4,4": "■", "2,5": "■" } }, { t: "lines", label: "Algoritmam (↑ → ↓ ←):", n: 2 }],
    [{ t: "boxes", cols: 3, h: 38, items: ["Sahne 1", "Sahne 2", "Sahne 3", "Sahne 4", "Sahne 5", "Sahne 6"] }, { t: "table", cols: ["Sahne", "Söyleyeceğim / yazacağım cümle", "Süre (sn)"], rows: 6 }],
    [{ t: "table", cols: ["Kural", "Slogan (en çok 5 kelime)", "Simge"], rows: [["Dur"], ["Düşün"], ["Sor"]] }, { t: "check", items: ["Görselleri Canva'nın ücretsiz öğelerinden seçtim", "İnternetten görsel kopyalamadım", "Kişisel bilgi kullanmadım"] }],
    [{ t: "boxes", cols: 3, h: 46, items: ["Kapak", "Giriş", "Gelişme 1", "Gelişme 2", "Gelişme 3", "Sonuç"] }, { t: "lines", label: "Karakterimin adı ve özelliği:", n: 1 }],
    [{ t: "boxes", cols: 4, h: 34, items: ["Kare 1", "Kare 2", "Kare 3", "Kare 4", "Kare 5", "Kare 6", "Kare 7", "Kare 8"] }, { t: "lines", label: "Her karede ne kadar kayacak? Kare süresi kaç saniye?", n: 1 }],
    [{ t: "boxes", cols: 2, h: 30, items: ["Problem ne?", "Ne yaptık?", "Nasıl çalışıyor?", "Kime faydalı?"] }, { t: "boxes", cols: 1, h: 46, items: ["Poster taslağı (QR kodun yerini işaretle)"] }],
    [{ t: "table", cols: ["Çalışmam", "Ay", "Ne öğrendim?"], rows: 4 }, { t: "lines", label: "Gelecek yıl hedefim:", n: 2 }]
  ];
  const AY_SIRA = [8, 9, 10, 11, 0, 1, 2, 3, 4, 5];
  function canvaAyi(d) { return window.CANVA.etkinlikler.find((c) => c.ay === d.getMonth()); }
  function canvaSlaytlari(c) {
    const A = c.adimlar.map(([b, m]) => ({ baslik: b, metin: m, sure: "" }));
    return [
      sl("kapak", `<div class="etiket">${AYLAR[c.ay]} · Canva Atölyesi</div><h1>${esc(c.ad)}</h1><div class="kapak-alt"><span>${esc(c.beceri)}</span><span>${esc(c.gun)}</span></div>`, `${AYLAR[c.ay]} ayı Canva etkinliğimiz: ${c.ad}.`),
      sl("bilgi", `<div class="etiket">Bugün ne yapacağız?</div><h2>${esc(c.amac)}</h2><div class="gorev-kutu"><p><b>Ürünümüz:</b> ${esc(c.urun)}</p></div>`, `${c.amac} Ürünümüz: ${c.urun}.`),
      sl("liste", `<div class="etiket">Canva'da kullanacağımız araçlar</div><ul>${c.araclar.map((a) => `<li>${esc(a)}</li>`).join("")}</ul>`, "Canva'da şu araçları kullanacağız. " + c.araclar.map((a) => a.replace(/\(.*?\)/g, "")).join(", ") + "."),
      yolHaritasi(c.ad, A), ...A.map((_, i) => adimSlayti(c.ad, A, i)),
      sl("liste", `<div class="etiket">Kontrol listesi · Teslim etmeden önce</div><ul>${c.kontrol.map((k) => `<li>☐ ${esc(k)}</li>`).join("")}</ul>`, "Teslim etmeden önce kontrol et. " + c.kontrol.join(". ") + "."),
      sl("bilet", `<div class="etiket">Çıkış bileti</div><div class="bilet"><div><b>3</b><p>Canva'da öğrendiğim üç araç</p></div><div><b>2</b><p>Zorlandığım iki adım</p></div><div><b>1</b><p>Bir dahaki tasarımımda deneyeceğim bir şey</p></div></div>`, "Çıkış bileti: Canva'da öğrendiğin üç aracı, zorlandığın iki adımı ve bir dahaki tasarımında deneyeceğin bir şeyi yaz.")];
  }
  function canvaKagitlari(c, ix) {
    return kagitHTML({ baslik: `${c.ad} · PLANLAMA`, yonerge: `${c.amac} Canva'yı açmadan önce bu sayfayı doldur.`, bloklar: CANVA_PLAN[ix] }, null, `Canva Atölyesi · ${AYLAR[c.ay]}`)
      + kagitHTML({ baslik: `${c.ad} · ADIM ADIM CANVA`, yonerge: "Her adımı bitirince kutusunu işaretle. Menü adları Canva sürümüne göre biraz farklı olabilir; parantez içinde İngilizce adı yazıyor.",
        bloklar: [{ t: "adim", items: c.adimlar }, { t: "scale", items: c.kontrol }] }, null, `Canva Atölyesi · ${AYLAR[c.ay]}`);
  }
  function canvaSayfa(sec) {
    const C = window.CANVA, simdi = canvaAyi(bugun);
    const liste = AY_SIRA.map((a) => C.etkinlikler.findIndex((c) => c.ay === a)).filter((i) => i >= 0);
    $("#sahne").innerHTML = `${hero("palet", "Canva Atölyesi", "Her ay farklı bir dijital üretim becerisi: tasarım, kayan yazı, animasyon, video, GIF, sesli kitap, kare kare animasyon, QR kodlu tanıtım ve portfolyo sitesi. Her etkinlik tahtada adım adım anlatılır; çalışma kâğıdı planlama sayfası ve işaretli adım listesinden oluşur.", "", "kod")}
      <div class="iki-sutun"><div>${liste.map((ix) => { const c = C.etkinlikler[ix];
        return `<div class="kart gun-kart dunya ${c === simdi ? "canva-simdi" : ""}" id="cv${ix}" style="margin-bottom:14px">
          <div class="gun-tarih"><span class="rozet dunya">${AYLAR[c.ay]}</span><b>${esc(c.beceri)}</b><span>· ${esc(c.gun)}</span>${c === simdi ? '<span class="rozet tatil">BU AY</span>' : ""}<span>· ${c.sure}</span></div>
          <h2 style="margin:8px 0 4px">${esc(c.ad)}</h2><p style="margin:0 0 6px">${esc(c.amac)}</p><p class="not"><b>Ürün:</b> ${esc(c.urun)}</p>
          <details><summary class="not" style="cursor:pointer">Adımları göster (${c.adimlar.length})</summary><ol>${c.adimlar.map(([b, m]) => `<li><b>${esc(b)}:</b> ${esc(m)}</li>`).join("")}</ol><p class="not"><b>Zenginleştirme:</b> ${esc(c.zengin)}</p></details>
          <div class="dugmeler" style="margin-top:10px"><button class="dugme kucuk ana" data-cv-video="${ix}">▶ Video olarak oynat</button><button class="dugme kucuk" data-cv-sun="${ix}">Tahtada adım adım sun</button><button class="dugme kucuk" data-cv-bas="${ix}">Çalışma kâğıdını yazdır (2 sayfa)</button></div></div>`; }).join("")}</div>
      <div><div class="kart odr-yan"><h3>Öğretmen hazırlığı</h3><ol style="padding-left:18px;font-size:.92rem">${C.hazirlik.map((h) => `<li style="margin-bottom:6px">${esc(h)}</li>`).join("")}</ol>
        <div class="dugmeler"><a class="dugme kucuk" href="https://www.canva.com/education/" target="_blank" rel="noopener">Canva Eğitim ↗</a></div></div></div></div>`;
    const S = (ix) => canvaSlaytlari(C.etkinlikler[ix]);
    document.querySelectorAll("[data-cv-video]").forEach((b) => b.onclick = () => sunumAc(S(+b.dataset.cvVideo), 0, "Canva Atölyesi", true, true));
    document.querySelectorAll("[data-cv-sun]").forEach((b) => b.onclick = () => sunumAc(S(+b.dataset.cvSun), 0, "Canva Atölyesi"));
    document.querySelectorAll("[data-cv-bas]").forEach((b) => b.onclick = () => bas(canvaKagitlari(C.etkinlikler[+b.dataset.cvBas], +b.dataset.cvBas)));
    const hedef = sec !== undefined && sec !== "" ? $("#cv" + sec) : (simdi && $("#cv" + C.etkinlikler.indexOf(simdi)));
    if (hedef) setTimeout(() => hedef.scrollIntoView({ block: "start" }), 50);
  }

  // ---------- Çocuk Kulübü (Cumartesi): Satranç ve Akıl Oyunları ----------
  const KL = window.KULUP, KS = window.KULUP_SATRANC || [], KE = { ...(window.KULUP_ETK || {}), "Satranç": window.KULUP_SATRANC_ETK || [] }, KT = window.KULUP_SATRANC_TAHTA || [], KH = window.KULUP_HAFTA || { AKIL: [], SAT: [] }, TZ = window.TAZOF_KURAL || {};
  // TAZOF resmî kuralları: Equilibrio maddeleri slaytlara, kural videosu Equilibrio haftalarına
  if (TZ.Equilibrio && KL.tazof && !KL.tazof.Equilibrio) KL.tazof.Equilibrio = TZ.Equilibrio.maddeler.filter(([n]) => n >= 3);
  KL.programlar.AKIL.haftalar.forEach((w) => { if ((w.oyunlar || []).includes("Equilibrio") && TZ.Equilibrio && TZ.Equilibrio.video) (w.video = w.video || []).push({ ad: "TAZOF: Equilibrio turnuva kuralları", ytid: TZ.Equilibrio.video, kanal: "Tüm Akıl Oyunları (TAZOF)" }); });
  // baskı seçimi: klSB seçili mod (cihazda saklanır), klCiz yalnız kâğıt üretilirken açıktır; tahta slaytları renkli kalır
  let klSB = localStorage.getItem("masa.kulupBaski") === "sb", klCiz = false;
  const klPdf = (f) => klSB ? f.replace("pdf/kulup/", "pdf/kulup/sb/") : f;
  function klBas(uret) {
    klCiz = klSB; let h = uret(); klCiz = false;
    bas(h, klSB);
  }
  // haftanın bütün cevap anahtarları (renkli çizim) ve büyük ekran görünümü
  const haftaCevapVar = (p, i) => { const w = KL.programlar[p].haftalar[i]; return !!((p === "SAT" && KS[i]) || (w.kagitlar || []).length || (w.etk || []).length || (KH[p] && KH[p][i])); };
  function haftaCevaplari(p, i) {
    const w = KL.programlar[p].haftalar[i]; let h = "";
    if (p === "SAT" && KS[i]) h += satrancKagit(i, true);
    (w.kagitlar || []).forEach((k) => { h += kulupKagit(k, true); });
    (w.etk || []).forEach(([o, e]) => { h += etkKagit(o, e, true); });
    if (KH[p] && KH[p][i]) h += haftaKagitlari(p, i, true);
    return h;
  }
  // G: [{ ad, uret }] gruplar (ör. haftalar); gi: açılacak grup
  function cevapEkran(G, gi, baslik) {
    const eski = $("#cevapEkran"); if (eski) eski.remove();
    const ad = (s) => { const t = ((s.querySelector("h1") || {}).textContent || "").replace(/ · CEVAP ANAHTARI/, ""), m = t.match(/KÂĞIT (\d+)\/\d+ · (.*)/); return m ? `${m[1]}. ${m[2]}` : t; };
    let i = 0, buyuk = true, S = [];
    const d = document.createElement("div"); d.id = "cevapEkran";
    d.innerHTML = `<div class="ce-ust"><b>🔑 ${esc(baslik)} · CEVAP ANAHTARI</b>${G.length > 1 ? `<select class="ce-grup">${G.map((g, j) => `<option value="${j}">${esc(g.ad)}</option>`).join("")}</select>` : ""}<span class="ce-no"></span><button data-ce="-1">‹ Önceki</button><button data-ce="1">Sonraki ›</button><button data-ce="buyut"></button><button data-ce="tam">⛶ Tam ekran</button><button data-ce="kapat">✕ Kapat</button></div>
      <div class="ce-liste"></div><div class="ce-alan"><div class="ce-sayfa"></div></div>`;
    document.body.append(d);
    const alan = d.querySelector(".ce-alan"), kutu = d.querySelector(".ce-sayfa");
    function grup(j) { gi = j; const tmp = document.createElement("div"); tmp.innerHTML = G[j].uret(); S = [...tmp.children].filter((x) => x.classList.contains("sayfa")); i = 0;
      d.querySelector(".ce-liste").innerHTML = S.map((s, k) => `<button data-ce-git="${k}">${esc(ad(s).slice(0, 40))}</button>`).join("");
      const sel = d.querySelector(".ce-grup"); if (sel) sel.value = j; if (S.length) ciz(); else { kutu.innerHTML = ""; d.querySelector(".ce-no").textContent = "Bu haftanın cevap anahtarı yok"; } }
    function olcek() { const s = kutu.firstChild; if (!s) return; s.style.transform = ""; const w = s.offsetWidth, h = s.offsetHeight, W = alan.clientWidth - 26, H = alan.clientHeight - 26;
      const k = buyuk ? W / w : Math.min(W / w, H / h); s.style.transformOrigin = "0 0"; s.style.transform = `scale(${k})`; kutu.style.width = w * k + "px"; kutu.style.height = h * k + "px"; }
    function ciz() { if (!S.length) return; kutu.innerHTML = ""; kutu.append(S[i].cloneNode(true)); olcek(); alan.scrollTop = 0;
      d.querySelector(".ce-no").textContent = `Sayfa ${i + 1} / ${S.length}`; d.querySelector('[data-ce="-1"]').disabled = !i; d.querySelector('[data-ce="1"]').disabled = i === S.length - 1;
      d.querySelector('[data-ce="buyut"]').textContent = buyuk ? "🗎 Sayfayı sığdır" : "🔍 Büyüt";
      d.querySelectorAll("[data-ce-git]").forEach((b) => b.classList.toggle("secili", +b.dataset.ceGit === i)); }
    const kapat = () => { d.remove(); window.removeEventListener("keydown", tus); window.removeEventListener("resize", olcek); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
    const tus = (e) => { if (e.key === "Escape" && !document.fullscreenElement) kapat(); else if (e.key === "ArrowRight" || e.key === "PageDown") git(1); else if (e.key === "ArrowLeft" || e.key === "PageUp") git(-1); };
    const git = (n) => { const y = Math.max(0, Math.min(S.length - 1, i + n)); if (y !== i) { i = y; ciz(); } };
    d.addEventListener("click", (e) => { const b = e.target.closest("[data-ce],[data-ce-git]"); if (!b) return;
      if (b.dataset.ceGit !== undefined) { i = +b.dataset.ceGit; return ciz(); }
      const c = b.dataset.ce; if (c === "kapat") return kapat(); if (c === "buyut") { buyuk = !buyuk; return ciz(); }
      if (c === "tam") return document.fullscreenElement ? document.exitFullscreen() : d.requestFullscreen().catch(() => {});
      git(+c); });
    const sel = d.querySelector(".ce-grup"); if (sel) sel.onchange = () => grup(+sel.value);
    window.addEventListener("keydown", tus); window.addEventListener("resize", olcek); window.addEventListener("hashchange", kapat, { once: true });
    grup(gi);
  }
  function klRenkUygula() {
    document.querySelectorAll("[data-kl-renk]").forEach((b) => b.classList.toggle("ana", (b.dataset.klRenk === "sb") === klSB));
    document.querySelectorAll("[data-kl-pdf]").forEach((a) => a.href = klPdf(a.dataset.klPdf));
  }
  const klKagit = (e, ekAd) => { const h = kagitHTML(e, null, ekAd).replace(/(<div class="s-ust"><span>)[^<]*/, "$1" + esc(KL.okul));
    return /CEVAP ANAHTARI/.test(e.baslik || "") ? h.replace('<div class="sayfa', '<div class="sayfa cevap-sayfa') : h; };
  function kulupTarih(i) { return gunEkle(iso(KL.baslangic), 7 * i); }
  function kulupSimdi() { // bugünkü ya da sıradaki Cumartesi
    const n = KL.programlar.SAT.haftalar.length;
    for (let i = 0; i < n; i++) if (gunEkle(kulupTarih(i), 1) >= bugun) return i;
    return n - 1;
  }
  const FIGUR = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟", K: "♔", Q: "♕", R: "♖", B: "♗", N: "♘", P: "♙" };
  function satrancTahta(q, cevap, boy) {
    const sat = q.fen.split(" ")[0].split("/"), K = 30, ust = new Set(q.vurgu || []), yil = new Set(q.yildiz || []), isa = new Set(cevap ? q.isaret || [] : []), sb = klCiz;
    let h = "";
    sat.forEach((satir, r) => { let c = 0;
      for (const ch of satir) {
        if (/\d/.test(ch)) { c += +ch; continue; }
        const x = c * K, y = r * K, beyaz = ch === ch.toUpperCase();
        h += `<text x="${x + K / 2}" y="${y + K * .8}" text-anchor="middle" font-size="${K * .86}" font-family="'Segoe UI Symbol','DejaVu Sans',serif" fill="#111">${beyaz ? `<tspan fill="#fff" stroke="#fff" stroke-width="3">${FIGUR[ch.toLowerCase()]}&#xFE0E;</tspan>` : ""}</text><text x="${x + K / 2}" y="${y + K * .8}" text-anchor="middle" font-size="${K * .86}" font-family="'Segoe UI Symbol','DejaVu Sans',serif" fill="#000" stroke="#000" stroke-width="${beyaz ? .25 : .6}">${FIGUR[ch]}&#xFE0E;</text>`;
        c++;
      } });
    let zemin = "", halka = "";
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const kare = "abcdefgh"[c] + (8 - r), x = c * K, y = r * K;
      zemin += `<rect x="${x}" y="${y}" width="${K}" height="${K}" fill="${sb ? (r + c) % 2 && !ust.has(kare) ? "#9a9a9a" : "#fff" : ust.has(kare) ? "#ffe066" : (r + c) % 2 ? "#8ea3b9" : "#fff"}" stroke="#000" stroke-width=".5"/>`;
      if (ust.has(kare)) zemin += `<rect x="${x + 2.5}" y="${y + 2.5}" width="${K - 5}" height="${K - 5}" fill="none" stroke="#000" stroke-width="2.5" stroke-dasharray="5 3"/>`;
      if (yil.has(kare)) zemin += `<text x="${x + K / 2}" y="${y + K * .74}" text-anchor="middle" font-size="${K * .72}" fill="${sb ? "#000" : "#e8590c"}" stroke="#000" stroke-width=".8">★</text>`;
      if (isa.has(kare)) halka += `${sb ? `<circle cx="${x + K / 2}" cy="${y + K / 2}" r="${K * .36}" fill="none" stroke="#fff" stroke-width="6"/>` : ""}<circle cx="${x + K / 2}" cy="${y + K / 2}" r="${K * .36}" fill="none" stroke="#e03131" stroke-width="3.2"/>`;
    }
    let etk = "";
    for (let i = 0; i < 8; i++) etk += `<text x="${i * K + K / 2}" y="${8 * K + 11}" text-anchor="middle" font-size="10" font-weight="700" fill="#000">${"abcdefgh"[i]}</text><text x="-6" y="${i * K + K * .62}" text-anchor="middle" font-size="10" font-weight="700" fill="#000">${8 - i}</text>`;
    return `<svg viewBox="-12 0 ${8 * K + 14} ${8 * K + 14}" style="width:${boy || "100%"};display:block;margin:auto">${zemin}${h}${halka}<rect x="0" y="0" width="${8 * K}" height="${8 * K}" fill="none" stroke="#000" stroke-width="2.4"/>${etk}</svg>`;
  }
  // Küre (7×7) ve Pentago (6×6) tahtaları: satırlar dizi; M mor, T turuncu, S siyah, B beyaz, * yıldız, x çarpı (cevapta)
  function izgaraTahta(satirlar, tur, boy) {
    const n = satirlar.length, K = 28, ara = tur === "pentago" ? 4 : 0, G = n * K + ara;
    const sb = klCiz, renk = sb ? { M: "#111", T: "#fff", S: "#111", B: "#fff" } : { M: "#7B3FD1", T: "#FF8A1F", S: "#111", B: "#fff" };
    const isaret = (c) => sb ? "#000" : c;
    let h = `<rect x="0" y="0" width="${G}" height="${G}" rx="6" fill="${tur === "pentago" ? (sb ? "#8c8c8c" : "#c92a2a") : sb ? "#eee" : "#e9ecef"}"/>`;
    satirlar.forEach((s, r) => [...s].forEach((ch, c) => {
      const x = c * K + (c >= n / 2 ? ara : 0) + K / 2, y = r * K + (r >= n / 2 ? ara : 0) + K / 2;
      h += `<circle cx="${x}" cy="${y}" r="${K * .4}" fill="${tur === "pentago" ? (sb ? "#bdbdbd" : "#e03131") : "#fff"}" stroke="${tur === "pentago" ? (sb ? "#222" : "#a51111") : "#333"}" stroke-width="1.2"/>`;
      if (renk[ch]) h += `<circle cx="${x}" cy="${y}" r="${K * .34}" fill="${renk[ch]}" stroke="#222" stroke-width="1"/>`;
      if (sb && (ch === "M" || ch === "T")) h += `<text x="${x}" y="${y + 4.5}" text-anchor="middle" font-size="13" font-weight="700" fill="${ch === "M" ? "#fff" : "#000"}">${ch}</text>`;
      if (ch === "*") h += `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" fill="${isaret("#e8590c")}">★</text>`;
      if (ch === "x") h += `<path d="M${x - 8} ${y - 8}L${x + 8} ${y + 8}M${x + 8} ${y - 8}L${x - 8} ${y + 8}" stroke="#e03131" stroke-width="3.5"/>`;
      if (ch === "o") h += `<circle cx="${x}" cy="${y}" r="${K * .36}" fill="none" stroke="#e03131" stroke-width="3.2"/>`;
      if (ch === "^") h += `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" fill="${isaret("#1971c2")}">↑</text>`;
    }));
    return `<svg viewBox="-2 -2 ${G + 4} ${G + 4}" style="width:${boy || "100%"};display:block;margin:auto">${h}</svg>`;
  }
  function tablaCevir(t, yon) { // 3×3, yon 1 saat yönü, -1 tersi
    const r = [[], [], []];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { if (yon === 1) r[j][2 - i] = t[i][j]; else r[2 - j][i] = t[i][j]; }
    return r.map((x) => x.join(""));
  }
  const dyTablo = (L) => `<table class="kl-dy"><tr><th>#</th><th>İfade</th><th>D</th><th>Y</th></tr>${L.map(([m], i) => `<tr><td>${i + 1}</td><td>${esc(m)}</td><td></td><td></td></tr>`).join("")}</table>`;
  const dyCevap = (L) => L.map(([m, d], i) => `${i + 1}) ${d ? "D" : "Y"}`).join(" · ");
  const izgaraKutu = (svg, soru, alt) => `<div class="kl-soru"><div class="kl-soru-m">${soru}</div>${svg}${alt ? `<div class="kl-cizgi">${alt}</div>` : ""}</div>`;

  const PENTAGO_DY = [["Oyuna beyaz başlar.", 0], ["Bilyeni koyduktan sonra bir tablayı çevirirsin.", 1], ["Tabla yalnızca saat yönünde çevrilebilir.", 0],
    ["Bilyeni koyunca 5 olduysa tablayı çevirmeden kazanırsın.", 1], ["Çapraz 5 bilye de kazandırır.", 1], ["Çevirme sonunda ikimiz de 5 olursak, çeviren kazanır.", 0]];
  const KURE_DY = [["Oyuna turuncu başlar.", 0], ["Ortadaki bir taş yana (yatay) gidebilir.", 0], ["Ortadaki bir taş geri gidebilir.", 1],
    ["Başlangıç sırasından çıkan taş geri dönebilir.", 0], ["Arada iki rakip taş sıkıştırırsam ikisini de alırım.", 1], ["Rakibin 4 taşını alan kazanır.", 1]];
  const TABLA = ["SS.", "..B", "S.."];
  const KURE_YAK = [
    { t: [".......", ".......", ".......", "MTT....", "...M...", ".......", "......."], c: [".......", ".......", ".......", "Mxx^...", "...M...", ".......", "......."], s: "Alttaki mor taş bir kare ileri (↑) gidiyor. Hangi turuncu taşlar alınır? Çarpı koy.", k: "İki turuncu taş da alınır (çoklu yakalama)." },
    { t: [".......", "..M....", "..T....", ".......", "..M....", ".......", "......."], c: [".......", "..M....", "..x....", "..^....", "..M....", ".......", "......."], s: "Mor taş bir kare ileri gidiyor. Hangi taş alınır?", k: "Aradaki turuncu taş alınır (dikey sıkıştırma)." },
    { t: [".......", ".......", ".......", "T.T....", ".M.....", ".......", "......."], c: [".......", ".......", ".......", "T^T....", ".M.....", ".......", "......."], s: "Mor taş iki turuncunun arasına giriyor. Mor taş alınır mı?", k: "Hayır. Kendi isteğiyle araya giren taşı rakip alamaz." },
    { t: [".......", ".......", ".......", "MT.T...", "..M....", ".......", "......."], c: [".......", ".......", ".......", "Mx^T...", "..M....", ".......", "......."], s: "Mor taş ileri gidiyor. Ne olur? Hangi taş alınır?", k: "Soldaki turuncu alınır. Mor taş iki turuncunun arasında kalsa da hamleyi yapan o olduğu için alınmaz." },
    { t: [".......", ".......", ".......", ".......", ".......", "MMM....", "...M..."], c: [".......", ".......", ".......", ".......", ".......", "MMMo...", "...M..."], s: "Mor taş ileri (yıldızın olduğu yere) gidebilir mi?", k: "Hayır, kural dışı: mor taşlar yatayda dörtlü olur." }];
  KURE_YAK[4].t[5] = "MMM*...";
  function kulupKagit(ad, cevap) {
    const taslar = klCiz && ad.startsWith("kure") ? " Bu kâğıtta M yazan siyah taş mor, T yazan beyaz taş turuncudur. Boyarken renkli kalemin yoksa dairenin içine M ya da T yaz." : "";
    const ust = (b, y, bloklar) => klKagit({ baslik: b + (cevap ? " · CEVAP ANAHTARI" : ""), yonerge: y + taslar, bloklar: [{ t: "html", x: bloklar }] }, "Akıl Oyunları");
    if (ad === "pentago-tanis") {
      const A = ["SSSS..", "......", "......", "BBB...", "B.....", "......"], B = ["S....B", ".S...B", "..S...", "...S..", "......", "BB...."];
      const Ac = ["SSSSo.", ...A.slice(1)], Bc = [...B.slice(0, 4), "....o.", B[5]];
      return ust("PENTAGO · TANIŞMA", "Siyah başlar. Bilyeni koy, sonra bir tablayı 90° çevir (saat yönünde ya da tersine). Yatay, dikey ya da çapraz 5 bilye dizen kazanır.",
        `<h3>1. Doğru mu, yanlış mı?</h3>${cevap ? `<p class="kl-cevap">${dyCevap(PENTAGO_DY)}</p>` : dyTablo(PENTAGO_DY)}
        <h3>2. Siyah tek bilyeyle kazanabilir mi? Bilyeyi nereye koymalı?</h3><div class="kl-iki">
        ${izgaraKutu(izgaraTahta(cevap ? Ac : A, "pentago", "44mm"), "a) Sıra siyahta", cevap ? "Kırmızı halkalı çukura koyar, yatay 5 olur ve tabla çevirmeden kazanır." : "Cevabım: ......................................")}
        ${izgaraKutu(izgaraTahta(cevap ? Bc : B, "pentago", "44mm"), "b) Sıra siyahta", cevap ? "Kırmızı halkalı çukura koyar, çapraz 5 olur." : "Cevabım: ......................................")}</div>
        <h3>3. Tablayı çevir! Soldaki tablayı 90° çevirince bilyeler nereye gelir? Boş tablalara çiz.</h3>
        <div class="kl-uc">${izgaraKutu(izgaraTahta(TABLA, "kure", "24mm"), "Başta")}${izgaraKutu(izgaraTahta(cevap ? tablaCevir(TABLA, 1) : ["...", "...", "..."], "kure", "24mm"), "↻ Saat yönünde")}${izgaraKutu(izgaraTahta(cevap ? tablaCevir(TABLA, -1) : ["...", "...", "..."], "kure", "24mm"), "↺ Saat yönünün tersine")}</div>
        `);
    }
    if (ad === "kure-tanis") {
      const bos = Array(7).fill(".......");
      const dz = ["TTTTTTM", ".......", ".......", ".......", ".......", ".......", "TMMMMMM"];
      const h1 = [".......", ".......", ".......", ".......", ".......", ".......", "...M..."], h1c = [".......", ".......", ".......", ".......", ".......", "..ooo..", "...M..."];
      const h2 = [".......", ".......", ".......", "...M...", ".......", ".......", "......."], h2c = [".......", ".......", "..ooo..", "...M...", "..o.o..", ".......", "......."];
      h2c[4] = "..ooo..";
      return ust("KÜRE · TANIŞMA", "Mor başlar. Başlangıç sırasındaki taş ileri ya da çapraz 1 kare gider. Sıradan çıkan taş ileri, geri ya da çapraz 1 kare gider; yana gidemez. Rakibin 4 taşını alan kazanır.",
        `<h3>1. Başlangıç dizilişini boya: mor taşlar altta, turuncular üstte. Ajan taşları unutma!</h3><div class="kl-iki">${izgaraKutu(izgaraTahta(cevap ? dz : bos, "kure", "62mm"), "Üst sıra: turuncu · Alt sıra: mor", cevap ? "Alt sıranın en solunda bir turuncu (morun solu), üst sıranın en sağında bir mor (turuncunun sağı) ajan taş vardır." : "")}
        <div>${cevap ? `<p class="kl-cevap">${dyCevap(KURE_DY)}</p>` : `<h3 style="margin-top:0">2. Doğru mu, yanlış mı?</h3>${dyTablo(KURE_DY)}`}</div></div>
        <h3>3. Mor taş nerelere gidebilir? Gidebileceği karelere halka çiz. (Mor taşlar yukarı doğru ilerler.)</h3><div class="kl-iki">
        ${izgaraKutu(izgaraTahta(cevap ? h1c : h1, "kure", "56mm"), "a) Başlangıç sırasındaki taş", cevap ? "3 kare: ileri ve iki çapraz ileri." : "Kaç kare? ........")}
        ${izgaraKutu(izgaraTahta(cevap ? h2c : h2, "kure", "56mm"), "b) Ortadaki taş", cevap ? "6 kare: ileri, geri ve dört çapraz. Yana gidemez." : "Kaç kare? ........")}</div>`);
    }
    if (ad === "kure-yakalama") {
      return ust("KÜRE · SIKIŞTIR VE YAKALA", "Rakip taşları kendi iki taşının arasına yatay, dikey ya da çapraz sıkıştıran onları alır; arada kalanların hepsi alınır. Kendi isteğinle iki rakip taşın arasına girersen alınmazsın. Taşların dörtlü olamaz.",
        `<div class="kl-iki">${KURE_YAK.map((d, i) => izgaraKutu(izgaraTahta(cevap ? d.c : d.t, "kure", "40mm"), `${i + 1}) ${esc(d.s)}`, cevap ? esc(d.k) : "Cevabım: ......................................")).join("")}
        ${cevap ? "" : izgaraKutu(izgaraTahta(Array(7).fill("......."), "kure", "40mm"), "6) Sen bir yakalama durumu çiz, eşine sor!", "")}</div>`);
    }
    return "";
  }
  function satrancKagit(i, cevap) {
    const S = KS[i], w = KL.programlar.SAT.haftalar[i];
    if (!S) return "";
    const kutu = (q, j) => `<div class="kl-soru"><div class="kl-soru-m"><b>${j + 1})</b> ${esc(q.soru)}</div>${satrancTahta(q, cevap, "47mm")}<div class="kl-cizgi">${cevap ? `<b class="kl-cevap">${esc(q.cevap)}</b>` : "Cevabım: ................................................"}</div></div>`;
    const sayfa = (L, b, n) => klKagit({ baslik: `${w.ad.toLocaleUpperCase("tr")} · ALIŞTIRMA ${n}` + (cevap ? " · CEVAP ANAHTARI" : ""), yonerge: cevap ? "Kırmızı halkalar doğru kareleri gösterir." : w.amac,
      bloklar: [{ t: "html", x: `<div class="kl-iki">${L.map((q, j) => kutu(q, b + j)).join("")}</div>` }] }, `Satranç · ${i + 1}. hafta`);
    return sayfa(S.slice(0, 6), 0, 1) + sayfa(S.slice(6), 6, 2);
  }
  // kural etkinlikleri: siyah-beyaz baskı için çizilmiş tahtalar (toner az, taşlar harfli)
  // Equilibrio parçaları (önden görünüş, birim u): tahta { tur: "e", dizi: [[tur, yıldız]] } ya da { tur: "e", yapi: [[alttan üste], ...] }
  const EQ_P = { kup: [1, 1, "#f6c445"], prizma: [1, 2, "#5fa8e8"], yamuk: [2, 1, "#7cc576"], silindir: [1, 2, "#e8736b"], ucgen: [2, 1, "#b38be0"], kopru: [2, 1, "#f2a65a"], yarim: [2, 1, "#6dd3c7"] };
  function eqParca(tur, x, y, u) { // x,y: sol alt köşe
    const [w, h, renk] = EQ_P[tur], W = w * u, H = h * u, s = `fill="${klSB ? "#fff" : renk}" stroke="#222" stroke-width="1.6"`;
    if (tur === "kup" || tur === "prizma") return `<rect x="${x}" y="${y - H}" width="${W}" height="${H}" rx="2" ${s}/>` + (tur === "prizma" ? `<path d="M${x} ${y - H / 2}h${W}" stroke="#222" stroke-dasharray="3 3"/>` : "");
    if (tur === "yamuk") return `<path d="M${x} ${y}H${x + W}V${y - H}H${x + W / 2}Z" ${s}/>`;
    if (tur === "silindir") return `<path d="M${x} ${y - H + 5}V${y - 5}A${W / 2} 5 0 0 0 ${x + W} ${y - 5}V${y - H + 5}" ${s}/><ellipse cx="${x + W / 2}" cy="${y - H + 5}" rx="${W / 2}" ry="5" ${s}/>`;
    if (tur === "ucgen") return `<path d="M${x} ${y}H${x + W}L${x + W / 2} ${y - H}Z" ${s}/>`;
    if (tur === "kopru") return `<path d="M${x} ${y}V${y - H}H${x + W}V${y}H${x + W * 0.72}A${W * 0.22} ${H * 0.55} 0 0 0 ${x + W * 0.28} ${y}Z" ${s}/>`;
    return `<path d="M${x} ${y}A${W / 2} ${H} 0 0 1 ${x + W} ${y}Z" ${s}/>`;
  }
  const eqGosterge = () => `<div class="eq-gos">${[["kup", "Küp"], ["prizma", "Kare prizma"], ["yamuk", "Dik yamuk"], ["silindir", "Silindir"], ["ucgen", "Üçgen prizma"], ["kopru", "Köprü"], ["yarim", "Yarım silindir"]].map(([k, a]) => `<span>${eqTahta({ tur: "e", dizi: [[k]] }, "auto")}<small>${a}</small></span>`).join("")}</div>`;
  function eqTahta(t, boy) {
    const u = 26, ara = 12; let h = "", gen = 0, yuk = 0;
    if (t.dizi) {
      let x = 8, y = 2 * u + 22, satirGen = 0; const sat = 9.5 * u;
      t.dizi.forEach(([tur, yil]) => { const w = EQ_P[tur][0] * u; if (x + w > sat) { x = 8; y += 2 * u + 26; } h += eqParca(tur, x, y, u); if (yil) h += `<text x="${x + w / 2}" y="${y - EQ_P[tur][1] * u - 5}" text-anchor="middle" font-size="18" fill="#c62828">★</text>`; x += w + ara; satirGen = Math.max(satirGen, x); });
      gen = satirGen + 4; yuk = y + 6;
    } else {
      const hmax = Math.max(...t.yapi.map((s) => s.reduce((a, p) => a + EQ_P[p][1], 0))), zem = hmax * u + 14; let x = 14;
      t.yapi.forEach((s) => { const cw = Math.max(...s.map((p) => EQ_P[p][0])) * u; let y = zem;
        s.forEach((p) => { const w = EQ_P[p][0] * u; h += eqParca(p, x + (cw - w) / 2, y, u); y -= EQ_P[p][1] * u; }); x += cw + 22; });
      gen = x; yuk = zem + 10; h += `<path d="M4 ${zem + 1}H${gen}" stroke="#222" stroke-width="2.5"/>`;
    }
    return `<svg viewBox="0 0 ${gen} ${yuk}" style="width:${boy};max-height:60vh;display:block;margin:auto">${h}</svg>`;
  }
  function etkTahta(t, boy) {
    if (t.tur === "e") return eqTahta(t, boy);
    const n = t.s.length, K = 24, ara = t.tur === "p" ? 5 : 0, sol = t.tur === "p3" ? 0 : 15, G = n * K + ara, X = (c) => sol + c * K + (c >= n / 2 && ara ? ara : 0) + K / 2, Y = (r) => sol + r * K + (r >= n / 2 && ara ? ara : 0) + K / 2;
    let h = "";
    if (t.tur === "k") {
      h += `<rect x="${sol}" y="${sol}" width="${G}" height="${K}" fill="#ddd"/><rect x="${sol}" y="${sol + 6 * K}" width="${G}" height="${K}" fill="#ddd"/>`;
      for (let i = 0; i <= n; i++) h += `<path d="M${sol + i * K} ${sol}V${sol + G}M${sol} ${sol + i * K}H${sol + G}" stroke="#555" stroke-width="${i % n ? .7 : 1.6}"/>`;
    } else {
      for (const [a, b] of n === 6 ? [[0, 0], [0, 3], [3, 0], [3, 3]] : [[0, 0]]) h += `<rect x="${X(b) - K / 2 + .8}" y="${Y(a) - K / 2 + .8}" width="${3 * K - 1.6}" height="${3 * K - 1.6}" rx="6" fill="#fff" stroke="#000" stroke-width="1.6"/>`;
      t.s.forEach((s, r) => [...s].forEach((_, c) => { h += `<circle cx="${X(c)}" cy="${Y(r)}" r="${K * .38}" fill="none" stroke="#aaa"/>`; }));
    }
    t.s.forEach((s, r) => [...s].forEach((ch, c) => {
      if (ch === ".") return;
      const koyu = ch === "S" || ch === "M";
      h += `<circle cx="${X(c)}" cy="${Y(r)}" r="${K * .36}" fill="${koyu ? "#111" : "#fff"}" stroke="#000" stroke-width="1.5"/>`;
      if (ch === "M" || ch === "T") h += `<text x="${X(c)}" y="${Y(r) + 4.2}" text-anchor="middle" font-size="12" font-weight="700" fill="${koyu ? "#fff" : "#000"}">${ch}</text>`;
    }));
    (t.m || []).forEach(([r, c, k]) => { const x = X(c), y = Y(r), dolu = t.s[r][c] === "S" || t.s[r][c] === "M";
      if (k === "o") h += `<circle cx="${x}" cy="${y}" r="${K * .44}" fill="none" stroke="#fff" stroke-width="4"/><circle cx="${x}" cy="${y}" r="${K * .44}" fill="none" stroke="#e03131" stroke-width="2.6"/>`;
      if (k === "n") h += `<circle cx="${x}" cy="${y}" r="${K * .46}" fill="none" stroke="#000" stroke-width="1.4" stroke-dasharray="3 2"/>`;
      if (k === "*" || k === "y") h += `<text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" fill="${dolu ? "#fff" : "#000"}">★</text>`;
      if (k === "x") h += `<path d="M${x - 9} ${y - 9}L${x + 9} ${y + 9}M${x + 9} ${y - 9}L${x - 9} ${y + 9}" stroke="#fff" stroke-width="6"/><path d="M${x - 9} ${y - 9}L${x + 9} ${y + 9}M${x + 9} ${y - 9}L${x - 9} ${y + 9}" stroke="#e03131" stroke-width="3.2"/>`; });
    if (sol) for (let i = 0; i < n; i++) h += `<text x="${X(i)}" y="10" text-anchor="middle" font-size="10" font-weight="700">${"ABCDEFG"[i]}</text><text x="6" y="${Y(i) + 3.5}" text-anchor="middle" font-size="10" font-weight="700">${i + 1}</text>`;
    if (t.dokun) t.s.forEach((s, r) => [...s].forEach((_, c) => { const x = X(c) - K / 2, y = Y(r) - K / 2;
      h += `<rect class="dk-k" data-k="${"ABCDEFG"[c] + (r + 1)}" x="${x}" y="${y}" width="${K}" height="${K}" rx="4"/>`; }));
    return `<svg viewBox="0 0 ${sol + G + 2} ${sol + G + 2}" style="width:${boy};display:block;margin:auto">${h}</svg>`;
  }
  function etkKagit(oyun, i, cevap) {
    const E = KE[oyun][i]; klCiz = true;
    const kutu = (q, j) => `<div class="kl-soru"><div class="kl-soru-m"><b>${j + 1})</b> ${esc(q.metin || q.soru)}</div>${q.fen ? satrancTahta(q, cevap, "43mm") : q.tahta2 ? `<div class="kl-ikili">${etkTahta(q.tahta, "27mm")}<span>→</span>${etkTahta(cevap ? q.tahta2C : q.tahta2, "27mm")}</div>` : q.tahta ? etkTahta(cevap && q.tahtaC || q.tahta, E.dy ? "38mm" : "43mm") : ""}<div class="kl-cizgi">${cevap ? `<b>${esc(q.cevap)}</b>` : esc(q.alt || "")}</div></div>`;
    const dy = !E.dy ? "" : cevap ? `<h3>Doğru mu, yanlış mı?</h3><p><b>${dyCevap(E.dy)}</b></p>` : `<h3>Doğru mu, yanlış mı?</h3>${dyTablo(E.dy)}`;
    const not = oyun === "Küre" && i !== 1 ? " M yazan siyah taş mor, T yazan beyaz taş turuncudur." : "";
    const h = klKagit({ baslik: `${oyun.toLocaleUpperCase("tr")} ${i + 1} · ${E.ad.toLocaleUpperCase("tr")}` + (cevap ? " · CEVAP ANAHTARI" : ""), yonerge: E.yonerge + not,
      bloklar: [{ t: "html", x: `<div class="${E.sorular.some((q) => q.tahta || q.fen) ? "kl-iki" : "kl-uc"}">${E.sorular.map(kutu).join("")}</div>${dy}` }] }, E.konu ? `${oyun} · ${E.konu}` : `${oyun} · Kural ${E.kurallar.join(" ve ")}`);
    klCiz = false;
    return h;
  }
  function haftaKagit(p, i, j, cevap) {
    const E = KH[p][i].kagitlar[j], w = KL.programlar[p].haftalar[i]; klCiz = true;
    const kutu = (q, k) => `<div class="kl-soru"><div class="kl-soru-m"><b>${k + 1})</b> ${esc(q.metin || q.soru)}</div>${q.fen ? satrancTahta(q, cevap, "43mm") : q.tahta2 ? `<div class="kl-ikili">${etkTahta(q.tahta, "27mm")}<span>→</span>${etkTahta(cevap ? q.tahta2C : q.tahta2, "27mm")}</div>` : q.tahta ? etkTahta(cevap && q.tahtaC || q.tahta, "43mm") : ""}<div class="kl-cizgi">${cevap ? `<b>${esc(q.cevap)}</b>` : esc(q.alt || "")}</div></div>`;
    const not = E.oyun === "Küre" ? " M yazan siyah taş mor, T yazan beyaz taş turuncudur." : "";
    const h = klKagit({ baslik: `${i + 1}. HAFTA · KÂĞIT ${j + 1}/10 · ${E.oyun.toLocaleUpperCase("tr")}: ${E.ad.toLocaleUpperCase("tr")}` + (cevap ? " · CEVAP ANAHTARI" : ""), yonerge: E.yonerge + not,
      bloklar: [{ t: "html", x: (E.oyun === "Equilibrio" ? eqGosterge() : "") + `<div class="${E.sorular.some((q) => q.tahta || q.fen) ? "kl-iki" : "kl-uc"}">${E.sorular.map(kutu).join("")}</div>` }] }, `${w.ad} · ${E.oyun}`);
    klCiz = false; return h;
  }
  const haftaKagitlari = (p, i, cevap) => (KH[p][i] ? KH[p][i].kagitlar.map((_, j) => haftaKagit(p, i, j, cevap)).join("") : "");
  const haftaGrup = (p) => (p === "SAT" ? "Satranç · Haftalık" : "Akıl Oyunları · Haftalık");
  function kuralKarti(oyun) {
    const K = KL.kurallar[oyun];
    return `<div class="sayfa"><div class="s-ust"><span>${esc(KL.okul)}</span><span>Kural kartı</span></div><h1 style="font-size:28pt">${esc(oyun)}</h1>
      ${K ? `<ol class="kl-kural">${K.map((k) => `<li>${esc(k)}</li>`).join("")}</ol>` : `<p style="font-size:14pt">Kurallar eklenecek.</p>`}
      <div class="s-alt"><span>Kaynak: TAZOF turnuva kuralları</span><span>Öğretmenler Odası · 2026-2027</span></div></div>`;
  }
  const siraSende = (ad) => sl("bilgi", `<div class="etiket">Şimdi sıra sende</div><h1>Kâğıdı çöz</h1><h2>${esc(ad)}</h2>`, `Şimdi sıra sende. Kâğıdı çöz: ${ad}.`);
  function etkSlayt(o, E, q, j) {
    const kutu = (a, b) => `<div class="kl-beyaz kl-cift" style="width:${q.tahta2 ? "min(44vh,40vw)" : "min(54vh,90vw)"}">${a}</div>`;
    const ciz = (t, t2) => !t ? "" : kutu(t2 ? `<div class="kl-ikili">${etkTahta(t, "45%")}<span>→</span>${etkTahta(t2, "45%")}</div>` : etkTahta(t, "100%"));
    return sl("bilgi", `<div class="etiket">Birlikte yapalım · ${esc(o)}: ${esc(E.ad)} · ${j + 1}/${E.birlikte.length}</div><div class="kl-slayt"><div class="soru-t">${ciz(q.tahta, q.tahta2)}</div>${q.tahtaC || q.tahta2C ? `<div class="cevap-t">${ciz(q.tahtaC || q.tahta, q.tahta2C)}</div>` : ""}
      <div><h2>${esc(q.metin)}</h2><details ontoggle="this.closest('.kl-slayt').classList.toggle('acik',this.open)"><summary>Cevabı göster</summary><p><b>${esc(q.cevap)}</b></p></details></div></div>`, q.metin);
  }
  // dokunarak etkinlik: kâğıt gerekmez, cevaplar q.do'dan denetlenir
  let dkoHafiza = null;
  const DKO = () => { if (dkoHafiza) return dkoHafiza;
    const KB = window.KULUP_BANKA || {}, KS2 = window.KULUP_BANKA_S || { sayfalar: [], haftalar: [] }, ban = (L, B) => L.map((e, i) => ({ ...e, dy: null, sorular: B[i] || e.sorular }));
    return dkoHafiza = { Pentago: ban(KE.Pentago, KB.Pentago || []), "Küre": ban(KE["Küre"], KB["Küre"] || []), "Satranç": ban(KE["Satranç"], KS2.sayfalar), "Satranç 50 Soru": window.KULUP_SATRANC_50 || [],
      "Akıl Oyunları · Haftalık": KH.AKIL.map((H, i) => ({ ad: `${i + 1}. hafta: ${KL.programlar.AKIL.haftalar[i].ad}`, yonerge: "Bu haftanın dokunmatik etkinlikleri. Öğrenci tahtaya gelir, dokunarak çözer, Doğru mu? ile kontrol eder.", sorular: H.dokun })),
      "Satranç · Haftalık": KH.SAT.map((H, i) => ({ ad: `${i + 1}. hafta: ${KL.programlar.SAT.haftalar[i].ad}`, yonerge: "Bu haftanın dokunmatik etkinlikleri. Öğrenci tahtaya gelir, dokunarak çözer, Doğru mu? ile kontrol eder.", sorular: H.dokun })) }; };
  const dkDurum = JSON.parse(localStorage.getItem("masa.dokun") || "{}");
  const DK_RESIM = { Pentago: "pentago", "Küre": "sekizgen", "Satranç": "at", "Satranç 50 Soru": "tac", "Akıl Oyunları · Haftalık": "zar", "Satranç · Haftalık": "takvim" };
  function dokunSayfa(oyun, no) {
    const O = DKO();
    if (oyun && O[oyun] && no !== undefined && no !== "" && O[oyun][+no]) return dokunEtkinlik(oyun, +no);
    if (oyun && O[oyun]) {
      $("#sahne").innerHTML = `${hero(DK_RESIM[oyun] || "dokun", esc(oyun), "Bir etkinliğe dokun.", `<a class="dugme" href="#dokun">‹ Oyunlar</a>`)}
        <div class="dk-izgara">${O[oyun].map((e, i) => { const d = dkDurum[oyun + i]; return `<a class="dk-kart${d ? " bitti" : ""}" href="#dokun/${encodeURIComponent(oyun)}/${i}"><b>${i + 1}</b><span>${esc(e.ad)}</span><small>${d ? `✓ ${d}` : dkDurum[oyun + i + "#"] ? `${dkDurum[oyun + i + "#"] + 1}. soruda kaldı` : `${dkSorular(e).length} soru`}</small></a>`; }).join("")}</div>`;
      return;
    }
    $("#sahne").innerHTML = `${hero("dokun", "Dokunarak Etkinlik", "Kâğıt yok, internet yok: öğrenci tahtaya gelir, dokunarak çözer, Doğru mu? ile kontrol eder.", "", "oruntu")}
      <div class="dk-izgara buyuk">${Object.keys(O).map((o) => `<a class="dk-kart" href="#dokun/${encodeURIComponent(o)}"><b>${resim(DK_RESIM[o] || "dokun", 64)}</b><span>${esc(o)}</span><small>${o === "Satranç 50 Soru" ? "Taş adları ve dizilişi düzelt" : `${O[o].length} etkinlik`}</small></a>`).join("")}
      <a class="dk-kart" href="#dokun-serbest"><b>${resim("satranc", 64)}</b><span>Serbest satranç tahtası</span><small>Taşları elle oynat</small></a></div>`;
  }
  function dkSorular(E) { // doğru-yanlış tablosu da dokunmatik soruya dönüşür
    const dil = (m) => m.replace("Halka çiz.", "Karelere dokun.").replace(" Çarpı koy.", " Taşlara dokun.").replace(" Beşliyi çiz.", "").replace(" Çizerek bul.", "").replace("Bilyeleri sağdaki boş tablaya çiz.", "Sağdaki tabloda çukura dokun: bir dokunuş siyah, iki beyaz, üç boş.").replace("karesine yıldız çiz.", "karesine dokun.").replace("Yıldız çiz.", "Köşeye dokun.").replace("Halka çiz, adını yaz.", "Karelere dokun.").replace("adını yaz", "").replace("Boş kareyi bul, eksik taşı yaz.", "Boş karelere dokun.");
    return [...E.sorular.map((q) => ({ ...q, metin: dil(q.metin || q.soru) })), ...(E.dy || []).map(([m, d]) => ({ metin: `Doğru mu, yanlış mı? ${m}`, cevap: d ? "Doğru" : "Yanlış", do: { alanlar: [{ ad: "Cevap", secenek: ["Doğru", "Yanlış"], dogru: d ? "Doğru" : "Yanlış" }] } }))];
  }
  function dokunEtkinlik(oyun, no) {
    const E = DKO()[oyun][no], Q = dkSorular(E), kayit = oyun + no + "#"; let i = dkDurum[kayit] || 0, ilk = 0, hata = false, dz = null, dzSec = null;
    if (i >= Q.length) i = 0;
    const sakla = () => { dkDurum[kayit] = i; localStorage.setItem("masa.dokun", JSON.stringify(dkDurum)); };
    const dzCiz = (kilit) => { $(".ct-tahta").innerHTML = satrancTahta({ fen: fenKur(dz), vurgu: dzSec ? [dzSec] : [] }, false) + ctIzgara(); if (kilit) $(".ct-iz").style.pointerEvents = "none"; };
    function tahtaCiz(q) {
      if (q.fen) return `<div class="ct-tahta">${satrancTahta(q, false)}${ctIzgara()}</div>`;
      if (q.tahta2) return `<div class="dk-cift"><div class="kl-beyaz">${etkTahta(q.tahta, "100%")}</div><span>→</span><div class="kl-beyaz dk-cizim">${dkCizim(q)}</div></div>`;
      if (q.tahta) return `<div class="kl-beyaz dk-tahta">${etkTahta({ ...q.tahta, dokun: !!(q.do.kare) }, "100%")}</div>`;
      return "";
    }
    const dkCizim = (q) => `<div class="dk-c3">${[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => `<button class="dk-c" data-c="${r}${c}"></button>`)).join("")}</div>`;
    function ciz() {
      const q = Q[i], A = q.do || {}; hata = false; dz = A.duzelt ? fenAc(q.fen) : null; dzSec = null;
      $("#sahne").innerHTML = `<div class="dk-ust"><a class="dugme" href="#dokun/${encodeURIComponent(oyun)}">‹ Liste</a><b>${esc(oyun)}: ${esc(E.ad)}</b><span>Soru ${i + 1} / ${Q.length}${i ? ` <button class="dugme kucuk" data-d="basa">Başa dön</button>` : ""}</span></div>
        <div class="dk-alan${q.tahta || q.fen ? "" : " yazi"}">${tahtaCiz(q)}<div class="dk-yan"><h2>${esc(q.metin)}</h2>${E.yonerge && i === 0 ? `<p class="not">${esc(E.yonerge)}</p>` : ""}
          ${(A.alanlar || []).map((a, j) => `<div class="dk-grup" data-g="${j}">${A.alanlar.length > 1 ? `<small>${esc(a.ad)}</small>` : ""}<div>${a.secenek.map((x) => `<button class="dugme" data-v="${esc(x)}">${esc(x)}</button>`).join("")}</div></div>`).join("")}
          ${A.kare && !A.kare.length ? `<p class="not">Alınan taş yoksa hiçbir yere dokunma, Doğru mu?'ya bas.</p>` : ""}
          <div class="dk-sonuc"></div><p class="dk-cv" hidden><b>${esc(q.cevap)}</b></p>
          <div class="dugmeler"><button class="dugme ana" data-d="kontrol">Doğru mu?</button><button class="dugme" data-d="cevap">Cevabı göster</button><button class="dugme" data-d="temizle">Temizle</button><button class="dugme" data-d="sonraki">Sonraki ›</button></div></div></div>`;
    }
    function bitir() {
      delete dkDurum[kayit]; dkDurum[oyun + no] = `${ilk}/${Q.length}`; localStorage.setItem("masa.dokun", JSON.stringify(dkDurum));
      $("#sahne").innerHTML = `<div class="dk-son"><h1>Aferin!</h1><p>${Q.length} sorunun ${ilk} tanesini ilk denemede bildiniz.</p><div class="dugmeler"><a class="dugme ana" href="#dokun/${encodeURIComponent(oyun)}">Etkinlik listesi</a>${DKO()[oyun][no + 1] ? `<a class="dugme" href="#dokun/${encodeURIComponent(oyun)}/${no + 1}">Sonraki etkinlik ›</a>` : ""}</div></div>`;
    }
    function dogruKareler(q) { return (q.do.kare || []); }
    function kontrol() {
      const q = Q[i], A = q.do, s = $(".dk-sonuc"); let tamam = true;
      const yaz = (m, c) => { s.textContent = m; s.className = "dk-sonuc " + c; };
      if (A.duzelt) tamam = fenKur(dz) === A.duzelt;
      if (A.cizim) { const dk = A.cizim.join(""), h = [...document.querySelectorAll(".dk-c")].map((b) => b.dataset.t || ".").join(""); tamam = dk === h; }
      if (A.kare) { const sec = [...document.querySelectorAll(".dk-k.sec,.ct-k.sec")].map((b) => b.dataset.k), dk = dogruKareler(q);
        document.querySelectorAll(".dk-k.sec,.ct-k.sec").forEach((b) => { b.classList.toggle("yanlis", !dk.includes(b.dataset.k)); });
        if (sec.length !== dk.length || sec.some((x) => !dk.includes(x))) tamam = false; }
      for (const [j, a] of (A.alanlar || []).entries()) { const b = document.querySelector(`[data-g="${j}"] .ana`); if (!b) return yaz("Önce cevabını seç.", "kotu"); if (b.dataset.v !== a.dogru) tamam = false; }
      if (tamam) { if (!hata) ilk++; hata = true; document.querySelectorAll(".dk-k.sec,.ct-k.sec").forEach((b) => { b.classList.remove("sec"); b.classList.add("dogru"); }); yaz("✓ Doğru!", "iyi"); }
      else { hata = true; yaz("✗ Tekrar dene.", "kotu"); }
    }
    function goster() {
      const q = Q[i], A = q.do; hata = true; $(".dk-cv").hidden = false;
      if (A.duzelt) { dz = fenAc(A.duzelt); dzSec = null; dzCiz(); }
      if (A.kare) { document.querySelectorAll(".dk-k,.ct-k").forEach((b) => { b.classList.remove("sec", "yanlis"); b.classList.toggle("dogru", A.kare.includes(b.dataset.k)); }); }
      (A.alanlar || []).forEach((a, j) => document.querySelectorAll(`[data-g="${j}"] button`).forEach((b) => b.classList.toggle("ana", b.dataset.v === a.dogru)));
      if (A.cizim) document.querySelectorAll(".dk-c").forEach((b) => { const t = A.cizim[+b.dataset.c[0]][+b.dataset.c[1]]; dkTas(b, t === "." ? "" : t); });
    }
    const dkTas = (b, t) => { b.dataset.t = t; b.className = "dk-c" + (t ? " t" + t : ""); };
    ciz();
    $("#sahne").onclick = (e) => {
      if (!location.hash.startsWith("#dokun/")) return;
      const t = e.target, d = t.dataset.d;
      if (dz && t.classList.contains("ct-k")) { // düzeltme: taşa, sonra gideceği kareye dokunulur; dolu karedeki taşla yer değişir
        const k = t.dataset.k;
        if (dzSec) { if (dzSec !== k) { const a = dz[dzSec], b = dz[k]; dz[k] = a; if (b) dz[dzSec] = b; else delete dz[dzSec]; } dzSec = null; }
        else if (dz[k]) dzSec = k;
        dzCiz(); $(".dk-sonuc").textContent = ""; return;
      }
      if (t.classList.contains("dk-k") || t.classList.contains("ct-k")) { t.classList.remove("yanlis", "dogru"); t.classList.toggle("sec"); $(".dk-sonuc").textContent = ""; return; }
      if (t.classList.contains("dk-c")) { dkTas(t, { "": "S", S: "B", B: "" }[t.dataset.t || ""]); return; }
      if (t.dataset.v !== undefined) { t.parentNode.querySelectorAll("button").forEach((b) => b.classList.toggle("ana", b === t)); $(".dk-sonuc").textContent = ""; return; }
      if (d === "kontrol") kontrol();
      if (d === "cevap") goster();
      if (d === "temizle") ciz();
      if (d === "basa") { i = 0; delete dkDurum[kayit]; sakla(); ciz(); }
      if (d === "sonraki") { if (++i < Q.length) { sakla(); ciz(); } else bitir(); }
    };
  }
  // akıllı tahta satrancı: öğrenci karelere dokunur, kenardaki düğmeyle kontrol edilir
  const KARELER = [..."87654321"].flatMap((r) => [..."abcdefgh"].map((c) => c + r));
  const ctIzgara = () => `<div class="ct-iz">${KARELER.map((k) => `<button class="ct-k" data-k="${k}" aria-label="${k}"></button>`).join("")}</div>`;
  function ctSlayt(q, j) {
    return sl("bilgi", `<div class="etiket">Birlikte yapalım · ${j + 1}/10</div><div class="kl-slayt ct" data-dogru='${q.isaret ? JSON.stringify(q.isaret) : ""}' data-sec="${esc(q.dogru || "")}">
      <div class="ct-tahta">${satrancTahta(q, false)}${ctIzgara()}</div>
      <div class="ct-yan"><h2>${esc(q.soru)}</h2>${q.secenek ? `<div class="dugmeler ct-secenek">${q.secenek.map((a) => `<button class="dugme" data-cs="${esc(a)}">${esc(a)}</button>`).join("")}</div>` : ""}
        <div class="dugmeler"><button class="dugme ana" data-ct="kontrol">Doğru mu?</button><button class="dugme" data-ct="cevap">Cevabı göster</button><button class="dugme" data-ct="temizle">Temizle</button></div>
        <div class="ct-sonuc"></div><p class="ct-cv" hidden><b>${esc(q.cevap)}</b></p></div></div>`, q.soru);
  }
  let serbest = null;
  function serbestSlayt() { return sl("bilgi", `<div class="etiket">Serbest tahta</div><div class="kl-slayt ct ct-serbest"><div class="ct-tahta">${satrancTahta({ fen: BASLA_FEN }, false)}${ctIzgara()}</div>
      <div class="ct-yan"><h2>Taşa dokun, sonra gideceği kareye dokun.</h2><p class="ct-sonuc"></p><div class="dugmeler"><button class="dugme" data-ct="basa">Başa dön</button><button class="dugme" data-ct="bos">Tahtayı boşalt</button></div></div></div>`, ""); }
  const BASLA_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";
  function fenAc(fen) { const T = {}; fen.split("/").forEach((sat, r) => { let c = 0; for (const ch of sat) { if (/\d/.test(ch)) c += +ch; else T["abcdefgh"[c++] + (8 - r)] = ch; } }); return T; }
  function fenKur(T) { return [..."87654321"].map((r) => { let s = "", b = 0; for (const c of "abcdefgh") { const t = T[c + r]; if (t) { if (b) s += b; b = 0; s += t; } else b++; } return s + (b || ""); }).join("/"); }
  function serbestCiz(ct, sec) {
    const t = ct.querySelector(".ct-tahta"); t.innerHTML = satrancTahta({ fen: fenKur(serbest), vurgu: sec ? [sec] : [] }, false) + ctIzgara();
  }
  $("#slayt").addEventListener("click", (e) => {
    const ct = e.target.closest(".ct"); if (!ct) return;
    const sonuc = ct.querySelector(".ct-sonuc"), yaz = (m, c) => { sonuc.textContent = m; sonuc.className = "ct-sonuc " + (c || ""); };
    const k = e.target.dataset.k, cs = e.target.dataset.cs, d = e.target.dataset.ct;
    if (ct.classList.contains("ct-serbest")) {
      serbest = serbest || fenAc(BASLA_FEN);
      if (d === "basa" || d === "bos") { serbest = d === "basa" ? fenAc(BASLA_FEN) : {}; ct.dataset.sec = ""; serbestCiz(ct); yaz(""); return; }
      if (!k) return;
      const s = ct.dataset.sec;
      if (s) { if (s !== k) { serbest[k] = serbest[s]; delete serbest[s]; } ct.dataset.sec = ""; serbestCiz(ct); yaz(`Kare: ${k}`); }
      else if (serbest[k]) { ct.dataset.sec = k; serbestCiz(ct, k); yaz(`Seçili kare: ${k}`); } else yaz(`Kare: ${k}`);
      return;
    }
    if (k) { e.target.classList.remove("yanlis", "dogru"); e.target.classList.toggle("sec"); yaz(""); return; }
    if (cs) { ct.querySelectorAll("[data-cs]").forEach((b) => b.classList.toggle("ana", b === e.target)); yaz(""); return; }
    if (!d) return;
    const dk = ct.dataset.dogru ? JSON.parse(ct.dataset.dogru) : null, kareler = [...ct.querySelectorAll(".ct-k")];
    if (d === "temizle") { kareler.forEach((b) => b.classList.remove("sec", "yanlis", "dogru")); ct.querySelectorAll("[data-cs]").forEach((b) => b.classList.remove("ana")); ct.querySelector(".ct-cv").hidden = true; yaz(""); }
    if (d === "cevap") { ct.querySelector(".ct-cv").hidden = false; if (dk) kareler.forEach((b) => { b.classList.remove("sec", "yanlis"); b.classList.toggle("dogru", dk.includes(b.dataset.k)); }); if (ct.dataset.sec) ct.querySelectorAll("[data-cs]").forEach((b) => b.classList.toggle("ana", b.dataset.cs === ct.dataset.sec)); }
    if (d === "kontrol") {
      if (ct.dataset.sec) { const a = ct.querySelector("[data-cs].ana"); if (!a) return yaz("Önce bir cevap seç."); return a.dataset.cs === ct.dataset.sec ? yaz("✓ Doğru!", "iyi") : yaz("✗ Yanlış. Tekrar dene.", "kotu"); }
      const secili = kareler.filter((b) => b.classList.contains("sec")).map((b) => b.dataset.k);
      const fazla = secili.filter((x) => !dk.includes(x)), eksik = dk.filter((x) => !secili.includes(x));
      kareler.forEach((b) => { if (fazla.includes(b.dataset.k)) b.classList.add("yanlis"); });
      if (!fazla.length && !eksik.length) { kareler.forEach((b) => { if (secili.includes(b.dataset.k)) { b.classList.remove("sec"); b.classList.add("dogru"); } }); yaz("✓ Doğru!", "iyi"); }
      else yaz(fazla.length ? `✗ ${fazla.length} kare yanlış. Tekrar dene.` : `Biraz daha: ${eksik.length} kare eksik.`, "kotu");
    }
  });
  function kulupSlaytlari(p, i) {
    const P = KL.programlar[p], w = P.haftalar[i], t = kulupTarih(i), S = [];
    S.push(sl("kapak", `<div class="etiket">${tarihYaz(t)} · ${esc(P.ad)} · ${i + 1}. hafta</div><h1>${esc(w.ad)}</h1><div class="kapak-alt"><span>${esc(KL.okul)}</span></div>`, `${P.ad} kulübüne hoş geldiniz. Bugünkü konumuz: ${w.ad}.`));
    S.push(sl("bilgi", `<div class="etiket">Bugün ne öğreneceğiz?</div><h2>${esc(w.hedef || w.amac)}</h2>`, w.hedef || w.amac));
    (w.kuralKart || []).forEach((o) => {
      const R = KL.tazof[o];
      if (!R) { const K = KL.kurallar[o]; if (K) S.push(sl("liste", `<div class="etiket">${esc(o)} · Kurallar</div><ul>${K.map((k) => `<li>${esc(k)}</li>`).join("")}</ul>`, `${o} kuralları. ` + K.join(" "))); return; }
      for (let j = 0, top = Math.ceil(R.length / 3); j < top; j++) { const P = R.slice(j * 3, j * 3 + 3);
        S.push(sl("liste", `<div class="etiket">${esc(o)} · ${esc(KL.tazofKaynak)} · ${j + 1}/${top}</div><ul class="kl-madde">${P.map(([n, k]) => `<li><b>Madde ${n}.</b> ${esc(k)}</li>`).join("")}</ul>`, P.map(([, k]) => k).join(" "))); }
    });
    (w.video || []).filter((v) => v.src).forEach((v) => S.push(sl("bilgi", `<div class="etiket">Video</div><h2 style="margin-bottom:12px">${esc(v.ad)}</h2><video src="${v.src}" controls playsinline style="max-height:62vh;max-width:100%;border-radius:12px;background:#000"></video>`, "")));
    (w.video || []).filter((v) => v.ytid).forEach((v) => S.push(sl("video", `<div class="etiket">Video</div><h2>${esc(v.ad)}</h2>${videoKart({ id: v.ytid, ad: v.ad, kanal: v.kanal || "" })}`, "")));
    (w.video || []).filter((v) => v.yt).forEach((v) => S.push(sl("bilgi", `<div class="etiket">Video</div><h2>${esc(v.ad)}</h2><p><a class="dugme ana" href="${v.yt}" target="_blank" rel="noopener">YouTube'da aç ↗</a></p>`, "")));
    if (p === "SAT") { S.splice(2, 0, serbestSlayt()); (KT[i] || []).forEach((q, j) => S.push(ctSlayt(q, j))); if (KT[i]) S.push(siraSende("Alıştırma kâğıdı")); }
    (w.etk || []).forEach(([o, e]) => { const E = KE[o][e]; if (!E.birlikte.length) return; E.birlikte.forEach((q, j) => S.push(etkSlayt(o, E, q, j))); S.push(siraSende(`${o}: ${E.ad}`)); });
    if (KH[p] && KH[p][i]) S.push(sl("bilgi", `<div class="etiket">Tahtada dokunarak çöz</div><h1>${KH[p][i].dokun.length} dokunmatik soru</h1><p>Sırayla tahtaya gelin, dokunarak çözün, “Doğru mu?” ile kontrol edin.</p><p><button class="dugme ana" data-dokun-git="${esc(haftaGrup(p))}/${i}">☝ Dokunmatik etkinliği aç</button></p>`, "Şimdi tahtada dokunarak çözeceğiz."));
    S.push(sl("bilet", `<div class="etiket">Çıkış bileti</div><div class="bilet"><div><b>3</b><p>Bugün öğrendiğim üç şey</p></div><div><b>2</b><p>Zorlandığım iki şey</p></div><div><b>1</b><p>Haftaya denemek istediğim bir şey</p></div></div>`, "Çıkış bileti: bugün öğrendiğin üç şeyi, zorlandığın iki şeyi ve haftaya denemek istediğin bir şeyi söyle."));
    return S;
  }
  function kulupSayfa(p, sec) {
    p = KL.programlar[p] ? p : "AKIL";
    const P = KL.programlar[p], simdi = kulupSimdi();
    $("#sahne").innerHTML = `${hero("grup", `Çocuk Kulübü · ${esc(P.ad)}`, `${esc(KL.okul)} · Her Cumartesi ${esc(P.blok)}: ${P.saatler.map(([s, d]) => `${s} ${d}`).join(" · ")} · Öğretmen: ${esc(P.ogretmen)}`, "", p === "SAT" ? "at" : "zar")}
      <div class="kl-ust"><div class="sekmeler" role="tablist">${Object.entries(KL.programlar).map(([k, v]) => `<a role="tab" class="dugme kucuk${k === p ? " ana" : ""}" href="#kulup/${k}">${esc(v.ad)}</a>`).join(" ")}</div>
      <div class="dugmeler kl-baski" role="group" aria-label="Baskı rengi"><b>Baskı:</b><button class="dugme kucuk" data-kl-renk="renkli">Renkli</button><button class="dugme kucuk" data-kl-renk="sb">Siyah-beyaz</button>${haftaCevapVar(p, simdi) ? `<button class="dugme kucuk ce-dugme" data-kl-ce="${simdi}">📺 Yapılan etkinliklerin cevap anahtarı · büyük ekran</button>` : ""}</div></div>
      <div class="iki-sutun"><div>${P.haftalar.map((w, i) => { const t = kulupTarih(i);
        return `<div class="kart gun-kart ${i === simdi ? "canva-simdi" : ""} ${w.bekliyor ? "gecmis" : ""}" id="kl${i}" style="margin-bottom:14px">
          <div class="gun-tarih"><span class="rozet dunya">${i + 1}. hafta</span><b>${tarihYaz(t)} Cumartesi</b>${i === simdi ? '<span class="rozet tatil">BU HAFTA</span>' : ""}${w.bekliyor ? '<span class="rozet tatil">kurallar bekleniyor</span>' : ""}</div>
          <h2 style="margin:8px 0 4px">${esc(w.ad)}</h2><p style="margin:0 0 6px">${esc(w.amac)}</p>
          ${w.oyunsuz ? `<p class="not"><b>Bu hafta oyun takımı yok:</b> akıllı tahta ve çıktılarla işlenir.</p>` : ""}${(w.etk || []).length ? `<p class="not"><b>Kâğıtlar:</b> ${w.etk.map(([o, e]) => `${esc(o)} ${e + 1}: ${esc(KE[o][e].ad)}`).join(" · ")}</p>` : ""}
          ${w.oyunlar ? `<p class="not"><b>Oyunlar:</b> ${w.oyunlar.map(esc).join(", ")}</p>` : ""}${w.oyun ? `<p class="not"><b>Haftanın oyunu:</b> ${esc(w.oyun)}</p>` : ""}
          <details${i === simdi ? " open" : ""}><summary class="not" style="cursor:pointer">Öğretmen: ders akışı (${w.dersler.length} adım)</summary><ol>${w.dersler.map(([b, m]) => `<li><b>${esc(b)}:</b> ${esc(m)}</li>`).join("")}</ol></details>
          ${(w.video || []).length ? `<div class="kl-video">${w.video.map((v) => v.ytid ? `<figure>${videoKart({ id: v.ytid, ad: v.ad, kanal: v.kanal || "" })}</figure>` : v.src ? `<figure><video src="${v.src}" controls preload="metadata" playsinline></video><figcaption>${esc(v.ad)}</figcaption></figure>` : `<a class="dugme kucuk" href="${v.yt}" target="_blank" rel="noopener">▶ ${esc(v.ad)} ↗</a>`).join("")}</div>` : ""}
          <div class="dugmeler" style="margin-top:10px"><button class="dugme kucuk ana" data-kl-video="${i}">▶ Video olarak oynat</button>${haftaCevapVar(p, i) ? `<button class="dugme kucuk ce-dugme" data-kl-ce="${i}">📺 Cevap anahtarı · büyük ekran</button>` : ""}<button class="dugme kucuk" data-kl-sun="${i}">${p === "SAT" ? "♟ Tahtada çöz (10 soru)" : "Tahtada sun"}</button>
            ${p === "SAT" && KS[i] ? `<button class="dugme kucuk" data-kl-sat="${i}">Alıştırma kâğıdı</button><button class="dugme kucuk" data-kl-satc="${i}">Cevap anahtarı</button>` : ""}
            ${(w.kagitlar || []).map((k) => `<button class="dugme kucuk" data-kl-kag="${k}">Etkinlik kâğıdı: ${esc({ "pentago-tanis": "Pentago tanışma", "kure-tanis": "Küre tanışma", "kure-yakalama": "Küre yakalama" }[k])}</button><button class="dugme kucuk" data-kl-kagc="${k}">Cevap anahtarı</button>`).join("")}
            ${(w.pdf || []).map(([a, f]) => `<a class="dugme kucuk" href="${klPdf(f)}" data-kl-pdf="${f}" target="_blank" rel="noopener">${esc(a)} (PDF)</a>`).join("")}
            ${(w.etk || []).length ? `<button class="dugme kucuk" data-hf-etk="${i}">Bu haftanın kâğıtlarını yazdır (${w.etk.length})</button><button class="dugme kucuk" data-hf-etk="${i}" data-cv="1">Cevap anahtarları</button>` : ""}
            ${(w.kuralKart || []).map((o) => `<button class="dugme kucuk" data-kl-kural="${esc(o)}">Kural kartı: ${esc(o)}</button>`).join("")}</div>
          ${KH[p] && KH[p][i] ? `<div class="kl-paket"><b>Haftalık paket:</b> 10 etkinlik kâğıdı (${KH[p][i].kagitlar.map((k) => esc(k.oyun)).filter((x, j, a) => a.indexOf(x) === j).join(", ")}) · ${KH[p][i].dokun.length} dokunmatik soru
            <div class="dugmeler"><button class="dugme kucuk ana" data-hk="${i}">📄 10 kâğıdı yazdır</button><button class="dugme kucuk" data-hk="${i}" data-cv="1">Cevap anahtarı</button><a class="dugme kucuk ana" href="#dokun/${encodeURIComponent(haftaGrup(p))}/${i}">☝ Dokunmatik etkinlik (${KH[p][i].dokun.length})</a></div>
            <details><summary class="not" style="cursor:pointer">Kâğıtlar tek tek</summary><ol class="kl-etk">${KH[p][i].kagitlar.map((k, j) => `<li><span>${esc(k.oyun)}: ${esc(k.ad)}</span><button class="dugme kucuk" data-hk="${i}" data-j="${j}">Yazdır</button> <button class="dugme kucuk" data-hk="${i}" data-j="${j}" data-cv="1">Cevap</button></li>`).join("")}</ol></details></div>` : ""}</div>`; }).join("")}</div>
      <div><div class="kart odr-yan"><h3>${resim("saat", 28)}Ders saatleri</h3><table class="bilgi-tablo">${P.saatler.map(([s, d]) => `<tr><th>${s}</th><td>${d}</td></tr>`).join("")}</table>
        ${p === "SAT" ? "" : `<h3 style="margin-top:16px">${resim("kupa", 28)}TAZOF resmî turnuva kuralları</h3><p class="not">Kaynak: tazof.org.tr turnuva kuralları ve TAZOF'un YouTube kanalı (@Tumakiloyunlari). Videolar site içinde oynar.</p>
        ${Object.entries(TZ).map(([o, k]) => `<details class="tz-oyun"><summary style="cursor:pointer"><b>${esc(o)}</b> <small class="not">revizyon ${esc(k.revizyon)} · ${k.maddeler.length} madde${k.video ? " · video" : ""}</small></summary>
          ${k.video ? videoKart({ id: k.video, ad: `${o} oyunu turnuva kuralları`, kanal: "Tüm Akıl Oyunları (TAZOF)" }) : ""}
          <ol class="tz-madde">${k.maddeler.map(([n, m]) => `<li value="${n}">${esc(m)}</li>`).join("")}</ol>
          <div class="dugmeler"><button class="dugme kucuk" data-tz-bas="${esc(o)}">Kuralları yazdır</button><a class="dugme kucuk" href="${k.pdf}" target="_blank" rel="noopener">Resmî PDF ↗</a></div></details>`).join("")}`}
        <h3 style="margin-top:16px">Kurallar</h3>${(p === "SAT" ? [] : Object.keys(KL.kurallar)).map((o) => `<details><summary style="cursor:pointer"><b>${esc(o)}</b></summary>${KL.kurallar[o] ? `<ol style="padding-left:18px;font-size:.92rem">${KL.kurallar[o].map((k) => `<li>${esc(k)}</li>`).join("")}</ol>` : "<p class='not'>Kurallar eklenecek.</p>"}</details>`).join("")}
        ${p === "SAT" ? "" : ["Pentago", "Küre"].map((o) => `<h3 style="margin-top:16px">${esc(o)}: kural etkinlikleri</h3><p class="not">Siyah-beyaz baskıya göre çizildi. Her kâğıt bir ya da iki kuralı çalıştırır.</p><ol class="kl-etk">${KE[o].map((e, i) => `<li><span>${esc(e.ad)} <small>kural ${e.kurallar.join(", ")}</small></span><button class="dugme kucuk" data-etk="${esc(o)}" data-no="${i}">Yazdır</button> <button class="dugme kucuk" data-etk="${esc(o)}" data-no="${i}" data-cv="1">Cevap</button></li>`).join("")}</ol><div class="dugmeler"><button class="dugme kucuk" data-etk-tum="${esc(o)}">${KE[o].length} kâğıdı yazdır</button><button class="dugme kucuk" data-etk-tum="${esc(o)}" data-cv="1">${KE[o].length} cevap anahtarı</button></div>`).join("")}
        ${p === "SAT" ? `<p class="not">Satranç alıştırmalarının cevapları bilgisayarla tek tek doğrulandı. Videolar YouTube'da açılır; bağlantı dersi YouTube'da arar.</p><div class="dugmeler"><button class="dugme kucuk" data-kl-tum="SAT">12 haftanın alıştırmalarını yazdır</button><button class="dugme kucuk ana" data-kl-serbest>♟ Serbest satranç tahtası</button><a class="dugme kucuk ana" href="#dokun/${encodeURIComponent("Satranç 50 Soru")}">☝ 50 dokunmatik soru</a></div>` : `<p class="not">Videolar kendi kural videolarımız (@ankara_zeka_ve_bilim_akademisi). Slaytlardaki kurallar: ${esc(KL.tazofKaynak)}.</p>`}</div></div></div>`;
    const S = (i) => kulupSlaytlari(p, i), baslik = `Çocuk Kulübü · ${P.ad}`;
    document.querySelectorAll("[data-kl-video]").forEach((b) => b.onclick = () => sunumAc(S(+b.dataset.klVideo), 0, baslik, true, true));
    // yapılan haftalar (1. haftadan bu haftaya), cevabı olanlar
    const CG = P.haftalar.map((w, j) => ({ j, ad: `${j + 1}. hafta · ${w.ad}`, uret: () => haftaCevaplari(p, j) })).filter((g) => g.j <= Math.max(simdi, 0) && haftaCevapVar(p, g.j));
    document.querySelectorAll("[data-kl-ce]").forEach((b) => b.onclick = () => { const j = +b.dataset.klCe, k = CG.findIndex((g) => g.j === j);
      k >= 0 ? cevapEkran(CG, k, P.ad) : cevapEkran([{ ad: `${j + 1}. hafta`, uret: () => haftaCevaplari(p, j) }], 0, `${P.ad} · ${j + 1}. hafta`); });
    document.querySelectorAll("[data-kl-sun]").forEach((b) => b.onclick = () => sunumAc(S(+b.dataset.klSun), 0, baslik));
    document.querySelectorAll("[data-kl-sat]").forEach((b) => b.onclick = () => klBas(() => satrancKagit(+b.dataset.klSat, false)));
    document.querySelectorAll("[data-kl-satc]").forEach((b) => b.onclick = () => klBas(() => satrancKagit(+b.dataset.klSatc, true)));
    document.querySelectorAll("[data-kl-kag]").forEach((b) => b.onclick = () => klBas(() => kulupKagit(b.dataset.klKag, false)));
    document.querySelectorAll("[data-kl-kagc]").forEach((b) => b.onclick = () => klBas(() => kulupKagit(b.dataset.klKagc, true)));
    document.querySelectorAll("[data-tz-bas]").forEach((b) => b.onclick = () => { const o = b.dataset.tzBas, k = TZ[o];
      bas(`<div class="sayfa"><div class="s-ust"><span>${esc(KL.okul)}</span><span>TAZOF resmî turnuva kuralları · revizyon ${esc(k.revizyon)}</span></div><h1 style="font-size:22pt">${esc(o)} Turnuva Kuralları</h1><ol class="tz-madde baski">${k.maddeler.map(([n, m]) => `<li value="${n}">${esc(m)}</li>`).join("")}</ol><div class="s-alt"><span>Kaynak: tazof.org.tr</span><span>Öğretmenler Odası · 2026-2027</span></div></div>`); });
    document.querySelectorAll("[data-kl-kural]").forEach((b) => b.onclick = () => klBas(() => kuralKarti(b.dataset.klKural)));
    document.querySelectorAll("[data-kl-tum]").forEach((b) => b.onclick = () => klBas(() => KS.map((_, i) => satrancKagit(i, false)).join("")));
    document.querySelectorAll("[data-kl-serbest]").forEach((b) => b.onclick = () => { serbest = null; sunumAc([serbestSlayt()], 0, "Satranç tahtası"); });
    document.querySelectorAll("[data-hk]").forEach((b) => b.onclick = () => bas(b.dataset.j !== undefined ? haftaKagit(p, +b.dataset.hk, +b.dataset.j, !!b.dataset.cv) : haftaKagitlari(p, +b.dataset.hk, !!b.dataset.cv), true));
    document.querySelectorAll("[data-hf-etk]").forEach((b) => b.onclick = () => bas(P.haftalar[+b.dataset.hfEtk].etk.map(([o, e]) => etkKagit(o, e, !!b.dataset.cv)).join(""), true));
    document.querySelectorAll("[data-etk]").forEach((b) => b.onclick = () => bas(etkKagit(b.dataset.etk, +b.dataset.no, !!b.dataset.cv), true));
    document.querySelectorAll("[data-etk-tum]").forEach((b) => b.onclick = () => bas(KE[b.dataset.etkTum].map((_, i) => etkKagit(b.dataset.etkTum, i, !!b.dataset.cv)).join(""), true));
    document.querySelectorAll("[data-kl-renk]").forEach((b) => b.onclick = () => {
      klSB = b.dataset.klRenk === "sb"; localStorage.setItem("masa.kulupBaski", klSB ? "sb" : "renkli"); klRenkUygula();
    });
    klRenkUygula();
    const hedef = $("#kl" + (sec !== undefined && sec !== "" ? sec : simdi));
    if (hedef && (sec || simdi)) setTimeout(() => hedef.scrollIntoView({ block: "start" }), 50);
  }

  document.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => {
    const s = b.dataset.s;
    if (s === "kapat") sunumKapat();
    if (s === "kalem") { b.classList.toggle("acik"); $("#kalemTuval").classList.toggle("acik"); }
    if (s === "sil") tuvalSil();
    if (s === "zaman") miniZaman();
    if (s === "kura") miniKura();
  });

  // tahtaya yazma
  let ctx, ciziyor = false;
  function tuvalHazirla() {
    const c = $("#kalemTuval"); c.width = c.clientWidth; c.height = c.clientHeight; ctx = c.getContext("2d");
    ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue("--vurgu");
    c.onpointerdown = (e) => { ciziyor = true; ctx.beginPath(); ctx.moveTo(e.offsetX, e.offsetY); };
    c.onpointermove = (e) => { if (ciziyor) { ctx.lineTo(e.offsetX, e.offsetY); ctx.stroke(); } };
    c.onpointerup = c.onpointerleave = () => ciziyor = false;
  }
  function tuvalSil() { if (ctx) ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height); }

  // sunum içi mini zamanlayıcı / kura
  let miniT = null;
  function miniDur() { clearInterval(miniT); miniT = null; $("#sunumMini").hidden = true; }
  function miniZaman() {
    if (miniT) { miniDur(); return; }
    const secenek = [1, 2, 3, 5, 10]; let idx = 2, kalan = secenek[idx] * 60, calis = false;
    const m = $("#sunumMini"); m.hidden = false;
    const yaz = () => m.innerHTML = `${zamanYaz(kalan)}<small>${calis ? "dokun: duraklat" : "dokun: başlat · çift dokun: süre değiştir"}</small>`;
    m.onclick = () => { calis = !calis; yaz(); };
    m.ondblclick = () => { idx = (idx + 1) % secenek.length; kalan = secenek[idx] * 60; calis = false; yaz(); };
    miniT = setInterval(() => { if (calis && kalan > 0) { kalan--; if (!kalan) zil(); yaz(); } }, 1000); yaz();
  }
  function miniKura() {
    const liste = ogrenciler(); const m = $("#sunumMini"); m.hidden = false; clearInterval(miniT); miniT = null;
    if (!liste.length) { m.innerHTML = `Liste yok<small>Ayarlar ⚙ → öğrenci listesi</small>`; m.onclick = miniDur; return; }
    let n = 0; const t = setInterval(() => { m.innerHTML = esc(liste[Math.floor(Math.random() * liste.length)]) + "<small>seçiliyor…</small>"; if (++n > 14) { clearInterval(t); m.innerHTML = esc(kuraCek()) + "<small>dokun: kapat</small>"; } }, 80);
    m.onclick = miniDur; m.ondblclick = null;
  }

  // ---------- çalışma kâğıtları ----------
  function kagitSekme(ic, w, P) {
    let html = `<div class="parca-baslik"><h2 style="margin:0">Adım adım yönerge kartı</h2><span class="rozet">her hafta</span></div>
      <p class="not">Öğrencinin işaretleyerek ilerlediği tek sayfalık kart: büyük soru, adımlar, malzemeler, takıldığında ne yapacağı ve çıkış bileti.</p>
      <div class="dugmeler" style="margin-bottom:12px"><button class="dugme ana" id="yonergeBas">Yönerge kartını yazdır</button></div><div class="ekran-onizleme">${yonergeKarti(w, P)}</div>`;
    P.forEach((p, pi) => {
      html += `<div class="parca-baslik"><h2 style="margin:0">${esc(ARAYUZ.baslikYap(p.ad))}</h2><span class="rozet">${esc(p.kaynak)}</span></div>`;
      if (p.ozgun) {
        html += `<div class="dugmeler" style="margin-bottom:12px"><button class="dugme ana" data-bas-hepsi="${pi}">Tüm kâğıtları yazdır (yönerge kartı + ${p.ekler.length} sayfa)</button></div><div class="ekran-onizleme">${p.ekler.map((e, i) => kagitHTML(e, w, `Ek ${i + 1}`)).join("")}</div>`;
      } else if (p.pdf) {
        html += `<div class="dugmeler" style="margin-bottom:12px">${p.pdfEk ? `<a class="dugme ana" href="${p.pdfEk}" target="_blank">Yalnız ekleri aç / yazdır</a>` : ""}<a class="dugme ${p.pdfEk ? "" : "ana"}" href="${p.pdf}" target="_blank">Etkinliğin tamamını aç (PDF)</a></div>
          <div class="ek-liste">${p.ekler.map((e) => `<div class="ek-kart"><span class="ek-ad">${esc(e.ad)}</span><b>${esc(e.baslik || "Çalışma kâğıdı")}</b><span class="not">Kitap PDF sayfası ${e.sayfa}</span><a class="dugme kucuk" href="${e.pdf}#page=${e.sayfa - (p.sayfalar ? p.sayfalar[0] - 1 : 0)}" target="_blank">Aç</a></div>`).join("") || '<p class="not">Bu etkinlikte ayrı çalışma kâğıdı yok.</p>'}</div>`;
      }
    });
    html += `<div class="parca-baslik"><h2 style="margin:0">Her hafta kullanılabilir</h2></div><div class="dugmeler"><button class="dugme" id="biletBas">Çıkış bileti (6'lı, kes-dağıt)</button><button class="dugme" id="ozBas">Öz değerlendirme formu</button></div>`;
    ic.innerHTML = html;
    ic.querySelectorAll("[data-bas-hepsi]").forEach((b) => b.onclick = () => bas(yonergeKarti(w, P) + P[+b.dataset.basHepsi].ekler.map((e, i) => kagitHTML(e, w, `Ek ${i + 1}`)).join("")));
    $("#yonergeBas").onclick = () => bas(yonergeKarti(w, P));
    $("#biletBas").onclick = () => bas(biletSayfasi(w));
    $("#ozBas").onclick = () => bas(kagitHTML({ baslik: "ÖZ DEĞERLENDİRME FORMU", yonerge: `${w.etkinlik} etkinliğinde kendini değerlendir.`, bloklar: [{ t: "scale", items: w.kazanimlar.map((k) => k.replace(/^DEP\.\d+\.\d+\s*/, "")).concat(["Grubumla iş birliği yaptım.", "Fikirlerimi gerekçeleriyle açıkladım."]) }, { t: "lines", label: "Bu etkinlikte en çok zorlandığım:", n: 2 }, { t: "ticket" }] }, w, "Form"));
  }

  function kagitHTML(e, w, ekAd) {
    const ust = w ? `${w.no}. HAFTA · ${ekAd}` : ekAd;
    return `<div class="sayfa"><div class="s-ust"><span>${esc(ayar.okul || "BİLSEM")}${w ? " · " + esc(PD.planlar[plan].ad) : ""}</span><span>${esc(ust)}</span></div>
      <h1>${esc(e.baslik)}</h1>
      <div class="s-kimlik"><span>Adı Soyadı:</span><span>Grup:</span><span>Tarih:</span></div>
      ${e.yonerge ? `<div class="s-yonerge">${esc(e.yonerge)}</div>` : ""}
      ${(e.bloklar || []).map(blok).join("")}
      <div class="s-alt"><span>Öğrenci Çalışma Materyali</span><span>Öğretmenler Odası · 2026-2027</span></div></div>`;
  }

  function blok(b) {
    if (b.t === "p") return `<p>${esc(b.x)}</p>`;
    if (b.t === "html") return b.x;
    if (b.t === "adim") return `${b.baslik ? `<b>${esc(b.baslik)}</b>` : ""}<table class="s-adim">${b.items.map(([t, m], i) => `<tr><td class="s-adim-no">${i + 1}</td><td><b>${esc(t)}</b><br>${esc(m)}</td><td class="s-adim-k"></td></tr>`).join("")}</table>`;
    if (b.t === "boxes") return `<div class="s-kutular" style="grid-template-columns:repeat(${b.cols || 2},1fr)">${b.items.map((x) => `<div style="min-height:${b.h || 30}mm">${esc(x)}</div>`).join("")}</div>`;
    if (b.t === "lines") return `<div class="s-cizgi">${b.label ? `<b>${esc(b.label)}</b>` : ""}${"<i></i>".repeat(b.n || 3)}</div>`;
    if (b.t === "cards") return `<div class="s-kartlar ${b.blank ? "bos" : ""}">${b.items.map((x) => `<div>${esc(x)}</div>`).join("")}</div>`;
    if (b.t === "check") return `<ul class="s-kontrol">${b.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    if (b.t === "ticket") return `<div class="s-bilet"><div><b>3</b>Bugün öğrendiğim üç şey</div><div><b>2</b>İlginç bulduğum iki şey</div><div><b>1</b>Hâlâ merak ettiğim soru</div></div>`;
    if (b.t === "scale") return `<table class="s-olcek"><tr><th>İfade</th><th>😊 Evet</th><th>😐 Kısmen</th><th>🙁 Henüz değil</th></tr>${b.items.map((x) => `<tr><td>${esc(x)}</td><td></td><td></td><td></td></tr>`).join("")}</table>`;
    if (b.t === "grid") { let h = ""; for (let r = 0; r < b.n; r++) for (let c = 0; c < b.n; c++) h += `<span>${esc((b.marks || {})[r + "," + c] || "")}</span>`;
      return `<div class="s-izgara" style="grid-template-columns:repeat(${b.n},1fr);width:${b.n * 17}mm">${h}</div>`; }
    if (b.t === "table") {
      const rows = Array.isArray(b.rows) ? b.rows : Array.from({ length: b.rows || 4 }, () => []);
      return `<table><tr>${b.cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr>${rows.map((r) => `<tr>${b.cols.map((_, i) => `<td>${esc(r[i] || "")}</td>`).join("")}</tr>`).join("")}</table>`;
    }
    return "";
  }

  function kodKagitlari(k) {
    const asama = (a) => ["1 KÂĞIT", "2 TINKERCAD", "3 GERÇEK ARDUINO"].map((x, i) => (i <= a ? "■ " : "□ ") + x).join("   ");
    return [
      { baslik: `${k.ad} · KÂĞIT AŞAMASI`, yonerge: `${asama(0)} — ${k.kagit}`, bloklar: [
        { t: "table", cols: ["Malzeme", "Var mı?"], rows: k.malzeme.map((m) => [m]) },
        { t: "table", cols: ["Parça", "Arduino pini", "Kontrol"], rows: k.pinler },
        { t: "boxes", cols: 2, h: 62, items: ["Devre çizimim", "Algoritmam (akış şeması)"] },
        { t: "lines", label: `Büyük soru: ${k.soru}`, n: 2 }] },
      { baslik: `${k.ad} · TINKERCAD VE GERÇEK DEVRE`, yonerge: `${asama(2)} — ${k.tinker} Sonra: ${k.gercek}`, bloklar: [
        { t: "boxes", cols: 1, h: 34, items: ["Yapay zekâya yazdığım prompt (pinler, koşullar ve süreler açık olsun; kişisel bilgi yazma):"] },
        { t: "table", cols: k.test.cols, rows: k.test.rows },
        { t: "lines", label: "Karşılaştığım hata ve çözümüm:", n: 2 },
        { t: "lines", label: `Geliştir: ${k.gelistir}`, n: 2 },
        { t: "ticket" }] },
      ...(window.DEVRE ? DEVRE.kagit(k.no) : []),
      ...(window.DEVRE ? DEVRE.tahtaKagit(k.no) : [])
    ];
  }

  function biletSayfasi(w) {
    const bir = `<div style="border:1pt dashed #555;padding:4mm;height:88mm"><b>${w.no}. hafta · ${esc(w.etkinlik.slice(0, 44))}</b><div class="s-kimlik" style="grid-template-columns:1fr"><span>Adı:</span></div>${blok({ t: "ticket" })}</div>`;
    return `<div class="sayfa"><div style="display:grid;grid-template-columns:1fr 1fr;gap:0">${bir.repeat(6)}</div></div>`;
  }

  // ---------- proje formları (TEKNOFEST ve eTwinning) ----------
  // Öğrenci adları yalnızca bu cihazda (Ayarlar > grup öğrencileri) tutulur; site verisinde yok.
  const PF = window.PROJE_FORM || { projeler: [] };
  const PF_SATIR = [["durum", "Başvuru Durumu:"], ["no", "Başvuru No :"], ["ad", "Proje veya Başvurunun Adı:"], ["ozet", "Proje veya Buluş özeti:"], ["kategori", "Kategori :"], ["tarih", "Başvuru Tarihi:"], ["paydas", "Varsa Paydaşlar:"], ["ogr", "Proje Öğrencileri:"], ["danisman", "Proje Danışmanı:"]];
  const PF_GRUP = { D1: "Destek Eğitimi 1 grubu", D3: "Destek Eğitimi 3 grubu", IKI: "Destek Eğitimi 1 ve Destek Eğitimi 3 grupları", KOD: "Kodlama Atölyesi grubu" };
  const pfListe = (k) => String((ayar.gruplar[k] || {}).ogrenciler || "").split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean);
  const pfOgr = (P) => { const L = P.grup === "IKI" ? [...pfListe("D1"), ...pfListe("D3")] : pfListe(P.grup); return `${PF_GRUP[P.grup]}: ${L.length ? L.join(", ") : "(öğrenci adları Ayarlar'dan girilecek)"}`; };
  const pfDeger = (P, k) => (k === "ogr" ? pfOgr(P) : k === "danisman" ? PF.danisman : P[k]);
  const pfTablo = (P) => `<table class="pf-tablo">${PF_SATIR.map(([k, a]) => `<tr><th>${esc(a)}</th><td>${esc(pfDeger(P, k))}</td></tr>`).join("")}</table>`;
  function pfWord(P) { // Word'ün açtığı HTML belgesi (.doc)
    const h = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${esc(P.ad)}</title>
      <style>@page{size:21cm 29.7cm;margin:2cm}body{font-family:Calibri,Arial;font-size:11pt}table{border-collapse:collapse;width:100%}th,td{border:1px solid #000;padding:6pt;vertical-align:top;text-align:left}th{width:32%;font-weight:bold}</style></head>
      <body>${pfTablo(P).replace(' class="pf-tablo"', "")}</body></html>`;
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿", h], { type: "application/msword" }));
    a.download = `${P.tur}_${P.id}_Proje_Formu.doc`; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  // ---------- kâğıt kalem oyunları ----------
  // Veri büyük olduğu için yalnız bu sayfa açılınca yüklenir (js/kagit-kalem-veri.js; üreten: sinif_yap.py).
  let kkYukleniyor = null;
  function kkVeri() {
    if (window.KAGIT_KALEM) return Promise.resolve();
    if (!kkYukleniyor) kkYukleniyor = new Promise((tamam, hata) => {
      const s = document.createElement("script"); s.src = "js/kagit-kalem-veri.js";
      s.onload = tamam; s.onerror = () => { kkYukleniyor = null; s.remove(); hata(); }; document.head.append(s);
    });
    return kkYukleniyor;
  }
  const KK_DUZEY = ["", "Başlangıç", "Orta", "İleri"];
  const kkPdf = (ad) => `pdf/kagit-kalem/${ad}.pdf`;
  const kkIpucu = (q) => q.ipucu.length ? `<ol class="kk-ipucu">${q.ipucu.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : "";
  function kkSlaytlar(o) {
    const E = (t) => `<div class="etiket">${esc(o.ad)} · ${t}</div>`;
    const ikili = (cizim, yazi) => `<div class="kk-slayt"><div class="kk-cizim">${cizim}</div><div class="kk-yazi">${yazi}</div></div>`;
    const liste = (tur, t, L) => sl("liste", `${E(t)}<ul class="kk-${tur}">${L.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`, `${t}. ${L.join(" ")}`);
    return [
      sl("kapak", `<div class="etiket">Kâğıt Kalem Oyunları</div><h1>${esc(o.ad)}</h1><div class="kapak-alt"><span>${esc(o.beceri)}</span></div>`, `Bugünkü kâğıt kalem oyunumuz: ${o.ad}.`),
      sl("bilgi", `${E("Nereden geliyor?")}<h2 class="kk-orta">${esc(o.koken)}</h2>`, o.koken),
      sl("bilgi", E("Oyunun amacı") + ikili(o.ornek.cozum, `<p>${esc(o.mantik)}</p>`), o.mantik),
      liste("yap", "Nasıl oynanır?", o.yap), liste("yapma", "Bunlara dikkat!", o.yapma),
      sl("bilgi", E("Örnek bulmaca") + ikili(o.ornek.soru, `<h2>Birlikte çözelim</h2><p>${esc(o.ornek.not_ || "Sence nereden başlamalıyız?")}</p>${kkIpucu(o.ornek)}`), "Örnek bulmacayı birlikte çözelim. Sence nereden başlamalıyız?"),
      ...o.adim.map(([c, y], i) => sl("bilgi", E(`Çözüm · Adım ${i + 1} / ${o.adim.length}`) + ikili(c, `<p>${y}</p>`), duzMetin(y))),
      sl("bilgi", E("Örneğin çözümü") + ikili(o.ornek.cozum, `<h2>Bitti!</h2>${o.ornek.cevap ? `<p><b>Cevap: ${esc(o.ornek.cevap)}</b></p>` : ""}<p>Bütün kuralları tek tek kontrol edelim.</p>`), "Bulmacayı çözdük. Şimdi bütün kuralları tek tek kontrol edelim."),
      liste("yol", "Çözüm yolu", o.yol),
      sl("bilgi", E("Sıra sizde") + ikili(o.birlikte.soru, `<h2>Tahtaya kim gelmek ister?</h2><p>${esc(o.birlikte.not_ || "Her adımda nedenini söyle.")}</p>${kkIpucu(o.birlikte)}<div class="dusun" data-sayac="90">Düşünme süresi: 90 sn</div>`), "Sıra sizde. Önce sessizce düşünün, sonra tahtada birlikte çözelim."),
      sl("bilgi", E("Sıra sizde · Çözüm") + ikili(o.birlikte.cozum, `<h2>Çözüm</h2>${o.birlikte.cevap ? `<p><b>Cevap: ${esc(o.birlikte.cevap)}</b></p>` : ""}<p>Sen hangi kareden başladın? Neden?</p>`), "İşte çözüm. Sen hangi kareden başladın? Neden?"),
      liste("yol", "Kâğıda geçiyoruz", ["1. ve 2. bulmacayla ısın.", "Arka sayfada 3, 4, 5 ve yıldızlı 6. bulmacayı çöz.", "Bitirince arkadaşınla karşılaştır; farklı çıkan yerde kuralı oku.", "Erken bitirdiysen usta kâğıdını iste."]),
      sl("bilet", `<div class="etiket">Çıkış bileti</div><div class="bilet"><div><b>1</b><p>Oyunun en önemli kuralı</p></div><div><b>2</b><p>İlk baktığım yer</p></div><div><b>3</b><p>Arkadaşıma vereceğim taktik</p></div></div>`, "Çıkış bileti: Oyunun en önemli kuralını, ilk baktığın yeri ve arkadaşına vereceğin bir taktiği söyle.")];
  }
  function kagitSayfa(id) {
    if (!window.KAGIT_KALEM) $("#sahne").innerHTML = `<p class="not">Kâğıt kalem oyunları yükleniyor…</p>`;
    kkVeri().then(() => { if (location.hash.startsWith("#kagit")) kagitCiz(id); })
      .catch(() => { $("#sahne").innerHTML = `<div class="uyari">Oyunlar yüklenemedi. İnternet bağlantısını kontrol edip sayfayı yenileyin.</div>`; });
  }
  function kagitCiz(id) {
    const K = window.KAGIT_KALEM, o = K.find((x) => x.id === id);
    const dugmeler = (x, kucuk) => `<button class="dugme ${kucuk ? "kucuk" : ""} ana" data-kk-sun="${x.id}">Tahtada öğret</button><a class="dugme ${kucuk ? "kucuk" : ""}" href="${kkPdf(x.pdf)}" target="_blank" rel="noopener">Etkinlik kâğıdı</a>`;
    if (!o) {
      $("#sahne").innerHTML = `${hero("oruntu", "Kâğıt Kalem Oyunları", "Dünyadan 15 mantık bulmacası. Her oyun için tahtada adım adım anlatım, 40 dakikalık ders akışı ve siyah-beyaz basılan etkinlik kâğıdı var.", `<a class="dugme ana" href="${kkPdf("Tum_Kagitlar")}" target="_blank" rel="noopener">Bütün kâğıtlar (45 sayfa)</a><a class="dugme" href="${kkPdf("Cevap_Anahtari")}" target="_blank" rel="noopener">Cevap anahtarı</a>`)}
        <p class="not">Oyunlar önerilen öğretim sırasıyla dizildi. İlk derste Kaygan Buz ya da Balon ile Gülle ile başlayın; kuralları hareketle anlatılabiliyor.</p>
        ${[1, 2, 3].map((d) => `<h2 class="kk-bolum">${KK_DUZEY[d]}</h2><div class="kk-grid">${K.map((x, i) => x.duzey !== d ? "" : `<div class="kart kk-kart"><a class="kk-cizim" href="#kagit/${x.id}" aria-label="${esc(x.ad)} ders sayfası">${x.birlikte.soru}</a><h3><a href="#kagit/${x.id}">${i + 1}. ${esc(x.ad)}</a></h3><p>${esc(x.beceri)}</p><div class="dugmeler">${dugmeler(x, true)}<a class="dugme kucuk" href="#kagit/${x.id}">Ders akışı</a></div></div>`).join("")}</div>`).join("")}`;
    } else {
      const s = K[K.indexOf(o) + 1];
      const akis = [["5 dk", "Isınma (kâğıtsız)", o.isinma], ["7 dk", "Kurallar", "Tahtada sunumu açın. Amaç, “Nasıl oynanır?” ve “Bunlara dikkat!” slaytlarını okuyun; her kuralı bir öğrenci kendi cümlesiyle tekrar etsin."],
        ["8 dk", "Örnek çözüm", `Örneği adım adım ilerletin. Her adıma geçmeden önce “Sırada ne var, neden?” diye sorun.`], ["5 dk", "Sıra sizde", "Yeni bulmacayı öğrenciler tahtada çözsün. Kalem aracıyla (✎) çizimin üstüne yazılabilir. Çözüm bir sonraki slaytta."],
        ["12 dk", "Etkinlik kâğıdı", "1. sayfadaki iki bulmacayı herkes çözer. Arka sayfada zorluk biraz artar; yıldızlı 6. bulmaca en zorudur. Erken bitirene usta kâğıdını verin."], ["3 dk", "Kapanış", "Çıkış biletini sözlü alın: en önemli kural, ilk bakılan yer, arkadaşa bir taktik."]];
      $("#sahne").innerHTML = `${hero("oruntu", o.ad, o.mantik, `${dugmeler(o)}<a class="dugme" href="${kkPdf("Cevap_Anahtari")}#page=${K.indexOf(o) + 1}" target="_blank" rel="noopener">Cevaplar</a><a class="dugme" href="#kagit">Bütün oyunlar</a>`)}
        <div class="iki-sutun"><div>
          <div class="kart kk-ic"><h2>40 dakikalık ders akışı</h2><table class="kk-akis">${akis.map(([d, b, m]) => `<tr><td>${d}</td><td><b>${b}</b><br>${esc(m)}</td></tr>`).join("")}</table></div>
          <div class="kart kk-ic"><h2>Örnek çözüm</h2><div class="kk-adimlar">${[[o.ornek.soru, "<b>Soru.</b> " + esc(o.ornek.not_)], ...o.adim.map(([c, y], i) => [c, `<b>Adım ${i + 1}.</b> ${y}`]), [o.ornek.cozum, `<b>Çözüm.</b> ${esc(o.ornek.cevap)}`]].map(([c, y]) => `<div><div class="kk-cizim">${c}</div><p>${y}</p></div>`).join("")}</div>${kkIpucu(o.ornek)}</div>
        </div><div>
          <div class="kart kk-ic"><h3>Tahtada sorun</h3><ul>${o.sorular.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><h3>En sık hata</h3><p>${esc(o.hata)}</p><p><b>Ne yapmalı?</b> ${esc(o.cozum)}</p></div>
          <div class="kart kk-ic"><h3>Nasıl oynanır?</h3><ul class="kk-yap">${o.yap.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><h3>Dikkat!</h3><ul class="kk-yapma">${o.yapma.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
          <div class="kart kk-ic"><h3>İşe yarayan bilgiler</h3><ul>${o.bilgi.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><h3>Nereden geliyor?</h3><p>${esc(o.koken)}</p></div>
          ${s ? `<a class="dugme" href="#kagit/${s.id}">Sıradaki oyun: ${esc(s.ad)} ›</a>` : ""}
        </div></div>`;
    }
    document.querySelectorAll("[data-kk-sun]").forEach((b) => b.onclick = () => { const x = K.find((y) => y.id === b.dataset.kkSun); sunumAc(kkSlaytlar(x), 0, x.ad); });
  }

  function formlarSayfa() {
    const eksik = ["D1", "D3"].filter((k) => !pfListe(k).length);
    $("#sahne").innerHTML = `${hero("form", "Proje Formları", "TEKNOFEST ve eTwinning projelerimiz, indirilen “proje formu” düzeninde. Word olarak indirin, düzenleyin, yazdırın.", `<button class="dugme ana" id="pfTum">⬇ Tümünü Word olarak indir (${PF.projeler.length})</button><button class="dugme" id="pfBas">${ikon("yazdir", 20)}Tümünü yazdır</button>`)}
      ${eksik.length ? `<div class="uyari"><b>Öğrenci adları bu cihazda yok:</b> ${eksik.map((k) => PF_GRUP[k]).join(" ve ")}. Adları <a href="#" id="pfAyar">Ayarlar</a>'da grup öğrencileri kısmına virgülle yazın. Adlar yalnızca bu cihazda saklanır, internete yüklenmez.</div>` : `<p class="not">Öğrenci adları bu cihazın Ayarlar'ından alındı; internete yüklenmez.</p>`}
      <div class="pf-grid">${PF.projeler.map((P, i) => `<div class="kart pf-kart"><div class="gun-tarih"><span class="rozet ${P.tur === "TEKNOFEST" ? "milli" : "ab"}">${esc(P.tur)}</span><b>${esc(PF_GRUP[P.grup])}</b></div>
        <h2>${esc(P.ad)}</h2>${pfTablo(P)}<div class="dugmeler"><button class="dugme kucuk ana" data-pf-w="${i}">⬇ Word olarak indir</button><button class="dugme kucuk" data-pf-b="${i}">🖨 Yazdır / PDF</button></div></div>`).join("")}</div>`;
    const sayfa = (P) => `<div class="sayfa pf-sayfa"><div class="s-ust"><span>${esc(ayar.okul || "Kahramankazan BİLSEM")}</span><span>${esc(P.tur)} proje formu</span></div>${pfTablo(P)}</div>`;
    document.querySelectorAll("[data-pf-w]").forEach((b) => b.onclick = () => pfWord(PF.projeler[+b.dataset.pfW]));
    document.querySelectorAll("[data-pf-b]").forEach((b) => b.onclick = () => bas(sayfa(PF.projeler[+b.dataset.pfB])));
    $("#pfTum").onclick = () => PF.projeler.forEach((P, i) => setTimeout(() => pfWord(P), i * 600));
    $("#pfBas").onclick = () => bas(PF.projeler.map(sayfa).join(""));
    if ($("#pfAyar")) $("#pfAyar").onclick = (e) => { e.preventDefault(); ayarAc(); };
  }

  // ---------- pano: okul ve sınıf panoları için A4 afiş sayfaları ----------
  const PANO_TUR = [["hafta", "Haftanın panosu", "★"], ["pentago", "Pentago", "◉"], ["kure", "Küre", "●"], ["kodlama", "Kodlama Atölyesi", "⚡"], ["etwinning", "eTwinning projelerimiz", "✉"]];
  const pBas = (renk, ust, baslik, alt) => `<div class="pn-bant" style="--pn:${renk}"><small>${esc(ust)}</small><h1>${esc(baslik)}</h1>${alt ? `<p>${esc(alt)}</p>` : ""}</div>`;
  const pAyak = (not) => `<div class="pn-ayak"><span>${esc(KL.okul)} · ${esc(ayar.okul || "")}</span><span>${esc(not || "Öğretmenler Odası · 2026-2027")}</span></div>`;
  const pSayfa = (ic, cls) => `<div class="sayfa pano ${cls || ""}">${ic}</div>`;
  const pKutu = (baslik, ic, renk) => `<div class="pn-kutu" style="--pn:${renk || "#2f6f9f"}"><h3>${esc(baslik)}</h3>${ic}</div>`;
  const pSayi = (L, renk) => `<div class="pn-sayilar" style="--pn:${renk}">${L.map(([n, a]) => `<div><b>${esc(String(n))}</b><span>${esc(a)}</span></div>`).join("")}</div>`;
  const pCevaplar = (L) => `<div class="pn-cevap"><b>Cevaplar</b> (önce kendin çöz!)<div>${L.map((c, i) => `<span>${i + 1}) ${esc(c)}</span>`).join("")}</div></div>`;
  function pBulmaca(Q, renk, n) { // tahtalı sorulardan ilk n tanesi
    const S = Q.filter((q) => q.tahta || q.fen).slice(0, n);
    return { html: `<div class="pn-bulmaca" style="--pn:${renk}">${S.map((q, i) => `<div><div class="pn-no">${i + 1}</div>${q.fen ? satrancTahta(q, false, "100%") : etkTahta(q.tahta, "100%")}<p>${esc(q.metin.replace(" Halka çiz.", "").replace(" Çarpı koy.", ""))}</p></div>`).join("")}</div>`, cevap: S.map((q) => q.cevap) };
  }
  const besliSay = () => { let n = 0; for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) for (const [a, b] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const r2 = r + 4 * a, c2 = c + 4 * b; if (r2 >= 0 && r2 < 6 && c2 >= 0 && c2 < 6) n++; } return n; };
  const pt6 = (satir, m) => ({ tur: "p", s: satir, m: m || [] });

  function panoHafta(p, i) {
    const P = KL.programlar[p], w = P.haftalar[i], H = KH[p] && KH[p][i], renk = p === "SAT" ? "#3b3f8f" : ["#d9480f", "#0b7285", "#5f3dc4", "#2b8a3e"][i % 4];
    const oyunlar = (w.oyunlar && w.oyunlar.length ? w.oyunlar : ["Satranç"]);
    const kural = oyunlar.flatMap((o) => (KL.kurallar[o] || []).slice(0, oyunlar.length > 2 ? 2 : oyunlar.length > 1 ? 3 : 5).map((k) => [o, k]));
    const B = H ? pBulmaca(H.kagitlar.slice().reverse().flatMap((k) => k.sorular), renk, 3) : { html: "", cevap: [] };
    return pSayfa(`${pBant(renk, `${P.ad} · ${i + 1}. hafta · ${tarihYaz(kulupTarih(i))}`, w.ad, w.hedef || w.amac)}
      <div class="pn-iki">${pKutu("Bu hafta neler yaptık?", `<ul>${w.dersler.map(([b]) => `<li>${esc(b.replace(/\s*\(\d+ dk\)/, ""))}</li>`).join("")}</ul>`, renk)}
        ${pKutu(kural.length ? "Kuralları hatırla" : "Hatırla", kural.length ? `<ol>${kural.map(([o, k]) => `<li>${oyunlar.length > 1 ? `<b>${esc(o)}:</b> ` : ""}${esc(k)}</li>`).join("")}</ol>` : `<p>${esc(w.amac)}</p>`, renk)}</div>
      ${B.html ? `<h2 class="pn-h2" style="--pn:${renk}">Haftanın bulmacaları</h2>${B.html}${pCevaplar(B.cevap)}` : ""}
      ${pAyak(`Çocuk Kulübü · ${P.blok}`)}`);
  }
  const pBant = pBas;

  function panoPentago() {
    const R = "#d9480f", E = (KE.Pentago || []), bos = Array(6).fill("......");
    const koy = pt6(["......", "..S...", "......", "...B..", "......", "......"], [[2, 3, "*"]]);
    const cevir = { tur: "p3", s: ["S..", ".B.", "..S"] }, cevir2 = { tur: "p3", s: ["..S", ".B.", "S.."] };
    const bes = pt6(["......", "SSSSS.", "..B...", ".B..B.", "...B..", "......"], [[1, 0, "o"], [1, 1, "o"], [1, 2, "o"], [1, 3, "o"], [1, 4, "o"]]);
    const adim = (n, b, t) => `<div class="pn-adim"><div class="pn-no">${n}</div>${t}<p>${b}</p></div>`;
    const S1 = pSayfa(`${pBant(R, "Çocuk Kulübü · Akıl Oyunları", "PENTAGO", "Bilyeni koy, tablayı çevir, beşi yan yana diz!")}
      <div class="pn-adimlar">${adim(1, "<b>Bilyeni koy.</b> Boş bir çukura bir bilye koy. Siyah başlar.", etkTahta(koy, "100%"))}
        ${adim(2, "<b>Bir tablayı çevir.</b> Dört tabladan birini 90° çevir: saat yönünde ↻ ya da tersine ↺.", `<div class="pn-cevir">${etkTahta(cevir, "45%")}<span>↻</span>${etkTahta(cevir2, "45%")}</div>`)}
        ${adim(3, "<b>Beşi yan yana diz.</b> Yatay, dikey ya da çapraz 5 bilye dizen kazanır.", etkTahta(bes, "100%"))}</div>
      ${pSayi([[36, "çukur"], [4, "tabla"], [besliSay(), "farklı beşli çizgisi"], [8, "çevirme seçeneği (4 tabla × 2 yön)"]], R)}
      <div class="pn-iki">${pKutu("Altın kurallar", `<ul><li>Bilyeyi koyunca 5 olduysa oyun biter, tablayı çevirmezsin.</li><li>Çevirme sonunda ikinizin de 5'i varsa oyun berabere.</li><li>Yalnızca rakibin 5'ini yaparsan rakibin kazanır.</li><li>Bilyeni koyduğun an hamleni yapmış sayılırsın.</li></ul>`, R)}
        ${pKutu("Usta ipuçları", `<ul><li>Ortadaki 4 çukur (B2, E2, B5, E5) tablayla dönmez: güçlü yerlerdir.</li><li>Rakibin 4 bilyesi dizildiyse önce onu durdur.</li><li>İki ayrı yerden 5 tehdidi kur: rakip ikisini birden durduramaz.</li></ul>`, R)}</div>
      ${pAyak("Kaynak: TAZOF Pentago Turnuva Kuralları")}`);
    const Q = [...(E[4] ? E[4].birlikte || [] : []), ...(E[7] ? E[7].birlikte || [] : []), ...(E[9] ? E[9].birlikte || [] : []), ...(E[11] ? E[11].birlikte || [] : [])];
    const B = pBulmaca(Q, R, 6);
    const S2 = pSayfa(`${pBant(R, "Pentago · Bulmaca köşesi", "Sen çöz, pano kazansın!", "Her hafta bir bulmaca seç, çözümünü kâğıda yaz ve kutuya at.")}${B.html}${pCevaplar(B.cevap)}
      ${pKutu("Pentago sözlüğü", `<div class="pn-sozluk"><span><b>Tabla:</b> 3 × 3'lük dönen parça</span><span><b>Çukur:</b> bilyenin konduğu yer</span><span><b>↻ / ↺:</b> saat yönü / tersi</span><span><b>Çift tehdit:</b> aynı anda iki 5 hazırlığı</span></div>`, R)}${pAyak("Bulmacaların cevapları bilgisayarla doğrulandı")}`);
    return S1 + S2;
  }

  function panoKure() {
    const R = "#5f3dc4", E = KE["Küre"] || [];
    const bas_ = { tur: "k", s: ["TTTTTTM", ".......", ".......", ".......", ".......", ".......", "TMMMMMM"], m: [[0, 6, "o"], [6, 0, "o"]] };
    const kut = (b, c) => `<div class="pn-adim"><div class="pn-no">${c[0]}</div>${etkTahta(b, "100%")}<p>${c[1]}</p></div>`;
    const yak = (E[6] && E[6].birlikte && E[6].birlikte[0]) || (E[6] && E[6].sorular[0]);
    const dort = (E[5] && E[5].birlikte && E[5].birlikte[0]) || (E[5] && E[5].sorular[0]);
    const S1 = pSayfa(`${pBant(R, "Çocuk Kulübü · Akıl Oyunları", "KÜRE", "Sıkıştır, yakala, dörtlüye düşme!")}
      <div class="pn-adimlar">${kut(bas_, [1, "<b>Diziliş:</b> Herkesin 7 taşı var. Halkalı taşlar <b>ajan taş</b>: morun solunda ve turuncunun sağında rakip renkten birer taş."])}
        ${yak ? kut(yak.tahtaC || yak.tahta, [2, "<b>Sıkıştır ve al:</b> Rakip taşı kendi iki taşının arasına al. Arada kalanların hepsi alınır."]) : ""}
        ${dort ? kut(dort.tahta, [3, "<b>Dörtlü yasağı:</b> Kendi taşların yatay, dikey ya da çapraz dörtlü olamaz; arada boşluk olsa bile."]) : ""}</div>
      ${pSayi([[49, "kare (7 × 7)"], [7, "taş her oyuncuya"], [8, "sıkıştırma yönü"], [4, "taş alan kazanır"]], R)}
      <div class="pn-iki">${pKutu("Nasıl hareket eder?", `<ul><li>Oyuna <b>mor</b> başlar.</li><li>Başlangıç sırasındaki taş yalnızca <b>ileri ya da çapraz</b> 1 kare gider.</li><li>Ortadaki taş <b>ileri, geri ya da çapraz</b> 1 kare gider; yana gidilmez.</li><li>Sıradan çıkan taş bir daha başlangıç sırasına dönemez.</li></ul>`, R)}
        ${pKutu("Unutma!", `<ul><li>Kendi isteğinle iki rakibin arasına girersen seni alamazlar.</li><li>Rakibin başlangıç sırasında aynı anda tek taşın olabilir.</li><li>Dokunduğun taşı oynamak zorundasın.</li></ul>`, R)}</div>
      ${pAyak("Kaynak: TAZOF Küre Turnuva Kuralları")}`);
    const Q = [6, 7, 8, 9, 3].flatMap((t) => (E[t] && E[t].birlikte) || []);
    const B = pBulmaca(Q, R, 6);
    const S2 = pSayfa(`${pBant(R, "Küre · Bulmaca köşesi", "Hangi taşlar alınır?", "M yazan taş mor, T yazan taş turuncudur.")}${B.html}${pCevaplar(B.cevap)}${pAyak("Bulmacaların cevapları bilgisayarla doğrulandı")}`);
    return S1 + S2;
  }

  function devre(k) { // bağlantı şeması: gerçek Uno görünümü (yoksa basit şema)
    if (window.DEVRE && DEVRE.var(k.no)) return DEVRE.svg(DEVRE.H[k.no][0], { cls: "baski" });
    const L = k.pinler || [], h = Math.max(150, 40 + L.length * 44);
    let s = `<svg class="pn-devre" viewBox="0 0 460 ${h}"><rect x="10" y="10" width="140" height="${h - 20}" rx="10" fill="#0b7285"/><text x="80" y="38" text-anchor="middle" fill="#fff" font-size="16" font-weight="700">ARDUINO</text>`;
    L.forEach(([a, pin], j) => { const y = 66 + j * 44;
      s += `<rect x="118" y="${y - 12}" width="32" height="24" rx="4" fill="#fff"/><text x="134" y="${y + 5}" text-anchor="middle" font-size="12" font-weight="700">${esc(pin)}</text><path d="M150 ${y}H270" stroke="${["#e8590c", "#2b8a3e", "#1971c2", "#c2255c"][j % 4]}" stroke-width="4"/><rect x="270" y="${y - 16}" width="180" height="32" rx="8" fill="#fff4e6" stroke="#e8590c"/><text x="360" y="${y + 5}" text-anchor="middle" font-size="12">${esc(a)}</text>`; });
    return s + "</svg>";
  }
  function panoKodlama() {
    const R = "#0b7285", w = PD.planlar.D1.haftalar.find((x) => bugun >= x.bas && bugun <= gunEkle(x.bit, 2)), H = KD.haftalar.filter((k) => !k.yok);
    const k = (w && H.find((x) => x.no === w.no)) || H.find((x) => !x.tamam) || H[0];
    const S1 = pSayfa(`${pBant(R, `${KD.ad} · her ${GUN_TAM[KD.gun] || "hafta"}`, "KODLAMA ATÖLYESİ", "Kâğıtta tasarla → Tinkercad'de dene → gerçek devreyi kur")}
      <div class="pn-surec">${[["✏️", "Kâğıt", "Devreyi ve algoritmayı çiz"], ["🖥️", "Tinkercad", "Sanal devrede dene"], ["🤖", "Yapay zekâ", "İyi bir prompt yaz, kodu satır satır anla"], ["🔌", "Gerçek devre", "Kur, test et, hatayı bul"]].map(([i, b, a], j) => `<div><span>${i}</span><b>${j + 1}. ${b}</b><small>${a}</small></div>`).join("")}</div>
      <h2 class="pn-h2" style="--pn:${R}">Bu haftanın projesi: ${esc(k.proje)}</h2>
      <div class="pn-iki">${pKutu("Bağlantı şeması", devre(k), R)}${pKutu("Öğrendiğimiz kavramlar", `<ul>${k.kavram.split(/,\s*/).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${k.soru ? `<p class="pn-soru">“${esc(k.soru)}”</p>` : ""}`, R)}</div>
      ${pSayi([[H.length, "haftalık proje"], [H.filter((x) => x.tamam).length, "tamamlanan"], [4, "aşama: kâğıt, Tinkercad, yapay zekâ, gerçek devre"]], R)}
      ${pAyak("Arduino · Tinkercad · yapay zekâ destekli kodlama")}`);
    const S2 = pSayfa(`${pBant(R, "Kodlama Atölyesi", "Yıl boyu projelerimiz", "Her hafta yeni bir sensör, yeni bir makine!")}
      <div class="pn-proje">${H.map((x) => `<div class="${x === k ? "simdi" : x.tamam ? "bitti" : ""}"><b>${x.no}. hafta</b><span>${esc(x.proje)}</span><small>${esc(x.kavram.split(",")[0])}</small></div>`).join("")}</div>
      ${pAyak("Turuncu kart: bu hafta · yeşil kart: tamamlandı")}`);
    return S1 + S2;
  }

  function panoEtwinning() {
    const R = "#1c7ed6", L = window.ETWINNING_PLAN || [];
    const ay = (d) => tarihYaz(iso(d));
    const kart = (p) => { const [en, tr] = p.ad.split(" (");
      return `<div class="pn-tw"><img src="img/pano/${p.id}.jpg" alt=""><img class="pn-logo" src="img/pano/${p.id}-logo.png" alt=""><div><h3>${esc((tr || "").replace(/\)$/, "") || en)}</h3><small>${esc(en)}</small><p>${esc(p.aciklama.split(". ").slice(0, 2).join(". "))}.</p><span class="pn-tarih">${ay(p.baslangic)} – ${ay(p.sonTarih)}</span></div></div>`; };
    const S1 = pSayfa(`${pBant(R, "Avrupa okullarıyla birlikte öğreniyoruz", "eTwinning PROJELERİMİZ", "8-16 yaş · İngilizce · Avrupa'dan ortak okullar")}
      <div class="pn-twler">${L.slice(0, 2).map(kart).join("")}</div>
      ${pKutu("eTwinning nedir?", `<p>eTwinning, Avrupa'daki okulların internet üzerinden birlikte proje yaptığı güvenli bir platformdur. Öğrenciler farklı ülkelerden arkadaşlarıyla takım olur, ortak ürünler hazırlar ve birbirinden öğrenir.</p>`, R)}${pAyak("eTwinning · European School Education Platform")}`);
    const S2 = pSayfa(`${pBant(R, "eTwinning projelerimiz", "Barış, sanat ve doğa için", "Projelerimizi TwinSpace'te takip edebilirsiniz.")}
      <div class="pn-twler">${L.slice(2).map(kart).join("")}</div>${pAyak("Görseller proje logolarıdır; öğrencilerimizin oylamasıyla güncellenecek")}`);
    return S1 + S2;
  }

  function panoSayfa(tur, no) {
    tur = PANO_TUR.some(([k]) => k === tur) ? tur : "hafta";
    const prog = no && no.startsWith("SAT") ? "SAT" : "AKIL", i = no ? Math.max(0, +(no.replace(/\D/g, "") || 1) - 1) : kulupSimdi();
    const html = tur === "pentago" ? panoPentago() : tur === "kure" ? panoKure() : tur === "kodlama" ? panoKodlama() : tur === "etwinning" ? panoEtwinning() : panoHafta(prog, Math.min(i, KL.programlar[prog].haftalar.length - 1));
    const haftaSec = tur === "hafta" ? `<select id="pnHafta" style="width:auto">${["AKIL", "SAT"].flatMap((p) => KL.programlar[p].haftalar.map((w, j) => `<option value="${p}${j + 1}" ${p === prog && j === i ? "selected" : ""}>${esc(KL.programlar[p].ad)} · ${j + 1}. hafta: ${esc(w.ad)}</option>`)).join("")}</select>` : "";
    $("#sahne").innerHTML = `${hero("pano", "Pano", "Okul ve sınıf panoları için hazır afişler. A4 yazdırın ya da yazdırırken kâğıt boyutunu A3 seçip büyük basın.")}
      <div class="dugmeler pano-sec">${PANO_TUR.map(([k, a, ik]) => `<a class="dugme kucuk${k === tur ? " ana" : ""}" href="#pano/${k}">${ik} ${esc(a)}</a>`).join("")}</div>
      <div class="dugmeler" style="margin-bottom:14px">${haftaSec}<button class="dugme ana" id="pnBas">${ikon("yazdir", 20)}Panoyu yazdır</button></div><div class="ekran-onizleme pn-onizleme">${html}</div>`;
    $("#pnBas").onclick = () => bas(html);
    if ($("#pnHafta")) $("#pnHafta").onchange = (e) => { location.hash = `pano/hafta/${e.target.value}`; };
  }

  // ---------- belirli gün ve haftalar ----------
  function gunKart(g) {
    const bas = iso(g.bas), bit = iso(g.bit), gecti = bit < bugun;
    const hafta = haftalar().find((w) => bas <= gunEkle(w.bit, 2) && bit >= w.bas);
    const etiket = { milli: "MEB belirli gün", ab: "Avrupa Birliği", dunya: "Uluslararası" }[g.tur];
    return `<div class="kart gun-kart ${g.tur} ${gecti ? "gecmis" : ""}" id="gun-${g.id}">
      <div class="gun-tarih"><span class="rozet ${g.tur}">${etiket}</span><b>${kisaTarih(bas, bit)}</b>${g.islenis ? `<span>· İşleniş: ${esc(g.islenis)}</span>` : ""}${hafta ? `<a href="#hafta/${hafta.no}">${hafta.no}. hafta</a>` : ""}${g.teyit === false ? '<span class="rozet tatil" title="Tarih resmî olarak duyurulduğunda kontrol edin">tarih teyit edilecek</span>' : ""}</div>
      <h3>${esc(g.ad)}</h3><p class="not">${esc(g.amac)} · ${esc(g.sure)}</p>
      <ol>${g.akis.map((a) => `<li>${esc(a)}</li>`).join("")}</ol>
      <div class="dugmeler"><button class="dugme kucuk ana" data-gun-bas="${g.id}">Çalışma kâğıdını yazdır</button><button class="dugme kucuk" data-gun-sun="${g.id}">Tahtada sun</button>${g.link ? `<a class="dugme kucuk" href="${g.link}" target="_blank" rel="noopener">Resmî sayfa ↗</a>` : ""}</div></div>`;
  }
  function gunKartBagla(k) {
    k.querySelectorAll("[data-gun-bas]").forEach((b) => b.onclick = () => { const g = GN.find((x) => x.id === b.dataset.gunBas); bas(kagitHTML(g.ek, null, g.ad)); });
    k.querySelectorAll("[data-gun-sun]").forEach((b) => b.onclick = () => {
      const g = GN.find((x) => x.id === b.dataset.gunSun);
      const S = [`<div class="etiket">${kisaTarih(iso(g.bas), iso(g.bit))}</div><h1>${esc(g.ad)}</h1><p>${esc(g.amac)}</p>`]
        .concat(g.akis.map((a, i) => `<div class="etiket">Adım ${i + 1}</div><h2>${esc(a)}</h2>`))
        .concat([`<div class="etiket">Çalışma kâğıdı</div><h2>${esc(g.ek.baslik)}</h2><div class="gorev-kutu"><p>${esc(g.ek.yonerge)}</p></div>`]);
      sunumAc(S, 0, g.ad);
    });
  }

  function gunlerSayfa(filtre, odak) { // odak: aramadan ya da zilden gelinen günün kartı
    const F = [["hepsi", "Tümü"], ["yaklasan", "Yaklaşanlar"], ["milli", "MEB belirli gün ve haftalar"], ["ab", "Avrupa Birliği"], ["dunya", "Uluslararası (BM, UNESCO…)"]];
    let liste = [...GN].sort((a, b) => a.bas.localeCompare(b.bas));
    if (filtre === "yaklasan") liste = liste.filter((g) => iso(g.bit) >= bugun).slice(0, 9);
    else if (filtre !== "hepsi") liste = liste.filter((g) => g.tur === filtre);
    let html = `${hero("ozelgun", "Belirli Gün ve Haftalar · Avrupa ve Dünya Takvimi", "MEB belirli gün ve haftaları, AB Kod Haftası, Güvenli İnternet Günü, Avrupa Robotik Haftası, Erasmus Günleri ve BM/UNESCO günleri. Her biri için 20-40 dakikalık etkinlik ve basılabilir çalışma kâğıdı var.", "", "dunya")}
      <div class="filtre">${F.map(([k, ad]) => `<button aria-pressed="${k === filtre}" data-f="${k}">${ad}</button>`).join("")}</div><div class="gun-grid">`;
    let ay = "";
    liste.forEach((g) => { const a = AYLAR[iso(g.bas).getMonth()] + " " + iso(g.bas).getFullYear(); if (a !== ay) { ay = a; html += `<div class="ay-ayrac ay-${iso(g.bas).getMonth()}">${ikon("ay")}${a}</div>`; } html += gunKart(g); });
    $("#sahne").innerHTML = html + "</div>";
    document.querySelectorAll("[data-f]").forEach((b) => b.onclick = () => location.hash = "gunler/" + b.dataset.f);
    gunKartBagla($("#sahne"));
    const kart = odak && $("#gun-" + odak);
    if (kart) { kart.classList.add("canva-simdi"); setTimeout(() => kart.scrollIntoView({ block: "start" }), 50); }
  }

  // ---------- tahta araçları ----------
  function araclarSayfa() {
    $("#sahne").innerHTML = `${hero("tahta", "Tahta Araçları", "Akıllı tahtada tam ekran kullanın: zamanlayıcı, kura, grup oluşturma ve puan tablosu. Kura, gruplar ve puanlar seçili grubun listesini kullanır.", "", "saat")}
      <div class="dugmeler grup-sec">${GRUP_PLAN.map((k) => `<button class="dugme ${k === plan ? "ana" : ""}" data-grup="${k}">${esc(grupAdi(k))} · ${ogrenciler(k).length} öğrenci</button>`).join("")}<button class="dugme" id="grupDuzenle">${ikon("ayar", 20)}Listeleri düzenle</button></div>
    <div class="araclar">
      <div class="kart"><h2>${resim("saat", 34)}Zamanlayıcı</h2><div class="sayac" id="zS">05:00</div><div class="ilerleme"><i id="zI"></i></div>
        <div class="dugmeler">${[1, 3, 5, 10, 15, 40].map((d) => `<button class="dugme kucuk" data-dk="${d}">${d} dk</button>`).join("")}</div>
        <div class="dugmeler" style="margin-top:10px"><button class="dugme ana" id="zB">Başlat</button><button class="dugme" id="zR">Sıfırla</button></div></div>
      <div class="kart"><h2>${resim("grup", 34)}Düşün · Eşleş · Paylaş</h2><div class="secilen" id="dAsama">Hazır</div><div class="sayac" id="dS" style="font-size:4rem">00:00</div>
        <p class="not">1 dk tek başına düşün → 2 dk eşinle konuş → 3 dk sınıfla paylaş</p><div class="dugmeler"><button class="dugme ana" id="dB">Başlat</button></div></div>
      <div class="kart"><h2>${resim("zar", 34)}Rastgele Öğrenci</h2><div class="secilen" id="kS">—</div>
        <div class="dugmeler"><button class="dugme ana" id="kB">Kura çek</button><button class="dugme" id="kR">Listeyi yenile</button><button class="dugme" id="kL">Listeyi düzenle</button></div>
        <p class="not" id="kN"></p></div>
      <div class="kart"><h2>${resim("sohbet", 34)}Grup Oluştur</h2><div class="dugmeler"><label style="display:flex;gap:8px;align-items:center">Grup sayısı <input id="gN" type="number" min="2" max="10" value="4" style="width:80px"></label><button class="dugme ana" id="gB">Grupları oluştur</button></div><div class="gruplar-cikti" id="gC"></div></div>
      <div class="kart"><h2>${resim("kupa", 34)}Grup Puan Tablosu</h2><div class="puanlar" id="pT"></div><div class="dugmeler" style="margin-top:10px"><button class="dugme" id="pS">Sıfırla</button></div></div>
      <div class="kart"><h2>${resim("tahta", 34)}Boş Tahta</h2><p class="not">Tam ekran yazı tahtası: beyin fırtınası, kelime bulutu, çizim.</p><button class="dugme ana" id="bT">Boş tahtayı aç</button></div>
    </div>`;
    document.querySelectorAll("[data-grup]").forEach((b) => b.onclick = () => planSec(b.dataset.grup));
    $("#grupDuzenle").onclick = ayarAc;
    // zamanlayıcı
    let top = 300, kalan = 300, t = null;
    const yaz = () => { $("#zS").textContent = zamanYaz(kalan); $("#zI").style.width = (kalan / top * 100) + "%"; $("#zS").classList.toggle("bitti", kalan === 0); };
    document.querySelectorAll("[data-dk]").forEach((b) => b.onclick = () => { clearInterval(t); t = null; top = kalan = b.dataset.dk * 60; $("#zB").textContent = "Başlat"; yaz(); });
    $("#zB").onclick = () => { if (t) { clearInterval(t); t = null; $("#zB").textContent = "Devam"; return; }
      $("#zB").textContent = "Duraklat"; t = setInterval(() => { if (kalan > 0) { kalan--; yaz(); if (!kalan) { zil(); clearInterval(t); t = null; $("#zB").textContent = "Başlat"; } } }, 1000); };
    $("#zR").onclick = () => { clearInterval(t); t = null; kalan = top; $("#zB").textContent = "Başlat"; yaz(); };
    yaz();
    // düşün eşleş paylaş
    $("#dB").onclick = () => { const A = [["Düşün", 60], ["Eşleş", 120], ["Paylaş", 180]]; let a = 0, k = A[0][1];
      const d = () => { $("#dAsama").textContent = A[a][0]; $("#dS").textContent = zamanYaz(k); };
      d(); const it = setInterval(() => { k--; if (k < 0) { zil(); a++; if (a >= A.length) { clearInterval(it); $("#dAsama").textContent = "Bitti"; return; } k = A[a][1]; } d(); }, 1000); };
    // kura
    const kNot = () => $("#kN").textContent = ogrenciler().length ? `Kalan: ${kuraKalan().length} / ${ogrenciler().length} öğrenci (seçilen tekrar çıkmaz)` : `${grupAdi()} listesi boş — ⚙ Ayarlar'dan ekleyin.`;
    $("#kB").onclick = () => { const L = ogrenciler(); if (!L.length) return kNot(); let n = 0;
      const it = setInterval(() => { $("#kS").textContent = L[Math.floor(Math.random() * L.length)]; if (++n > 16) { clearInterval(it); $("#kS").textContent = kuraCek(); kNot(); } }, 70); };
    $("#kR").onclick = () => { delete kuraHavuz[plan]; kNot(); $("#kS").textContent = "—"; };
    $("#kL").onclick = ayarAc; kNot();
    // gruplar
    $("#gB").onclick = () => { const L = karistir(ogrenciler()), n = +$("#gN").value; if (!L.length) { $("#gC").innerHTML = '<p class="not">Önce öğrenci listesini girin.</p>'; return; }
      const G = Array.from({ length: n }, () => []); L.forEach((o, i) => G[i % n].push(o));
      $("#gC").innerHTML = G.map((g, i) => `<div><b>${i + 1}. Grup</b>${g.map(esc).join("<br>")}</div>`).join(""); puanGruplar(n); };
    // puan
    puanCiz();
    $("#pS").onclick = () => { localStorage.removeItem("masa.puan." + plan); puanCiz(); };
    $("#bT").onclick = () => sunumAc([`<div class="etiket">Boş tahta · ✎ ile yazın</div>`], 0, "Boş tahta");
  }
  function puanGruplar(n) { localStorage.setItem("masa.puan." + plan, JSON.stringify(Array.from({ length: n }, (_, i) => ({ ad: `${i + 1}. Grup`, p: 0 })))); puanCiz(); }
  function puanCiz() {
    const P = JSON.parse(localStorage.getItem("masa.puan." + plan) || "null") || [1, 2, 3, 4].map((i) => ({ ad: `${i}. Grup`, p: 0 }));
    $("#pT").innerHTML = P.map((g, i) => `<div class="puan-satir"><span>${esc(g.ad)}</span><button data-p="${i}" data-d="-1">−</button><strong>${g.p}</strong><button data-p="${i}" data-d="1">+</button></div>`).join("");
    $("#pT").querySelectorAll("button").forEach((b) => b.onclick = () => { P[b.dataset.p].p += +b.dataset.d; localStorage.setItem("masa.puan." + plan, JSON.stringify(P)); puanCiz(); });
  }

  function zamanYaz(s) { return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; }
  function zil() {
    try { const a = new (window.AudioContext || window.webkitAudioContext)();
      [0, .35, .7].forEach((d) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; o.connect(g); g.connect(a.destination);
        g.gain.setValueAtTime(.0001, a.currentTime + d); g.gain.exponentialRampToValueAtTime(.4, a.currentTime + d + .02); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d + .3);
        o.start(a.currentTime + d); o.stop(a.currentTime + d + .32); }); } catch (e) { /* ses kapalı olabilir */ }
  }
  function ogrenciler(p = plan) { return ((ayar.gruplar[p] || {}).ogrenciler || "").split("\n").map((s) => s.trim()).filter(Boolean); }
  function grupAdi(p = plan) { return (ayar.gruplar[p] || {}).ad || PD.planlar[p].ad; }
  function karistir(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const kuraHavuz = {};
  function kuraKalan() { if (!kuraHavuz[plan] || !kuraHavuz[plan].length) kuraHavuz[plan] = karistir(ogrenciler()); return kuraHavuz[plan]; }
  function kuraCek() { return kuraKalan().pop() || "—"; }

  // ---------- nasıl kullanılır ----------
  function nasilSayfa() {
    $("#sahne").innerHTML = `${hero("kitap", "Nasıl Kullanılır?", "Program seçimi, haftalık ekranlar, yazdırma ve telefona kurulum için kısa rehber.", "", "soru")}<div class="nasil">
      <div class="kart" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><img src="img/qr-uygulama.png" alt="" style="width:110px;image-rendering:pixelated"><div style="flex:1;min-width:220px"><h2>${resim("telefon", 34)}Telefona uygulama olarak kur</h2><p>Android için APK indirme sayfası ve kurulum adımları; iPhone için Ana Ekrana Ekle yöntemi. Tahtada açıp QR kodu telefonla okutabilirsiniz.</p><a class="dugme ana" href="uygulama.html">Kurulum sayfasını aç</a></div></div>
      <div class="kart"><h2><i class="adim">1</i>Programı seçin</h2><p>Menünün üstünden <b>Destek 1</b>, <b>Destek 3</b> ya da <b>Kodlama</b>'yı seçin. Ders programınız (Salı ve Perşembe Destek 1 ve Destek 3, Çarşamba Kodlama) günlük planlarda kullanılır. Seçim bu bilgisayarda hatırlanır. Bugünün tarihine göre içinde bulunulan hafta otomatik açılır (<b>Bu Hafta</b>).</p></div>
      <div class="kart"><h2><i class="adim">2</i>Haftayı açın</h2><ol>
        <li><b>Kazanım ve Etkinlik:</b> Öğrenme çıktılarını tek dokunuşla kopyalayın (deftere, e-Okul'a). Büyük soru, giriş, ders ders akış, ölçme ve farklılaştırma burada.</li>
        <li><b>Günlük Plan:</b> Ders gününü seçin, yazdırın ya da “PDF olarak kaydet” deyin. Öğretmen, okul ve müdür adı Ayarlar'dan gelir. Tatil günleri listede çıkmaz.</li>
        <li><b>Öğrenci Sunumu:</b> Tahtada tam ekran açılır. Ok tuşları ya da dokunma ile ilerlenir; ⏱ zamanlayıcı ve ✎ tahtaya yazma sunumun içinde.</li>
        <li><b>Çalışma Kâğıtları:</b> Destek 3 için etkinlik kitabınızın ilgili hafta ekleri ayrı PDF olarak açılır. Destek 1'de MEB materyalindeki etkinlik sayfaları, materyali olmayan haftalarda ise plana göre hazırlanmış A4 çalışma kâğıtları basılır.</li>
        <li><b>Belirli Gün & AB:</b> O haftaya denk gelen MEB belirli günleri ile Avrupa ve dünya etkinlikleri.</li></ol></div>
      <div class="kart"><h2><i class="adim">3</i>Yazdırma ipucu</h2><p>Yazdır penceresinde <b>Kenar boşlukları: Yok</b> ve <b>Arka plan grafikleri: Açık</b> seçin; sayfa A4 dikey ayarlıdır.</p></div>
      <div class="kart"><h2><i class="adim">4</i>Arama, bildirim ve tema</h2><p>Üstteki arama kutusu bütün haftalarda, özel günlerde, projelerde ve etkinliklerde arar. Zil; bugünkü dersleri, yaklaşan özel günleri ve proje son tarihlerini gösterir. Ay ve güneş düğmesi koyu temayı açar. Hafta kartlarındaki yıldızla işaretlediğiniz haftalar bu cihazda saklanır.</p></div></div>`;
  }

  function kaynaklarSayfa() {
    $("#sahne").innerHTML = `${hero("kitap", "Kaynaklar", "Planların, etkinliklerin ve takvimin dayandığı belgeler.")}<div class="nasil">
      <div class="kart"><h2>${resim("takvim", 34)}Yıllık planlar ve takvim</h2><p>2026-2027 Destek 1 ve Destek 3 yıllık planları. Takvim: ${esc(TK.kaynak)}. Tarihi henüz kesinleşmemiş uluslararası etkinlikler “tarih teyit edilecek” etiketiyle gösterilir.</p></div>
      <div class="kart"><h2>${resim("form", 34)}Etkinlikler</h2><p>Destek Eğitimi 3 Birleşik Etkinlik Kitabı; MEB BİLSEM Destek Eğitim Programı 1-2 yardımcı ders materyali.</p>
      <div class="dugmeler"><a class="dugme ana" href="pdf/Destek3-Etkinlik-Kitabi.pdf" target="_blank">Destek 3 etkinlik kitabının tamamı (PDF)</a></div></div></div>`;
  }

  // ---------- yazdırma ----------
  function bas(html, sb = false) {
    $("#baski").innerHTML = html; $("#baski").classList.toggle("sb", sb); document.body.classList.add("basiliyor");
    setTimeout(() => { window.print(); }, 60);
  }
  window.addEventListener("afterprint", () => { document.body.classList.remove("basiliyor"); $("#baski").innerHTML = ""; });

  function yillikPlanSayfalari() {
    const P = PD.planlar[plan];
    const satir = (w) => `<tr><td>${w.no}</td><td>${kisaTarih(w.bas, w.bit)}</td><td>${w.saat}</td><td>${esc(w.tema)}</td><td>${esc(w.etkinlik)}</td><td>${w.kazanimlar.map((k) => esc(k.split(" ")[0])).join(", ")}</td><td>${esc(w.gunler)}</td></tr>`;
    const tablo = (ws) => `<table style="font-size:8.5pt"><tr><th>H</th><th>Tarih</th><th>Saat</th><th>Tema</th><th>Etkinlik</th><th>Kazanım</th><th>Belirli gün/hafta</th></tr>${ws.map(satir).join("")}</table>`;
    const sayfa = (ws, i) => `<div class="sayfa"><div class="s-ust"><span>${esc(ayar.okul || "BİLSEM")}</span><span>${esc(P.ad)} Yıllık Plan Özeti · ${i}</span></div>${tablo(ws)}</div>`;
    return [sayfa(P.haftalar.slice(0, 19), 1), sayfa(P.haftalar.slice(19), 2)].join("");
  }

  // ---------- kopyalama ----------
  function kopyaBagla(k) {
    k.querySelectorAll("[data-kopya]").forEach((b) => b.onclick = async () => {
      const t = b.dataset.kopya;
      try { await navigator.clipboard.writeText(t); } catch (e) { const ta = document.createElement("textarea"); ta.value = t; document.body.append(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
      const eski = b.textContent; b.textContent = "Kopyalandı ✓"; b.classList.add("ok"); setTimeout(() => { b.textContent = eski; b.classList.remove("ok"); }, 1400);
    });
  }

  // ---------- ayarlar / tam ekran ----------
  function ayarAc() {
    const f = $("#ayarlar form"); for (const k of ["ogretmen", "okul", "mudur"]) f.elements[k].value = ayar[k] || "";
    for (const k of GRUP_PLAN) { f.elements["ad_" + k].value = ayar.gruplar[k].ad || ""; f.elements["ogr_" + k].value = ayar.gruplar[k].ogrenciler || ""; }
    sayacGuncelle();
    $("#ayarlar").showModal();
  }
  $("#ayarlar").addEventListener("close", () => {
    if ($("#ayarlar").returnValue !== "kaydet") return;
    const f = $("#ayarlar form"); for (const k of ["ogretmen", "okul", "mudur"]) ayar[k] = f.elements[k].value;
    for (const k of GRUP_PLAN) { ayar.gruplar[k] = { ad: f.elements["ad_" + k].value.trim(), ogrenciler: f.elements["ogr_" + k].value }; delete kuraHavuz[k]; }
    localStorage.setItem("masa.ayar", JSON.stringify(ayar)); seritCiz(); yonlendir();
  });
  function sayacGuncelle() { for (const k of GRUP_PLAN) { const n = $("#ayarlar form").elements["ogr_" + k].value.split("\n").filter((x) => x.trim()).length; $("#say_" + k).textContent = `${n} öğrenci`; } }
  $("#ayarlar form").addEventListener("input", sayacGuncelle);
  $("#btnAyar").onclick = $("#btnKisi").onclick = ayarAc;
  $("#btnTam").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();

  planSec(plan);
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    // Uygulama açık kalsa da güncellensin: ekrana dönünce sürüm denetlenir, yeni sürüm gelince yazı yazılmıyorsa sayfa yenilenir.
    const eskiVar = !!navigator.serviceWorker.controller; let bekliyor = false, yenilendi = false;
    const yenile = () => { if (!bekliyor || yenilendi || document.visibilityState !== "visible" || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "")) return; yenilendi = true; location.reload(); };
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (eskiVar) { bekliyor = true; yenile(); } });
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((k) => {
      const denetle = () => k.update().catch(() => {});
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { denetle(); yenile(); } });
      addEventListener("online", denetle); setInterval(denetle, 30 * 60 * 1000);
    }).catch(() => {});
    document.addEventListener("focusout", () => setTimeout(yenile, 300));
  }
})();
